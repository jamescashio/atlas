// Exercise actual Evidence panels, including unsupported pages and deep links.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {routes}=require('./inspect.cjs'),catalog=require('../study/catalog.json');
const args=process.argv.slice(2),flags=['a-10','a-02','l-04','x-04','s-05'];
const ids=args.includes('--all')?[...flags,...Object.keys(catalog).filter(k=>!flags.includes(k))]:args.length?args:flags;
const compared=Object.values(catalog).filter(s=>s.referenceOverlap).length;

// A wipe at either endpoint must equal the corresponding isolated layer.
// The nine detail tiles must partition the *original* masks, excluding
// decorative padding and the context added to each cropped view.
function exercise(box){
 const q=s=>box.querySelector(s),all=s=>Array.from(box.querySelectorAll(s));
 const press=text=>all('button').find(b=>b.textContent===text).click();
 const legend=q('.ev-legend').textContent;
 const pixels=()=>{
   const c=q('canvas'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   const counts=[0,0,0];let hash=0;
   for(let i=0;i<a.length;i+=4){
     hash=(hash*31+a[i]+256*a[i+2])|0;
     if(a[i+3])counts[a[i]===255?0:a[i]===73?1:2]++
   }
   return {hash,counts}
 };
 const original=pixels();
 press('Drawing');const drawing=pixels().hash;
 press('Model');const model=pixels().hash;
 press('Split');
 const control=q('.ev-scrub input'),width=control.getBoundingClientRect().width;
 function slide(v){control.value=v;control.dispatchEvent(new Event('input'));return pixels().hash}
 if(width<100||slide(0)!==drawing||slide(100)!==model)throw Error('Wipe endpoints or input width '+width);
 slide(50);
 press('Differences');const masked=pixels();
 if(original.counts[2]&&original.hash===masked.hash)throw Error('Difference mode changed nothing');
 if(!q('.ev-actions button').hidden){
   press('Inspect region');
   const totals=[0,0,0];
   if(all('.ev-detail button').length!==9)throw Error('Missing region');
   for(const b of all('.ev-detail button:enabled')){
     b.click();
     if(b.ariaPressed!=='true')throw Error('Region selection missing');
     const counts=q('.ev-detail output').textContent.match(/\d+/g).map(Number);
     for(let n=0;n<3;n++)totals[n]+=counts[n]
   }
   if(totals.join()!==original.counts.join())throw Error('Areas differ '+totals+' / '+original.counts);
   press('Whole outline')
 }
 press('Overlay');
 if(pixels().hash!==original.hash||q('.ev-legend').textContent!==legend)throw Error('Mask or score changed');
 if(all('.ev-actions button').some(b=>b.textContent==='Side view')){
   press('Side view');if(!q('.ev-analysis').textContent.includes('Side view'))throw Error('No side view');
   press('Plan view');if(pixels().hash!==original.hash)throw Error('Plan not restored')
 }
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-webgl','--disable-background-timer-throttling']});
 try{
   const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),errors=[];
   await routes(p);p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.comparison=text}}}));
   let checked=0,measured=0;
   for(const id of ids){
     await p.goto('http://localhost/atlas/'+id+'/?study=museum&room=sources&review=1',{waitUntil:'domcontentloaded',timeout:65000});
     await p.waitForSelector('.mx-overlap[open] .mx-audit select');
     if(!checked){
       const scores=await p.evaluate(async()=>{
         const {assessOutline,rankOutlines}=await import('/atlas/study/reference.js?v=18');
         const test={referenceOverlap:.935},data={c:{},b:test,a:{referenceOverlap:.8}};
         return [assessOutline(test,.9).status,assessOutline(test,.905).status,
           assessOutline(test,null).status,assessOutline({},0).status,
           rankOutlines(data).map(r=>r.id),rankOutlines(data,{a:.98,b:.91}).map(r=>r.id)]
       });
       assert.deepEqual(scores,['regression','compared','missing','unavailable',['a','b','c'],['b','a','c']])
     }
     const box=p.locator('.mx-overlap'),select=box.locator('select');
     assert.equal(await select.inputValue(),id);
     assert.equal(await select.locator('option').count(),Object.keys(catalog).length);
     const supported=!!catalog[id].referenceOverlap;
     assert.equal(await box.locator('canvas').count(),+supported,id);
     const text=await box.locator('p:not(.mx-photo-guide)').innerText();
     if(['a-14','a-16','l-11','c-04','l-06','e-03','c-08'].includes(id)){
       const photo=box.locator('.mx-photo-guide a');
       assert.match(await photo.getAttribute('href'),/^https:\/\//,id+' photograph');
       assert.ok((await photo.getAttribute('rel')).includes('noopener'))
     }
     if(supported){
       const score=parseFloat(text)/100;
       assert.ok(score>=catalog[id].referenceOverlap-.031,id+' discrepancy '+text);
       assert.match(await box.innerText(),/Model only.*%/);
       assert.match(await box.innerText(),/Drawing only.*%/);
       await box.evaluate(exercise);
       if(id==='a-10'){
         const split=box.locator('.ev-scrub input');
         await box.getByRole('button',{name:'Split',exact:true}).click();
         const c=box.locator('canvas');await c.scrollIntoViewIfNeeded();
         const {x,y,width,height}=await c.boundingBox();
         await p.mouse.move(x+width*.2,y+height*.5);await p.mouse.down();
         await p.mouse.move(x+width*.72,y+height*.5);await p.mouse.up();
         const value=Number(await split.inputValue());assert.ok(Math.abs(value-72)<2);
         await split.focus();await p.keyboard.press('ArrowLeft');assert.equal(Number(await split.inputValue()),value-1)
       }
       measured++
     }else assert.match(text,/no registered/);
     if(['a-14','a-16','c-04','l-11','x-03','l-05','e-02'].includes(id)){
       const bars=box.locator('.ev-bars em'),values=await bars.allTextContents();
       assert.equal(values.length,2);
       await box.locator('.mx-dimension button').click();
       const after=await bars.allTextContents();
       for(const [i,v] of values.entries()){
         const factor=v.endsWith(' ft')?.3048:1/.3048;
         assert.ok(Math.abs(parseFloat(v)*factor-parseFloat(after[i]))<.025)
       }
     }
     assert.ok(await box.evaluate(b=>b.scrollWidth<=b.clientWidth+1&&b.closest('.mx-page').scrollWidth<=b.closest('.mx-page').clientWidth+1),id+' overflow');
     const other=id==='a-10'?'l-04':'a-10';
     await select.selectOption(other);
     assert.equal(await box.locator('.mx-audit a').getAttribute('href'),'/atlas/'+other+'/?study=museum&room=sources&review=1');
     if(id==='a-14'||id==='a-10'||id==='l-05'){
       if(id==='a-14'||id==='l-05'){
         await box.getByRole('button',{name:'Side view',exact:true}).click();
         await box.getByRole('button',{name:'Split',exact:true}).click()
       }
       await box.locator('.ev-scrub input').fill('39');
       await box.getByRole('button',{name:'Inspect region',exact:true}).click();
       const region=await box.locator('.ev-detail button[aria-pressed=true]').getAttribute('aria-label');
       await box.getByRole('button',{name:'Copy comparison',exact:true}).click();
       const url=await p.evaluate(()=>window.comparison);
       assert.ok(url.startsWith('http://localhost/atlas/'+id+'/'));
       await p.goto(url,{waitUntil:'domcontentloaded',timeout:65000});
       await p.waitForSelector('.mx-overlap[open] .ev-detail button');
       assert.equal(await box.locator('.ev-detail button[aria-pressed=true]').getAttribute('aria-label'),region);
       assert.equal(await box.locator('.ev-scrub input').inputValue(),'39');
       if(id==='a-14'||id==='l-05'){
         assert.match(await box.locator('.ev-analysis').first().innerText(),/Side view/);
         assert.match(await box.locator('p').first().innerText(),id==='l-05'?/stowed carrier/:/landing gear/)
       }
     }
     checked++;
     if(checked<=5||!(checked%20))console.log('PASS',checked,id,text.slice(0,45))
   }
   if(ids.length===Object.keys(catalog).length)assert.equal(measured,compared);
   assert.deepEqual(errors,[]);
   console.log('PASS',checked,'sheets,',measured,'live comparisons,',checked-measured,'without a baseline')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
