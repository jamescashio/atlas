/* From the repository root use node tools/check_drawings.cjs [p-17 x-04 ...].
   Compare SVG text bounds in the drawing's coordinate system in both unit modes.
   Alternate hidden variants and intentionally masked off-page details are excluded.
   Rotated labels, fine tangencies and leader lines require visual review.
   Set STRICT=1 to fail on any candidate, PAR to set concurrent tabs.
   Use CHECKOUT for a local baseline with the same sheet IDs. */
const checkout=process.env.CHECKOUT?require('node:path').resolve(process.env.CHECKOUT):undefined;
async function readLabels(){
 await document.fonts.ready;
 const all=Array.from(document.querySelectorAll('.panel .scroller svg'));
 const check=s=>{
   const b=s.viewBox.baseVal,nodes=[...s.querySelectorAll('text')],text=[];
   for(const [i,n] of nodes.entries()){
     if(n.closest('defs,symbol,clipPath,mask,pattern,[hidden]')||n.style.opacity==='0'||!n.textContent.trim()||getComputedStyle(n).visibility==='hidden')continue;
     const r=n.getBBox();if(!r.width||!r.height)continue;
     const c=s.getCTM(),m=n.getCTM();if(!c||!m||!c.a)continue;
     const a=c.inverse().multiply(m);if(Math.abs(a.b)>.01||Math.abs(a.c)>.01||a.a<=0||a.d<=0)continue;
     const x=r.x*a.a+a.e,y=r.y*a.d+a.f,w=r.width*a.a,h=r.height*a.d;
     if(!Number.isFinite(x+y+w+h))continue;
     text.push({i,t:n.textContent.trim().slice(0,46),x:x|0,y:y|0,w:w|0,h:h|0})
   }
   const pairs=[],clip=[];
   for(let j=0;j<text.length;j++){
    const t=text[j];
    if(!nodes[t.i].closest('[clip-path]')&&(t.x<b.x-3||t.x+t.w>b.x+b.width+3||t.y<b.y-3||t.y+t.h>b.y+b.height+3)&&b.width>0)clip.push(t);
    for(let k=0;k<j;k++){
     const p=text[k],dx=Math.min(t.x+t.w,p.x+p.w)-Math.max(t.x,p.x),dy=Math.min(t.y+t.h,p.y+p.h)-Math.max(t.y,p.y);
     if(nodes[t.i].closest('[clip-path]')!==nodes[p.i].closest('[clip-path]'))continue;
     if(dx>Math.max(3,.27*Math.min(t.w,p.w))&&dy>.62*Math.min(t.h,p.h)&&t.t!==p.t)pairs.push([p,t])
    }
   }
   return {id:s.id,n:text.length,pairs:pairs.slice(0,8),clip:clip.slice(0,8)};
 };
 const frames=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const imp=all.map(check);
 window.__setUnits?.('met',true);
 await frames();
 const met=all.map(check);
 return {total:all.length,n:imp.reduce((s,i)=>s+i.n,0),imp:imp.filter(q=>q.pairs.length||q.clip.length),met:met.filter(q=>q.pairs.length||q.clip.length),mode:window.__unitsMode?.()};
}
module.exports={readLabels};
if(require.main===module)(async()=>{
 const {chromium}=require('playwright'),{routes}=require('./inspect.cjs');
 const todo=process.argv.slice(2),full=!todo.length;let count=0,labels=0,review=0;if(!todo.length)todo.push(...Object.keys(require('../study/catalog.json')));
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 async function worker(){while(todo.length){
 const k=todo.shift(),p=await b.newPage({viewport:{width:1280,height:840},reducedMotion:'reduce'});
 try{await routes(p,checkout);
 await p.goto('http://localhost/atlas/'+k+'/?calm',{waitUntil:'domcontentloaded',timeout:45000});
 await p.waitForFunction(()=>window.__setUnits&&document.querySelector('.panel .scroller svg text')&&document.querySelector('.as-trigger'),null,{timeout:18000});
 const value=await p.evaluate(readLabels);
 count+=value.total;labels+=value.n;
 if(!value.total||!value.n||value.mode!=='met')process.exitCode=1;
 if(value.imp.length||value.met.length)review++;
 console.log(JSON.stringify({k,...value}))
 }catch(e){process.exitCode=1;console.log(JSON.stringify({k,fail:e.message.slice(0,100)}))}
 finally{await p.close()}
 }}
 try{await Promise.all(Array.from({length:Number(process.env.PAR)||2},worker));
 if(full&&count!==606)process.exitCode=1;
 console.error(count,'drawings,',labels,'horizontal labels,',review,'sheets with review candidates');
 if(process.env.STRICT&&review)process.exitCode=1;}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
