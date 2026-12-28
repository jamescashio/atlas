/* Run from the repo root with node --test tools/check_narration.cjs.
   No browser voice, network, dependencies or sound output required. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root,file), 'utf8');
const script = read('sheet.js');

function player() {
  let active = null, canceled = 0, seq = 0;
  const queue = new Map(), events = {}, words = [];
  const ss = {
    getVoices: () => [{name:'English',lang:'en-GB',localService:true}],
    speak(u) {
      assert.equal(active,null,'overlapping speech');
      words.push(u.text);
      active = u;
    },
    get speaking() { return !!active; },
    cancel() { const u=active; active=null; canceled++; u?.onerror({error:'canceled'}); }
  };
  const on = (k,f) => { events[k]=f; };
  const window = {speechSynthesis:ss,SpeechSynthesisUtterance:class {constructor(t){this.text=t;}},addEventListener:on};
  const document = {hidden:false,addEventListener:on,querySelector(){return null;},createElement(){return {};},head:{append(){}}};
  const setTimeout = (fn,ms) => { queue.set(++seq,{fn,ms}); return seq; };
  const clearTimeout = k => queue.delete(k);
  vm.runInNewContext(script,{window,document,SpeechSynthesisUtterance:window.SpeechSynthesisUtterance,
    localStorage:{getItem(){return null;},setItem(){}},setTimeout,clearTimeout,setInterval(){}});
  window.argusVoice(true);
  return {
    reader:window.AtlasReader, enable:window.argusVoice, words,events,ss,
    get active(){return active;}, get canceled(){return canceled;},
    hide(hidden){document.hidden=hidden;events.visibilitychange();},
    end(){const u=active;active=null;u.onend();},
    fail(){const u=active;active=null;u.onerror({error:'synthesis-failed'});},
    tick(){const [k,task]=[...queue].sort((a,b)=>a[1].ms-b[1].ms)[0];queue.delete(k);task.fn();return task.ms;}
  };
}

test('every sheet loads the current player and uses the completion gate',()=>{
  const hash=crypto.createHash('sha256').update(script).digest('hex').slice(0,12);
  const sheets=fs.readdirSync(root).filter(k=>/^[a-z]{1,2}-\d\d$/.test(k));
  assert.equal(sheets.length,114);
  for(const k of sheets){
    const s=read(k+'/index.html');
    assert.ok(s.includes('/atlas/sheet.js?v='+hash),k);
    assert.ok(s.includes('AtlasReader?.guide(t)') && s.includes('!window.AtlasReader?.waiting'),k);
    assert.doesNotMatch(s,/speechSynthesis|SpeechSynthesisUtterance/,k);
    if (k!=='s-01') assert.ok(s.includes('AtlasReader?.advance(') && s.includes('AtlasReader?.replay('),k);
    assert.ok(s.includes('AtlasFinish?.apply('),k);
  }
});
test('pause keeps the active native utterance and blocks the chapter clock',()=>{
  const p=player(), r=p.reader;
  p.ss.pause=()=>{p.ss.paused=true};p.ss.resume=()=>{p.ss.paused=false};
  r.guide('Long sentence.');const u=p.active;
  r.hold(true);
  assert.ok(p.ss.paused&&r.held&&r.waiting);
  assert.equal(r.advance(1,2,[]),1);
  p.tick();r.hold(false);
  assert.ok(!p.ss.paused&&!r.held);
  assert.equal(p.active,u);assert.equal(p.canceled,0);
  p.end();p.tick();assert.equal(r.waiting,false);
});
test('a page-cache return never restarts completed speech',()=>{
  const p=player(),r=p.reader;
  r.guide('Complete');p.end();p.tick();
  p.events.pagehide({persisted:true});p.events.pageshow({persisted:true});
  assert.equal(p.active,null);
  r.guide('Remaining text');p.events.pagehide({persisted:true});
  assert.equal(p.active,null);
  p.events.pageshow({persisted:true});assert.equal(p.active.text,'Remaining text');
});
test('an interruption retries once, and a delayed end event cannot finish the retry',()=>{
  const p=player(),r=p.reader;r.guide('Interrupted');
  const old=p.active;const fn=old.onerror;
  old.onerror=()=>{};p.ss.cancel();fn({error:'interrupted'});p.tick();
  old.onend();assert.equal(p.active.text,'Interrupted');assert.ok(r.waiting);
  p.fail();assert.equal(r.waiting,false);
});
test('a late voice holds the cue, including at double speed',()=>{
  const p=player(), r=p.reader, cues=[[0,'orbit'],[3,'stow'],[10.5,'burn']];
  r.replay('On orbit.');
  assert.equal(r.advance(2.4,2.6,cues,44),2.6);
  assert.equal(r.advance(2.98,3.14,cues,44),2.98);
  p.tick(); // An active engine still owns the line past the watchdog interval.
  assert.ok(r.busy());
  p.end();
  assert.equal(r.advance(2.98,3.14,cues,44),2.98);
  assert.equal(p.tick(),350);
  assert.equal(r.advance(2.98,3.14,cues,44),3.14);
  assert.equal(p.canceled,0);
});
test('multi-sentence speech completes in order, including the last chapter',()=>{
  const p=player(), r=p.reader, text='First sentence with a number of words. '.repeat(7).trim();
  r.guide(text);
  while(r.waiting){
    if (p.active) p.end();
    else p.tick();
  }
  assert.equal(p.words.join(' '),text);
  assert.ok(p.words.length>1);
  assert.equal(p.canceled,0);
});
test('seeking, stop and mute invalidate late callbacks',()=>{
  const p=player(), r=p.reader;
  r.guide('First'); const late=p.active;
  r.guide('Second');
  late.onend(); late.onerror({error:'interrupted'});
  assert.equal(p.active.text,'Second');
  r.replay('Hidden mission caption');
  p.end(); p.tick();
  assert.deepEqual(p.words,['First','Second']);
  r.guide('Third');p.enable(false);
  assert.equal(r.busy(),false);
  p.enable(true);assert.equal(p.active.text,'Third');
  r.guide('');assert.equal(r.busy(),false);
});
test('background, pause and engine failure leave no competing speech',()=>{
  const p=player(), r=p.reader;
  r.replay('One');r.replay('Two');
  const late=p.active;p.hide(true);late.onend();
  assert.equal(p.active,null);
  p.hide(false);assert.equal(p.active.text,'One');
  p.end();p.tick();assert.equal(p.active.text,'Two');
  r.pause(true);assert.equal(p.active,null);
  r.pause(false);assert.equal(p.active.text,'Two');
  p.fail();assert.equal(r.busy(),false);
  r.guide('Silent fallback');assert.equal(r.waiting,false);
});
