// Isolated browser context with local routes. Do not touch visitor data.
const {chromium}=require('playwright'),{routes}=require('./inspect.cjs');
const assert=require('node:assert/strict'),catalog=require('../study/catalog.json');
const out=process.env.SHOTS;
if(out)require('node:fs').mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 try{
   const p=await b.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(72000);await routes(p);
   const url='http://localhost/atlas/a-10/?study=museum&room=passport';
   const enter=async()=>{await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForSelector('.pp-stamps button')};
   const read=k=>p.evaluate(k=>JSON.parse(localStorage.getItem('atlas.study.'+k)||'null'),k);
   const control=name=>p.getByRole('button',{name,exact:true});
   const fits=async()=>assert.ok(await p.locator('.mx-page').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
   const shot=async name=>{if(out)await p.screenshot({path:out+'/passport-'+name+'.jpg',quality:88})};
   await enter();await fits();
   assert.equal(await p.locator('.pp-stamps button').count(),9);
   assert.equal(await p.locator('.pp-list article').count(),Object.keys(catalog).length);
   assert.equal(await p.locator('.pp-list article[data-visited=true]').count(),0);
   await p.locator('.pp-list [data-id=a-10] button').first().click();
   await p.waitForSelector('.mx-inspect');
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('atlas.study.passport')||'{}')['a-10']?.[2]===1);
   await p.evaluate(()=>{
     localStorage.setItem('atlas.study.seen.a-10','true');
     localStorage.setItem('atlas.study.routes',JSON.stringify({stealth:4,custom:7,fleet:1}));
   });
   await enter();await shot('desktop');await fits();
   assert.match(await p.locator('.pp-routes summary').textContent(),/1 of 4 complete/);
   await p.locator('.pp-tools select').selectOption('film');
   assert.equal(await p.locator('.pp-list article').count(),1);
   await p.locator('.pp-tools select').selectOption('new');
   assert.equal(await p.locator('.pp-list article').count(),Object.keys(catalog).length-1);
   await p.locator('.pp-stamps button[data-wing=sh]').click();
   await p.locator('.pp-tools input').fill('s-05');
   assert.equal(await p.locator('.pp-list article').count(),1);
   await p.locator('.pp-list article button').first().click();
   await p.waitForURL('**/s-05/?study=museum&room=view');
   await p.waitForSelector('.mx-inspect');await enter();
   await p.setViewportSize({width:390,height:844});await fits();await shot('mobile');
   assert.equal(await p.locator('.pp-list article[data-visited=true]').count(),2);
   p.once('dialog',d=>d.dismiss());await control('Reset visits').click();
   assert.equal(Object.keys(await read('passport')).length,2);
   p.once('dialog',d=>d.accept());await control('Reset visits').click();
   assert.deepEqual(await read('passport'),{});assert.equal(await read('seen.a-10'),true);
   assert.deepEqual(await read('routes'),{stealth:4,custom:7,fleet:1});assert.deepEqual(errors,[]);
   console.log('PASS passport · persisted visits, wing filters, films, tours, mobile, cancel and reset')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
