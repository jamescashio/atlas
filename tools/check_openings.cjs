// Local-only tests for the five Atlas opening films and their optional audio.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {routes}=require('./inspect.cjs'),cpu=!!process.env.CPU,shots=process.env.SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling',...(cpu?['--disable-webgl']:[])]});
 try{
  const p=await browser.newPage({viewport:{width:1380,height:896}}),errors=[],sounds=[];
  p.setDefaultTimeout(60000);await routes(p);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(r.url().includes('/sfx/'))sounds.push(r.url())});
  await p.addInitScript(()=>{
    window.tracks=[];const create=AudioContext.prototype.createMediaElementSource;
    AudioContext.prototype.createMediaElementSource=function(e){tracks.push(e);return create.call(this,e)}
  });
  for(const k of ['a-10','a-02','l-04','x-04','s-05']){
   await p.goto('http://localhost/atlas/'+k+'/?study=museum&room=feature&intro=1&at=2&weather=auto',{waitUntil:'domcontentloaded',timeout:85000});
   await p.waitForFunction(cpu=>document.querySelector('.fx-grade')?.textContent.includes(cpu?'Software':'Detailed'),cpu);
   const slider=p.locator('[aria-label="Feature timeline"]');
   await p.waitForFunction(()=>document.querySelector('[aria-label="Feature timeline"]')?.getAttribute('aria-valuetext')?.includes('24'));
   const frame=async(t,capture=false)=>{
    await slider.fill(String(t));
    const hash=await p.evaluate(async()=>{
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
     const c=document.querySelector('.fx-screen canvas:not(.v7-pilot)'),pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
     let h=0;for(let i=0;i<pixels.length;i+=188)h=(h*17+pixels[i])|0;return h
    });
    if(shots&&capture)await p.locator('.fx-screen').screenshot({path:shots+'/'+k+'-'+t+'.jpg',quality:86});
    return hash
   };
   const stamps=new Set();
   for(const t of [90,240,455,708,950])stamps.add(await frame(t,true));
   assert.equal(stamps.size,5,'camera progression '+k);
   if(k!=='x-04'){
    const weather=p.locator('[aria-label="Weather"]');
    await p.locator('details.v7-details summary').click();
    const skies=new Set();for(const name of ['clear','rain','mist']){
      await weather.selectOption(name);skies.add(await frame(700))
    }
    assert.equal(skies.size,3,'atmospheric conditions '+k)
   }
   if(k==='a-02'){
     assert.equal(sounds.length,0);
     await p.locator('.v7-channels button').first().click();
     await p.locator('.v7-channels button').last().click();
     await p.waitForFunction(()=>tracks[0]?.currentTime>0);
     await p.locator('.fx-go').click();await p.waitForTimeout(370);await p.locator('.fx-go').click();
     assert.ok(sounds.some(v=>v.includes('hangar_door')));
     assert.equal(await p.evaluate(()=>tracks.length),1);
     await p.locator('.v7-channels button').first().click();await p.waitForFunction(()=>tracks[0].paused)
   }
   await p.setViewportSize({width:390,height:844});await frame(420);
   assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.mx-page,.fx-panel,#atlas-study')].every(e=>e.scrollWidth<=e.clientWidth+2)),'phone overflow '+k);
   await p.setViewportSize({width:1380,height:896});
   assert.deepEqual(errors,[]);console.log('PASS',k,'opening, mobile and scene variation')
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
