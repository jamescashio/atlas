/* Work with the live scene's authored selection, shot and narration paths.
   Do not create a second speech queue, or time speech from a camera move. */
const $=s=>document.querySelector(s);
const motion=matchMedia('(prefers-reduced-motion:reduce)');
const drawings=()=>[...document.querySelectorAll('.panel .scroller svg')].filter(x=>x.id&&!x.closest('dialog'));
export function entries(){
 return [...document.querySelectorAll('#v3dStage .hot button,#v3dHot button')].map(b=>{
   const match=b.getAttribute('aria-label')?.match(/^(\d+)[. ]+\s*(.*)/);
   return match&&{b,n:match[1],name:match[2]};
 }).filter(Boolean).sort((a,b)=>a.n-b.n);
}
export function choose(n){
 const item=entries().find(x=>x.n===String(n));
 if(!item)return false;
 const card=$('#selCard');
 if(card.hidden||$('#scNum').textContent.trim()!==item.n)item.b.click();
 if(item.b.matches('.hot-b'))card.querySelector('[data-act=focus]')?.click();
 return true;
}
// Some early drawings use text leaders instead of numbered balloons.
const tags={
 'x-04':{ga:{'PAYLOAD BAY 7':10,'TILE LINE':3,'SERVICE MODULE':13,'DOORS OPEN':11,'BLACK TILES':3,'NOZZLE':9,'BODY FLAP':7}},
 'a-04':{ga:{'F130':5,'TF33':6,'OUTRIGGER':11}}
};
export function calls(id,svg){
 const numbers=[...svg.querySelectorAll('[data-n]')].map(el=>[el,el.dataset.n]);
 const table=tags[id]?.[svg.id];
 if(table)for(const text of svg.querySelectorAll('text')){
   const key=Object.keys(table).find(k=>text.textContent.trim().startsWith(k));
   if(key)numbers.push([text,String(table[key])]);
 }
 return numbers;
}
function parts(stage,id,session,open){
 const card=$('#selCard'),toggle=stage.querySelector('.ax-bar button');
 if(!card||!toggle)return;
 let items=entries();if(!items.length)return;
 const row=document.createElement('div');row.className='ax-parts';row.hidden=true;
 row.innerHTML='<select aria-label="Focus on a component"></select><button aria-label="Previous component">‹</button><button aria-label="Next component">›</button>';
 const pick=row.firstChild;
 pick.add(new Option('Inspect '+items.length+' parts',''));pick.firstChild.disabled=true;
 for(const x of items)pick.add(new Option(x.n+' · '+x.name,x.n));
 pick.value='';
 const action=document.createElement('button');action.type='button';action.className='ax-match';
 action.textContent='Drawing';action.hidden=true;card.querySelector('.sc-a')?.prepend(action);
 stage.append(row);
 const active=()=>card.hidden?'':$('#scNum').textContent.trim();
 function reflect(){
   const n=active();pick.value=n;
   row.hidden=toggle.ariaPressed!=='true';
   if(!n){action.hidden=true;return}
   const figs=drawings();
   const i=figs.findIndex(svg=>calls(id,svg).some(([,key])=>key===n));
   action.hidden=i<0;action.onclick=e=>{
     e.stopPropagation();session.drawing=i;session.part=n;session.tab='draw';open();
   };
 }
 const observer=new MutationObserver(reflect);
 observer.observe(toggle,{attributes:true,attributeFilter:['aria-pressed']});
 observer.observe(card,{attributes:true,attributeFilter:['hidden']});
 observer.observe($('#scNum'),{childList:true,subtree:true,characterData:true});
 reflect();
 pick.onchange=()=>choose(pick.value);
 function step(d){
   const i=items.findIndex(x=>x.n===active());
   choose(items[(i<0?(d<0?items.length-1:0):(i+d+items.length)%items.length)].n);
 }
 row.children[1].onclick=()=>step(-1);row.children[2].onclick=()=>step(1);
 for(const type of ['pointerdown','click','dblclick','mousedown','touchstart','keydown'])row.addEventListener(type,e=>e.stopPropagation());
 // The first two sheets separate "select" from "focus" on the numbered pins.
 stage.addEventListener('click',e=>{
   if(e.isTrusted&&e.target.closest('.hot-b')&&active())card.querySelector('[data-act=focus]')?.click();
 });
 const n=session.query.get('part');
 if(n&&!session.query.has('study')&&!session.query.has('demo')&&items.some(x=>x.n===n)){
   if(toggle.ariaPressed!=='true')toggle.click();
   choose(n);
 }
}

// A slow optical push and release on stationary beats, synchronized with the
// native chapter clock. Keep authored chase shots and split screens untouched.
function cinema(stage,read){
 let raf=0,base,cam,prior,fade;
 function reset(){
   cancelAnimationFrame(raf);fade?.cancel();
   if(cam&&cam.zoom===prior){cam.zoom=base;cam.updateProjectionMatrix()}
   cam=null;
 }
 function start(e){
   reset();
   const t=window.W71||window.AtlasSubTour,i=e.detail,beat=t?.activeBeats?.()?.[i];
   if(!beat||motion.matches||!read('cinema',true)||i<0||!t.on)return;
   const camera=window.W104?.view?.camera;
   if(!camera?.isPerspectiveCamera)return;
   const host=stage.querySelector('#v3dCanvas');
   if(host&&!beat.pip&&beat.k!=='play'&&i>0)fade=host.animate([{filter:'brightness(.73)'},{filter:'brightness(1)'}],{duration:500,easing:'ease-out'});
   if(beat.pip||['play','mission','chase'].includes(beat.k))return;
   cam=camera;base=prior=cam.zoom;
   let time=0,last=performance.now();
   const duration=Math.max(2400,Number(beat.ms)||5000);
   function tick(now){
     if(!t.on||motion.matches||!read('cinema',true)||cam.zoom!==prior||!stage.isConnected){reset();return}
     if(!document.hidden&&!window.W103?.held&&!window.AtlasReader?.suspended){
       time+=Math.max(0,Math.min(100,now-last));
       const k=Math.min(1,time/duration);
       prior=base*(1+(beat.k==='part'?.055:.032)*Math.sin(Math.PI*k)**2);
       cam.zoom=prior;cam.updateProjectionMatrix();
       if(k===1){reset();return}
     }
     last=now;raf=requestAnimationFrame(tick);
   }
   raf=requestAnimationFrame(tick);
 }
 addEventListener('atlas-chapter',start);
 addEventListener('pagehide',reset);
 stage.addEventListener('pointerdown',reset,true);
}

// Directional metal grain and subtle wear at UV boundaries. Restrict the
// effect to unmarked paint or metal. Respect the artist's glass and decals.
function texture(T,metal){
 const N=128,data=new Uint8Array(4*N*N);
 let seed=190473;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>16)/65536;
 for(let y=0;y<N;y++){
   const streak=metal?rnd()*48:0;
   for(let x=0;x<N;x++){
     const i=4*(y*N+x),d=Math.min(x,y,N-1-x,N-1-y);
     const weather=4*Math.sin(x*.14+y*.033)+3*Math.cos(y*.19-x*.08);
     const v=metal?168+streak+25*rnd():236+12*rnd()+weather-(d===0?16:d===1?6:0);
     data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;
   }
 }
 const map=new T.DataTexture(data,N,N);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;return map;
}
function finish(id){
 const {THREE:T,renderer}=W104.view;
 const light=window.W108?.on||window.__ARGUS_SOFT||matchMedia('(pointer:coarse),(max-width:700px)').matches;
 const seen=new Set();
 let paint,metal;
 const glass={'a-01':1.96,'a-02':1.13,'a-10':2.6,'p-17':2.62};
 if(renderer.shadowMap?.type===T.PCFSoftShadowMap)renderer.shadowMap.type=T.PCFShadowMap;
 for(const sc of [W104.scenes].flat()){
   if(!sc)continue;
   if(sc.environment&&sc.environmentIntensity>0&&sc.environmentIntensity<.9){
     sc.environmentIntensity*=id==='x-04'?1.22:1.085;
   }
   sc.traverse(o=>{
     if(!o.isMesh||o.userData.noMeasure||o.userData.noAO)return;
     for(const m of [o.material].flat()){
       if(!m?.isMeshStandardMaterial||seen.has(m)||m.wireframe||m.vertexColors||m.flatShading||m.emissive?.getHex())continue;
       seen.add(m);
       if(m.transparent||m.opacity<1){
         if(m.isMeshPhysicalMaterial&&m.roughness<.1&&m.opacity>.38&&!m.map&&m.envMapIntensity>0){
           m.envMapIntensity=glass[id]??Math.min(2.65,m.envMapIntensity*1.13);
           if(!light){m.clearcoat=Math.max(.34,m.clearcoat);m.clearcoatRoughness=.09;m.needsUpdate=true}
         }
         continue;
       }
       if(m.userData.noGrime||!o.geometry.attributes.uv||m.normalMap||m.bumpMap||m.roughnessMap)continue;
       if(m.map?.isDataTexture&&m.map.image?.width===64&&m.map.image?.height===64&&m.metalness<.65){
         if(!light)m.map=paint??=texture(T,false);
         m.roughnessMap=m.map;m.roughness=Math.max(.39,Math.min(.94,m.roughness*1.015));m.needsUpdate=true;
       }else if(!light&&!m.map&&m.metalness>=.68&&m.roughness>=.19&&m.roughness<.7){
         m.roughnessMap=metal??=texture(T,true);m.needsUpdate=true;
       }
     }
   });
 }
}
export function enhance({id,session,open,read}){
 const stage=$('#v3dStage');if(!stage)return;
 cinema(stage,read);
 let count=0;
 const boot=setInterval(()=>{
   const ready=window.W104?.view&&entries().length;
   if(!ready&&++count<180)return;
   clearInterval(boot);if(!ready)return;
   parts(stage,id,session,open);finish(id);
 },100);
}
