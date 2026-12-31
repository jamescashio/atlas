import {catalog as register} from './guide.js?v=23';
import {finishesFor,surface,liveFinish} from "./pbr.js";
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

// Collect only visible exterior materials. An interior, cutaway or scenery
// reference disqualifies a shared material even if it is also on the skin.
function exteriorMaterials(scenes,spec){
 const path=Array.isArray(spec)?spec[0]:spec.path;
 const base=scenes.filter(Boolean)[spec.scene||0];
 const root=String(path).split('.').reduce((o,i)=>o?.children[i],base);
 const omitted=new Set((Array.isArray(spec)?spec[3]:spec.omit)?.map(p=>
   String(p).split('.').reduce((o,i)=>o?.children[i],base)));
 const skin=new Set(),other=new Set();
 function visit(o,outer){
   const d=o.userData;
   const inside=d.isInt||d.inside||d.interior||d.gallery?.inside||d.w44||d.noMeasure||
     d.noAO||o===o.parent?.userData.int||omitted.has(o);
   const eligible=(o===root||outer)&&o.visible&&!inside;
   if(o.isMesh)for(const m of [o.material].flat())(eligible?skin:other).add(m);
   for(const c of o.children)visit(c,eligible)
 }
 for(const sc of scenes)if(sc)visit(sc,false);
 for(const m of other)skin.delete(m);
 return skin
}
// Use the existing live mesh, including the authored paint and cutaway flags.
async function finish(id){
 const {THREE:T,renderer}=W104.view;
 if(!T||!renderer)return;
 const data=await register();
 const {group}=data[id],family=surface(id,group),library=finishesFor(T,renderer);
 const seen=new Set();
 const glass={'a-01':1.96,'a-02':1.13,'a-10':2.6,'p-17':2.62};
 if(renderer.shadowMap?.type===T.PCFSoftShadowMap)renderer.shadowMap.type=T.PCFShadowMap;
 const scenes=[W104.scenes].flat(),skin=exteriorMaterials(scenes,data[id].extract);
 const liveFamily=id==='a-03'?'ram':family;
 for(const scene of scenes){
   scene?.traverse(o=>{
     // The raised markings already clear the apron, which in turn sits
     // above the terrain. A slope-dependent offset pulled the slab over
     // the paint in shallow views, breaking the lines into dark bands.
     const apron=o.userData.apron;
     if(apron?.isMesh&&o.userData.mark&&apron.material.polygonOffset){
       apron.material.polygonOffset=false
     }
     if(!o.isMesh||o.userData.noMeasure||o.userData.noAO)return;
     for(const m of [o.material].flat()){
       if(!m?.isMeshStandardMaterial||seen.has(m)||m.wireframe||m.vertexColors||m.flatShading||m.emissive?.getHex())continue;
       seen.add(m);
       if(m.transparent||m.opacity<1){
         if(m.isMeshPhysicalMaterial&&m.roughness<.1&&m.opacity>.38&&!m.map&&m.envMapIntensity>0){
           m.envMapIntensity=glass[id]??Math.min(2.65,m.envMapIntensity*1.13);
           m.roughness=.04;m.clearcoat=1;m.clearcoatRoughness=.04;m.needsUpdate=true
         }
         continue
       }
       if(m.userData.noGrime||!o.geometry.attributes.uv)continue;
       if(m.normalMap||m.bumpMap||m.roughnessMap){
         if(skin.has(m)&&m.roughness>=.14)liveFinish(m,liveFamily);
         if(family==='ram'&&m.map&&m.roughness>=.36){
           m.roughness=Math.max(.68,m.roughness);
           m.envMapIntensity=Math.min(.64,m.envMapIntensity);
           if(m.isMeshPhysicalMaterial)m.clearcoat=Math.min(.035,m.clearcoat);
           m.needsUpdate=true
         }
         continue
       }
       const color=m.color,black=Math.max(color.r,color.g,color.b)<.035;
       if(m.map&&!m.map.isDataTexture){if(skin.has(m)&&m.roughness>=.25)liveFinish(m,liveFamily);continue}
       if(m.map&&m.map.image?.width!==64)continue;
       const role=black&&m.roughness>.65?'rubber':m.metalness>.65?'titanium':family;
       if(!m.map&&m.roughness<.36&&role!=='titanium')continue;
       const pbr=library.get(role);
       Object.assign(m,pbr,{bumpScale:role==='rubber'?.025:.006});
       if(m.isMeshPhysicalMaterial){
         m.clearcoat=role==='enamel'?1:role==='satin'?.7:role==='ram'?.035:0;
         m.clearcoatRoughness=role==='enamel'?.04:.46
       }
       if(skin.has(m))liveFinish(m,liveFamily);
       m.needsUpdate=true
     }
   })
 }
 addEventListener('pagehide',e=>{if(!e.persisted)library.dispose()},{once:true})
}
export function enhance({id,session,open,read}){
 const stage=$('#v3dStage');if(!stage)return;
 cinema(stage,read);
 let count=0;
 const boot=setInterval(()=>{
   const ready=window.W104?.view&&entries().length;
   if(!ready&&++count<180)return;
   clearInterval(boot);if(!ready)return;
   parts(stage,id,session,open);finish(id).catch(e=>console.warn("Atlas finish",e));
 },100);
}
