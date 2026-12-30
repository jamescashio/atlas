// Local-only checks for sentence seeking, programme membership and all scene lights.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{routes}=require('./inspect.cjs');
const catalog=require('../study/catalog.json'),script=require('../study/features.json');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-webgl','--disable-background-timer-throttling']});
 try{
   const p=await browser.newPage({viewport:{width:1320,height:900},reducedMotion:'reduce'}),errors=[],media=[];
   await routes(p);p.setDefaultTimeout(50000);p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().includes('/sfx/'))media.push(r.url())});
   await p.goto('http://localhost/atlas/a-10/?study=museum&room=documentary',{waitUntil:'domcontentloaded'});
   const list=p.locator('.dc-queue select').first(),line=p.locator('.dc-line input'),captions=p.locator('.dc-script button');
   const wait=async id=>{
     await p.waitForFunction(k=>document.querySelector('.dc-slates')?.textContent.toLowerCase().includes(k)&&document.querySelector('.dc-line input:enabled'),id);
     const all=await captions.evaluateAll(b=>b.map(a=>a.lastChild.textContent).join(' '));
     assert.equal(all,script[id].lines.join(' '));
     const n=await captions.count();
     for(const i of [n-1,0]){
       await captions.nth(i).click();assert.equal(await captions.nth(i).getAttribute('aria-current'),'time');
       assert.ok(Math.abs(+await line.inputValue()/1000 - (+await captions.nth(i).getAttribute('data-at')))<.0002)
     }
   };
   await p.locator('.dc-transcript').click();
   for(const k of ['a-10','a-02','l-04','x-04','s-05']){
     await wait(k);
     if(k!=='s-05')await p.locator('.dc-controls button').last().click()
   }
   console.log('PASS all five flagship transcripts and sentence jumps');
   const groups=await list.evaluate(s=>[...s.querySelectorAll('optgroup')].map(g=>[g.label,Array.from(g.children,o=>o.value)]));
   assert.equal(groups.length,4);
   for(const [name,values] of groups){
     const seen=[];
     for(const v of values){
       await list.selectOption(v);
       const ids=await p.locator('.dc-list button small').evaluateAll(rows=>rows.map(o=>o.textContent.split('/')[1].trim().toLowerCase()));
       assert.ok(ids.length);seen.push(...ids);
       if(v.startsWith('origin-')||v.startsWith('group-')){const [key,match]=v.split('-');assert.ok(ids.every(k=>catalog[k][key]===match))}
       if(name.startsWith('Engineering'))assert.ok(ids.length>1);
     }
     if(!name.startsWith('Engineering'))assert.deepEqual(seen.sort(),Object.keys(catalog).sort());
     console.log('PASS',name,values.length,'playlists')
   }
   await list.selectOption('all');await wait('a-10');
   for(const width of [320,390,823,905,1280]){
     await p.setViewportSize({width,height:width===823?380:830});
     assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.mx-page,.dc-main,.dc-queue,.dc-player,.dc-script')].every(n=>n.clientWidth>=n.scrollWidth-2)),'overflow '+width);
   }
   await p.setViewportSize({width:1290,height:835});
   const lights=await p.evaluate(async()=>{
     const {sky}=await import('/atlas/study/environment.js');
     const panel=document.createElement('canvas'),w=panel.width=540,h=panel.height=315,g=panel.getContext('2d',{willReadFrequently:true});
     const out={};
     for(const kind of ['runway','hangar','sky','sea','underwater','orbit','ground']){
       const scene=sky(kind),stage={id:kind==='sea'?'s-05':'a-10',x:w/2,y:h/2,w,h,az:.98,pitch:.18,extent:[10,2,4],size:10,f:34,finish:7,guide:{time:.4},groundOffset:0};
       const frames=new Set();
       for(const mode of ['studio','day','night','sunset']){
         stage.guide.daylight=mode;scene.draw(g,stage);scene.after(g,stage);
         const pixels=g.getImageData(0,0,w,h).data;
         let hash=0;for(let i=0;i<pixels.length;i+=164)hash=hash*17+pixels[i]|0;
         frames.add(hash)
       }
       out[kind]=frames.size
     }return out
   });
   for(const [name,n] of Object.entries(lights))assert.equal(n,4,name);
   console.log('PASS four lights in all seven environments');
   if(process.argv.includes('--all')){
     const order=await p.locator('.dc-queue select').nth(1).evaluate(el=>Array.from(el.options,o=>o.value));
     assert.deepEqual([...order].sort(),Object.keys(catalog).sort());
     for(const [i,k] of order.entries()){
       await p.locator('.dc-list button').nth(i).click();await wait(k);
       if(i%20===0)console.log('Verified',i+1,k)
     }
     console.log('PASS',Object.keys(catalog).length,'exhibits')
   }
   assert.deepEqual(media,[]);assert.deepEqual(errors,[]);
   console.log('PASS narrow and wide layouts, no automatic audio');
   // Check the two emitters independently with a stationary listener.
   // Browser output stays muted throughout.
   const pan=await p.evaluate(async()=>{
     const {soundstage}=await import('/atlas/study/soundstage.js');
     const create=AudioContext.prototype.createBufferSource,channels=[];
     AudioContext.prototype.createBufferSource=function(){
       const src=create.call(this);channels.push(src);return src
     };
     const mix=soundstage('s-05','sh');
     try{
       const fx=mix.button('effects');
       mix.playback(true);await fx.onclick();
       const get=label=>channels.find(s=>s.label===label)?.emitter.pan.value;
       const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
       for(let i=0;i<60&&get('ship_speed')==null;i++)await delay(60);
       const ship=get('ship_speed');
       mix.sync(.68,0,1,1);
       for(let i=0;i<60&&get('jet_flyby')==null;i++)await delay(60);
       const left=get('jet_flyby');mix.sync(.74,0,1,1);mix.sync(.8,0,1,1);
       // A muted browser under GPU load may not advance the audio clock
       // within one wall-clock timeout. Wait for the actual pan ramp.
       for(let i=0;i<80&&!(get('jet_flyby')>0);i++)await delay(50);
       return [ship,left,get('jet_flyby')]
     }finally{mix.destroy();AudioContext.prototype.createBufferSource=create}
   });
   assert.ok(pan[0]<0&&pan[1]<0&&pan[2]>0,'moving source '+pan);
   assert.ok(media.every(path=>!path.includes('midnight-watch')));
   assert.deepEqual(errors,[]);
   console.log('PASS carrier and flight paths, independent music mute');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
