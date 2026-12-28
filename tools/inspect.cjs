/* Local browser checks. Requires Playwright and Chrome. Run from the repository root.
   node tools/inspect.cjs [p-17 x-04 ...]   Set SHOTS to an output folder outside the site for contact strips. */
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'), data=require('../study/catalog.json');
const shots=process.env.SHOTS&&path.resolve(process.env.SHOTS);
if(shots)fs.mkdirSync(shots,{recursive:true});
const keys=process.argv.slice(2);if(!keys.length)keys.push(...Object.keys(data));
async function inspect(){
 const {THREE:T,camera,controls,renderer}=W104.view;
 const scenes=[W104.scenes].flat(),sc=scenes[0];
 let bad=0,mesh=0,tri=0;
 for(const s of scenes)s?.traverse(o=>{
   if(!o.isMesh||!o.geometry?.attributes?.position)return;
   mesh++;
   const a=o.geometry.attributes;
   if(!o.matrixWorld.elements.every(Number.isFinite)||!a.position.array.every(Number.isFinite)||
      a.normal&&!a.normal.array.every(Number.isFinite))bad++;
   tri+=Math.floor((o.geometry.index||a.position)?.count/3)||0;
 });
 const tour=window.W71||window.AtlasSubTour,chapters=tour.chapters();
 const missing=chapters.filter(x=>!x.caption?.trim()).length;
 const btn=Array.from(document.querySelectorAll('.w96-dk button[data-k=draw]'))[0];
 btn?.click();
 const a=[...document.querySelectorAll('nav.w96-nav a')].find(a=>/Elevation|Plan/i.test(a.textContent))||document.querySelectorAll('nav.w96-nav a')[2];
 const target=document.getElementById(a?.hash.slice(1));
 await new Promise(r=>setTimeout(r,1100));
 const gap=target?.getBoundingClientRect().top-Math.max(0,document.querySelector('nav.w96-nav').getBoundingClientRect().bottom);
 return {mesh,bad,tri,chapters:chapters.length,missing,gap:Math.round(gap),overflow:document.documentElement.scrollWidth-innerWidth,
   count:document.querySelectorAll('.panel .scroller svg').length,buttons:document.querySelectorAll('.as-trigger').length};
}
function capture(){
 const {THREE:T,camera,controls,renderer}=W104.view,sc=[W104.scenes].flat().filter(Boolean).at(-1),c=camera.clone();
 const t=controls?.target?.clone()||new T.Vector3(...(window.__w96cam?.get()?.t||[0,0,0]));
 const d=c.position.distanceTo(t),sheet=document.createElement('canvas'),w=288,h=184;
 sheet.width=w*4;sheet.height=h;const ctx=sheet.getContext('2d');
 const img=renderer.domElement;c.aspect=img.width/img.height;c.updateProjectionMatrix();
 const crop=Math.min(w/img.width,h/img.height),sw=crop*img.width,sh=crop*img.height;
 const angles=[[.8,.25,1],[-1,.11,-.6],[0,.03,1],[.01,1,0]];
 const result=[];
 for(let i=0;i<angles.length;i++){
   c.position.set(...angles[i]).setLength(d).add(t);c.lookAt(t);c.updateMatrixWorld();
   renderer.render(sc,c);ctx.drawImage(img,i*w+(w-sw)/2,(h-sh)/2,sw,sh);
   const pixels=ctx.getImageData(i*w+w/2-40,h/2-35,80,70).data;
   let min=255,max=0;
   for(let p=0;p<pixels.length;p+=4){min=Math.min(min,pixels[p]);max=Math.max(max,pixels[p])}
   result.push(max-min);
 }
 renderer.render(sc,camera);
 return {shot:sheet.toDataURL('image/jpeg',.86).split(',')[1],contrast:result};
}
async function routes(page,checkout=root){
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin!=='http://localhost'||!u.pathname.startsWith('/atlas/'))return r.abort();

    const f=path.resolve(checkout,decodeURIComponent(u.pathname.slice(7))+(u.pathname.endsWith('/')?'index.html':''));
    if(!f.startsWith(checkout+path.sep)||!fs.existsSync(f))return r.fulfill({status:404});
    return r.fulfill({path:f});
  });
}

module.exports={routes};
if(require.main===module)(async()=>{const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-background-timer-throttling']});
try{async function worker(){while(keys.length){
 const k=keys.shift(),errors=[],p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 p.on('pageerror',err=>errors.push(err.message.slice(0,100)));
 try{await routes(p);
 await p.goto('http://localhost/atlas/'+k+'/?calm',{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForFunction(()=>window.W104?.view&&!window.W103?.held&&document.querySelector('.w96-dk .as-trigger'),null,{timeout:45000});
 await p.waitForTimeout(180);
 const shot=await p.evaluate(capture),contrast=shot.contrast;
 if(shots)fs.writeFileSync(path.join(shots,k+'.jpg'),Buffer.from(shot.shot,'base64'));
 const c=await p.evaluate(inspect);
 if(!c.mesh||c.bad||!c.chapters||c.missing||!c.count||c.buttons<2||c.overflow>1||!Number.isFinite(c.gap)||Math.abs(c.gap)>95||errors.length||contrast?.some(n=>n<5))process.exitCode=1;
 console.log(JSON.stringify({k,...c,contrast,errors}))
 }catch(e){process.exitCode=1;console.log(JSON.stringify({k,failure:e.message.slice(0,180),errors}))}
 finally{await p.close()}
}}await Promise.all(Array.from({length:Number(process.env.PAR)||2},worker));}finally{await b.close()}})()
