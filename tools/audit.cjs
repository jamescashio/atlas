/* Actual tour and caption integration, accelerated by explicit chapter selection.
   Set SHOTS outside the repo to retain strips. No external requests or speech. */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const {routes}=require('./inspect.cjs'),catalog=require('../study/catalog.json');
const out=process.env.SHOTS&&path.resolve(process.env.SHOTS);
if(out)fs.mkdirSync(out,{recursive:true});
const todo=process.argv.slice(2);if(!todo.length)todo.push(...Object.keys(catalog));
function silent(){
 const get=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(kind,opts){
   return get.call(this,kind,kind.startsWith('webgl')?{...opts,preserveDrawingBuffer:true}:opts);
 };
 const q=window.auditVoice={spoken:[],lost:0,overlap:0};
 Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
  getVoices:()=>[{name:'Test English',voiceURI:'test',lang:'en-GB',localService:true}],
  speak(u){if(q.u)q.overlap++;q.u=u;q.spoken.push(u.text)},
  cancel(){if(q.u){q.lost++;let u=q.u;q.u=null;u.onerror?.({error:'canceled'})}},
  get speaking(){return !!q.u},pause(){this.paused=true},resume(){this.paused=false}
 }});
 window.SpeechSynthesisUtterance=class {constructor(t){this.text=t}};
 // Test clock for reader gaps only. Do not bypass end callbacks or the tour gate.
 const later=window.setTimeout;window.setTimeout=(fn,ms,...args)=>later(fn,ms===70||ms===350?1:ms,...args);
}
async function sample(k){
 const tour=window.W71||window.AtlasSubTour,items=tour.chapters(),bad=[],frames=[];
 const {renderer,camera}=W104.view,q=auditVoice,frame=()=>new Promise(requestAnimationFrame);
 const clean=t=>String(t).trim().replace(/\s+/g,' ').replace(/\s*·\s*/g,', ');
 const canvas=document.createElement('canvas');canvas.width=960;canvas.height=196;
 const g=canvas.getContext('2d'),cv=renderer.domElement;
 const targets=[0,Math.floor(items.length/2),items.length-1];
 const ready=performance.now();
 const t=document.getElementById('tourBtn');
 if(t.disabled)throw Error('tour disabled');
 if(tour.on)tour.stop(false);
 window.argusVoice(true);
 let current=-1;addEventListener('atlas-chapter',e=>current=e.detail);
 for(const [i,item] of items.entries()){
   q.spoken.length=0;
   if(i===0||!tour.skip){if(tour.on)tour.stop(false);tour.startAt=i;t.click()}
   else tour.skip(1);
   if(current!==i||!tour.on||!q.u||!AtlasReader.waiting)bad.push('entry '+i);
   const j=targets.indexOf(i);
   if(j>=0){
     for(let f=0;f<6||window.W103?.held&&f<100;f++)await frame();
     if(!camera.matrixWorld.elements.every(Number.isFinite)||!camera.projectionMatrix.elements.every(Number.isFinite))bad.push('camera '+i);
     const ratio=Math.min(320/cv.width,196/cv.height);
     const w=cv.width*ratio,h=cv.height*ratio;
     g.drawImage(cv,320*j+(320-w)/2,(196-h)/2,w,h);
     frames.push(i);
   }
   let n=0;
   while(AtlasReader.waiting&&n++<100){
     if(q.u){const u=q.u;q.u=null;u.onend()}
     await new Promise(r=>setTimeout(r,4));
   }
   if(n>=100||clean(q.spoken.join(' '))!==clean(item.caption)||current!==i)bad.push('speech '+i);
 }
 tour.stop(false);
 const scale=[...document.querySelectorAll('.panel .scroller svg')].map(s=>[s.id,s.dataset.mpu||null]);
 return {ready:Math.round(ready),chapters:items.length,bad,overlap:q.overlap,lost:q.lost,scale,frames,
   image:canvas.toDataURL('image/jpeg',.86).split(',')[1]};
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 async function worker(){while(todo.length){
  const k=todo.shift(),errors=[];
  const page=await b.newPage({viewport:{width:+process.env.WIDTH||1240,height:820}});
  try{
   page.on('pageerror',e=>errors.push(e.message.slice(0,130)));
   page.on('console',e=>{if(e.text().startsWith('W71 beat'))errors.push(e.text().slice(0,120))});
   await routes(page);await page.addInitScript(silent);
   await page.goto('http://localhost/atlas/'+k+'/?calm',{waitUntil:'domcontentloaded',timeout:90000});
   await page.evaluate(()=>document.querySelector('#v3dStage').scrollIntoView({block:'center',behavior:'instant'}));
   await page.waitForFunction(()=>window.W104?.view&&!window.W103?.held&&(window.W71||window.AtlasSubTour)?.chapters&&!document.querySelector('#tourBtn')?.disabled,null,{timeout:50000});
   const {image,...r}=await page.evaluate(sample,k);
   if(out)fs.writeFileSync(path.join(out,k+'.jpg'),Buffer.from(image,'base64'));
   if(r.bad.length||r.overlap||r.lost||errors.length)process.exitCode=1;
   console.log(JSON.stringify({k,...r,errors}));
  }catch(e){process.exitCode=1;console.log(JSON.stringify({k,failure:e.message.slice(0,220),errors}))}
  finally{await page.close()}
 }}
 try{await Promise.all(Array.from({length:+process.env.PAR||2},worker))}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
