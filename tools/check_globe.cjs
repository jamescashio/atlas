// Local-only map interactions, including browsers without WebGL.
const {chromium}=require('playwright'),{routes}=require('./inspect.cjs');
const assert=require('node:assert/strict'),catalog=require('../study/catalog.json');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--disable-webgl','--mute-audio']});
 try{
   const p=await browser.newPage({viewport:{width:1280,height:850},reducedMotion:'reduce'});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));await routes(p);
   const open=()=>p.goto('http://localhost/atlas/a-10/?study=museum&room=map',{waitUntil:'domcontentloaded'});
   const button=name=>p.getByRole('button',{name,exact:true});
   const globe=p.locator('.mx-sphere'),country=p.getByLabel('Country or joint program'),year=p.getByLabel('Events through year');
   const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const pixels=()=>globe.evaluate(c=>{
     const out=document.createElement('canvas');out.width=out.height=40;
     const g=out.getContext('2d');
     g.drawImage(c,(c.width-c.height)/2,0,c.height,c.height,0,0,40,40);
     return [...g.getImageData(0,0,40,40).data].filter((_,i)=>i%4===1)
   });
   const change=async()=>{
     const current=await pixels();
     return current.reduce((n,c,i)=>n+Math.abs(c-start[i]),0)/current.length
   };
   const fits=async()=>assert.ok(await p.locator('.mx-page').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
   await open();await p.waitForSelector('.mx-sphere[data-ready]');await fits();
   const start=await pixels();
   await globe.press('ArrowRight');await settle();assert.ok(await change()>2,'globe did not rotate or zoom');
   await globe.press('Home');await settle();assert.ok(await change()<1,'globe did not recenter');
   const b=await globe.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-70,y+20,{steps:5});await p.mouse.up();await settle();
   assert.ok(await change()>2,'globe did not rotate or zoom');
   await button('Center selected origin').click();await settle();assert.ok(await change()<1,'globe did not recenter');
   await button('Zoom in').click();await settle();assert.ok(await change()>2,'globe did not rotate or zoom');
   await button('Zoom out').click();await settle();assert.ok(await change()<1,'globe did not recenter');
   // Canada is 18 degrees north and 7 degrees west of the initial US center.
   const rad=Math.PI/180,r=Math.min(b.width*.455,b.height*.456);
   await p.mouse.click(x+r*Math.cos(57*rad)*Math.sin(-7*rad),y-r*(Math.sin(57*rad)*Math.cos(39*rad)-Math.cos(57*rad)*Math.cos(-7*rad)*Math.sin(39*rad)));
   assert.equal(await country.inputValue(),'ca');
   for(const origin of new Set(Object.values(catalog).map(item=>item.origin))){
     await country.selectOption(origin);
     assert.equal(await p.locator('.mx-entry').count(),Object.values(catalog).filter(item=>item.origin===origin).length)
   }
   await country.selectOption('gcap');await settle();
   assert.match(await p.locator('.mx-place-note').innerText(),/Italy and Japan/);
   await country.selectOption('de');await settle();await globe.press('Enter');
   await p.locator('.mx-sphere-menu').getByRole('button',{name:'Norway and Germany'}).click();
   assert.equal(await country.inputValue(),'nde');
   await button('Flat map').click();await p.locator('.mx-world').waitFor();
   await p.locator('.mx-world [aria-label="Türkiye"]').press('Enter');
   await year.selectOption('2024');assert.equal(await p.locator('.mx-entry[href*="p-17"]').count(),1);
   await button('Globe').click();await globe.waitFor();assert.equal(await country.inputValue(),'tr');
   for(const width of [390,320]){await p.setViewportSize({width,height:720});await settle();await fits()}
   await year.selectOption('1999');assert.equal(await country.inputValue(),'us');
   await p.route('**/land.svg',route=>route.abort());
   await open();await p.waitForSelector('.mx-world');assert.ok(await button('Globe').isDisabled());
   assert.ok(await p.locator('.mx-entry').count());assert.deepEqual(errors,[]);
   console.log('PASS globe, gestures, origin counts, partner picker, timeline, map switch, small screens and fallback')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
