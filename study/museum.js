import {enter as search} from './finder.js?v=23';
import {lens} from './lens.js?v=23';
import {routePanel,places,records,archive} from './visit.js?v=23';

import {hall} from './hall.js?v=22';
import {curator,evolution,scale} from './research.js?v=22';
import {duet} from './duet.js?v=23';
import {documentary} from './documentary.js?v=23';
import {calibrate} from './calibrate.js?v=22';
import {film} from './feature.js?v=23';
import {report,features} from './guide.js?v=23';
import {partNames,partNote} from './parts.js?v=20';
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const btn=(text,fn)=>{const b=make('button',text);b.type='button';b.onclick=fn;return b};
const defaults={kind:'hangar',quality:'auto'};
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const descriptions={
 'a-01':['Trace the shoulder from the nose into the diamond wing.','The gold-tinted canopy lifts away with the illustrated crew area.','The wing panels and trailing surfaces are grouped together.','Compare the outward cant of the twin fins.','Follow the flat rear silhouette on either side of the centerline.','Look under the wing roots to see the gear and door shapes.'],
 'a-02':['The central details sit between the two continuous wing halves.','Cockpit windows and upper markings are grouped for display.','Follow the sweep from the center body to the left tip.','The wing blends into the body without a conventional tail.','Inspect the changes of direction in the trailing edge.','A separate view of the lower details and ground stance.'],
 'a-10':['The single-engine body broadens just behind the cockpit.','The canopy sits above the forward shoulders.','Trace the swept leading edge and the shorter outer panels.','Compare the angle of the two fins.','The lift-system area sits behind the cockpit. Internal shapes are illustrative.','Compare the wheel and lower fairing groups.'],
 'p-17':['Follow the wide shoulders that run aft from the nose.','A blue-gold reflection traces the canopy curve.','Look for the roundel on the swept wing.','The horizontal and canted tail surfaces move together in this view.','Compare the two circular rear fairings.','The landing gear and lower panels show the aircraft’s ground stance.'],
 'x-04':['The dark lower surface represents the thermal tiles.','Two long covers meet on the upper centerline.','The short wings contrast with the long body.','The canted tail and body flap frame the aft end.','This bay is a schematic volume. The actual contents vary by mission.','The wheels show the landing configuration. They retract from the orbital display.']
};
const generic=['This is the largest connected form in the display.','Look down from above to see the upper contours.','Inspect the far side independently from the main outline.','Compare this side with the opposite face.','Follow the silhouette at this end of the model.','Rotate the model to see details in the lower layer.','Inspect the protruding surfaces at the other end.'];
export function museum(ctx,host,catalog,show){
 const tab=ctx.session.room,section=make('section',null,'mx v7-room'),body=make('div',null,'mx-page');
 body.dataset.room=tab==='engineer'?'feature':tab;section.append(body);host.append(section);
 const open=room=>show('museum',room);
 const goto=(k,room='view')=>k===ctx.id?open(room):ctx.goDirect('/atlas/'+k+'/?study=museum&room='+room);
 let clear;
 switch(tab){
   case 'duet':clear=duet(ctx,body,catalog,open);break;
   case 'documentary':clear=documentary(ctx,body,catalog,open);break;
   case 'engineer':
   case 'feature':clear=film(ctx,body,catalog,open,show);break;
   case 'search':search(ctx,body,catalog);break;
   case 'quiz':
   case 'passport':
   case 'generations':
   case 'inside':
   case 'floor':{
     let disposed=false,leave;
     if(tab==='inside'&&ctx.session.insideEntry){
       const {image}=ctx.session.insideEntry;
       image.className='xi-cross';image.ariaHidden='true';body.append(image);
       body.addEventListener('atlas:inside-ready',()=>{
         if(disposed)return;
         body.append(image);image.animate([{opacity:1},{opacity:0}],{duration:530,fill:'forwards'}).finished.then(()=>image.remove(),()=>image.remove())
       },{once:true});
       setTimeout(()=>image.remove(),3200)
     }
     if(tab==='quiz'&&!document.querySelector('link[data-atlas-quiz]')){
       const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.dataset.atlasQuiz='';sheet.href='/atlas/study/quiz.css?v=20';document.head.append(sheet)
     }
     if(tab==='passport'&&!document.querySelector('link[data-atlas-passport]')){
       const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.dataset.atlasPassport='';sheet.href='/atlas/study/passport.css?v=20';document.head.append(sheet)
     }
     if(tab==='floor'&&!document.querySelector('link[data-atlas-floor]')){
       const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.dataset.atlasFloor='';sheet.href='/atlas/study/floor.css?v=20';document.head.append(sheet)
     }
     const load=tab==='quiz'?import('./quiz.js?v=23'):tab==='passport'?import('./passport.js?v=23'):tab==='generations'?import('./generations.js?v=22'):tab==='inside'?import('./inside.js?v=23'):import('./floor.js?v=22');
     load.then(m=>{if(!disposed)leave=m.enter(ctx,body,catalog,open,goto)}).catch(e=>{console.warn('Gallery',e);if(!disposed)body.textContent='Reconnect to load this gallery.'});
     clear=()=>{disposed=true;if(tab==='inside')delete ctx.session.insideEntry;leave?.()};break
   }
   case 'hall':clear=hall(ctx,body,catalog,open);break;
   case 'scale':clear=scale(ctx,body,catalog,show);break;
   case 'curator':clear=curator(ctx,body,catalog,open);break;
   case 'evolution':clear=evolution(ctx,body,catalog,open);break;
   case 'map':clear=places(ctx,body,catalog,goto);break;
   case 'sources':clear=records(ctx,body,catalog,show);break;
   case 'shelf':clear=archive(ctx,body,catalog,goto);break;
   case 'tours':clear=routePanel(ctx,body,catalog,goto);break;
   default:clear=exhibit(ctx,body,catalog,show,open)
 }
 return ()=>{clear?.();section.remove()}
}
function exhibit(ctx,host,catalog,show,open){
 const {id,read,save,session}=ctx,item=catalog[id],master=host.closest('dialog');
 const mode=session.query.get('mode'),env=session.query.get('light');
 const environments=['hangar','day','night','orbit','runway','sea','underwater','sky','ground'];
 const clip=session.v7From==='feature'&&session.v7Frame?.id===id?session.v7Frame:null;
 const saved=clip||session.v7Inspection;
 const defaultScene=id==='x-04'?'orbit':read('light','hangar');
 const options={...defaults,daylight:read('x-daylight','studio'),exposure:+read('x-exposure',1),quality:read('museum-quality','auto'),kind:[saved?.kind,env,defaultScene].find(x=>environments.includes(x))||'hangar'};
 if(Number.isFinite(saved?.t))options.frame=saved.t;
 const art=make('div',null,'mx-art');
 art.innerHTML='<canvas tabindex="0" aria-label="Rotate with arrow keys or drag. Press plus or minus to zoom. Select a surface to inspect."></canvas>'+
 '<div class="mx-cap"><b></b><small role="status">Preparing model…</small></div><div class="mx-move"><button data-v="minus" aria-label="Zoom out">−</button><button data-v="reset">Fit</button><button data-v="plus" aria-label="Zoom in">+</button><button data-v="spin">Orbit</button></div>'+
 '<div class="mx-kioskbar"><button data-v="prev">‹ Previous</button><button data-v="hold">Pause</button><button data-v="next">Next ›</button><button data-v="exit">Exit</button></div>';
 const side=make('aside',null,'mx-inspect');
 side.innerHTML='<div class="mx-caption">Model view</div><div class="mx-modes"></div><label class="mx-spread">Separation<input type="range" min="0" max="100" value="0" aria-label="Separation"></label>'+
 '<div class="mx-section"><label>Inspect a layer<select class="mx-layers"></select></label><p class="mx-about"></p>'+
 '<div class="mx-row"><button data-v="zoom">Magnify</button><button data-v="drawing">Drawing</button></div></div>'+
 '<div class="mx-section mx-pair"><label>Lighting<select class="mx-light"><option value="hangar">Hangar</option><option value="day">Daylight</option><option value="night">Night</option><option value="orbit">Orbit</option><option value="runway">Runway</option><option value="sea">Sea</option><option value="sky">Clouds</option><option value="ground">Terrain</option><option value="underwater">Underwater</option></select></label>'+
 '<label>Detail<select class="mx-quality"><option value="auto">Auto</option><option value="fine">High</option><option value="ultra">Ultra</option><option value="light">Light</option></select></label></div>'+
 '<div class="mx-row"><button data-v="photo">4K photo</button><button data-v="kiosk">Kiosk</button></div>'+
 '<div class="mx-row"><button data-v="star"></button><button data-v="library">Save to list</button></div><div class="mx-note" role="status"></div>';
 const feature=btn(session.v7Frame?.id===id?'▶   Return to animation':'▶   Signature feature',()=>open('feature'));feature.className='fx-go';side.prepend(feature);
 const cutaway=btn('Explore cutaway',()=>{session.v7Cut=.45;open('feature')});
 cutaway.className='v7-open-cut';side.querySelector('.mx-section').append(cutaway);
 const explore=make('div',null,'mx-row');explore.append(btn('Walk around',()=>{session.station=id;session.life=true;open('hall')}),btn('Ask curator',()=>open('curator')));
 const ar=btn('View in AR',()=>{session.first=id;session.second='';session.ar=true;show('compare')});
 ar.style.width='100%';ar.style.marginTop='7px';side.querySelector('.mx-note').before(explore,ar);
 side.append(report(ctx,()=>({sheet:shown,view:active,pose:engine?.pose,renderer:q('.mx-cap small')?.textContent,light:options.kind,detail:options.quality})));
 host.append(art,side);
 const q=s=>host.querySelector(s),action=k=>q('[data-v="'+k+'"]'),canvas=q('canvas'),status=q('.mx-note');
 let engine,closed=false,last='',kiosk=false,timer,fade,owns=false,turn=0,playing=false,shown=id,active='model',prior=null;
 const layers=q('.mx-layers'),range=q('input'),light=q('.mx-light'),quality=q('.mx-quality');
 light.value=options.kind;quality.value=options.quality;
 const bench=calibrate(ctx,quality);options.onFrame=bench.sample;
 quality.closest('label').parentElement.after(bench.element);
 const tabs={model:'Exterior',explode:'Exploded',xray:'X-ray',eye:'Eye level',blue:'Blueprint'};
 for(const [key,name] of Object.entries(tabs)){
   const b=btn(name,()=>{active=key;engine?.mode(key);sync()});b.dataset.mode=key;q('.mx-modes').append(b)
 }
 function sync(){
   for(const b of q('.mx-modes').children)b.ariaPressed=String(b.dataset.mode===active);
   q('.mx-spread').hidden=!['explode','xray'].includes(active);
   action('spin').disabled=reduced.matches||active==='blue';
   action('reset').disabled=!engine;
 }
 let entries,latest;
 features().then(items=>{if(closed)return;entries=items;if(latest)render(latest)}).catch(()=>{});
 function render(frame){
   if(closed)return;
   latest=frame;
   const {parts,full,web,pending,tri,pose,requestedMode}=frame,entry=entries?.[shown];
   if(active!==requestedMode&&!kiosk){active=requestedMode;sync()}
   const sheet=catalog[shown],metric=ctx.read('metric',false);
   q('.mx-cap b').textContent=(kiosk?shown.toUpperCase()+'   /   ':'')+(sheet.subject||sheet.name);
   q('.mx-cap small').textContent=(pending?'Loading detail':full?'Detailed':web?'Compact':'Software')+'   ·   '+tri.toLocaleString('en-US')+' triangles'+(sheet.estimate?'   ·   Estimated':'');
   const key=shown+JSON.stringify(parts);
   if(last!==key){last=key;layers.replaceChildren(new Option('All layers','-1'));for(const [k,label] of parts)layers.add(new Option(partNames(shown)?.[k]||label,k))}
   layers.value=String(pose.part);range.value=String(Math.round(100*pose.spread));
   action('zoom').disabled=pose.part<0;action('zoom').textContent=pose.inspect?'Zoom out':'Magnify';
   action('spin').ariaPressed=String(pose.spin);
   action('zoom').ariaPressed=String(pose.inspect);
   const note=pose.part>=0?(partNote(shown,pose.part,entry)||(full&&descriptions[shown]||generic)[pose.part]||generic[0]):pose.eye?
    (web?'Perspective from 5 ft 5 in (1.65 m) above the model base.':'Low-angle projection. Perspective needs WebGL.'):
    active==='blue'?'Measured model plan. Choose Drawing to open the original sheet.':active==='explode'?'Illustrative separation of model layers. Positions are for viewing only.':
    active==='xray'?'Translucent surfaces reveal modeled details. Interior shapes are illustrative.':
    (full&&descriptions[shown]?.[0]||entry?.lines[0]||'Drag to turn. Select a surface or choose a layer to inspect it.');
   q('.mx-about').textContent=note;
 }
 async function mount(k,first){
   const ticket=++turn;
   engine?.destroy();engine=null;latest=null;shown=k;
   const subject={...catalog[k]};if(k!==id)subject.extract={profile:'compact'};
   try{
     const e=await lens({...ctx,id:k},subject,canvas,options,d=>{if(ticket===turn)render(d)});
     if(closed||ticket!==turn){e.destroy();return}
     engine=e;
     active=first&&saved?.mode?saved.mode:first&&Object.hasOwn(tabs,mode)&&!clip?mode:'model';
     if(active!=='model')e.mode(active);
     if(first&&saved?.pose)e.set({...saved.pose,spin:false});
     sync();
     if(kiosk){e.set({spin:playing&&!reduced.matches});schedule()}
     else if(first&&session.query.get('kiosk')==='1'&&!session.kiosk){session.kiosk=true;present(false)}
   }catch(e){if(!closed&&ticket===turn){q('.mx-cap small').textContent='Model unavailable. Reconnect or choose a saved sheet.';console.warn('Museum',e);if(kiosk)schedule()}}
 }
 range.oninput=()=>engine?.set({spread:+range.value/100,spin:false});
 layers.onchange=()=>{if(active==='blue'||active==='eye'){active='model';engine?.mode('model');sync()}
   engine?.set({part:+layers.value,inspect:false,spin:false})};
 light.onchange=()=>{options.kind=light.value;save('light',options.kind);engine?.change()};
 quality.onchange=()=>{options.quality=quality.value;save('museum-quality',options.quality);engine?.set({part:-1,inspect:false});engine?.change()};
 action('zoom').onclick=()=>{if(!engine)return;engine.set({inspect:!engine.pose.inspect,spin:false,zoom:engine.pose.inspect?1:1.25,eye:false})};
 action('reset').onclick=()=>{engine?.mode('model');active='model';sync()};
 action('spin').onclick=()=>{if(engine)engine.set({spin:!engine.pose.spin})};
 action('plus').onclick=()=>{if(engine)engine.zoom(engine.pose.zoom*1.27)};
 action('minus').onclick=()=>{if(engine)engine.zoom(engine.pose.zoom/1.27)};
 action('drawing').onclick=()=>{
   const key=item.drawing||(item.reg==='ft'||item.reg==='elev'?'plan':'ga');
   const pages=[...document.querySelectorAll('.panel .scroller svg')].filter(s=>s.id&&!s.closest('dialog'));
   session.drawing=Math.max(0,pages.findIndex(s=>s.id===key));session.part='';session.trace=item.reg?key:'';
   show('draw')
 };
 function favorite(){const on=ctx.favorites().includes(id);action('star').textContent=on?'★ Favorite':'☆ Favorite';action('star').ariaPressed=String(on)}
 favorite();action('star').onclick=()=>{master.querySelector('.as-star')?.click();favorite()};
 action('library').onclick=()=>open('shelf');
 action('photo').onclick=async()=>{
   if(!engine)return;action('photo').disabled=true;status.textContent='Preparing a 3840 × 2160 PNG…';
   try{
     const blob=await engine.photo();if(closed)return;
     const a=make('a','Save another copy');a.download='Atlas-'+id.toUpperCase()+'-'+active+'.png';a.href=URL.createObjectURL(blob);
     status.replaceChildren('4K image ready. ',a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},90000);
   }catch{status.textContent='Image unavailable. Try Light detail.'}finally{action('photo').disabled=false}
 };
 const all=Object.keys(catalog);
 function schedule(){
   clearTimeout(timer);if(kiosk&&playing&&!document.hidden)timer=setTimeout(()=>step(1),16500)
 }
 function step(n){if(!kiosk)return;clearTimeout(timer);mount(all[(all.indexOf(shown)+all.length+n)%all.length])}
 function reveal(){
   if(!kiosk)return;
   clearTimeout(fade);art.classList.remove('mx-quiet');
   if(playing)fade=setTimeout(()=>art.classList.add('mx-quiet'),4200);
 }
 function play(){playing=!playing;action('hold').textContent=playing?'Pause':'Play';engine?.set({spin:playing&&!reduced.matches});reveal();schedule()}
 function present(full){
   if(kiosk||!engine)return;
   prior={...engine.pose};kiosk=true;playing=false;master.classList.add('mx-kiosk');
   engine.mode('model');play();canvas.focus({preventScroll:true});
   if(full&&document.fullscreenEnabled&&!document.fullscreenElement)document.documentElement.requestFullscreen().then(()=>{owns=true;if(!kiosk)document.exitFullscreen().catch(()=>{})}).catch(()=>{});
 }
 function leave(){
   if(!kiosk)return;kiosk=false;clearTimeout(timer);clearTimeout(fade);
   master.classList.remove('mx-kiosk');art.classList.remove('mx-quiet');
   if(owns&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});owns=false;
   if(!closed){const restore=prior;mount(id,false).then(()=>{if(restore&&engine&&!kiosk){active=restore.blue?'blue':restore.xray?'xray':restore.eye?'eye':restore.spread?'explode':'model';engine.mode(active);engine.set(restore);sync()}})}
 }
 action('kiosk').onclick=()=>present(true);action('exit').onclick=leave;
 action('prev').onclick=()=>step(-1);action('next').onclick=()=>step(1);action('hold').onclick=play;
 art.onpointermove=art.onfocusin=reveal;art.onpointerdown=e=>{reveal();if(kiosk&&playing&&e.target===canvas)play()};
 const key=e=>{
   if(!kiosk)return;
   if(e.key==='Escape')leave();else if(e.key==='ArrowLeft'||e.key==='ArrowRight')step(e.key==='ArrowLeft'?-1:1);
   else if(e.key===' '&&e.target.tagName!=='BUTTON')play();else{reveal();return}
   e.preventDefault();e.stopImmediatePropagation()
 };
 const fs=()=>{if(owns&&!document.fullscreenElement)leave()};
 addEventListener('keydown',key,true);document.addEventListener('visibilitychange',schedule);document.addEventListener('fullscreenchange',fs);
 sync();mount(id,true);
 return ()=>{bench.destroy();if(engine&&!kiosk)session.v7Inspection={pose:{...engine.pose,spin:false},mode:active,kind:options.kind,t:options.frame};
   closed=true;turn++;leave();engine?.destroy();removeEventListener('keydown',key,true);document.removeEventListener('visibilitychange',schedule);document.removeEventListener('fullscreenchange',fs)};
}
