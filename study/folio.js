// Each technical sheet has one player, one set of blueprints and one
// timeline. The feature camera releases immediately on a manual gesture.
import {features} from './guide.js?v=23';
import {zoneFor,spotlight} from './focus.js?v=22';
import {direction,environment} from './cinema.js?v=21';

const firstDraw={'s-03':'profPanel','a-16':'lnPanel','s-13':'ndPanel','x-03':'linePanel',
 'l-03':'trlPanel','l-10':'lnPanel','e-01':'champPanel','e-02':'towerPanel','e-03':'hsPanel','i-01':'famPanel'};
export function folio(ctx,art,options,get,tools,home,panelButton){
 const {id,panel,query}=ctx;
 const canvas=art.querySelector('canvas'),app=document.getElementById('app');
 const rail=panel.querySelector('.px-clock'),grid=ctx.stage.parentElement;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const link=document.createElement('a');
 link.addEventListener('click',e=>{
   const plate=app.querySelector('.fl-plate');if(!plate)return;
   e.preventDefault();e.stopPropagation();
   if(location.hash!==link.hash)history.pushState(null,'',link.hash);
   const y=plate.getBoundingClientRect().top+scrollY;
   const offset=['.chr-bar','nav.w96-nav'].reduce((n,k)=>n+(app.querySelector(k)?.offsetHeight||0),12);
   window.scrollTo({top:y-offset,behavior:reduced.matches?'instant':'smooth'})
 });
 link.className='fl-print';link.textContent='Blueprint ↓';
 const focus=document.createElement('div');
 focus.className='fl-story';
 focus.innerHTML='<strong></strong><span></span>';
 const name=focus.firstChild,words=focus.lastChild;
 const zoom=document.createElement('div');
 zoom.className='fl-zoom';zoom.setAttribute('role','group');zoom.ariaLabel='Camera';
 zoom.innerHTML='<button title="Zoom out" aria-label="Zoom out">−</button><button title="Fit the whole model" aria-label="Fit the whole model">Fit</button><button title="Zoom in" aria-label="Zoom in">+</button>';
 art.append(zoom);
 const links=panel.querySelector('.ax-links');
 links.prepend(link);
 panelButton.replaceChildren(document.createTextNode('Tools'));
 panelButton.setAttribute('aria-controls','v3dDock');
 panelButton.setAttribute('aria-label','Show or hide model tools');
 panelButton.title='More views, lighting and model controls';
 panel.querySelector('.pg-switch button').textContent='Feature';
 rail.append(focus);
 const guideButton=document.createElement('button');
 guideButton.className='fl-follow';guideButton.textContent='Resume camera';
 guideButton.hidden=true;art.append(guideButton);
 // Move, never clone, the actual interactive plate. Keep the IDs, layer
 // toggles, links and scale tools that the original sheet already owns.
 function place(){
   const nav=app.querySelector('nav.w96-nav');
   const hero=app.querySelector('#hero,header.hero');
   let plate=document.getElementById(firstDraw[id]||'gaPanel');
   if(!plate)plate=[...app.querySelectorAll('section.panel')].find(n=>n!==panel&&n.querySelector('.cadbar,.scroller svg'));
   if(!plate||!nav||!hero||plate===panel)return false;
   const top=n=>{while(n&&n.parentElement!==app)n=n.parentElement;return n};
   const leaf=top(plate),intro=top(hero);
   if(!leaf||!intro||leaf===intro)return false;
   if(!plate.id)plate.id='sheet-blueprint';
   link.href='#'+plate.id;
   if(leaf!==nav.nextElementSibling)nav.after(leaf);
   leaf.classList.add('fl-plate');
   const key=nav.querySelector('a[href="#'+plate.id+'"]'),first=nav.querySelector('a[href="#v3dPanel"]');
   if(first&&key&&key!==first)first.after(key);
   if(intro.parentElement===app){
     const readings=grid.querySelector('.w96-f');
     if(readings){intro.before(readings);readings.classList.add('fl-values')}
   }
   return true
 }
 if(!place()){
   let n=0;const wait=setInterval(()=>{if(place()||++n>45)clearInterval(wait)},160)
 }
 let started=false,ready=false,manual=false,story,dir,shown=-1;
 const initial=!query.has('calm')&&!query.has('demo')&&!query.has('tour')&&!query.has('hangar')&&
   !query.has('wallpaper')&&!ctx.session.tab&&!location.hash&&!reduced.matches;
 function status(s){
   ready=s.full||(!s.pending&&(!s.web||options.quality==='light'));
   if(!ready||started||!story||!get())return;
   started=true;
   if(initial&&!manual&&!art.hidden&&!document.hidden&&!document.querySelector('dialog[open]')){
     options.onTime(0);tools.toggle()
   }
 }
 function free(){
   manual=true;
   if(options.preview)options.preview.enabled=false;
   guideButton.hidden=!story;
 }
 function reset(){
   if(!get())return;
   free();tools.pause();options.lock='';
   const follow=panel.querySelector('.px-camera select');if(follow)follow.value='';
   get().set(home,true)
 }
 function resume(){
   if(!get()||!story)return;
   manual=false;guideButton.hidden=true;options.preview.enabled=true;options.lock='';
   const follow=panel.querySelector('.px-camera select');if(follow)follow.value='';
   get().set(home);
   if(options.frame>=.999)tools.seek(0);
   else options.onTime(options.frame);
   if(!options.preview.running)tools.toggle()
 }
 guideButton.onclick=resume;
 zoom.children[1].onclick=reset;
 for(const [i,k] of [[0,1/1.25],[2,1.25]])zoom.children[i].onclick=()=>{
   free();const engine=get();if(engine)engine.set({zoom:Math.max(.42,Math.min(6,engine.pose.zoom*k)),spin:false})
 };
 for(const type of ['pointerdown','wheel','keydown','touchstart'])canvas.addEventListener(type,free,{capture:true,passive:true});
 panel.addEventListener('click',e=>{
   if(e.target.closest('.pg-dock,.pg-selection,.px-stops,.pt-more,.px-ambient'))free()
 },true);
 panel.addEventListener('change',e=>{if(e.target.closest('.px-camera,.pt-more'))free()},true);
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.classList.contains('pg-studio')&&!panel.classList.contains('pg-wide')&&!e.target.closest('.pt-box')){
   panelButton.click();panelButton.focus()
 }});
 // A new user selection must not be interrupted by late mesh refinement.
 rail.addEventListener('pointerdown',()=>{started=true},true);
 const mark=options.onTime;
 async function setup(item){
   const entry=(await features())[id];if(!entry)return;
   const zone=zoneFor(id,entry);
   story=entry;name.textContent=entry.title;
   const kind=environment(id,item);
   dir=direction(id,entry,kind,zone.slice());
   const preview=options.preview={zone,kind:entry.kind,layer:'surface',weather:'auto',studio:true,enabled:!manual,
     time:0,running:false,paint(g,frame,info){
       const t=info.time;
       if(t<.12||t>.91||manual||info.suppressExterior)return;
       g.save();g.globalAlpha=Math.min(1,(t-.12)*12,(.91-t)*12);
       spotlight(g,frame,info,id);g.restore()
     }};
   options.onTime=t=>{
     mark?.(t);preview.time=t;
     preview.layer=t<.55||t>.85?'clean':entry.kind==='return'?'heat':'flow';
     const index=t<.55?0:1;
     if(index!==shown){shown=index;words.textContent=entry.lines[index]||entry.lines[0]}
     if(!get()||manual||!preview.enabled)return;
     const p=dir.at(t,true),phase=Math.sin(Math.PI*t)**2;
     // Let the aircraft fill the frame, then ease toward its signature
     // feature. Never take over the camera after a drag, pinch or zoom.
     if(id==='a-23'){p.zoom+=.91*phase;p.panX=-.04*phase;p.alt+=.07*phase}
     const k=Math.min(1,Math.max(0,Math.min((t-.16)/.25,(.98-t)/.14))),mix=k*k*(3-2*k);
     p.zoom*=1+.34*mix;
     if(id==='a-02'||id==='l-02'||id==='s-01'||id==='s-02'){
       preview.peel=mix*(id==='a-02'?.66:.48)
     }
     for(const key of ['az','alt','panX','panY','zoom'])p[key]=home[key]+(p[key]-home[key])*mix;
     get().set(p)
   };
   options.onTime(0)
 }
 panel.classList.add('fl-sheet','pg-wide');
 panelButton.ariaPressed='false';panelButton.ariaExpanded='false';
 return {setup,free,resume,status}
}
