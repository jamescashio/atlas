import {button,el,features,featureUrl} from './guide.js?v=11';
import {lens} from './lens.js?v=11';
import {environment,direction,demonstration} from './cinema.js?v=11';
import {zoneFor} from './feature.js?v=11';
import {loadScene} from './scenes.js?v=11';

const bound=(n,min,max)=>Math.max(min,Math.min(max,n));
const cameraViews={side:[0,.04],front:[Math.PI/2,.04],rear:[-Math.PI/2,.04],plan:[0,1.54],under:[0,-1.54],three:[.58,.37]};
const defaults={'a-10':'a-02','a-02':'a-10','l-04':'a-10','x-04':'a-02','s-05':'s-06'};
const code=n=>n?'B':'A';
const label=(tag,text)=>{const x=el(tag);x.ariaLabel=text;return x};
function options(name,items){
 const select=label('select',name);
 for(const [key,text] of items)select.add(new Option(text,key));
 return select
}
export function duet(ctx,host,catalog,open){
 const {id,session}=ctx,reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const incoming=session.duetWith||session.query.get('with')?.toLowerCase();
 const start=session.duetAt,saved=Number.isFinite(start)||session.duetWith?null:session.v8Duet;
 delete session.duetAt;delete session.duetWith;
 const requested=saved?.keys?.[1]||incoming,first=saved?.keys?.[0]||id;
 const second=requested!==first&&Object.hasOwn(catalog,requested)?requested:defaults[first]||'a-10';
 const root=el('section',null,'dy-player'),views=el('div',null,'dy-views'),head=el('header'),dock=el('footer');
 const title=el('strong','Linked cameras'),help=el('span','Drag either model to rotate both. Each model fits its own view.');
 const timeline=label('input','Shared timeline'),clock=el('output'),bar=el('div',null,'dy-line'),tools=el('div',null,'dy-tools');
 const speed=options('Comparison speed',[['1','1×'],['0.5','½×'],['0.25','¼×']]);
 const camera=options('Linked camera',[['orbit','Orbit'],['three','Three-quarter'],['side','Side'],['front','Front'],['rear','Rear'],['plan','Overhead'],['under','Underside'],['manual','Free angle']]);
 const layer=options('Comparison overlay',[['surface','Highlights'],['clean','Clean'],['xray','X-ray'],['flow','Flow']]);
 let t=bound(saved?.t??(Number.isFinite(start)?start:0),0,1),closed=false,playing=!saved&&!Number.isFinite(start)&&!document.hidden&&!reduced.matches;
 let frame=0,prior=0,manual=saved?.manual||[.58,.37],zoom=saved?.zoom??1;
 const sides=[],data=features(),catalogNames=Object.keys(catalog).sort().map(k=>[k,k.toUpperCase()+'   '+(catalog[k].subject||catalog[k].name)]);
 const play=button('Play',()=>playing?pause():resume(),'dy-play');
 const prev=button('−1',()=>step(-1)),next=button('+1',()=>step(1));
 prev.ariaLabel='Previous shared frame';next.ariaLabel='Next shared frame';
 prev.title='Previous frame (comma)';next.title='Next frame (period)';
 const reset=button('Reset view',()=>{camera.value=reduced.matches?'three':'orbit';zoom=1;seek(t)});
 const swap=button('Swap',()=>{sides.reverse();views.append(sides[1].box);syncChoices();seek(t)});
 swap.ariaLabel='Swap exhibits';
 timeline.type='range';timeline.min=0;timeline.max=1000;timeline.step='any';timeline.value=t*1000;
 timeline.oninput=()=>{const value=+timeline.value/1000;pause();seek(value)};
 camera.value=saved?.camera||(reduced.matches?'three':'orbit');
 layer.value=saved?.layer||'surface';speed.value=saved?.speed||'1';
 camera.onchange=()=>{zoom=1;seek(t)};
 layer.onchange=()=>seek(t);speed.onchange=()=>{prior=0};
 const captions=button('Captions',()=>{captions.ariaPressed=String(root.classList.toggle('dy-expanded'))},'dy-captions');
 captions.ariaPressed='false';
 head.append(title,help,captions,swap);bar.append(timeline,clock);tools.append(prev,play,next,speed,camera,layer,reset);
 dock.append(bar,tools);root.append(head,views,dock);host.append(root);

 function syncChoices(){
   sides.forEach((side,i)=>{
     side.mark.textContent=code(i);side.select.ariaLabel='Exhibit '+code(i);side.watch.ariaLabel='Watch exhibit '+code(i);
     for(const option of side.select.options)option.disabled=option.value===sides[1-i].key;
     side.stage.ariaLabel='Model '+code(i)+'. Drag or use arrow keys to rotate both models. Space plays or pauses.'
   })
 }
 function makeSide(key){
   const box=el('article'),heading=el('div',null,'dy-heading'),stage=el('div',null,'dy-stage'),mark=el('b'),foot=el('div',null,'dy-caption');
   const select=options('Exhibit',catalogNames);select.value=key;
   const info=el('span',null,'dy-info'),shot=el('span',null,'dy-shot'),name=el('h2'),words=el('p');
   const side={key,box,heading,stage,mark,select,info,shot,name,words,serial:0,loading:true,failed:false};
   const watch=side.watch=button('Watch ↗',()=>{
     pause();
     if(side.key===id){
       session.v7Frame={id,t,speed:+speed.value,layer:'surface',cut:0,view:'director',voice:false};open('feature')
     }else{const target=new URL(featureUrl(side.key,t));ctx.goDirect(target.pathname+target.search)}
   });
   select.onchange=()=>{load(side,select.value);syncChoices()};
   stage.tabIndex=0;linkDrag(stage);heading.append(mark,select,watch);stage.append(info,shot);
   foot.append(name,words);box.append(heading,stage,foot);views.append(box);sides.push(side);
   return side
 }
 function linkDrag(stage){
   const held=new Map();let gap=0;
   function span(){
     const [a,b]=held.values();
     return b?Math.hypot(b.x-a.x,b.y-a.y):0
   }
   function rotate(dx,dy){
     const [a,b]=angles();manual=[a+dx,bound(b+dy,-1.54,1.54)];camera.value='manual';seek(t)
   }
   function scale(k){zoom=bound(zoom*k,.58,2.8);seek(t)}
   stage.onpointerdown=e=>{
     if(e.button!==0)return;
     stage.focus({preventScroll:true});stage.setPointerCapture(e.pointerId);held.set(e.pointerId,{x:e.clientX,y:e.clientY});gap=span()
   };
   stage.onpointermove=e=>{
     const p=held.get(e.pointerId);if(!p)return;
     const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
     if(gap&&held.size===2){const d=span();scale(d/gap);gap=d;return}
     rotate(-dx*.009,dy*.009)
   };
   stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{held.delete(e.pointerId);gap=span()};
   stage.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.0012))};
   stage.onkeydown=e=>{
     if(e.altKey||e.metaKey||e.ctrlKey)return;
     const stepBy={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];
     if(stepBy)rotate(...stepBy);
     else if(e.key===' ')playing?pause():resume();
     else if(e.key===','||e.key==='.')step(e.key==='.'?1:-1);
     else if(e.key==='+'||e.key==='='||e.key==='-')scale(e.key==='-'?.85:1.18);
     else if(e.key==='0')reset.click();
     else return;
     e.preventDefault();e.stopPropagation()
   }
 }
 function angles(){
   if(camera.value==='manual')return manual;
   if(camera.value==='orbit')return [.91*Math.cos(t*Math.PI),.24+.51*Math.sin(Math.PI*t)**2];
   return cameraViews[camera.value]||cameraViews.three
 }
 function seek(value){
   t=bound(value,0,1);
   const [az,alt]=angles(),phase=t<.5?0:1;
   for(const side of sides){
     if(!side.engine)continue;
     const {engine,guide,entry,director}=side;
     guide.time=t;guide.layer=layer.value==='xray'?'clean':layer.value;
     guide.closeUp=zoom>1;
     const shot=director.shots.findLast(s=>s[0]<=t)?.[1];
     if(side.shot.textContent!==shot)side.shot.textContent=shot;
     if(side.words.textContent!==entry.lines[phase])side.words.textContent=entry.lines[phase];
     engine.set({az,alt,zoom:zoom*.98,spin:false,inspect:false,part:-1,xray:layer.value==='xray'})
   }
   timeline.value=t*1000;const label=(Math.round(t*480)/30).toFixed(2)+' / 16 s';
   if(clock.textContent!==label){clock.textContent=label;timeline.setAttribute('aria-valuetext',label)}
   play.textContent=playing?'Pause':t>=1?'Replay':'Play'
 }
 function ready(){return sides.length===2&&sides.every(s=>!s.loading&&!s.failed)}
 function cancel(){cancelAnimationFrame(frame);prior=frame=0}
 function tick(now){
   frame=0;if(closed||!playing||!ready())return;
   const dt=prior?Math.min(150,now-prior):0;prior=now;
   seek(t+dt*+speed.value/16000);
   if(t>=1)pause();else frame=requestAnimationFrame(tick)
 }
 function resume(){playing=true;seek(t>=1?0:t);if(!frame&&ready()&&!closed)frame=requestAnimationFrame(tick)}
 function pause(){playing=false;cancel();play.textContent=t>=1?'Replay':'Play'}
 function step(n){pause();seek(t+n/480)}
 function dispose(side){
   side.serial++;side.engine?.destroy();side.engine=null;side.controller?.abort();side.canvas?.remove()
 }
 async function load(side,key){
   dispose(side);cancel();side.key=key;side.loading=true;side.failed=false;
   const serial=side.serial,item=catalog[key],controller=side.controller=new AbortController();
   const stillHere=()=>!closed&&side.serial===serial;
   const canvas=side.canvas=el('canvas');canvas.tabIndex=-1;canvas.ariaLabel=item.name;
   side.stage.prepend(canvas);side.info.textContent='Preparing model…';side.shot.textContent='';
   side.name.textContent=item.subject||item.name;side.words.textContent='';
   try{
     const entry=(await data)[key];if(!stillHere())return;
     const kind=environment(key,item),zone=zoneFor(key,entry);
     side.name.textContent=entry.title;side.entry=entry;side.director=direction(key,entry,kind,zone);
     const guide=side.guide={zone,kind:entry.kind,time:t,paint:demonstration,layer:'surface',cut:0};
     const options={kind,guide,quality:ctx.read('museum-quality','auto')};
     if(key!==id)options.source=async()=> (await loadScene(key,controller.signal)).source;
     let pending=false;
     const engine=await lens({...ctx,id:key},item,canvas,options,state=>{
       if(!stillHere())return;
       guide.web=state.web;pending=state.pending;
       const info=(item.estimate?'Est. · ':'')+(state.full?'Detailed 3D'+(state.presentation?' · '+state.presentation:''):pending?'Loading detail…':state.web?'Compact 3D':'Software 3D');
       if(side.info.textContent!==info)side.info.textContent=info
     });
     if(!stillHere()){engine.destroy();return}
     side.engine=engine;seek(t);
     await new Promise(r=>requestAnimationFrame(r));
     for(let i=0;stillHere()&&pending&&i<28;i++)await new Promise(r=>setTimeout(r,100));
   }catch{
     if(!stillHere())return;
     side.failed=true;side.info.textContent='Model unavailable';side.words.textContent='Choose another exhibit or reconnect and reload.';
     pause()
   }
   if(!stillHere())return;
   side.loading=false;play.disabled=sides.some(s=>s.failed);
   if(playing&&ready())resume()
 }
 const hide=()=>{if(document.hidden)pause()};
 document.addEventListener('visibilitychange',hide);
 makeSide(first);makeSide(second);syncChoices();seek(t);sides.forEach(s=>load(s,s.key));
 return ()=>{
   closed=true;cancel();session.v8Duet={keys:sides.map(s=>s.key),t,zoom,manual,layer:layer.value,camera:camera.value,speed:speed.value};
   sides.forEach(dispose);document.removeEventListener('visibilitychange',hide)
 }
}
