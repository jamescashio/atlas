// Local muted Chrome. Use --all for the complete reel or CPU=1 for software.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {routes}=require('./inspect.cjs'),catalog=require('../study/catalog.json'),data=require('../study/features.json');
const cpu=!!process.env.CPU,all=process.argv.includes('--all');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling',...(cpu?['--disable-webgl']:[])]});
 try{
   const p=await browser.newPage({viewport:{width:1440,height:910},reducedMotion:'reduce'}),errors=[],requests=[];
   p.setDefaultTimeout(50000);await routes(p);
   p.on('pageerror',e=>errors.push(e.message.slice(0,140)));
   p.on('request',r=>{if(r.url().includes('/sfx/'))requests.push(r.url())});
   const scenes=new Set();
   p.on('response',r=>{if(r.ok()&&r.url().includes('/atlas/scenes/'))scenes.add(new URL(r.url()).pathname)});
   await p.addInitScript(()=>{
     window.spoken=[];window.tracks=[];window.positions=[];window.overlap=false;
     const music=AudioContext.prototype.createMediaElementSource,pan=AudioContext.prototype.createStereoPanner;
     AudioContext.prototype.createMediaElementSource=function(el){tracks.push(el);return music.call(this,el)};
     AudioContext.prototype.createStereoPanner=function(){const n=pan.call(this);positions.push(n);return n};
     speechSynthesis.getVoices=()=>[];
     speechSynthesis.speak=u=>{if(window.currentVoice)overlap=true;window.currentVoice=u;spoken.push(u.text)};
     speechSynthesis.cancel=()=>{window.currentVoice=null};
     window.finish=()=>{const u=window.currentVoice;window.currentVoice=null;u.onend()}
   });
   const one=s=>p.locator(s).first(),seek=one('.dc-line input'),doc=one('.dc-player');
   const wait=async k=>{
     await p.waitForFunction(({k,cpu})=>{
       const name=document.querySelector('.dc-slates')?.textContent;
       return name?.toLowerCase().includes(k)&&name.includes(cpu?'Software':'Detailed')&&document.querySelector('.dc-line input:enabled')
     },{k,cpu});
     assert.equal(await one('.dc-caption h2').innerText(),data[k].title);
     assert.ok(await doc.evaluate(d=>[d,d.parentElement,d.querySelector('.dc-main'),d.querySelector('.dc-queue')].every(el=>el.scrollWidth<=el.clientWidth+2)),'documentary overflow')
   };
   const open=async k=>{await p.goto('http://localhost/atlas/'+k+'/?study=museum&room=documentary',{waitUntil:'domcontentloaded'});await wait(k)};
   const play=()=>one('.dc-go').click(),first=one('.dc-queue select'),chapters=one('.dc-queue select+select');
   await open('a-10');assert.equal(await doc.getAttribute('data-play'),'off');
   assert.equal(await p.locator('.dc-list button').count(),5);
   assert.ok(!requests.some(u=>u.includes('midnight-watch')));
   await seek.fill('493');await one('.dc-channels button').click();
   await p.waitForFunction(()=>spoken.length===1);await p.waitForTimeout(600);
   assert.ok(+await seek.inputValue()<500);assert.equal(await one('.dc-caption p').innerText(),data['a-10'].lines[0]);
   await p.evaluate(()=>finish());await p.waitForFunction(()=>spoken.length===2);
   assert.equal(await one('.dc-caption p').innerText(),data['a-10'].lines[1]);
   await one('.dc-channels button:nth-child(2)').click();await one('.dc-channels button:nth-child(3)').click();
   await p.waitForFunction(()=>tracks[0]?.currentTime>0&&positions.some(n=>Math.abs(n.pan.value)>.001));
   await seek.fill('995');await p.waitForFunction(()=>tracks[0].paused);
   await play();await p.waitForTimeout(550);assert.equal(await chapters.inputValue(),'a-10');
   await p.evaluate(()=>finish());await wait('a-02');
   assert.equal(await p.evaluate(()=>tracks.length),1);assert.equal(await p.evaluate(()=>overlap),false);
   await play();assert.equal(await p.evaluate(()=>!!window.currentVoice),false);
   assert.ok(requests.some(u=>u.includes('bomber_takeoff')));
   console.log('PASS caption hold, voice completion, continuous score, independent channels and spatial panning');
   const onStage=async key=>{await one('.dc-screen').focus();await p.keyboard.press(key)};
   await onStage('ArrowLeft');await wait('a-10');await onStage(' ');assert.equal(await doc.getAttribute('data-play'),'on');
   await onStage(' ');assert.equal(await doc.getAttribute('data-play'),'off');
   for(const k of ['a-02','l-04','x-04','s-05']){
     await onStage('ArrowRight');await wait(k);await seek.fill('570');
     assert.equal(await one('.dc-caption p').innerText(),data[k].lines[1]);
   }
   await one('.dc-channels button').click();await seek.fill('995');await play();
   await p.waitForFunction(()=>document.querySelector('.dc-go').textContent==='Replay');
   await play();await wait('a-10');await play();
   await p.setViewportSize({width:390,height:844});
   await first.selectOption('all');await wait('a-10');
   const ids=await chapters.evaluate(s=>Array.from(s.options,o=>o.value));
   assert.equal(ids.length,114);assert.deepEqual(ids.slice().sort(),Object.keys(catalog).sort());
   for(const width of [320,390,825,980,1290]){await p.setViewportSize({width,height:width===825?390:840});await wait('a-10')}
   console.log('PASS all five flagships, keyboard playback, final chapter, replay, 114 choices and five layouts');
   const selected=all?ids:['l-06','s-08','a-23'];
   for(const k of selected){
     await p.locator('.dc-list button').nth(ids.indexOf(k)).click();await wait(k);
     const changes=await p.evaluate(async()=>{
       const s=document.querySelector('.dc-line input'),c=document.querySelector('.dc-screen canvas.dc-current');
       const sample=async n=>{
         s.value=n;s.dispatchEvent(new Event('input'));
         await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
         const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
         let h=0;for(let i=0;i<pixels.length;i+=192)h=h*17+pixels[i]|0;return h
       };
       return await sample(190)!==await sample(620)
     });
     assert.ok(changes,k+' frame did not change');
     if(all)console.log('PASS',k)
   }
   await one('.mx-pages [data-room=view]').click();await p.waitForSelector('.mx-modes');
   assert.ok(await p.evaluate(()=>tracks.every(a=>a.paused)&&!document.querySelector('.dc-screen canvas')));
   if(cpu)assert.equal(scenes.size,0);
   else for(const k of ['a-02','l-04','x-04','s-05',...selected].filter(k=>k!=='a-10'))
     assert.ok(scenes.has('/atlas/scenes/'+k+'.scene'),'missing scene '+k);
   await open('s-08');assert.equal(await first.inputValue(),'all');assert.equal(await chapters.inputValue(),'s-08');
   assert.deepEqual(errors,[]);console.log('PASS remote chapter geometry, media cleanup and non-flagship entry')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
