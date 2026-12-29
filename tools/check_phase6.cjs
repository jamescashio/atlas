// Local integration tests for the new museum rooms. Never transmit a report.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {routes}=require('./inspect.cjs'),features=require('../study/features.json');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 try{
   const p=await browser.newPage({viewport:{width:1366,height:864}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(35000);await routes(p);
   const visit=s=>p.goto('http://localhost/atlas/'+s,{waitUntil:'domcontentloaded',timeout:70000});
   const first=s=>p.locator(s).first(),wait=s=>p.waitForSelector(s),click=s=>first(s).click();
   const room=async r=>{const sel='.mx-pages [data-room="'+r+'"]';if(!await first(sel).isVisible())await click('.v7-all');await click(sel);await wait('.mx-page[data-room="'+r+'"]')};
   const fit=async()=>assert.ok(await p.evaluate(()=>{const a=document.querySelector('.mx-page');return a.scrollWidth-a.clientWidth<=2}));
   await p.emulateMedia({reducedMotion:'reduce'});
   await visit('');await wait('.atlas-lobby');assert.equal(await p.locator('.atlas-lobby > .lobby-cards > a').count(),4);
   for(const label of ['Documentary','Side by side'])assert.equal(await p.locator('.as-visits button').filter({hasText:label}).count(),1);
   assert.match(await first('.lobby-play').getAttribute('href'),/room=feature/);
   await click('.lobby-categories [data-key="sh"]');assert.equal(await first('#w6t').inputValue(),'sh');
   // Simulate the delayed header on a cold visit. The guide may load first.
   await p.addInitScript(()=>{
     window.addEventListener('DOMContentLoaded',()=>{
       const lookup=document.querySelector;
       document.querySelector=function(s){return s==='.w96-dk'?null:lookup.call(this,s)};
       setTimeout(()=>{delete document.querySelector},1100)
     },{capture:true,once:true})
   });
   await visit('a-10/');await wait('.fx-launch');
   assert.equal(await p.locator('.fx-launch').count(),1);
   await p.waitForSelector('.fx-badge',{state:'attached'});await click('.fx-launch');await wait('.fx-panel .fx-go:enabled');
   assert.equal(await first('.fx-panel .fx-go').innerText(),'Play');
   await p.evaluate(()=>{window.voices=[];speechSynthesis.speak=u=>window.voices.push(u)});
   await click('.fx-panel .fx-controls button:nth-child(3)');
   await p.waitForFunction(()=>window.voices.length===1);
   await p.waitForFunction(()=>Number(document.querySelector('.fx-panel input[aria-label="Feature timeline"]').value)>480);
   await p.waitForTimeout(550);
   assert.equal(await p.evaluate(()=>voices.length),1);
   assert.equal(await first('.fx-words').innerText(),features['a-10'].lines[0]);
   await p.evaluate(()=>voices[0].onend());
   await p.waitForFunction(()=>window.voices.length===2);
   assert.deepEqual(await p.evaluate(()=>voices.map(u=>u.text)),features['a-10'].lines);
   await click('.fx-panel .fx-go');await click('.fx-report summary');
   await first('.fx-report textarea').fill('Review this angle');
   const report=p.waitForEvent('download');await click('.fx-report button');
   const file=await report,result=JSON.parse(fs.readFileSync(await file.path(),'utf8'));
   assert.equal(result.sheet,'a-10');assert.equal(result.view,'feature');assert.equal(result.description,'Review this angle');
   assert.ok(result.time>=.5&&result.pose);
   const moment=new URL(result.url);assert.equal(moment.searchParams.get('room'),'feature');
   assert.ok(Math.abs(+moment.searchParams.get('at')/16-result.time)<.0001);
   await click('.fx-panel > button:has-text("Play original scene")');await wait('#v3dStage .fx-badge:visible');
   assert.equal(await first('.fx-badge strong').innerText(),features['a-10'].title);
   assert.equal(await p.evaluate(()=>W71.on),true);
   await click('.fx-badge');await wait('.fx-screen canvas');
   assert.ok(await p.evaluate(()=>!W71.on));
   console.log('PASS register, reduced motion, narrator timing, report download and original scene return');
   await room('hall');await wait('.walk-stage canvas');await wait('.walk-bar select');
   assert.equal(await p.locator('.walk-bar option').count(),114);
   const before=await first('.walk-label b').innerText();await click('.walk-bar button:last-child');
   assert.notEqual(await first('.walk-label b').innerText(),before);
   await click('.walk-tools button');assert.match(await first('.walk-label span').innerText(),/Eye .*1\.65\s*m/);
   await first('.walk-stage canvas').focus();await p.keyboard.down('ArrowRight');await p.waitForTimeout(250);await p.keyboard.up('ArrowRight');
   await click('.walk-tools button');await fit();
   await room('scale');await click('.fx-scale .fx-controls button');await click('.fx-scale .fx-controls button');
   await wait('.fx-notes article:nth-child(4)');assert.equal(await p.locator('.fx-pick select').count(),4);
   await first('.fx-scale [aria-label="Projection"]').selectOption('front');
   await first('.fx-scale [aria-label="Scale reference"]').selectOption('2');
   await p.waitForFunction(()=>document.querySelector('.fx-scale>canvas+p')?.textContent.includes('width'));
   await p.setViewportSize({width:375,height:812});await fit();
   await room('evolution');await wait('.fx-program button');
   for(const id of ['a-01','a-02','a-05','a-10','p-17','x-04','s-03','s-05','s-06','p-24','p-30']){
     await first('[aria-label="Design history"]').selectOption(id);
     const buttons=p.locator('.fx-program button');
     await buttons.last().click();assert.equal(await buttons.last().getAttribute('aria-pressed'),'true');await fit()
   }
   await room('curator');await wait('.fx-response');await first('.fx-query input').fill('How does the lift fan work?');
   await click('.fx-query button');await p.waitForFunction(()=>/lift|fan/i.test(document.querySelector('.fx-answer')?.textContent));await fit();
   console.log('PASS hall, walkaround, scale comparison, 11 program maps and curator');
   await room('view');await p.getByRole('button',{name:'View in AR',exact:true}).click();
   await wait('.as-ar[open] .ar-file');await first('.as-ar select').selectOption('72x');
   const preview=()=>first('.ar-preview').evaluate(c=>c.toDataURL());
   const old=await preview();await first('.ar-orbit').press('Home');assert.notEqual(await preview(),old);
   assert.equal(await first('.ar-file').evaluate(async a=>(await (await fetch(a.href)).blob()).type),'model/vnd.usdz+zip');
   await p.emulateMedia({reducedMotion:'no-preference'});await visit('a-10/'+moment.search);
   await wait('.fx-panel .fx-go:enabled');
   assert.equal(await first('.fx-panel .fx-go').innerText(),'Play');
   assert.equal(await first('.fx-words').innerText(),features['a-10'].lines[1]);
   await fit();assert.deepEqual(errors,[]);console.log('PASS 1:72 AR preview and export, saved moment, no browser exceptions')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
