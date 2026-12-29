// Exercise actual render timing, the no-autoswitch rule and saved settings.
// Set CPU=1 for a pass with WebGL explicitly disabled.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {routes}=require('./inspect.cjs');
const cpu=!!process.env.CPU;
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling',...(cpu?['--disable-webgl']:[])]});
 try{
   const p=await b.newPage({viewport:{width:1280,height:830},reducedMotion:'reduce'}),errors=[];
   p.setDefaultTimeout(50000);await routes(p);p.on('pageerror',e=>errors.push(e.message));
   const one=s=>p.locator(s).first();
   const visit=k=>p.goto('http://localhost/atlas/'+k,{waitUntil:'domcontentloaded',timeout:85000});
   const lobby=async()=>{
     await visit('');await one('[aria-controls="atlas-preferences"]').click();
     assert.ok(await one('.lobby-bench').isVisible());
     assert.ok(await one('#atlas-preferences').evaluate(a=>a.scrollWidth<=a.clientWidth+1))
   };
   const wait=()=>p.waitForSelector('.v8-check[data-suggest] summary');
   const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('atlas.study.graphics-check-v8')));
   const preference=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('atlas.study.museum-quality')));
   const fits=()=>one('.v8-check').evaluate(a=>a.scrollWidth<=a.clientWidth+1);
   await lobby();
   await one('#atlas-preferences select').selectOption('ultra');
   assert.equal(await preference(),'ultra');
   await visit('a-10/?study=museum&room=view');
   await wait();
   let r=await saved();
   assert.equal(r.setting,'ultra');assert.equal(r.web,!cpu);assert.equal(await preference(),'ultra');
   assert.ok(r.ms>=0&&r.fps>0&&r.n>=5&&r.n<=16);
   if(cpu)assert.equal(r.suggest,'light');
   await one('.v8-check summary').click();
   assert.ok(await fits());assert.match(await one('.v8-check p').innerText(),/fps/);
   const prior=r.stamp;
   await one('.v8-check button:text-is("Retest")').click();
   await p.waitForFunction(t=>JSON.parse(localStorage.getItem('atlas.study.graphics-check-v8')).stamp>t,prior);
   r=await saved();
   const contrast=r.suggest==='light'?'auto':'light';
   await one('.mx-quality').selectOption(contrast);
   assert.equal(await preference(),contrast);
   await one('.v8-check button').click();
   assert.equal(await preference(),r.suggest);
   assert.equal(await one('.mx-quality').inputValue(),r.suggest);
   await lobby();
   assert.match(await one('.lobby-bench span').innerText(),/suggested/);
   assert.equal(await one('#atlas-preferences select').inputValue(),r.suggest);
   await p.setViewportSize({width:320,height:730});await lobby();
   await one('.lobby-bench a').click();await wait();
   r=await saved();assert.equal(r.screen,'mobile');
   assert.ok(await fits());assert.ok(await one('.v8-check').evaluate(d=>d.open));
   assert.equal(await one('[aria-label="Graphics quality"]').inputValue(),r.setting);
   assert.equal(await one('[aria-label="Feature timeline"]').inputValue(),'450');
   assert.deepEqual(errors,[]);
   console.log('PASS',cpu?'software':'WebGL','measured graphics, retest, optional apply, persistence, 320px layout and paused film')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
