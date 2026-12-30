// Local-only guide answers, chapter links and bibliography separation.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{routes}=require('./inspect.cjs');
const catalog=require('../study/catalog.json'),features=require('../study/features.json');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-webgl','--disable-background-timer-throttling']});
 try{
   const p=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
   await routes(p);p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(45000);
   const ids=process.argv.includes('--all')?Object.keys(catalog):['a-10','a-02','l-04','x-04','s-05','s-13','e-03','p-17','a-14',...Object.keys(catalog).filter(k=>catalog[k].referenceSource==='profile')];
   for(const k of ids){
     await p.goto('http://localhost/atlas/'+k+'/?study=museum&room=curator',{waitUntil:'domcontentloaded'});
     const input=p.locator('.fx-query input'),answer=p.locator('.fx-answer');
     await p.waitForSelector('.fx-response');
     if(k==='a-10'){await input.fill('How does the lift fan work?');await input.press('Enter');await p.waitForSelector('.fx-response')}
     const text=await answer.innerText();
     assert.ok(text.includes(features[k].lines[0]),k);
     for(const [topic,match] of [['Dimensions','Model bounds'],['Accuracy','Drawing review'],['History','Milestone'],['Sources','Sheet bibliography']]){
       await p.locator('.fx-research article > .ix-guides').getByText(topic,{exact:true}).click();
       await p.waitForFunction(s=>document.querySelector('.fx-response')?.textContent.includes(s),match);
       if(topic==='Accuracy'){
         const result=await answer.innerText(),item=catalog[k];
         if(item.referenceSource==='cad')assert.match(result,/same CAD geometry/);
         if(item.referenceSource==='profile')assert.match(result,/same profile/);
         if(item.referenceOverlap&&item.referenceOverlap<.90)assert.match(result,/below the 90%/);
         if(!item.referenceOverlap)assert.match(result,/No suitable outline/);
       }
       assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.fx-research,.mx-page,.fx-answer')].every(e=>e.scrollWidth<=e.clientWidth+2)),k+' layout '+topic)
     }
     console.log('PASS',k)
   }
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
