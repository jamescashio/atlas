// Run after tools/build_scenes.cjs. --all --report writes a measured release record.
// Timings are local Chrome elapsed times, including page startup and any CPU contention.
const fs=require('node:fs'),{gunzipSync}=require('node:zlib'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{routes}=require('./inspect.cjs');
const flags=['a-10','a-02','l-04','x-04','s-05'],catalog=require('../study/catalog.json');
const keys=process.argv.slice(2).filter(k=>Object.hasOwn(catalog,k));
const all=process.argv.includes('--all'),report=process.argv.includes('--report');
const order=[...flags,...Object.keys(catalog).filter(k=>!flags.includes(k))];
function asset(id){
 const raw=fs.readFileSync('scenes/'+id+'.scene'),b=gunzipSync(raw),end=8+b.readUInt32LE(4);
 const {n,m,uv,mime,animation,groups}=JSON.parse(b.toString('utf8',8,end));
 assert(m>0&&m%3===0&&groups.length>0&&n>0);
 assert(!(uv.length%2)&&uv.every(Number.isFinite)&&(!uv.length||mime));
 const paint=new Set();
 for(let i=0;i<n;i++)paint.add(b[end+9*n+i]<<16|b[end+10*n+i]<<8|b[end+11*n+i]);
 return {triangles:m/3,pigments:paint.size,mappedVertices:uv.length/2,tracks:animation?.labels.length||0,kib:Math.round(raw.length/1024)}
}
async function check(){
 const q=s=>document.querySelector(s),frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const require=(test,message)=>{if(!test)throw Error(message)};
 const hash=()=>{
  const c=q('.pg-art canvas'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  let h=17;for(let i=0;i<a.length;i+=132)h=31*h+a[i]|0;return h
 };
 const combo=(el,value)=>{el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}))};
 const time=q('.pt-motion input'),speed=q('.pt-motion select'),side=q('.px-side'),readyMs=Math.round(performance.now());
 const seek=n=>{time.value=n;time.dispatchEvent(new Event('input',{bubbles:true}))};
 const plate=q('.fl-plate'),more=q('.pg-panel-toggle');
 require(plate&&plate.previousElementSibling.matches('nav.w96-nav')&&plate.querySelector('.scroller svg,.scroller canvas,svg[viewBox]:not(button svg)'),'no inline blueprint');
 require(!q('#atlas-study[open]')&&side.clientWidth===0&&more.ariaExpanded==='false','expected an unobstructed feature');
 require(q('.fl-story strong')?.textContent&&q('.fl-print')?.hash,'feature title and plate link');
 q('.fl-zoom button:nth-child(2)').click();
 more.click();await frame();
 require(document.querySelectorAll('.pt-motion').length===1&&side.clientWidth>0,'no rail');
 q('.px-collapse').click();require(!q('.px-body').clientHeight,'collapse');q('.px-collapse').click();
 const live=()=>q('.pg-art').hidden;
 seek(87);combo(speed,'2');await frame();
 require(!live()&&speed.value==='2'&&time.value==='87','speed lost time');
 const pixels=()=>{
  const c=q('.pg-art canvas');
  return c.getContext('2d').getImageData(0,0,c.width,c.height).data
 };
 const first=pixels(),a=hash();
 seek(241);await frame();const b=hash();
 require(a!==b,'no motion');
 seek(87);await frame();
 const back=pixels();
 require(first.length===back.length,'resolution changed');
 let changed=0,delta=0;
 for(let i=0;i<first.length;i++)if(Math.abs(first[i]-back[i])>6){changed++;delta+=Math.abs(first[i]-back[i])}
 // Chrome can change antialiasing on the floor ticks after GPU readback.
 // Check both the affected area and the total channel error.
 require(changed/first.length<.005&&delta/first.length<.08,'reverse seek mismatch '+changed+'/'+first.length+' delta '+delta);
 q('[data-sky=night]').click();await frame();
 require(hash()!==a,'lighting unchanged');
 q('[data-sky=studio]').click();await frame();
 const track=q('.px-camera select'),locks=track.options.length-1;
 if(locks){
   combo(track,track.options[1].value);await frame();
   require(hash()!==a&&!live(),'tracking');
   seek(133);await frame();require(track.value,'lost component');
   combo(track,'')
 }
 const setting=q('.px-camera label:last-child select');
 combo(setting,setting.options[1].value);await frame();
 require(!live(),'environment');
 q('.px-stops button:last-child').click();await frame();
 const t=time.value;
 q('.pg-switch button:last-child').click();require(live(),'live');
 q('.pg-switch button').click();await frame();
 require(!live()&&time.value===t,'return');
 require(q('.px-film').clientWidth&&q('.px-ambient').clientWidth&&side.scrollWidth<=side.clientWidth+1,'controls overflow');
 return {follow:locks,seek:'pass',lighting:'pass',controls:'pass',readyMs}
}
function writeReport(data){
 assert.equal(data.length,Object.keys(catalog).length);
 const byId=new Map(data.map(row=>[row.id,row]));
 const out=Object.keys(catalog).map(id=>{assert.ok(byId.has(id),id);return byId.get(id)});
 fs.writeFileSync('tools/quality15.csv',Object.keys(out[0]).join(',')+'\n'+out.map(row=>Object.values(row).join(',')).join('\n')+'\n')
}
module.exports={asset,writeReport};
if(require.main===module)(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 const data=[],failed=[];
 const ids=[...(keys.length?keys:all?order:flags)];
 try{
  async function worker(){
   const p=await browser.newPage({viewport:{width:1220,height:820},reducedMotion:'reduce'});
   let errors=[];await routes(p);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(/GL_INVALID|VALIDATE_STATUS|Shader Error|WebGL: INVALID/i.test(m.text()))errors.push(m.text().slice(0,140))});
   while(ids.length){
     const id=ids.shift();errors=[];
     try{
       const mesh=asset(id);
       await p.goto('http://localhost/atlas/'+id+'/?calm',{waitUntil:'domcontentloaded',timeout:75000});
       await p.waitForFunction(()=>document.querySelector('.pg-status span')?.textContent==='Detailed 3D'&&document.querySelector('.pg-art canvas')?.width>350,null,{timeout:45000});
       await p.evaluate(()=>{
         const q=document.querySelector('.pg-status select');
         q.value='fine';q.dispatchEvent(new Event('change'));
         return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
       });
       const tests=await p.evaluate(check);
       assert.deepEqual(errors,[]);
       data.push({id,...mesh,...tests});
       console.log('PASS',id,tests.readyMs,tests.follow);
     }catch(e){console.error('FAIL',id,e.message.slice(0,300));failed.push(id);if(failed.length>=4&&data.length<4)break}
   }
  }
  await Promise.all(Array.from({length:Number(process.env.PAR)||1},worker));
  assert.deepEqual(failed,[]);
  console.log('Passed',data.length,'exhibits');
  if(report)writeReport(data)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
