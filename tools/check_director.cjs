// Use an isolated, muted Chrome process and the same local routes as the published viewer.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {routes}=require('./inspect.cjs'),catalog=require('../study/catalog.json');
const flags=['a-10','a-02','l-04','x-04','s-05'],cpu=!!process.env.CPU,shots=process.env.SHOTS;
const picks={'a-10':'Lift fan','a-02':'Elevons','s-05':'Deck aircraft','l-04':'Tilting proprotors','x-04':'Solar array'};
const keys=process.argv.includes('--all')?Object.keys(catalog):process.argv.length>2?process.argv.slice(2):flags;
if(shots)fs.mkdirSync(shots,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling',...(cpu?['--disable-webgl']:[])]});
 async function run(){
   while(keys.length){
     const k=keys.shift(),errors=[],p=await b.newPage({viewport:{width:1366,height:850}});
     try{
       p.setDefaultTimeout(55000);await routes(p);p.on('pageerror',e=>errors.push(e.message));
       p.on('console',m=>{if(/shader error|invalid_operation|unhandled|uncaught/i.test(m.text()))errors.push(m.text().slice(0,130))});
       const one=s=>p.locator(s).first(),click=s=>one(s).click(),field=s=>one('[aria-label="'+s+'"]');
       const mode=k=>field('Director mode').selectOption(k),seek=t=>field('Feature timeline').fill(String(t));
       const shot=async name=>{if(shots){await p.waitForTimeout(280);await p.screenshot({path:shots+'/'+k+'-'+name+'.jpg',quality:91})}};
       const fits=async()=>assert(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#atlas-study,.mx-page,.fx-panel,.dir-panel')].every(e=>e.scrollWidth<=e.clientWidth+2)),'controls overflow');
       const image=async()=>one('.fx-screen canvas').evaluate(async c=>{
         await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
         const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
         let v=0;for(let i=0;i<d.length;i+=388)v=(v*19+d[i])|0;return v
       });
       await p.goto('http://localhost/atlas/'+k+'/?study=museum&room=feature&at=7.2&director=engineering',{waitUntil:'domcontentloaded',timeout:80000});
       await p.waitForFunction(cpu=>document.querySelector('.fx-grade')?.textContent.includes(cpu?'Software':'Detailed'),cpu);
       await p.waitForSelector('.dir-pin:not([hidden])');
       assert.equal(await field('Director mode').inputValue(),'engineering');
       const options=await field('Focus component').locator('option').count();assert.ok(options>=2,'no parts');
       const peel=field('Skin reveal');
       await peel.fill('0');const a=await image();await peel.fill('74');const c=await image();
       assert.notEqual(a,c,'skin reveal unchanged');
       await click('.dir-pin:not([hidden])');assert.notEqual(await field('Focus component').inputValue(),'');
       if(!cpu&&picks[k])await field('Focus component').selectOption('m:'+picks[k]);
       assert.ok(await one('.dir-card p').innerText());
       await fits();await shot('engineering');await click('.dir-focus button');
       assert.equal(await one('.dir-focus button').getAttribute('aria-pressed'),'true');
       await seek(k==='x-04'?90:370);const v=await image();await shot('solo');await seek(681);await image();
       assert.notEqual(v,c,'solo unchanged');await click('.dir-focus button');
       await mode('xray');await seek(540);await image();
       await p.setViewportSize({width:390,height:844});await fits();await shot('xray');
       await mode('free');assert.equal(await field('Camera angle').inputValue(),'manual');
       await mode('cinematic');assert.equal(await field('Camera angle').inputValue(),'director');
       await fits();assert.deepEqual(errors,[]);console.log('PASS',k,options-1,'component choices')
     }catch(err){console.log('FAIL',k,err.message.slice(0,200),errors.slice(0,3));process.exitCode=1}
     finally{await p.close()}
   }
 }
 try{await Promise.all(Array.from({length:Number(process.env.PAR||2)},run))}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
