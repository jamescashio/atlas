// One inspector, two views. The sheet retains its original scene, narration
// and transport. The isolated model uses the same renderer as the museum.
import {folio} from './folio.js?v=24';
import {catalog as register,installCue} from './guide.js?v=23';
import {companion} from './companion.js?v=20';
import {studioTools} from './studio.js?v=23';
const q=s=>document.querySelector(s);
function button(label,fn,parent){
 const b=document.createElement('button');b.type='button';b.textContent=label;
 b.addEventListener('click',fn);parent.append(b);return b
}
export function install(ctx){
 const {id,read,save,session,stage,panel,query,open}=ctx;
 // The original scene uses a separate, pre-existing mesh. Close the
 // same two joins there without editing or replacing its animation rig.
 let bridge;
 async function originalFairings(){
   if(bridge||id!=='a-23')return;
   const {quesst}=await import('./quesst.js?v=22');
   for(let n=0;n<100&&!window.W104?.view;n++)await new Promise(r=>setTimeout(r,120));
   const model=[window.W104?.scenes].flat()[0]?.children?.[5];
   if(!model?.userData.wing2||bridge)return;
   const T=window.W104.view.THREE||await import('three');
   bridge=quesst(T,model,new Set(),true);
   if(bridge)model.add(bridge)
 }
 if(window.top!==window||panel.querySelector('.pg-switch'))return;
 const title=panel.querySelector('.w96-t'),links=title.querySelector('.ax-links');
 const readings=title.querySelector('.w96-f'),grid=stage.parentElement;
 if(!grid||!links||!readings)return;
 panel.classList.add('pg-lab');grid.append(readings);
 const switcher=document.createElement('div');switcher.className='pg-switch';
 switcher.setAttribute('role','group');switcher.ariaLabel='Model setting';
 links.before(switcher);
 const scene=button('Live scene',()=>select(false),switcher);
 const studio=button('Studio',()=>{if(requested)sheet.resume();else select(true)},switcher);
 scene.dataset.pgMode='live';studio.dataset.pgMode='studio';
 const art=document.createElement('section');art.className='pg-art';art.hidden=true;
 art.innerHTML='<canvas tabindex="0" aria-label="Rotate the 3D model with the arrow keys. Use plus and minus to zoom."></canvas><div class="pg-status"><span></span><select aria-label="Studio graphics quality"><option value="auto">Auto</option><option value="fine">High</option><option value="ultra">Ultra</option><option value="light">Light</option></select></div><div class="pg-selection" hidden><span></span></div><div class="pg-dock" role="group" aria-label="Studio views"></div>';
 const canvas=art.querySelector('canvas'),dock=art.querySelector('.pg-dock'),info=art.querySelector('.pg-status span'),quality=art.querySelector('select'),picked=art.querySelector('.pg-selection');
 const hide=button('Panel',()=>{
   const hidden=panel.classList.toggle('pg-wide');
   hide.ariaPressed=hide.ariaExpanded=String(!hidden);hide.title=hidden?'Show controls':'Hide controls';

   requestAnimationFrame(()=>{window.dispatchEvent(new Event('resize'));engine?.redraw()})
 },links);
 hide.className='pg-panel-toggle';hide.ariaPressed='true';hide.title='Hide controls';hide.ariaLabel='Show or hide control panel';
 hide.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M15 4v16"/></svg>';
 stage.append(art);
 const options={kind:'hangar',frame:0,quality:read('museum-quality','auto')};
 quality.value=options.quality;
 quality.onchange=()=>{options.quality=quality.value;save('museum-quality',quality.value);engine?.change()};
 let engine,starting=false,visible=false,requested=false,failed=false,mode='model';
 const home={az:.65,alt:.35,zoom:1.14,panX:0,panY:0,part:-1,inspect:false,spin:false,eye:false,blue:0,peel:0,solo:false,spread:0,xray:false};
 const modes=[];
 for(const [key,label] of [['model','Perspective'],['side','Side'],['plan','Top'],['xray','X-ray'],['explode','Exploded']]){
   const b=button(label,()=>{
     if(!engine)return;
     extra.cancelLock();mode=key;
     if(key==='xray'||key==='explode'){
       const same=key==='xray'?engine.pose.xray:engine.pose.spread>0;
       engine.set({xray:key==='xray'&&!same,spread:key==='explode'&&!same?.85:0,peel:0,blue:0,eye:false,solo:false},true);
       if(same)mode='model'
     }
     else engine.set(key==='model'?home:{...home,az:0,alt:key==='plan'?Math.PI/2:0,zoom:1},true);
     update()
   },dock);modes.push([key,b])
 }
 const rotate=button('Orbit',()=>engine?.set({spin:!engine.pose.spin}),dock);
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)rotate.hidden=true;
 const inspect=button('Inspect',()=>engine?.set({inspect:!engine.pose.inspect,zoom:1,spin:false},true),picked);
 const clear=button('×',()=>engine?.set({part:-1,inspect:false,zoom:1},true),picked);clear.ariaLabel='Clear selection';
 const small=matchMedia('(max-width:650px)');
 const feature=button('Watch feature',()=>extra.goto(small.matches?'film':'feature'),art);
 feature.className='pg-watch';
 function update(){
   for(const [key,b] of modes)b.ariaPressed=String(mode===key)
 }
 const tools=studioTools(ctx,art,options,()=>engine);
 const extra=companion(ctx,art,options,()=>engine,tools);
 const sheet=folio(ctx,art,options,()=>engine,tools,home,hide);
 installCue(ctx);
 const nameFeature=()=>{feature.ariaLabel=feature.textContent=small.matches?'Watch 60s film':'Watch feature'};
 nameFeature();small.addEventListener('change',nameFeature);
 let restoreInspection;
 links.querySelector('.ax-museum')?.addEventListener('click',()=>{
   if(!requested||!engine)return;
   tools.pause();
   restoreInspection=session.v7Inspection={t:options.frame,kind:options.kind,mode:engine.pose.xray?'xray':engine.pose.spread?'explode':'model',pose:{...engine.pose,spin:false}}
 },true);
 options.onPick=()=>extra.cancelLock();
 function resume(){
   if(!requested||!engine)return;
   const back=session.back15;
   delete session.back15;
   const saved=restoreInspection&&session.v7Inspection!==restoreInspection?session.v7Inspection:null;
   restoreInspection=null;
   if(back||saved){
     sheet.free();
     const p=back||saved.pose||{};
     const delta={spin:false};
     for(const k of ['az','alt','zoom','panX','panY'])if(Number.isFinite(p[k]))delta[k]=p[k];
     if(saved&&!back&&!p.blue&&!p.eye)Object.assign(delta,{xray:p.xray,peel:p.peel,spread:p.spread,part:p.part,inspect:p.inspect});
     const t=back?.t??saved?.t;
     if(Number.isFinite(t))tools.seek(t*360);
     engine.set(delta);
     mode=engine.pose.xray?'xray':engine.pose.spread?'explode':'model';update()
   }
 }
 function state(s){
   tools.status(s);sheet.status(s);
   info.textContent=s.full?'Detailed 3D':s.pending?'Refining':'Compact 3D';
   rotate.ariaPressed=String(s.pose.spin);
   const part=s.parts.find(([k])=>k===s.pose.part);
   picked.hidden=!part;
   if(part)picked.firstChild.textContent=part[1];
   inspect.textContent=s.pose.inspect?'Back':'Inspect'
 }
 function sync(){
   const show=requested&&!failed;
   if(!show&&visible&&id==='a-23'&&!bridge)originalFairings().catch(()=>{});
   if(!show)panel.classList.remove('pg-loading');
   if(!show||q('#atlas-study[open]'))extra.stop();
   studio.ariaPressed=String(show);scene.ariaPressed=String(!show);
   panel.classList.toggle('pg-studio',show);art.hidden=!show;update();
   if(!show||!visible||document.hidden||q('#atlas-study[open]')){
     tools.pause();
     if(engine?.pose.spin)engine.set({spin:false});
     return
   }
   if(engine){
     tools.sync();
     const pref=read('museum-quality','auto');
     if(options.quality!==pref){quality.value=options.quality=pref;engine.change()}
     engine.redraw();return
   }
   if(!starting)start()
 }
 function select(on){
   if(on&&(window.W71||window.AtlasSubTour)?.on){
     q('#tourBtn')?.click()
   }
   if(on&&!requested&&q('#mPlay')?.getAttribute('aria-pressed')==='true')q('#mPlay').click();
   if(!on)sheet.free();
   if(requested!==on){
     const wide=panel.classList.contains('pg-wide');
     panel.classList.toggle('pg-wide',wide);
     hide.ariaPressed=hide.ariaExpanded=String(!wide)
   }
   requested=on;sync()
 }
 async function start(){
   starting=true;info.textContent='Opening';panel.classList.add('pg-loading');
   try{
     const [{lens},catalog]=await Promise.all([import('./lens.js?v=24'),register()]);
     if(!requested||!visible||q('#atlas-study[open]'))return;
     const item=catalog[id];extra.settings(item);
     if(id==='a-02')Object.assign(home,{az:.47,alt:.56,panX:.073,zoom:1.08});
     if(id==='a-10')Object.assign(home,{az:.56,alt:.32,zoom:1.12,panX:.03});
     if(['su','sh'].includes(item.group))Object.assign(home,{az:.52,alt:.27,zoom:.99});
     if(['ms','de'].includes(item.group))Object.assign(home,{az:.4,alt:.26,zoom:1});
     await sheet.setup(item).catch(e=>console.warn('Feature caption unavailable',e));
     if(!requested||!visible||q('#atlas-study[open]'))return;
     engine=await lens(ctx,item,canvas,options,state);
     engine.set(home);
     if(query.has('hangar')&&requested)tools.hangar();
     else if(query.has('wallpaper')&&requested)panel.querySelector('.px-ambient').click()
   }catch(err){
     failed=true;studio.disabled=true;studio.title='Reconnect to load the studio';sync();console.warn('Using original scene',err)
   }finally{starting=false;panel.classList.remove('pg-loading')}
 }
 // Do not let studio gestures reach the original camera or shortcut keys.
 for(const type of ['click','pointerdown','pointermove','pointerup','wheel','dblclick','touchstart','touchmove','keydown'])art.addEventListener(type,e=>e.stopPropagation());
 function useLive(){if(requested)select(false)}
 window.addEventListener('keydown',e=>{
   if(!requested||!visible||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]')||
      e.target.closest?.('input,textarea,select,button,a,[contenteditable]')||stage.classList.contains('px-wall'))return;
   if((e.code==='Space'||e.key.toLowerCase()==='p')&&(e.target===document.body||panel.contains(e.target))){
     e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)tools.toggle()
   }
 },true);
 const liveControls='#v3dDock .w96-p button,#v3dDock .w96-p input,#v3dDock .w96-p select,.transport,#v3dStage .ax-bar button:not(.fx-launch),.ax-camera,.rtm-btn,.chr-cine,[data-k="demo"],#selCard';
 document.addEventListener('click',e=>{if(e.target.closest?.(liveControls)&&(e.isTrusted||e.target.closest('.ax-bar,.transport,.demo,.chr-cine')))useLive()},true);
 document.addEventListener('pointerdown',e=>{if(e.target.closest?.('.transport,.ax-camera,#v3dDock .w96-p input'))useLive()},true);
 document.addEventListener('change',e=>{if(e.target.closest?.(liveControls)&&(e.isTrusted||e.target.closest('.ax-bar,.transport,.demo,.chr-cine')))useLive()},true);
 document.addEventListener('keydown',e=>{
   if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!q('dialog[open]')&&!e.target.closest?.('input,textarea,select,.pg-art,.px-side,.px-clock,button,a')&&/^[tr]$/i.test(e.key))useLive()
 },true);
 addEventListener('atlas-chapter',()=>{if((window.W71||window.AtlasSubTour)?.on)useLive()});
 let studyOpen=document.documentElement.classList.contains('as-show');
 new MutationObserver(()=>{
   const open=document.documentElement.classList.contains('as-show');
   if(open!==studyOpen){studyOpen=open;if(!open)resume();sync()}
 }).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',sync);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(stage);
 // A plain sheet always starts on the original outdoor stage.
 requested=query.has('studio')||query.has('hangar')||query.has('wallpaper');
 const live=()=>window.W104?.view;
 const hydrated=()=>{
   if(!live())return;
   const {camera}=live();
   if(camera?.isPerspectiveCamera&&['a-01','a-02'].includes(id)){
     const initial=camera.fov;
     const fit=()=>{
       const ratio=stage.clientWidth/stage.clientHeight;
       if(!ratio)return;
       const span=small.matches?(id==='a-02'?1.8:1.56):1.42;
       camera.fov=2*Math.atan(Math.tan(initial*Math.PI/360)*Math.max(1,span/ratio))*180/Math.PI;
       camera.updateProjectionMatrix();
     };
     const observer=new ResizeObserver(fit);observer.observe(stage);fit();
     addEventListener('pagehide',()=>observer.disconnect(),{once:true});
   }
   panel.classList.add('pg-ready');
   clearInterval(wait);
 };
 const wait=setInterval(hydrated,80);
 setTimeout(()=>{clearInterval(wait);panel.classList.add('pg-ready')},18000);
 addEventListener('pagehide',()=>clearInterval(wait),{once:true});
 hydrated();
 sync();
}
