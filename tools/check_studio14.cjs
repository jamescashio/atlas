// End-to-end tests for the primary 3D viewer. All requests use local files.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{routes}=require('./inspect.cjs');
const flags=['a-10','a-02','l-04','x-04','s-05'],catalog=require('../study/catalog.json');
const all=process.argv.includes('--all'),gpu=!process.argv.includes('--software');
const ids=all?[...flags,...Object.keys(catalog).filter(k=>!flags.includes(k))]:flags;
const shot=process.env.ATLAS_SHOT;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling',...(gpu?[]:['--disable-webgl'])]});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:1366,height:820},reducedMotion:'reduce',acceptDownloads:true});
  await routes(p);
  p.on('pageerror',e=>errors.push([p.url(),e.message]));
  p.on('console',m=>{if(/GL_INVALID|VALIDATE_STATUS|Shader Error|WebGL: INVALID/i.test(m.text()))errors.push([p.url(),m.text().slice(0,200)])});
  const wait=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const click=s=>p.locator(s).first().click({timeout:6500});
  const range=(s,v)=>p.locator(s).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},v);
  const pic=async key=>{if(shot)await p.screenshot({path:shot+key+'.jpg',quality:91})};
  const hash=()=>p.evaluate(()=>{const c=document.querySelector('.pg-art canvas'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=17;for(let i=0;i<a.length;i+=116)h=31*h+a[i]|0;return h});
  for(const [idx,id] of ids.entries()){
    await p.setViewportSize({width:1366,height:820});
    await p.goto('http://localhost/atlas/'+id+'/?calm',{waitUntil:'domcontentloaded',timeout:60000});
    await p.waitForFunction(gpu=>document.querySelector('.pg-art canvas')?.width>350&&(!gpu||document.querySelector('.pg-status span')?.textContent==='Detailed 3D'),gpu,{timeout:28000});
    await wait();
    await click('[data-tool=motion]');
    const a=await hash();
    await range('.pt-motion input',231);await wait();
    assert.notEqual(a,await hash(),'No change for '+id);
    if(idx<5){
      await pic(id+'-motion');
      await click('[aria-label="Next frame"]');
      assert.equal(await p.locator('.pt-motion input').inputValue(),'232');
      await click('[aria-label="Previous frame"]');
      assert.equal(await p.locator('.pt-motion input').inputValue(),'231');
      await click('.pt-play');await p.waitForTimeout(390);await click('.pt-play');
      assert(+await p.locator('.pt-motion input').inputValue()>231);
      await click('[aria-label="Close motion"]');
      await click('[data-tool=light]');
      await click('[data-sky=sunset]');await range('.pt-light input',110);await wait();
      assert.equal(await p.locator('[data-sky=sunset]').getAttribute('aria-pressed'),'true');
      await click('[data-sky=studio]');await range('.pt-light input',100);
      await click('[data-tool=more]');await range('.pt-more input',63);await wait();
      assert.equal(await p.locator('.pt-more output').textContent(),'63%');
      await range('.pt-more input',0);
      if(idx===0){
        const download=p.waitForEvent('download',{timeout:35000});await click('[data-photo]');
        const dl=await download,h=require('fs').readFileSync(await dl.path());
        assert.equal(h.readUInt32BE(16),3840);assert.equal(h.readUInt32BE(20),2160);
        await dl.delete();
        await click('[data-ar]');await p.waitForSelector('body>.as-ar[open]');
        assert((await p.locator('body>.as-ar .ar-file').getAttribute('href')).startsWith('blob:'));await click('.ar-close');
        await click('[data-tool=bay]');await p.waitForSelector('#pg-hangar[open] .hg-bays button',{timeout:12000});await click('.hg-exit');
      }
      await p.setViewportSize({width:390,height:844});await wait();
      await click('[data-tool=motion]');await wait();await pic(id+'-mobile');
      await click('[aria-label="Close motion"]');
      for(const width of [320,390,768,910,1024,1220,1366]){
        await p.setViewportSize({width,height:844});await wait();
        assert(await p.evaluate(()=>{
          const r=s=>document.querySelector(s).getBoundingClientRect(),bar=r('.pt-rail'),status=r('.pg-status'),art=r('.pg-art'),dock=r('.pg-dock'),watch=r('.pg-watch');
          return bar.right<=status.left+1&&bar.left>=art.left&&watch.left>=art.left&&(watch.right<=dock.left+1||watch.bottom<=dock.top+1)&&document.documentElement.scrollWidth<=innerWidth+1
        }),'toolbar collision '+width+' '+id);
      }
    }
    if(idx<5||(idx+1)%10===0)console.log('Pass',idx+1,id);
    if(errors.length)throw Error(JSON.stringify(errors.slice(0,4)));
  }
  console.log(ids.length,gpu?'WebGL':'software','Studio tests passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
