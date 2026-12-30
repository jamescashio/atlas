// Exercise the real sheet and its staged model at desktop and phone widths.
// Use --all for every compact fallback, or --gpu for the flagship shaders.
const {chromium}=require('playwright'),{routes}=require('./inspect.cjs');
const catalog=require('../study/catalog.json'),args=process.argv.slice(2);
const gpu=args.includes('--gpu'),ids=args.filter(k=>k in catalog);
const flags=['a-10','a-02','l-04','x-04','s-05'];
if(!ids.length)ids.push(...(args.includes('--all')?[...flags,...Object.keys(catalog).filter(k=>!flags.includes(k))]:flags));
function inspect(){
 const q=s=>document.querySelector(s),rect=s=>{if(!q(s))throw Error('Missing '+s);return q(s).getBoundingClientRect()},errors=[];
 const art=rect('.pg-art'),bar=rect('.pt-rail'),quality=rect('.pg-status'),fs=q('.kit-fs')?.getBoundingClientRect()||new DOMRect(),title=rect('.w96-t');
 const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
 const dock=rect('#v3dDock'),views=rect('.pg-dock');
 if(document.documentElement.scrollWidth>innerWidth+1)errors.push('page width');
 if(art.width<240||art.height<200||art.top<title.bottom-1||overlap(art,dock))errors.push('layout');
 if(overlap(bar,quality)||overlap(bar,fs)||overlap(quality,fs)||overlap(views,fs))errors.push('control overlap');
 if(q('.w96-t').scrollWidth>title.width+2)errors.push('title width');
 if(dock.height<100||q('#v3dDock').scrollHeight>dock.height+2&&getComputedStyle(q('#v3dDock')).overflowY==='hidden')errors.push('rail');
 return errors;
}
function pixels(){
 const c=document.querySelector('.pg-art canvas'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
 let hash=0;for(let n=0;n<a.length;n+=136)hash=hash*31+a[n]|0;
 return hash
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling',...(gpu?[]:['--disable-webgl'])]});
 let count=0,failures=0;
 try{
 async function worker(){
 const p=await b.newPage({reducedMotion:'reduce'});await routes(p);
 let errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,100)));
 while(ids.length){
   const id=ids.shift();errors=[];
   try{
     await p.setViewportSize({width:1366,height:820});
     await p.goto('http://localhost/atlas/'+id+'/?calm',{waitUntil:'domcontentloaded',timeout:70000});
     await p.waitForSelector('.pg-switch button:first-child[data-pg-mode=live][aria-pressed=true]',{timeout:16000});
     if(!await p.evaluate(()=>document.querySelector('.pg-art')?.hidden))throw Error('Feature opened before Live');
     await p.locator('.pg-switch [data-pg-mode=studio]').click();
     await p.locator('.pg-panel-toggle').click();
     await p.waitForFunction(gpu=>{
       const c=document.querySelector('.pg-art canvas');
       return document.querySelector('.ax-bar button')&&c?.width>400&&(!gpu||document.querySelector('.pg-status span').textContent==='Detailed 3D')
     },gpu,{timeout:gpu?45000:16000});
     await p.waitForTimeout(250);
     errors.push(...await p.evaluate(inspect));
     const hash=await p.evaluate(pixels);
     await p.evaluate(()=>document.querySelectorAll('.pg-dock button')[2].click());
     const frame=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     await frame();if(!hash||hash===await p.evaluate(pixels))errors.push('static canvas');
     await p.setViewportSize({width:390,height:844});
     // Let the native navigation replace its desktop controls on resize.
     // The 3D render loop and the sheet's resize handler use separate clocks.
     await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>setTimeout(r,220))});
     await frame();
     errors.push(...(await p.evaluate(inspect)).map(e=>'phone '+e));
     const ok=await p.evaluate(()=>{
       const q=s=>document.querySelector(s),live=()=>q('.pg-art').hidden;
       q('.pg-switch [data-pg-mode=live]').click();if(!live())return false;
       q('.pg-switch [data-pg-mode=studio]').click();if(live())return false;
       q('.ax-bar button').click();if(!live())return false;
       q('.pg-panel-toggle').click();return q('#v3dPanel').classList.contains('pg-wide')
     });
     if(!ok)errors.push('live handover')
   }catch(err){errors.push(err.message.slice(0,120))}
   count++;if(errors.length){console.error('FAIL',id,errors);failures++}
   else if(count<=5||!(count%15))console.log('PASS',count,id);
   if(failures>8&&count<15)throw Error('Check early failures')
 }
 }
 await Promise.all(Array.from({length:Number(process.env.PAR)||2},worker));
 console.log('Checked',count,'sheets and',count*2,'layouts. Failures',failures);
 if(failures)process.exitCode=1
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
