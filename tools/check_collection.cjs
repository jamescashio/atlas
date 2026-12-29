/* Render all new exhibits. Usage: node tools/check_collection.cjs [a-01 ...] */
const {chromium}=require('playwright'),fs=require('node:fs'),{routes}=require('./inspect.cjs'),assert=require('node:assert/strict');
const catalog=require('../study/catalog.json'),keys=process.argv.slice(2);if(!keys.length)keys.push(...Object.keys(catalog));
const out=process.env.SHOTS;if(out)fs.mkdirSync(out,{recursive:true});
const software=!!process.env.CPU;
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling',...(software?['--disable-webgl']:[])]});
try{
async function run(){
 while(keys.length){
   const k=keys.shift(),p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'}),errs=[];
   try{
     await routes(p);p.setDefaultTimeout(55000);
     p.on('pageerror',e=>errs.push(e.message.slice(0,130)));p.on('console',m=>{if((m.type()==='error'||m.type()==='warning'&&/Museum|Detailed view|Using software/.test(m.text()))&&!/Failed to load resource|net::ERR_|deprecated|GPU stall|favicon|THREE.Clock|width or height|automati.*WebGL|automatic fallback|perf warning|iframe|WebGL.*unavailable/i.test(m.text()))errs.push(m.text().slice(0,175))});
     await p.goto('http://localhost/atlas/'+k+'/?study=museum',{waitUntil:'domcontentloaded',timeout:90000});
     const $=s=>p.locator('#atlas-study '+s).first();
     const click=async s=>{
       const control=$(s);
       if(s.startsWith('[data-room=')&&!await control.isVisible())await $('.v7-all').click();
       await control.click()
     },shot=async name=>{if(out)await p.screenshot({path:out+'/'+k+'-'+name+'.jpg',quality:88})};
     const fits=async()=>{assert.equal(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#atlas-study,.mx,.mx-page,.mx-inspect')].every(x=>x.scrollWidth<=x.clientWidth+2)),true,'overflow')};
     await p.waitForFunction(({software,k})=>{const text=document.querySelector('.mx-cap small')?.textContent;return text&&text.includes('triangles')&&(software?text.includes('Software'):text.includes('Detailed'))},{software,k},{timeout:40000});
     await p.waitForTimeout(350);const info=await $('.mx-cap small').innerText();await fits();await shot('model');
     const hash=async()=>$('.mx-art canvas').evaluate(c=>{let h=0;const ctx=c.getContext('2d'),d=ctx.getImageData(0,0,c.width,c.height).data;for(let i=0;i<d.length;i+=796)h=(Math.imul(h,31)+d[i])|0;return h});
     // Wait for an actual redraw even when CPU rendering competes with other tabs.
     const painted=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
     await painted();const a=await hash();await click('[data-mode=explode]');await painted();const f=await hash();await shot('explode');assert.notEqual(a,f,'no visible separation');
     const layers=await p.locator('.mx-layers option').count()-1;
     await click('[data-mode=xray]');await painted();const xray=await hash();assert.notEqual(xray,a,'no transparency');assert.notEqual(xray,f,'exploded view did not clear');await shot('xray');
     await $('.mx-layers').selectOption({index:1});await click('[data-v=zoom]');await click('[data-mode=eye]');await p.waitForTimeout(130);
     await click('[data-mode=blue]');await painted();await shot('plan');
     await p.setViewportSize({width:390,height:844});await fits();await shot('phone');
     await click('[data-room=sources]');await $('.mx-kv').waitFor();await fits();
     const sources=await p.locator('.mx-kv').count();assert.ok(sources>0,'missing source rows');
     if(catalog[k].referenceOverlap){
       await click('.mx-overlap summary');await $('.mx-overlap canvas').waitFor({state:'attached',timeout:9000});
       await fits();assert.ok(Math.abs(parseFloat(await $('.mx-overlap p').innerText())/100-catalog[k].referenceOverlap)<.03,'plan comparison')
     }
     await click('[data-room=map]');await $('.mx-entry').waitFor();await fits();assert.ok(await p.locator('.mx-entry').count()>0,'missing map rows');
     await click('[data-room=shelf]');await $('.mx-page[data-room=shelf] h2').waitFor();await fits();
     const bad=errs.filter(e=>!software||!e.includes('WebGL'));if(bad.length)throw Error(bad.slice(0,3).join('|'));
     console.log('PASS',k,layers,sources,info)
   }catch(e){console.error('FAIL',k,e.message.slice(0,210),errs.slice(0,2),await p.locator('.mx-cap small').first().textContent({timeout:200}).catch(()=>''));process.exitCode=1}
   finally{await p.close()}
 }
}
await Promise.all(Array.from({length:Number(process.env.PAR)||2},run))
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
