// Local Playwright checks for the three-dimensional galleries and links.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {routes}=require('./inspect.cjs'),cpu=!!process.env.CPU,shots=process.env.SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const flags=['a-10','a-02','l-04','x-04','s-05'];
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling',...(cpu?['--disable-webgl']:[])]});
 try{
 const p=await b.newPage({viewport:{width:1170,height:804},reducedMotion:'reduce'});await routes(p);
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{
   // Each legacy sheet probes Three.js in a try/catch. Chrome emits this
   // specific diagnostic when we start it with --disable-webgl.
   if(cpu&&/^(?:THREE\.WebGLRenderer: ){1,2}Error creating WebGL context\.$/.test(m.text()))return;
   if(/shader error|uncaught|invalid_operation|gallery unavailable|WebGL.*error/i.test(m.text()))errors.push(m.text().slice(0,100))
 });
 p.setDefaultTimeout(45000);
 const one=s=>p.locator(s).first(),start=(id,path)=>p.goto('http://localhost/atlas/'+id+'/?study=museum&room='+path,{waitUntil:'domcontentloaded',timeout:80000});
 const click=s=>one(s).click();
 const snap=async k=>{if(shots)await p.screenshot({path:shots+'/'+k+'.jpg',quality:83})};
 const fits=async()=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.mx-page,.ix-field,.fx-panel,.dir-card,.ix-room,.ix-linked')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.className)),[]);
 await p.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>{window.shared=v}}})});
 for(const id of process.env.MOMENTS?[]:flags.concat(['s-13','a-16'])){
   await start(id,'inside');await one('.ix-stops button').waitFor();
   const rendered=flags.includes(id)&&!cpu;
   assert.match(await one('.ix-chip').innerText(),rendered?/ILLUSTRATION/:/SECTION/);
   const pictures=new Set();
   for(let i=0;i<3;i++){
     await p.locator('.ix-stops button').nth(i).click();await p.waitForTimeout(160);
     const img=await one('.ix-mount').screenshot({type:'jpeg',quality:78});
     assert.ok(img.length>3000,'empty '+id);pictures.add(img.length);await snap(id+'-'+i)
   }
   assert.ok(pictures.size>=2,id+' views');
   await one('.ix-field input').fill('22');await fits();
   if(rendered){await click('.ix-actions button');await p.waitForSelector('.ix-chip:text("MODEL SECTION")')}
   await p.setViewportSize({width:390,height:844});await fits();
   await p.setViewportSize({width:1170,height:804});
   console.log('PASS',id,'gallery');
 }
 for(const id of ['a-10','l-04','e-03','s-05']){
   await start(id,'feature&director=engineering&at=7.2');
   await p.waitForFunction(cpu=>document.querySelector('.fx-grade')?.textContent.includes(cpu?'Software':'Detailed'),cpu);
   await click('.dir-pin:not([hidden])');
   const label=await one('[aria-label="Focus component"]').inputValue();
   await click('.ix-shortcuts button:text("Drawings")');
   await p.waitForSelector('.ix-target:not([hidden])');
   await click('[aria-label$="Magnify component"]');await one('[aria-label="Skin reveal"]').fill('56');
   await click('button:text("Copy moment")');
   const u=new URL(await p.evaluate(()=>window.shared));
   assert.equal(u.searchParams.get('focus'),label);assert.equal(u.searchParams.get('macro'),'1');
   await snap(id+'-moment');
   await p.goto('http://localhost'+u.pathname+u.search,{waitUntil:'domcontentloaded'});
   await p.waitForFunction(label=>document.querySelector('[aria-label="Focus component"]')?.value===label,label);
   assert.equal(await one('[aria-label="Skin reveal"]').inputValue(),'56');
   assert.equal(await one('[aria-label$="Magnify component"]').getAttribute('aria-pressed'),'true');
   await p.setViewportSize({width:360,height:810});await fits();await snap(id+'-mobile');
   await click('.ix-linked button:text("Open sheet drawings")');
   await p.waitForSelector('.as-stage, .as-trace, .as-paper, .as-scroll');
   if(require('../study/catalog.json')[id].reg)await p.waitForSelector('.ix-sheet-marker',{state:'attached'});
   await p.setViewportSize({width:1170,height:804});console.log('PASS',id,'shared view and orthographic marker')
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
