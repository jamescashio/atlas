// Run from the repository root. SHOTS optionally points outside the site.
const {chromium}=require('playwright'),{routes}=require('./inspect.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 for(const gpu of process.argv.includes('--software')?[false]:process.argv.includes('--webgl')?[true]:[true,false]){
   const browser=await chromium.launch({channel:'chrome',args:['--mute-audio',...(gpu?[]:['--disable-webgl'])]});
   try{
     const page=await browser.newPage({viewport:{width:1366,height:820},hasTouch:true,reducedMotion:'reduce'});
     const errors=[];
     page.on('pageerror',e=>errors.push(e.message));
     page.on('console',e=>{
       if(!gpu&&/A WebGL context could not be created|Error creating WebGL context/.test(e.text()))return;
       if(e.type()==='error'&&/THREE|GLSL/i.test(e.text()))errors.push(e.text().slice(0,320))
     });
     await routes(page);
     await page.goto('http://localhost/atlas/a-10/?calm',{waitUntil:'domcontentloaded'});
     await page.addStyleTag({url:'/atlas/study/hangar.css?v=20'});
     const open=async id=>page.evaluate(async id=>(await import('/atlas/study/hangar.js?v=21')).enter({id}),id);
     const dialog=page.locator('#pg-hangar'),bays=dialog.locator('.hg-bays button');
     async function ready(){
       await page.waitForFunction(()=>document.querySelector('#pg-hangar[aria-busy=false]'),null,{timeout:16000});
       await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
       assert.equal(await bays.count(),5);
       assert.equal(await dialog.locator('.hg-bays button[aria-pressed=true]').count(),1);
       assert.equal(await dialog.evaluate(d=>d.scrollWidth<=innerWidth+1&&d.scrollHeight<=innerHeight+1),true);
       assert.deepEqual(errors,[])
     }
     async function shot(k){
       if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'hangar-'+k+'.jpg'),quality:90})
     }
     const person=dialog.locator('.hg-person');
     async function refined(id){
       await page.waitForFunction(id=>{
         const d=document.querySelector('#pg-hangar .hg-level');
         return d&&!d.hidden&&d.dataset.level==='detail'&&d.dataset.id===id&&/triangles/.test(d.title)
       },id,{timeout:20000});
       await ready();
       console.log('Refined',id,await dialog.locator('.hg-level').getAttribute('title'))
     }
     async function human(k){
       const before=await checksum();
       await person.click();await ready();
       assert.equal(await person.getAttribute('aria-pressed'),'true');
       assert.match(await person.innerText(),/ft|m/);
       assert.notEqual(before,await checksum());
       await shot(k);
       await person.click();await ready();
       assert.equal(await person.getAttribute('aria-pressed'),'false')
     }
     await open('a-10');await ready();
     const mode=k=>dialog.locator('[data-mode='+k+']');
     const stage=dialog.locator('.hg-stage>canvas:visible');
     const checksum=async()=>{const b=await stage.screenshot();assert(b.length>2500);return b.length};
     assert.equal(await dialog.locator('label select option').count(),114);
     assert.equal(await dialog.locator('h2').innerText(),'F-35B Lightning II');
     assert.equal(await mode('walk').isVisible(),gpu);
     if(gpu)await refined('a-10');
     const first=await checksum();await shot(gpu?'initial':'software');
     await human(gpu?'person':'person-software');
     if(gpu){
       await stage.focus();await page.keyboard.press('ArrowRight');assert.notEqual(first,await checksum());
       await mode('walk').click();await ready();await shot('walk');
       const pos=await checksum();await page.keyboard.down('w');await page.waitForTimeout(280);await page.keyboard.up('w');assert.notEqual(pos,await checksum());
       await mode('orbit').click();
       for(const [i,id,key] of [[1,'a-02','b21'],[2,'l-04','mv75'],[3,'x-04','x37'],[4,'s-05','ford']]){
         await bays.nth(i).click();await refined(id);await shot(key)
       }
       await human('person-ford')
     }
     await mode('plan').click();await ready();await shot('scale');
     await dialog.locator('.hg-units').click();
     assert.match(await dialog.locator('.hg-detail span').innerText(),/ m /);
     await dialog.locator('header select').selectOption('Flight line');await ready();
     await dialog.locator('label select').selectOption('c-08');await ready();
     assert.match(await dialog.locator('small').innerText(),/C-08/i);
     await page.setViewportSize({width:390,height:844});await ready();await shot('mobile-scale');
     await dialog.locator('header select').selectOption('Flagships');await ready();
     if(gpu){
       await mode('orbit').click();await refined('a-10');await shot('mobile');
       await human('person-mobile');
       await mode('walk').tap();await ready();await shot('mobile-walk');
       const old=await checksum();await dialog.locator('.hg-pad [data-key=w]').tap();await ready();assert.notEqual(old,await checksum())
     }
     for(const [width,height] of [[1024,768],[360,800],[844,390],[320,568]]){
       await page.setViewportSize({width,height});await ready();
       if(gpu&&width===844)await shot('landscape')
     }
     await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
     if(gpu){
       const hit=page.waitForResponse(r=>r.url().includes('/scenes/a-10.scene')&&r.status()===404);
       await page.route('**/scenes/a-10.scene*',route=>route.fulfill({status:404,body:''}),{times:1});
       await open('a-10');await hit;await ready();
       assert.equal(await dialog.locator('.hg-level').getAttribute('data-level'),'compact');
       await checksum();
       await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
       await page.evaluate(async url=>(await import(url)).enter({id:'a-10',read:(key,fallback)=>key==='museum-quality'?'light':fallback}),'/atlas/study/hangar.js?v=21');
       await ready();await page.waitForTimeout(350);
       assert.equal(await dialog.locator('.hg-level').getAttribute('data-level'),'compact');
       await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'})
     }
     await open('p-17');await ready();assert.equal(await dialog.locator('label select').inputValue(),'p-17');
     if(gpu&&process.argv.includes('--all')){
       const tested=await page.evaluate(async()=>{
         const d=document.querySelector('#pg-hangar'),change=d.querySelector('label select'),level=d.querySelector('.hg-level');
         const tested=new Set(['a-10','a-02','l-04','x-04','s-05']);
         for(const opt of Array.from(change.options)){
           if(tested.has(opt.value))continue;
           change.value=opt.value;change.dispatchEvent(new Event('change'));
           const end=performance.now()+20000;
           while(level.dataset.level!=='detail'||level.dataset.id!==opt.value){
             if(performance.now()>=end)throw Error('Missing detail '+opt.value+' / '+level.textContent);
             await new Promise(r=>requestAnimationFrame(r))
           }
           await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
           if(!/triangles/.test(level.title)||/NaN|Infinity/.test(d.querySelector('.hg-detail').textContent))throw Error('Invalid geometry '+opt.value);
           tested.add(opt.value)
         }
         return tested.size
       });
       assert.equal(tested,114);console.log('Rendered',tested,'detailed models')
     }
     if(!gpu&&process.argv.includes('--all')){
       const tested=await page.evaluate(async()=>{
         const d=document.querySelector('#pg-hangar'),change=d.querySelector('label select'),options=Array.from(change.options);
         const tested=new Set(Array.from(d.querySelectorAll('.hg-bays span')).map(s=>s.textContent.slice(-4).toLowerCase()));
         for(const opt of options){
           if(tested.has(opt.value))continue;
           change.value=opt.value;change.dispatchEvent(new Event('change'));
           const end=performance.now()+12000;
           while(d.getAttribute('aria-busy')==='true'&&performance.now()<end)await new Promise(r=>requestAnimationFrame(r));
           if(!d.querySelector('p').hidden||!d.querySelector('small').textContent.includes(opt.value.toUpperCase())||
              /NaN|Infinity/.test(d.querySelector('.hg-detail').textContent))throw Error('Bad hangar model '+opt.value);
           tested.add(opt.value)
         }
         return tested.size
       });
       assert.equal(tested,114);console.log('Loaded',tested,'distinct hangar models')
     }
     await dialog.locator('.hg-exit').click();await dialog.waitFor({state:'detached'});
     assert.deepEqual(errors,[]);
     console.log(gpu?'WebGL':'Software','hangar checks passed')
   }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1})
