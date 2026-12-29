// Real Web Audio playback through a muted test browser, with local Atlas files only.
const {chromium}=require('playwright'),{routes}=require('./inspect.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const shots=process.env.SHOTS;if(shots)fs.mkdirSync(shots,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 try{
   const p=await browser.newPage({viewport:{width:1440,height:915}}),errors=[],urls=[];
   p.on('request',r=>{if(r.url().includes('/sfx/'))urls.push(r.url())});
   p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&/shader|unhandled|uncaught|invalid_operation/i.test(m.text()))errors.push(m.text().slice(0,100))});
   p.setDefaultTimeout(45000);
   await routes(p);
   await p.addInitScript(()=>{
     window.channels=[];const create=AudioContext.prototype.createMediaElementSource;
     AudioContext.prototype.createMediaElementSource=function(a){channels.push(a);return create.call(this,a)};
   });
   const one=s=>p.locator(s).first(),button=s=>one(s).click(),wait=s=>p.waitForSelector(s);
   const select=(s,v)=>one('[aria-label="'+s+'"]').selectOption(v);
   const clickRoom=k=>button('.mx-pages [data-room="'+k+'"]');
   const visit=k=>p.goto('http://localhost/atlas/'+k+'/?study=museum&room=feature&at=7.2',{waitUntil:'domcontentloaded',timeout:85000});
   const track=one('[aria-label="Feature timeline"]');
   const shot=async n=>{await p.waitForTimeout(450);if(shots)await p.screenshot({path:shots+'/'+n+'.jpg',quality:89})};
   const fits=async()=>assert.ok(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#atlas-study,.mx-page,.fx-panel')].every(a=>a.scrollWidth<=a.clientWidth+2)),'player overflow');
   await visit('a-10');await wait('.fx-panel .fx-go:enabled');
   await p.waitForFunction(()=>document.querySelector('.fx-grade')?.textContent.includes('Detailed'));
   await shot('01-flight');await fits();
   assert.equal(await one('.fx-panel .fx-go').textContent(),'Play');
   assert.equal(await p.evaluate(()=>channels.length),0);assert.ok(!urls.some(u=>u.includes('midnight')));
   await button('.v7-channels .v7-channel:first-child');
   await p.waitForFunction(()=>channels.some(a=>a.currentTime>0&&!a.paused));
   assert.equal(await p.evaluate(()=>Math.round(channels[0].duration)),74);
   await button('.v7-channels .v7-channel:last-child');
   await button('.v7-mix summary');await one('.v7-levels label:nth-child(2) input').fill('17');
   assert.equal(await p.evaluate(()=>JSON.parse(localStorage['atlas.audio.levels.v7']).music),.17);
   await button('.v7-mix summary');
   await select('Playback speed','.25');
   await button('.fx-panel .fx-go');await p.waitForTimeout(900);await button('.fx-panel .fx-go');
   const slow=+await track.inputValue();assert.ok(slow>450&&slow<520,'quarter speed '+slow);
   assert.ok(urls.some(u=>u.includes('bay_doors.mp3')));
   await button('[aria-label="Next frame"]');const frame=+await track.inputValue();
   await button('[aria-label="Previous frame"]');assert.ok(Math.abs(frame-(+await track.inputValue())-1000/480)<.06);
   await select('Playback speed','.5');await select('Graphics quality','light');
   await p.waitForFunction(()=>/Compact/.test(document.querySelector('.fx-grade')?.textContent));
   await select('Graphics quality','fine');await p.waitForFunction(()=>/Detailed/.test(document.querySelector('.fx-grade')?.textContent));
   await select('Graphics quality','auto');
   await button('.v7-details summary');
   for(const layer of ['heat','energy','flow','clean','surface']){
     await select('Illustrated overlay',layer);await p.waitForTimeout(120)
   }
   await one('[aria-label="Section depth"]').fill('38');await shot('02-cut');
   await button('[aria-label="Reset overlay and section"]');
   for(const shot of ['close','chase','profile','overhead','pilot'])await select('Camera angle',shot);
   await wait('.v7-pilot:visible');await shot('03-pilot');
   await select('Camera angle','director');
   const before=+await track.inputValue();await clickRoom('view');await wait('.mx-modes');
   assert.equal(await p.evaluate(()=>channels[0].paused),true);
   await clickRoom('feature');await wait('.fx-panel .fx-go:enabled');
   assert.ok(Math.abs((+await track.inputValue())-before)<.05);assert.equal(await one('.fx-panel .fx-go').textContent(),'Play');
   for(const [width,height] of [[390,844],[320,768],[830,390],[820,1050]]){
     await p.setViewportSize({width,height});await shot('04-'+width);await fits()
   }
   console.log('PASS take two playback, channel controls, saved levels, inspection handoff, speed, frame steps, all quality levels, overlays, section, camera, responsive layouts and return to frame');
   await p.setViewportSize({width:1366,height:838});
   for(const [id,t] of [['a-02',.64],['l-04',.5],['x-04',.935],['s-05',.63],['a-23',.57]]){
     await visit(id);await wait('.fx-panel .fx-go:enabled');
     await p.waitForFunction(()=>document.querySelector('.fx-grade')?.textContent.includes('Detailed'));
     await track.fill(String(t*1000));await shot('05-'+id);await fits();
     if(id==='a-23'){await select('Camera angle','pilot');await wait('.v7-pilot:visible');await shot('06-external')}
     console.log('PASS',id)
   }
   await p.goto('http://localhost/atlas/',{waitUntil:'domcontentloaded'});
   await wait('.lobby-settings');await button('[aria-controls="atlas-preferences"]');
   const prefs=one('#atlas-preferences');
   assert.equal(await prefs.locator('input').nth(1).inputValue(),'17');
   await prefs.locator('select').selectOption('light');
   await prefs.locator('input').first().fill('21');
   await prefs.locator('input').last().fill('70');
   await button('.lobby-settings button:nth-child(2)');await wait('button:has-text("Ambience on")');
   await button('.lobby-settings button:nth-child(2)');
   await p.setViewportSize({width:320,height:740});await shot('07-lobby');
   assert.ok(await prefs.evaluate(a=>a.getBoundingClientRect().right<=innerWidth&&a.scrollWidth<=a.clientWidth+1));
   await visit('a-10');await wait('.fx-panel .fx-go:enabled');
   assert.equal(await one('[aria-label="Graphics quality"]').inputValue(),'light');
   assert.deepEqual(await p.locator('.v7-levels input').evaluateAll(inputs=>inputs.map(el=>el.value)),['21','17','70']);
   await clickRoom('view');await wait('.mx-quality');
   assert.equal(await one('.mx-quality').inputValue(),'light');
   console.log('PASS lobby preferences, separate levels and shared graphics settings on a narrow phone');
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
