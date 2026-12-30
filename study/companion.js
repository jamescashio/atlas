// The display clock runs from 0 to 1 across all rigs. Stop labels identify
// what is visible, without assigning real-world duration to the animation.
const stops={
 'a-10':[[.04,'On deck'],[.34,'Fan door'],[.57,'Nozzle turn'],[.77,'Hover']],
 'a-02':[[.03,'On deck'],[.29,'Gear up'],[.5,'Elevons'],[.68,'Split tips']],
 'l-04':[[.08,'Vertical lift'],[.38,'Gear up'],[.56,'Conversion'],[.88,'Cruise']],
 'x-04':[[.03,'Solar array'],[.22,'Bay doors'],[.81,'Gear down'],[.96,'Touchdown']],
 's-05':[[.1,'Deck lift'],[.32,'Launch lane'],[.61,'Deck run'],[.89,'Liftoff']]
};
const defaults={ac:'sky',dr:'sky',sh:'sea',su:'underwater',la:'ground'};
const recommended=id=>id==='x-04'?'orbit':id==='x-03'?'sea':id==='x-01'?'sky':null;
const button=(label,fn,parent)=>{
 const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;parent.append(b);return b
};
export function companion(ctx,art,options,get,tools){
 const {id,panel,stage,session,open}=ctx,rail=panel.querySelector('#v3dDock');
 const side=document.createElement('section');
 side.className='px-side';side.ariaLabel='Exhibit controls';
 side.innerHTML=`<div class="px-direct">
 <button class="px-film"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16l14-8z"/></svg>Watch film <span>60 s</span></button>
 <button class="px-collapse" aria-label="Show or hide studio tools" aria-expanded="true" title="Show or hide studio tools"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l7-7 7 7"/></svg></button></div>
 <div class="px-body">
 <div class="px-group"><h3>Jump to</h3><div class="px-stops"></div></div>
 <div class="px-group px-camera">
 <label>Follow<select aria-label="Follow a component"><option value="">Whole model</option></select></label>
 <label>Setting<select aria-label="Studio setting"><option value="hangar">Studio</option></select></label>
 </div>
 <div class="px-links"><button data-where="generations">Then &amp; now</button><button data-where="documentary">Collections</button><button class="px-ambient">Wallpaper</button></div>
 <div class="px-series" hidden><h3>Guided collections</h3></div>
 </div>`;
 rail.append(side);
 const $=s=>side.querySelector(s),spot=$('.px-stops'),follow=$('[aria-label="Follow a component"]'),sky=$('[aria-label="Studio setting"]');
 const collapse=$('.px-collapse');
 collapse.onclick=()=>{
   const hidden=side.classList.toggle('is-folded');
   collapse.ariaExpanded=String(!hidden)
 };
 const sets={'hangar':'Studio','sky':'Sky','runway':'Runway','ground':'Terrain','orbit':'Orbit','sea':'Open sea','underwater':'Underwater'};
 function settings(item){
   const choice=recommended(id)||defaults[item.group]||'ground';
   const available=new Set([choice]);
   if(['ac','dr'].includes(item.group)||id==='x-04')available.add('runway');
   if(item.group==='su')available.add('sea');
   for(const k of available)sky.add(new Option(sets[k],k))
 }
 sky.onchange=()=>{options.kind=sky.value;get()?.redraw()};
 function cancelLock(){
   if(!options.lock)return;
   options.lock='';follow.value='';get()?.redraw()
 }
 follow.onchange=()=>{
   options.lock=follow.value;
   get()?.set({zoom:1,panX:0,panY:0,part:-1,inspect:false,solo:false,spin:false,eye:false})
 };
 // Bounded stops from native motion intervals. A rigid model gets rotation
 // stops and no pretend moving joints.
 let points=[],last=-1;
 function mark(t){
   if(!points.length)return;
   const near=points.reduce((best,p,i)=>Math.abs(p[0]-t)<Math.abs(points[best][0]-t)?i:best,0);
   const active=Math.abs(points[near][0]-t)<.07?near:-1;
   if(active===last)return;last=active;
   points.forEach(([at],i)=>spot.children[i].ariaPressed=String(i===active&&Math.abs(at-t)<.07));
 }
 function build(regions=[],interval){
   const labels=[...new Set(regions.map(r=>r.label).filter(Boolean))];
   if(!labels.includes(options.lock))cancelLock();
   follow.replaceChildren(new Option('Whole model',''),...labels.map(k=>new Option(k,k)));
   follow.value=options.lock||'';follow.parentElement.hidden=!labels.length;
   let entries=labels.length?stops[id]:null;
   if(!entries&&labels.length&&interval&&!options.sections){
     const cues=labels.slice(0,12).map(label=>{const [a,b]=interval(label);return [a+(b-a)*.68,label]});
     const unique=[];
     for(const p of cues.sort((a,b)=>a[0]-b[0]))if(!unique.some(q=>Math.abs(p[0]-q[0])<.13)&&p[0]>.12&&p[0]<.94)unique.push(p);
     entries=[[0,'Start'],...unique.slice(0,2),[1,'End']];
   }
   points=entries||[[0,'Start'],[.25,'25%'],[.5,'50%'],[.75,'75%']];
   last=-1;spot.replaceChildren();
   for(const [t,label] of points){
     const b=button(label,()=>{tools.pause();tools.seek(t*360);get()?.redraw()},spot);
     b.title=label+' · '+(t*12).toFixed(1)+' s'
   }
   mark(options.frame)
 }
 options.onRegions=build;options.onTime=mark;
 build();
 function goto(room,series){
   if(!get())return;
   tools.pause();tools.dismiss();
   if(room==='documentary')session.v8Doc=series?{reel:'series-'+series,t:0}:null;
   if(room==='film'||room==='feature'){
     session.movie15=room==='film';session.fromStudio15=true;
     const {az,alt,zoom,panX,panY}=get().pose;
     session.resume15=room==='feature'&&options.frame>0?{t:options.frame,az,alt,zoom,panX,panY}:null;
     room='feature'
   }
   session.tab='museum';session.room=room;open()
 }
 $('.px-film').onclick=()=>goto('film');
 $('[data-where=generations]').onclick=()=>goto('generations');
 const series=$('.px-series'),choose=$('[data-where=documentary]');
 choose.ariaExpanded='false';
 choose.onclick=()=>{series.hidden=!series.hidden;choose.ariaExpanded=String(!series.hidden);if(!series.hidden)series.scrollIntoView({block:'nearest'})};
 for(const [key,name] of [['stealth','The Evolution of Stealth'],['silent','Silent Hunters'],['space','The Space Frontier'],['','All collections']])button(name,()=>goto('documentary',key),series);
 const tool=document.createElement('div');tool.className='px-leave';tool.hidden=true;stage.append(tool);
 let mix,idle,old,owns=false,wall=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function wake(){
   if(!wall)return;clearTimeout(idle);tool.classList.remove('quiet');
   if(!reduced.matches)idle=setTimeout(()=>{if(!tool.matches(':focus-within'))tool.classList.add('quiet')},2800)
 }
 function stop(){
   if(!wall)return;
   wall=false;clearTimeout(idle);
   stage.classList.remove('px-wall');document.documentElement.classList.remove('px-takeover');
   tool.hidden=true;mix?.destroy();mix=null;tool.replaceChildren();
   const exit=owns&&document.fullscreenElement===stage?document.exitFullscreen().catch(()=>{}):Promise.resolve();
   owns=false;
   options.lock=old.lock;get()?.set(old.pose);
   exit.then(()=>requestAnimationFrame(()=>{
     const trigger=$('.px-ambient');
     if(!wall&&trigger?.isConnected&&!document.querySelector('dialog[open]'))trigger.focus({preventScroll:true})
   }))
 }
 async function wallpaper(){
   if(wall||!get())return;
   wall=true;tools.pause();tools.dismiss();
   old={pose:{...get().pose},lock:options.lock};
   options.lock='';get().set({part:-1,solo:false,inspect:false,peel:0,xray:false,spin:!reduced.matches,eye:false,panX:0,panY:0,spread:0,zoom:1,blue:0,alt:.28});
   tool.hidden=false;stage.classList.add('px-wall');document.documentElement.classList.add('px-takeover');
   const rotate=button(reduced.matches?'Orbit':'Pause',()=>{
     const v=!get().pose.spin;
     get().set({spin:v});rotate.textContent=v?'Pause':'Orbit'
   },tool);
   rotate.hidden=reduced.matches;
   button('Exit wallpaper',stop,tool);
   if(!document.fullscreenElement&&stage.requestFullscreen){
     owns=true;stage.requestFullscreen().catch(()=>{owns=false})
   }
   wake();
   try{
     const {ambientMusic}=await import('./soundstage.js?v=20');
     if(wall&&!mix)mix=ambientMusic(tool)
   }catch{}
 }
 for(const e of ['pointermove','pointerdown','focusin','keydown'])stage.addEventListener(e,wake,true);
 stage.addEventListener('pointerup',()=>{if(wall&&tool.firstChild)tool.firstChild.textContent=get().pose.spin?'Pause':'Orbit'},true);
 tool.addEventListener('click',e=>e.stopPropagation());
 window.addEventListener('keydown',e=>{if(wall&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();stop()}},true);
 document.addEventListener('fullscreenchange',()=>{if(wall&&owns&&!document.fullscreenElement)stop()});
 window.addEventListener('pagehide',stop);
 $('.px-ambient').onclick=wallpaper;
 return {goto,settings,cancelLock,stop,build}
}
