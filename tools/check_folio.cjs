// Verify the standard entry point, shared feature links and native controls.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {routes}=require('./inspect.cjs'),catalog=require('../study/catalog.json'),features=require('../study/features.json');
const ids=process.argv.slice(2);
if(ids.includes('--all'))ids.splice(0,ids.length,...Object.keys(catalog));
if(!ids.length)ids.push('a-23','a-10','p-32','s-06');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 try{
   const page=await browser.newPage({viewport:{width:1440,height:900}});await routes(page);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.stack||e.message));
   page.on('console',m=>{if(/Shader Error|INVALID_OPERATION|VALIDATE_STATUS/.test(m.text()))errors.push(m.text().slice(0,220))});
   for(const id of ids){
     const direct=id==='a-23',motion=direct||id==='a-10';
     await page.emulateMedia({reducedMotion:motion?'no-preference':'reduce'});
     await page.goto('http://localhost/atlas/'+id+'/'+(direct?'?study=museum&room=feature':''),{waitUntil:'domcontentloaded'});
     await page.waitForFunction(()=>document.querySelector('.pg-status span')?.textContent==='Detailed 3D'&&document.querySelector('.fl-plate'),null,{timeout:60000});
     assert.equal(await page.locator('#atlas-study[open]').count(),0);
     const slider=page.locator('.pt-motion input'),play=page.locator('.pt-play');
     assert.equal(await page.locator('.fl-story strong').textContent(),features[id].title);
     if(motion){
       await page.waitForFunction(()=>Number(document.querySelector('.pt-motion input').value)>1);
       await play.click()
     }else assert.equal(+await slider.inputValue(),0);
     const time=await slider.inputValue(),canvas=page.locator('.pg-art canvas'),box=await canvas.boundingBox();
     assert(box&&box.width>800&&box.height>230);
     const hash=()=>canvas.evaluate(async c=>{
       await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
       const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
       let h=17;for(let i=0;i<a.length;i+=156)h=h*31+a[i]|0;return h
     });
     const first=await hash();
     await page.mouse.move(box.x+.48*box.width,box.y+.4*box.height);
     await page.mouse.down();await page.mouse.move(box.x+.59*box.width,box.y+.51*box.height,{steps:5});await page.mouse.up();
     const turned=await hash();assert.notEqual(first,turned,'drag did not change the model');
     await page.locator('.fl-zoom button:last-child').click();assert.notEqual(turned,await hash(),'zoom did not change the model');
     await page.locator('.fl-zoom button:first-child').click();
     assert.equal(time,await slider.inputValue());
     assert(await page.locator('.fl-follow').isVisible());
     if(direct){
       await page.locator('.pg-switch button:last-child').click();
       await page.waitForFunction(()=>[window.W104.scenes].flat()[0]?.children[5]?.children?.some(n=>n.userData.sheetFairing),null,{timeout:8000});
       await page.locator('.pg-switch button:first-child').click()
     }
     await page.setViewportSize({width:390,height:844});await page.waitForTimeout(700);
     await page.locator('.fl-print').click();
     await page.waitForFunction(()=>{const r=document.querySelector('.fl-plate').getBoundingClientRect();return r.top>=0&&r.top<195});
     await page.waitForTimeout(500);
     const plate=await page.evaluate(()=>{
       const p=document.querySelector('.fl-plate'),r=p.getBoundingClientRect();
       const art=[...p.querySelectorAll('svg,canvas,img')].some(x=>x.getBoundingClientRect().width>170);
       return [art,!!p.querySelector('h2'),r.top>=document.querySelector('.w96-nav').getBoundingClientRect().bottom-2,document.documentElement.scrollWidth<=innerWidth+1]
     });
     assert.deepEqual(plate,[true,true,true,true],id+' technical plate '+plate);
     await page.goBack();await page.waitForTimeout(260);
     assert.equal(new URL(page.url()).hash,'');
     assert.deepEqual(errors,[]);console.log('PASS',id,'feature, orbit, zoom, drawing and back');
     await page.setViewportSize({width:1440,height:900})
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
