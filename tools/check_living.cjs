// Run the five flagship viewers first. --all also mounts every film in
// software mode so missing WebGL never hides a diagram, film or comparison.
const {chromium}=require('playwright'),{routes}=require('./inspect.cjs');
const assert=require('node:assert/strict'),catalog=require('../study/catalog.json');
const flags=['a-10','a-02','l-04','x-04','s-05'];
const all=process.argv.includes('--all'),only=process.argv.slice(2).filter(k=>catalog[k]);
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling',...(all?['--disable-webgl']:[])]});
 try{
   const p=await b.newPage({viewport:{width:1296,height:860},reducedMotion:'reduce'});await routes(p);
   const errors=[];
   p.setDefaultTimeout(70000);
   p.on('pageerror',e=>{console.warn(e.message);errors.push(e.message)});
   p.on('console',m=>{if(/Feature player|shader error|INVALID_OPERATION/i.test(m.text())){console.warn(m.text().slice(0,240));errors.push(m.text())}});
   await p.addInitScript(()=>{window.voices=[];Object.defineProperty(speechSynthesis,'speak',{value:u=>voices.push(u)})});
   const by=t=>p.getByRole('button',{name:t,exact:true}).first();
   const field=t=>p.locator('[aria-label="'+t+'"]').first();
   const url='http://localhost/atlas/';
   if(all){
     await p.goto(url+'?calm',{waitUntil:'domcontentloaded'});
     const data=await p.evaluate(async catalog=>{
       const {film}=await import('/atlas/study/feature.js?v=20');
       const view=document.createElement('dialog');view.id='atlas-study';
       const host=document.createElement('section');host.style.width='510px';host.style.height='335px';view.append(host);document.body.append(view);view.showModal();
       const wait=()=>new Promise(r=>requestAnimationFrame(r));
       const completed=[];
       for(const id of Object.keys(catalog)){
         const ctx={id,session:{query:new URLSearchParams('intro=1&lab=1&at=7&field=wind')},read:(k,v)=>v,save(){}};
         const leave=film(ctx,host,catalog,()=>{},()=>{}),q=s=>host.querySelector(s);
         for(let i=0;i<200&&q('.fx-go').disabled;i++)await wait();
         if(q('.fx-go').disabled||!q('.v7-transport output').textContent.includes('24'))throw Error('Opening failed '+id);
         const c=q('.fx-screen canvas');c.style.width='410px';c.style.height='230px';const hashes=new Set();
         const opt=q('[aria-label="Engineering visualization"]');
         for(const v of ['wind','thermal','forces']){
           opt.value=v;opt.onchange();await wait();await wait();
           const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
           let hash=0;for(let i=0;i<a.length;i+=64)hash=31*hash+a[i]|0;hashes.add(hash)
         }
         if(hashes.size!==3)throw Error('No visible study change '+id);
         const save=Array.from(host.querySelectorAll('button')).find(n=>n.textContent==='Save before view');
         save.click();await wait();if(q('.xi-divider').hidden)throw Error('No wipe '+id);
         save.click();leave();host.replaceChildren();completed.push(id)
       }
       return completed
     },catalog);
     assert.equal(data.length,114);assert.deepEqual(errors,[]);console.log('PASS',data.length,'software openings, field comparisons and wipe');return
   }
   for(const k of only.length?only:flags){
     console.log('TEST',k);
     await p.goto(url+k+'/?study=museum&room=engineer&intro=1&at=7',{waitUntil:'domcontentloaded'});
     await p.waitForFunction(()=>document.querySelector('.fx-grade')?.textContent.includes('Detailed')&&document.querySelector('.xl-stats')?.textContent);
     assert.equal(await p.locator('.v7-nav .as-head nav button').count(),4);
     const canvas=p.locator('.fx-screen canvas').first();
     const snap=()=>canvas.evaluate(async c=>{
       await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
       const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let hash=0;
       for(let i=0;i<a.length;i+=68)hash=31*hash+a[i]|0;
       return hash
     });
     const diagram=field('Engineering visualization'),frames=new Set();
     for(const option of ['wind','thermal','forces']){await diagram.selectOption(option);frames.add(await snap())}
     assert.equal(frames.size,3);await diagram.selectOption('');
     if(await by('Track assembly').isVisible()){
       await by('Track assembly').click();await field('Assembly travel').fill('115');const before=await snap();
       await field('Assembly travel').fill('867');assert.notEqual(await snap(),before);
       await by('Track assembly').click()
     }
     await by('Save before view').click();await field('Coordinated motion').fill('913');
     const split=field('Before and after divider');
     await split.fill('17');const first=await snap();await split.fill('82');assert.notEqual(await snap(),first);
     assert.equal(await field('Compare configurations').inputValue(),'82');
     await by('Clear comparison').click();
     if(k==='a-10'){
       await by('Cinema').click();await p.waitForSelector('#atlas-study.xi-cinema');
       await field('Cinema timeline').fill('556');assert.equal(await field('Feature timeline').inputValue(),'556');
       await p.waitForSelector('#atlas-study.xi-idle',{timeout:9000});await p.keyboard.press('Escape');
       await p.waitForSelector('#atlas-study:not(.xi-cinema)');
       await by('Narrated ½×').click();assert.equal(await field('Playback speed').inputValue(),'.5');
       assert.ok(await p.evaluate(()=>voices.length));await by('Pause').click();
       await p.setViewportSize({width:390,height:844});await snap();
       assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.mx-page,.xl-lab,.xl-tools,.fx-panel,.v7-nav .as-head')].every(n=>n.scrollWidth<=n.clientWidth+2)));
       await p.setViewportSize({width:1296,height:860});
     }
     assert.deepEqual(errors,[]);console.log('PASS',k,'diagrams, moving component and wipe')
   }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
