// Run from the repository with Chrome and Playwright.
const {chromium}=require('playwright'),{routes}=require('./inspect.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 try{
  const p=await browser.newPage({viewport:{width:1366,height:820},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(40000);
  await routes(p);
  await p.goto('http://localhost/atlas/a-10/?calm',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.querySelector('.pg-status span')?.textContent==='Detailed 3D');
  const timeline=p.locator('.pt-motion input'),speed=p.locator('.pt-motion select');
  const move=(locator,value)=>locator.evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},value);
  await move(timeline,144);await speed.selectOption('2');
  await p.locator('.pg-watch').click();
  await p.waitForFunction(()=>document.querySelector('.v7-strip output')?.textContent.includes('16 s'));
  assert.equal(+await p.locator('.v7-strip input').inputValue(),400);
  const rate=p.locator('.v7-strip select[aria-label="Playback speed"]');
  assert.equal(await rate.inputValue(),'2');
  await rate.selectOption('.5');await move(p.locator('.v7-strip input'),650);
  await p.locator('.as-close').click();
  await p.waitForFunction(()=>document.querySelector('.pt-motion input').value==='234');
  assert.equal(await speed.inputValue(),'.5');
  await p.locator('.px-ambient').click();
  await p.locator('.px-leave button').filter({hasText:'Exit wallpaper'}).click();
  await p.waitForFunction(()=>document.activeElement?.className==='px-ambient');
  assert.equal(await timeline.inputValue(),'234');
  await p.locator('[data-where=generations]').click();
  await p.waitForSelector('.xg-rail li.xg-selected');
  await p.getByRole('button',{name:'Play timeline',exact:true}).click();
  assert.equal(await p.locator('.xg-strip input').inputValue(),'0');
  await p.waitForFunction(()=>+document.querySelector('.xg-strip input').value>0);
  await p.getByRole('button',{name:'Pause timeline',exact:true}).click();
  const plots=()=>p.locator('.xg-card canvas').evaluateAll(a=>a.map(c=>c.toDataURL().length));
  const orig=await plots();
  await p.getByRole('button',{name:'Orbit together',exact:true}).click();
  const after=await plots();assert(after.every((x,i)=>x!==orig[i]));
  await p.locator('.as-close').click();await p.setViewportSize({width:390,height:844});
  await p.getByRole('button',{name:'Watch 60s film',exact:true}).click();
  await p.waitForFunction(()=>document.querySelector('.v7-strip output')?.textContent.includes('60 s'));
  assert.deepEqual(errors,[]);
  console.log('PASS Studio, film rate and time, wallpaper exit, paired turn, milestone playback, mobile film link');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
