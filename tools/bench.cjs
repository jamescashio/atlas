/* node tools/bench.cjs [baseline-checkout]
   Compare cold pages in alternating order. Measure animation frame intervals
   and draw attempts on the covered live scene, not GPU time or network latency. */
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const {routes}=require('./inspect.cjs');
async function sample(){
 const frame=()=>new Promise(requestAnimationFrame),r=W104.view.renderer;
 const orig=r.render;let draws=0;
 r.render=function(...args){if([W104.scenes].flat().includes(args[0]))draws++;return orig.apply(this,args)};
 const measure=async()=>{
   let t=performance.now(),ts=t;draws=0;const dt=[];
   while(performance.now()-ts<1600){await frame();const now=performance.now();dt.push(now-t);t=now}
   dt.sort((a,b)=>a-b);
   return {draws,ms:Math.round(t-ts),median:+dt[Math.floor(dt.length/2)].toFixed(2),p95:+dt[Math.floor(.95*dt.length)].toFixed(2)};
 };
 try{
   const live=await measure();document.querySelector('.as-trigger').click();
   let n=0;while(!document.querySelector('#atlas-study .as-caption span')&&n++<400)await frame();
   if(n>=400)throw Error('Study did not become ready');
   for(let i=0;i<15;i++)await frame();
   return {live,study:await measure()};
 }finally{r.render=orig}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 const versions=[['current',path.resolve(__dirname,'..')]];
 if(process.argv[2])versions.unshift(['baseline',path.resolve(process.argv[2])]);
 try{
   for(const k of ['p-17','a-01','x-04'])for(const [version,dir] of versions){
     const page=await b.newPage({viewport:{width:1440,height:900}});
     let warnings=0;const errors=[];
     page.on('console',e=>{if(/GL_INVALID|Shader Error/.test(e.text()))warnings++});
     page.on('pageerror',e=>errors.push(e.message));
     try{
       await routes(page,dir);
       await page.goto('http://localhost/atlas/'+k+'/?calm',{waitUntil:'domcontentloaded'});
       await page.waitForFunction(()=>window.W104?.view&&!window.W103?.held&&window.W71?.chapters);
       await page.waitForTimeout(900);
       const result=await page.evaluate(sample);
       console.log(JSON.stringify({k,version,...result,warnings,errors}));
       if(version==='current'){
         assert.ok(result.live.draws>0);assert.equal(result.study.draws,0);assert.deepEqual(errors,[]);
       }
     }finally{await page.close()}
   }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
