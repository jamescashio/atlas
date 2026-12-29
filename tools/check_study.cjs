/* From the repository root run node tools/check_study.cjs. Requires Playwright and Chrome.
   The browser is routed to this checkout. No live requests or accounts are used. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {routes}=require('./inspect.cjs');
const catalog=require('../study/catalog.json');

async function exercise(browser,software){
 const page=await browser.newPage({viewport:software?{width:390,height:844}:{width:1200,height:800},isMobile:software,hasTouch:software});
 const errors=[];
 page.setDefaultTimeout(45000);
 page.on('pageerror',err=>errors.push(err.message));
 try{
   await routes(page);
   await page.addInitScript(off=>{
     Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async s=>{window.copiedStudy=s}}});
     // Retain the WebGL frame for the nonblank check in this test only.
     const get=HTMLCanvasElement.prototype.getContext;
     HTMLCanvasElement.prototype.getContext=function(kind,options){
       if(kind.startsWith('webgl')&&this.closest('#atlas-study')===null&&!this.isConnected&&off)return null;
       if(kind.startsWith('webgl')&&!off)options={...options,preserveDrawingBuffer:true};
       return get.call(this,kind,options);
     };
   },software);
   if(software)await page.route('**/build/three.module.min.js*',r=>r.abort());
   const base='http://localhost/atlas/';
   const active=()=>page.waitForSelector('#atlas-study[open] .as-caption span+span');
   const button=s=>page.locator('#atlas-study button[data-act="'+s+'"]');
   const tab=s=>page.locator('#atlas-study button[data-tab="'+s+'"]');
   await page.goto(base+'p-17/?study=compare&with=a-01&view=side&overlay=1',{waitUntil:'domcontentloaded',timeout:90000});
   await active();
   assert.equal(await button('stack').getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('.as-first option').count(),Object.keys(catalog).length);
   assert.equal(await button('spin').isHidden(),software);
   await button('print').click();await button('slice').click();await button('share').click();
   const url=new URL(await page.evaluate(()=>window.copiedStudy));
   for(const [k,v] of Object.entries({study:'compare',with:'a-01',view:'side',overlay:'1',surface:'blueprint',cut:'50'}))assert.equal(url.searchParams.get(k),v);
   await button('plate').click();await page.waitForSelector('.as-paper svg image');
   await tab('compare').click();await active();
   await page.keyboard.press('Escape');await page.waitForSelector('#atlas-study',{state:'detached'});
   await page.locator('.as-trigger:visible').first().click();await active();
   assert.equal(await page.locator('.as-peer').inputValue(),'a-01');
   assert.equal(await page.locator('.as-tools input[type=range]').inputValue(),'50');
   assert.equal(await button('print').getAttribute('aria-pressed'),'true');
   assert.equal(await button('stack').getAttribute('aria-pressed'),'true');
   await button('restore').click();await button('solid').click();
   await button('stack').click();
   await page.waitForFunction(()=>document.querySelectorAll('.as-dimension:not([hidden])').length===2);
   const rules=await page.locator('.as-dimension').evaluateAll(a=>a.map(e=>e.getBoundingClientRect().width));
   assert.ok(Math.abs(rules[0]/rules[1]-20.298/18.922)<.002,'Paired dimensions must use one scale');
   await button('focus').click();
   assert.ok(await page.locator('.as-tools').isHidden());
   const view=page.locator('.as-canvas canvas');
   await view.press('+');await view.press('Shift+ArrowRight');
   await page.keyboard.press('Escape');
   assert.ok(await page.locator('.as-tools').isVisible());
   await button('share').click();
   const shifted=new URL(await page.evaluate(()=>window.copiedStudy));
   assert.equal(shifted.searchParams.get('zoom'),'1.250');
   assert.ok(Number(shifted.searchParams.get('panx'))>0);
   await page.goto(shifted.href,{waitUntil:'domcontentloaded',timeout:90000});
   await active();await button('share').click();
   assert.equal(await page.evaluate(()=>window.copiedStudy),shifted.href);
   await button('fit').click();
   await page.waitForFunction(()=>document.querySelectorAll('.as-dimension:not([hidden])').length===2);
   await page.locator('#atlas-study [data-view="iso"]').click();
   await page.waitForFunction(()=>!document.querySelector('.as-dimension:not([hidden])'));
   await page.locator('.as-peer').selectOption('');
   const ids=Object.keys(catalog);
   const result=await page.evaluate(async codes=>{
     const field=document.querySelector('.as-first'),c=document.querySelector('.as-canvas canvas');
     const frame=()=>new Promise(requestAnimationFrame),sample=document.createElement('canvas');
     sample.width=220;sample.height=138;
     const g=sample.getContext('2d',{willReadFrequently:true}),blank=[];
     for(const id of codes){
       field.value=id;field.dispatchEvent(new Event('change'));
       let n=0;
       while(!document.querySelector('.as-caption span')?.textContent.includes(id.toUpperCase())&&++n<200)await frame();
       await frame();await frame();
       g.clearRect(0,0,220,138);g.drawImage(c,0,0,220,138);
       const data=g.getImageData(0,0,220,138).data;let covered=0;
       for(let i=3;i<data.length;i+=4)if(data[i]>12)covered++;
       if(covered<28||n>=200)blank.push(id);
     }
     return blank;
   },ids);
   assert.deepEqual(result,[],'Empty frames: '+result.join(', '));
   assert.deepEqual(errors,[]);
   console.log(software?'Software':'WebGL',ids.length,'models rendered. Scale, focus, shared pan, printed plate, tabs and reopen passed.');
 }finally{await page.close()}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-background-timer-throttling']});
 try{for(const sw of [false,true])await exercise(b,sw)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
