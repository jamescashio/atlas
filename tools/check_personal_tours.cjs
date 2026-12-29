/* Local visit and navigation checks. Set SHOTS to save screenshots outside the site. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {routes}=require('./inspect.cjs'),path=require('node:path'),out=process.env.SHOTS;
const catalog=require('../study/catalog.json'),features=require('../study/features.json');
(async()=>{
 const {partNames,partNote}=await import('../study/parts.js');
 const originals=new Set(['a-01','a-02','a-10','p-17','x-04']);
 let sets=0;
 for(const id of Object.keys(catalog)){
   if(originals.has(id)){assert.equal(partNames(id),undefined);continue}
   const labels=partNames(id);sets++;
   assert.equal(labels.length,7,id);assert.equal(new Set(labels).size,7,id);
   const notes=labels.map((name,i)=>partNote(id,i,features[id]));
   notes.forEach((text,i)=>assert.ok(text.includes(labels[i])&&!text.includes('undefined'),id));
   assert.ok(notes.some(text=>text.includes(features[id].lines[0])),id+' is missing an exhibit note');
 }
 assert.equal(sets,109);console.log('PASS',sets,'additional exhibit label sets and notes');
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 try{
   const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
   await routes(p);p.setDefaultTimeout(60000);
   p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{
     localStorage.setItem('atlas.fav','["L-04","S-05","A-10"]');
     window.spoken=[];Object.defineProperty(window.speechSynthesis,'speak',{value:u=>window.spoken.push(u)});
   });
   const click=s=>p.locator(s).first().click(),wait=s=>p.waitForSelector(s);
   const button=name=>p.getByRole('button',{name,exact:true}).first().click();
   const room=async id=>{
     await click('.v7-nav [data-room="'+id+'"]');
     await wait('.mx-page[data-room="'+id+'"]')
   };
   async function fits(name){
     const broken=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#atlas-study,.mx,.mx-page,.mx-inspect,.v7-nav,.v7-path,.fx-scale')]
       .filter(el=>el.scrollWidth-el.clientWidth>2).map(el=>el.className||el.tagName));
     assert.deepEqual(broken,[],name);
     if(out)await p.screenshot({path:path.join(out,name+'.jpg'),quality:90})
   }
   await p.goto('http://localhost/atlas/l-04/?study=museum&room=tours',{waitUntil:'domcontentloaded',timeout:90000});
   await wait('.v7-path button.mx-primary:enabled');await fits('personal');
   assert.deepEqual(await p.locator('.v7-nav .as-head nav button').allTextContents(),['Watch','Inspect','Explore','Compare','Discover']);
   const planned=async()=>p.locator('.v7-path li span').evaluateAll(items=>items.map(el=>el.textContent.trim()));
   assert.deepEqual(await planned(),['L-04','S-05','A-10']);
   const pick=value=>p.selectOption('[aria-label="Choose a tour theme"]',value);
   await pick('highlights');assert.deepEqual(await planned(),['A-10','A-02','L-04','X-04','S-05']);
   await pick('stars');await button('Start my tour');await wait('.mx-route');await p.waitForFunction(()=>window.spoken.length===1);
   assert.equal(await p.locator('.mx-route button').count(),3);await button('Next');
   await p.waitForFunction(()=>window.spoken.length===2);await button('All tours');
   await button('Resume my tour');await p.waitForFunction(()=>window.spoken.length===3);
   assert.match(await p.locator('.mx-tour .mx-cap b').innerText(),/S-05/);
   await p.setViewportSize({width:390,height:844});await fits('resume');
   await room('view');await p.waitForFunction(()=>document.querySelector('.mx-cap small')?.innerText.includes('Detailed'));
   assert.match(await p.locator('.mx-layers').innerText(),/proprotor/);
   assert.equal(await p.locator('.mx-light option').count(),9);
   console.log('PASS favorites, five flagship stops, tour resume and layer names');
   await fits('mobile-inspect');await click('.v7-all');await fits('mobile-tools');
   await p.keyboard.press('Escape');await wait('#atlas-study[open] .v7-ribbon:not(.v7-open)');
   await click('.v7-all');await room('scale');await wait('.v7-scale-table th');
   await p.selectOption('[aria-label="Projection"]','front');await button('Add exhibit');
   await p.waitForFunction(()=>document.querySelectorAll('.v7-scale-table tbody tr').length===3);
   await room('view');await click('.v7-back');await wait('.v7-scale-table th');
   assert.equal(await p.locator('.v7-scale-table tbody tr').count(),3);
   assert.equal(await p.locator('[aria-label="Projection"]').inputValue(),'front');
   await button('Compare first two in 3D');await wait('.as-wipe');
   assert.equal(await p.locator('.as-first').inputValue(),'l-04');
   assert.equal(await p.locator('.as-peer').inputValue(),'a-01');
   await click('.v7-back');await wait('.v7-scale-table th');
   assert.equal(await p.locator('.v7-scale-table tbody tr').count(),3);
   assert.equal(await p.locator('[aria-label="Projection"]').inputValue(),'front');
   for(const [width,height] of [[320,700],[390,844],[844,390],[1024,768],[1280,800]]){
     await p.setViewportSize({width,height});await p.waitForTimeout(180);await fits('scale-'+width);
   }
   for(let n=0;n<6;n++){
     await p.selectOption('[aria-label="Suggested comparisons"]',String(n));
     await p.waitForFunction(()=>document.querySelectorAll('.v7-scale-table tbody tr').length===2);
     assert.equal(await p.locator('.fx-pick select').count(),2)
   }
   await p.setViewportSize({width:320,height:700});await fits('small comparison');
   assert.deepEqual(errors,[]);console.log('PASS Back, scale selection, suggested pairs and responsive navigation');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
