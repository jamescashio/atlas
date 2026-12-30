// Exercise actual Evidence panels, including unsupported pages and deep links.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {routes}=require('./inspect.cjs'),catalog=require('../study/catalog.json');
const args=process.argv.slice(2),flags=['a-10','a-02','l-04','x-04','s-05'];
const ids=args.includes('--all')?[...flags,...Object.keys(catalog).filter(k=>!flags.includes(k))]:args.length?args:flags;
const compared=Object.values(catalog).filter(s=>s.referenceOverlap).length;

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-webgl','--disable-background-timer-throttling']});
 try{
   const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),errors=[];
   await routes(p);p.on('pageerror',e=>errors.push(e.message));
   let checked=0,measured=0;
   for(const id of ids){
     await p.goto('http://localhost/atlas/'+id+'/?study=museum&room=sources&review=1',{waitUntil:'domcontentloaded',timeout:65000});
     await p.waitForSelector('.mx-overlap[open] .mx-audit select');
     if(!checked){
       const scores=await p.evaluate(async()=>{
         const {assessOutline,rankOutlines}=await import('/atlas/study/reference.js?v=15');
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
       measured++
     }else assert.match(text,/no registered/);
     assert.ok(await box.evaluate(b=>b.scrollWidth<=b.clientWidth+1&&b.closest('.mx-page').scrollWidth<=b.closest('.mx-page').clientWidth+1),id+' overflow');
     const other=id==='a-10'?'l-04':'a-10';
     await select.selectOption(other);
     assert.equal(await box.locator('.mx-audit a').getAttribute('href'),'/atlas/'+other+'/?study=museum&room=sources&review=1');
     checked++;
     if(checked<=5||!(checked%20))console.log('PASS',checked,id,text.slice(0,45))
   }
   if(ids.length===Object.keys(catalog).length)assert.equal(measured,compared);
   assert.deepEqual(errors,[]);
   console.log('PASS',checked,'sheets,',measured,'live comparisons,',checked-measured,'without a baseline')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
