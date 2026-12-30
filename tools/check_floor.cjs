// Local routes only. Run from the Atlas root with node tools/check_floor.cjs.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {routes}=require('./inspect.cjs'),catalog=require('../study/catalog.json');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 try{
   const p=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
   const errors=[],ids=[],one=s=>p.locator(s).first();
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(60000);await routes(p);
   await p.goto('http://localhost/atlas/a-10/?study=museum&room=floor',{waitUntil:'domcontentloaded'});
   await p.waitForSelector('.fp-wing');
   await p.waitForFunction(()=>[...document.querySelectorAll('.fp-wing canvas')].filter(c=>
     c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x)).length===9);
   const wing=one('.fp-wing');
   await wing.focus();await p.keyboard.press('ArrowDown');
   assert.match(await one('.fp-plate small').textContent(),/S-05/);
   for(const b of await p.locator('.fp-wing').all()){
     await b.click();
     const keys=await p.locator('.fp-rack button[data-id]').evaluateAll(bs=>bs.map(b=>b.dataset.id));
     assert.ok(keys.length);assert.equal(new Set(keys.map(k=>catalog[k].group)).size,1);
     ids.push(...keys)
   }
   assert.deepEqual(ids.sort(),Object.keys(catalog).sort());
   const fits=()=>one('.mx-page').evaluate(x=>x.scrollWidth<=x.clientWidth+1);
   assert.ok(await fits());await p.setViewportSize({width:390,height:844});
   await one('.fp input').fill('a-10');assert.ok(await fits());
   assert.equal(await p.locator('.fp-rack button[data-id]').count(),1);
   await p.getByRole('button',{name:'Life size',exact:true}).click();
   await p.waitForSelector('.walk-stage canvas');
   assert.match(await one('.walk-label').innerText(),/F-35B[\s\S]*1\.80\s*m/);
   await p.getByRole('button',{name:'Scale cues',exact:true}).click();
   assert.doesNotMatch(await one('.walk-label').innerText(),/Person/);
   assert.ok(await fits());assert.deepEqual(errors,[]);
   console.log('PASS floor · '+ids.length+' stations · keyboard · search · mobile life size')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
