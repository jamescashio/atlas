// Run from Atlas with Playwright and Chrome. Optional SHOTS points outside the site.
const {chromium}=require('playwright'),{routes}=require('./inspect.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
const keys=process.argv.slice(2);if(!keys.length)keys.push('a-10','a-02','l-04','x-04','s-05');
async function verifyTracks(p){
 const fs=require('node:fs'),catalog=require('../study/catalog.json'),entries=require('../study/features.json');
 const sizes={};
 for(const id of Object.keys(catalog)){
   const mesh=fs.readFileSync(path.join(__dirname,'..','plates',id+'.bin'));
   sizes[id]=[20,24,28].map(pos=>mesh.readFloatLE(pos));
 }
 const tested=await p.evaluate(async({catalog,entries,sizes})=>{
   const {program}=await import('/atlas/study/movie.js');
   const {direction,environment}=await import('/atlas/study/cinema.js');
   const {zoneFor}=await import('/atlas/study/feature.js');
   const {momentUrl}=await import('/atlas/study/moment.js');
   let count=0;
   for(const [id,item] of Object.entries(catalog)){
     const entry=entries[id],zone=zoneFor(id,entry),base=direction(id,entry,environment(id,item),zone);
     const reel=program(id,entry,base),ext=sizes[id];
     const check=(condition,message)=>{if(!condition)throw Error(id+' '+message)};
     check(reel.title&&reel.captions.length>=4,'captions');
     check(reel.shots[0][0]===0&&reel.shots.at(-1)[0]===1,'in and out');
     for(const [i,[s,label,line]] of reel.captions.entries()){
       check(line&&label&&s>=0&&s<60&&(!i||s>reel.captions[i-1][0]),'chapter '+s)
     }
     for(const [w,h,wide,reduced] of [[1100,670],[340,611],[950,320,true],[490,410,false,true]]){
       let last=-1;
       for(let i=0;i<=180;i++){
         const t=i/180,q=reel.sample(t,zone,ext,w,h,wide,reduced);
         check([q.focusDepth,q.peel,q.clock,q.sec,...Object.values(q.pose)].every(Number.isFinite),'finite pose at '+t);
         check(q.clock>=last&&q.clock<=1&&q.pose.zoom>0&&q.focusDepth>=0&&q.focusDepth<=1,'progress at '+t);
         check(Math.abs(reel.toFilm(q.clock)-t)<.0001,'roundtrip at '+t);
         if(reduced)check(q.focusDepth===0,'reduced motion');
         last=q.clock
       }
       const mid=reel.sample(.49,zone,ext,w,h,wide,reduced);reel.sample(.93,zone,ext,w,h,wide,reduced);
       check(JSON.stringify(mid)===JSON.stringify(reel.sample(.49,zone,ext,w,h,wide,reduced)),'reverse seek');
       const link=new URL(momentUrl(id,.75,{mode:'cinematic'},mid.pose,{film:true,view:'director',speed:1,layer:'surface'}));
       check(link.searchParams.get('at')==='45'&&link.searchParams.get('film')==='1'&&!link.searchParams.has('intro'),'shared moment')
     }
     count++
   }
   return count
 },{catalog,entries,sizes});
 assert.equal(tested,114);console.log(tested+' films passed timing, camera, resize, reduced motion, reverse seeking and link checks')
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 const errors=[];
 try{
 const p=await b.newPage({viewport:{width:1370,height:870}});
 p.on('pageerror',e=>{errors.push(e.message);if(errors.length<5)console.error(e.message,e.stack.slice(0,260))});
 p.on('console',m=>{if(m.type()==='warning'&&/Feature player/.test(m.text()))console.error(m.text())});
 await routes(p);
 const seek=sec=>p.evaluate(s=>{
  const e=document.querySelector('.v7-strip input');e.value=s*1000/60;e.dispatchEvent(new Event('input',{bubbles:true}));
  return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(document.querySelector('.fx-words').textContent))))
 },sec);
 for(const id of keys){
   await p.goto('http://localhost/atlas/'+id+'/?study=museum&room=feature&film=1&at=14',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>document.querySelector('.v7-strip output')?.innerText.includes('60 s'),null,{timeout:60000});
   console.log(id,await p.locator('.fx-status').textContent(),await p.locator('.fx-grade').textContent());
   await p.waitForFunction(()=>document.querySelector('.fx-grade')?.textContent.includes('Detailed'),null,{timeout:60000});
   if(id===keys[0])await verifyTracks(p);
   for(const s of [2,15,21,28.5,35,43,50,59,32]){
     const sentence=await seek(s);
     assert(sentence);
     if(process.env.SHOTS)await p.locator('.fx-screen').screenshot({path:path.join(process.env.SHOTS,'cin15'+id+'-'+s+'.jpg'),quality:80});
   }
   if(id===keys[0]){
     assert.equal(await p.locator('.fx-go').textContent(),'Play');
     const camera=p.locator('.v7-direct select');
     const at=()=>p.locator('.v7-strip output').evaluate(e=>parseFloat(e.textContent));
     await p.locator('.v7-transport [aria-label="Next frame"]').evaluate(el=>el.click());
     const step=await at();assert(step>32&&step<32.09,'frame step');
     const box=await p.locator('.fx-screen canvas').first().boundingBox();
     await p.mouse.move(box.x+.47*box.width,box.y+.48*box.height);
     await p.mouse.down();await p.mouse.move(box.x+.61*box.width,box.y+.56*box.height,{steps:4});await p.mouse.up();
     assert.equal(await camera.inputValue(),'manual');
     assert.equal(await at(),step,'orbit preserves time');
     await p.locator('.fx-go').evaluate(e=>e.click());
     await p.waitForFunction(s=>parseFloat(document.querySelector('.v7-strip output').textContent)>s+.18,step,{timeout:18000});
     assert.equal(await camera.inputValue(),'director');
     await p.locator('.fx-go').evaluate(e=>e.click());
     const toggle=()=>p.locator('.fx-minute').evaluate(e=>e.click());
     await toggle();assert.match(await p.locator('.v7-strip output').textContent(),/16 s$/);
     await p.locator('.ix-shortcuts button').first().evaluate(e=>e.click());
     assert.match(await p.locator('.v7-strip output').textContent(),/24 s$/);
     await toggle();assert.match(await p.locator('.v7-strip output').textContent(),/60 s$/);
     await seek(60);assert.equal(await p.locator('.fx-go').textContent(),'Replay');
     await p.setViewportSize({width:390,height:837});await seek(26);
     assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'phone overflow');
     await p.setViewportSize({width:1370,height:870});
     console.log(id,'passed stepping, pause, orbit, camera resume, replay, duration switching and phone checks')
   }
   assert.deepEqual(errors,[]);
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
