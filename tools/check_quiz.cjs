// Isolated local profile. No external requests or changes to visitors’ records.
const {chromium}=require('playwright'),{routes}=require('./inspect.cjs');
const assert=require('node:assert/strict'),catalog=require('../study/catalog.json'),features=require('../study/features.json');
const shots=process.env.SHOTS;
if(shots)require('node:fs').mkdirSync(shots,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-webgl','--disable-background-timer-throttling']});
 try{
   const p=await b.newPage({viewport:{width:1280,height:830},reducedMotion:'reduce'});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(24000);await routes(p);
   const open=()=>p.goto('http://localhost/atlas/a-10/?study=museum&room=quiz',{waitUntil:'domcontentloaded'});
   const control=text=>p.getByRole('button',{name:text,exact:true});
   const read=key=>p.evaluate(k=>JSON.parse(localStorage.getItem('atlas.study.'+k)||'null'),key);
   const fit=async()=>assert.ok(await p.locator('.mx-page').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
   const capture=async key=>{if(shots)await p.screenshot({path:shots+'/quiz-'+key+'.png'})};
   const flags=['a-10','a-02','l-04','x-04','s-05'];
   await open();await p.waitForSelector('.mq-topics');await fit();await capture('menu');
   const checks=await p.evaluate(async c=>{
     const {questions}=await import('/atlas/study/quiz.js?v=21');
     for(const topic of ['flagship','origin','model','history']){
       for(let i=0;i<30;i++){
         const q=questions(topic,c);
         if(q.length!==5||q.some(a=>a.answers.length!==4||new Set(a.answers).size!==4||!a.answers.includes(a.correct)||!c[a.id]))return false
       }
     }
     return true
   },catalog);
   assert.ok(checks,'Question bank');
   for(const topic of ['flagship','origin','model','history']){
     if(topic==='origin')await p.setViewportSize({width:390,height:844});
     await p.locator('[data-topic="'+topic+'"]').click();
     for(let i=0;i<5;i++){
       await control('Angle').waitFor();await fit();
       const options=p.locator('.mq-answers button');assert.equal(await options.count(),4);
       if(!i){
         await control('Side').click();await control('Top').click();
         assert.equal(await control('Top').getAttribute('aria-pressed'),'true');
         assert.ok(await p.locator('.mq-stage canvas').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(n=>n)));
         await capture(topic)
       }
       if(topic==='flagship'){
         const hint=p.locator('.mq-clue p');await hint.waitFor({state:'attached'});
         const label=await hint.textContent();
         const key=flags.find(k=>features[k].title===label);assert.ok(key,label);
         await control(catalog[key].subject||catalog[key].name).click()
       }else await options.first().click();
       assert.equal(await p.locator('.mq-answers button:disabled').count(),4);
       assert.equal(await p.locator('.mq-answers [data-result=correct]').count(),1);
       await control(i===4?'See results':'Next question').click()
     }
     assert.equal(await p.locator('.mq-review button').count(),5);await fit();
     if(topic==='flagship'){
       assert.match(await p.locator('.mq h2').textContent(),/^5 \/ 5/);
       assert.equal((await read('quiz')).best,5);await capture('result')
     }
     await control('Choose topic').click()
   }
   await open();await p.waitForSelector('.mq-topics');assert.equal((await read('quiz')).rounds,4);
   assert.ok(await p.locator('.mq-awards [data-earned=true]').count()>=3);
   await p.locator('.mq').getByRole('button',{name:'Passport',exact:true}).click();await p.locator('.pp-actions').getByRole('button',{name:'Museum quiz',exact:true}).click();
   const visits=await read('passport');
   p.once('dialog',d=>d.dismiss());await control('Reset quiz').click();assert.equal((await read('quiz')).rounds,4);
   p.once('dialog',d=>d.accept());await control('Reset quiz').click();assert.equal((await read('quiz')).rounds,0);
   assert.deepEqual(await read('passport'),visits);
   assert.deepEqual(errors,[]);console.log('PASS museum quiz · all four topics, model views, perfect round, achievements, mobile, persistence and isolated reset')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
