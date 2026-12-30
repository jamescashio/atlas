// Local paired drawings, timeline navigation and narrow layout.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {routes}=require('./inspect.cjs'),catalog=require('../study/catalog.json');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-webgl']});
 try{
   const p=await browser.newPage({viewport:{width:1270,height:803},reducedMotion:'reduce'}),errors=[];
   p.setDefaultTimeout(65000);await routes(p);p.on('pageerror',e=>errors.push(String(e)));
   await p.goto('http://localhost/atlas/a-10/?study=museum&room=generations',{waitUntil:'domcontentloaded'});
   const ready=()=>p.waitForSelector('.xg-rail li.xg-selected');
   const fit=async()=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.xg,.xg-card,.xg-rail,.mx-page')].filter(e=>e.scrollWidth-e.clientWidth>2).map(x=>x.className)),[]);
   await ready();
   const menu=p.locator('.xg header select'),slider=p.locator('.xg-strip input'),count=await menu.locator('option').count();
   assert.equal(await p.locator('.xg-card select option').count(),2*Object.keys(catalog).length);
   for(let i=0;i<count-1;i++){
     await menu.selectOption(String(i));await ready();
     if(i===5)await p.setViewportSize({width:390,height:844});
     assert.ok(await p.locator('.xg-rail li').count()>1);
     await slider.fill('0');assert.equal(await p.locator('.xg-rail li:visible').count(),1);
     await slider.fill(await slider.getAttribute('max'));await fit();
     assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.xg canvas')].every(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((x,i)=>!(i%4)&&x>50))));
   }
   await p.locator('.xg-card select').last().selectOption('s-05');await ready();
   await p.locator('.xg-actions button:text-is("Side")').click();await p.locator('.xg-actions button:text-is("Same scale")').click();
   assert.match(await p.locator('.xg-actions a').first().getAttribute('href'),/duet&with=s-05/);
   await fit();assert.deepEqual(errors,[]);
   console.log('PASS',count-1,'paired timelines plus custom selection with all 114 designs')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
