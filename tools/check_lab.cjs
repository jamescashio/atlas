// Exercise the actual museum against local sheet files. Use --all for every exhibit.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {routes}=require('./inspect.cjs'),catalog=require('../study/catalog.json');
const flags=['a-10','a-02','l-04','x-04','s-05'],cpu=!!process.env.CPU;
const names=process.argv.slice(2),all=names.includes('--all');
const keys=all?[...flags,...Object.keys(catalog).filter(k=>!flags.includes(k))]:names.length?names:flags;
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling',...(cpu?['--disable-webgl']:[])]});
 try{
 const p=await b.newPage({viewport:{width:1250,height:830},reducedMotion:'reduce'});await routes(p);
 const errors=[];p.on('pageerror',e=>{console.log('ERROR',e.message);errors.push(e.message)});
 p.on('console',m=>{if(/shader error|Feature player|INVALID_OPERATION|Detailed view unavailable|Using software projections/i.test(m.text())){console.log('ERROR',m.text().slice(0,320));errors.push(m.text().slice(0,160))}});
 p.setDefaultTimeout(40000);
 await p.addInitScript(()=>localStorage.setItem('atlas.study.museum-quality','"fine"'));
 await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.linked=text}}}));
 const one=s=>p.locator(s).first(),field=s=>one('[aria-label="'+s+'"]'),button=t=>one('.xl-lab button:text-is("'+t+'")');
 const draw=()=>p.evaluate(async()=>{
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const c=document.querySelector('.fx-screen canvas'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   let h=0;for(let i=0;i<a.length;i+=44)h=h*17+(a[i]+a[i+1]*32+a[i+2]*1024)|0;return h
 });
 const fits=async()=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.mx-page,.fx-panel,.xl-tools,.xl-component,.xl-row')].filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>x.className)),[]);
 let controls=0;
 for(const id of keys){
   console.log('CHECK',id);
   await p.goto('http://localhost/atlas/'+id+'/?study=museum&room=feature&lab=1&at=6.4',{waitUntil:'domcontentloaded',timeout:90000});
   await p.waitForFunction(cpu=>document.querySelector('.fx-grade')?.textContent.includes(cpu?'Software':'Detailed')&&document.querySelector('.xl-stats')?.textContent,cpu);
   const motion=field('Coordinated motion'),slide=field('Assembly travel'),pick=field('Moving assembly');
   const n=await pick.locator('option').count();if(n)controls++;
   if(!cpu&&flags.includes(id))assert.ok(n>1,id+' no assemblies');
   await motion.fill('440');await draw();await fits();
   if(n){
     const name=await pick.inputValue(),before=await field('Feature timeline').inputValue();
     await slide.fill('65');const a=await draw();await slide.fill('715');const d=await draw();
     assert.equal(await field('Feature timeline').inputValue(),before,id+' independent control advanced clock');
     if(flags.includes(id))assert.notEqual(a,d,id+' '+name+' did not move');
     assert.equal(await field('Focus component').inputValue(),'m:'+name);
     if(flags.includes(id)){
       // Daylight and backdrop detail can change slightly between draws.
       // Measure the trail against the restored frame using actual pixels.
       const compare=()=>p.evaluate(()=>{
         const c=document.querySelector('.fx-screen canvas'),pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
         if(!window.base||base.length!==pixels.length){window.base=pixels;return -1}
         let total=0,bold=0;
         for(let i=0;i<pixels.length;i+=4){
           const e=Math.abs(pixels[i]-base[i])+Math.abs(pixels[i+1]-base[i+1])+Math.abs(pixels[i+2]-base[i+2]);
           total+=e;if(e>55)bold++
         }
         return {bold,mean:total/pixels.length}
       });
       await p.evaluate(()=>window.base=null);await compare();
       await button('Ghost poses').click();await draw();const trail=await compare();
       await button('Ghost poses').click();await draw();const restored=await compare();
       assert.ok(trail.bold>=3&&restored.mean<2.5&&restored.bold<trail.bold,id+' trail '+JSON.stringify({trail,restored}))
     }
   }
   if(flags.includes(id)||!all){
     await field('Exploded spacing').fill('44');await field('Section axis').selectOption('1');
     await field('Cutaway depth').fill('46');const a=await draw();await button('Reverse').click();const d=await draw();
     assert.notEqual(a,d,id+' section unchanged');
     await field('Time of day').selectOption('sunset');await field('Light level').fill('109');
     if(process.env.SHOTS&&id==='a-10')await p.screenshot({path:process.env.SHOTS+'/lab10.jpg',quality:83});
     await one('button:text-is("Copy moment")').click();const url=new URL(await p.evaluate(()=>window.linked));
     assert.equal(url.searchParams.get('axis'),'1');assert.equal(url.searchParams.get('spread'),'0.440');
     if(n)assert.ok(url.searchParams.has('jointAt'));
     await button('Reassemble').click();await p.setViewportSize({width:390,height:844});await fits();
     await one('.xl-script summary').click();await p.locator('.xl-script button').last().click();
     assert.ok(+await field('Feature timeline').inputValue()>=500);
     if(id==='a-10'){
       await p.setViewportSize({width:1250,height:830});
       await p.goto('http://localhost'+url.pathname+url.search,{waitUntil:'domcontentloaded'});
       await p.waitForFunction(()=>document.querySelector('.xl-stats')?.textContent);
       if(n)await p.waitForFunction(()=>document.querySelector('[aria-label="Assembly travel"]')?.value==='715');
       assert.equal(await field('Time of day').inputValue(),'sunset');
       assert.equal(await button('Reverse').getAttribute('aria-pressed'),'true');
       await button('Reassemble').click();await button('Hide labels').click();
       const wait=p.waitForEvent('download',{timeout:80000});await button('Save clean 4K').click();
       const data=require('fs').readFileSync(await (await wait).path());assert.equal(data.readUInt32BE(16),3840);assert.equal(data.readUInt32BE(20),2160);
       console.log('PASS camera link and clean PNG',data.length)
     }
     await p.setViewportSize({width:1250,height:830})
   }
   assert.deepEqual(errors,[]);console.log('PASS',id,n)
 }
 console.log('PASS',keys.length,'labs with',controls,'independent assembly panels')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
