import {playback,speeds,speedValue} from './playback.js?v=20';
// The inspection clock never starts the live sheet,
// speech, effects or score. Scrubbing is safe in either direction.
export function studioTools(ctx,art,options,get){
 const {read,save,id}=ctx;
 const panel=document.createElement('div');
 panel.className='pg-tools';
 panel.innerHTML=`<div class="pt-rail" role="group" aria-label="Studio tools">
  <button data-tool="motion" aria-label="Motion" title="Motion"><svg viewBox="0 0 24 24"><path d="M6 5v14l12-7z"/></svg><span>Motion</span></button>
  <button data-tool="light" aria-label="Lighting" title="Lighting"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m7-0.5-2 2M22 12h-2M19 20l-2-2m-5 4v-2m-7 0 2-2m-5-6h2M5 4l2 2"/></svg><span>Lighting</span></button>
  <button data-tool="bay" aria-label="Hangar" title="Walk through the hangar"><svg viewBox="0 0 24 24"><path d="M2 21V8l10-5 10 5v13H2Zm4 0V10h12v11M6 14h12"/></svg><span>Hangar</span></button>
  <button data-tool="more" aria-label="More studio tools" title="Parts, 4K and AR"><svg viewBox="0 0 24 24"><path d="M5 12h.1m6.9 0h.1m6.9 0h.1" stroke-width="3.6"/></svg></button>
 </div>
 <section class="pt-box pt-motion" hidden>
  <header><strong>Motion</strong><output>0.0 s</output><button aria-label="Close motion">&times;</button></header>
  <input aria-label="Motion timeline" type="range" min="0" max="360" step="1" value="0">
  <div class="pt-row"><button aria-label="Previous frame" title="Previous frame">|&#9666;</button><button class="pt-play">Play</button><button aria-label="Next frame" title="Next frame">&#9656;|</button>
   <select aria-label="Motion speed"></select></div>
 </section>
 <section class="pt-box pt-light" hidden>
  <header><strong>Lighting</strong><button aria-label="Close lighting">&times;</button></header>
  <div class="pt-row"><button data-sky="studio">Studio</button><button data-sky="day">Day</button><button data-sky="sunset">Sunset</button><button data-sky="night">Night</button></div>
  <label>Exposure <output></output><input aria-label="Exposure" type="range" min="50" max="150" step="5"></label>
 </section>
 <section class="pt-box pt-more" hidden>
  <header><strong>Inspect &amp; save</strong><button aria-label="Close studio tools">&times;</button></header>
  <select aria-label="Inspect a component"></select>
  <label>Reveal interior <output>0%</output><input aria-label="Reveal interior" type="range" min="0" max="100" value="0"></label>
  <div class="pt-row"><button data-photo>Save 4K PNG</button><button data-ar>View in AR</button></div>
  <small role="status"></small>
 </section>`;
 art.append(panel);
 const timebar=panel.querySelector('.pt-motion'),shelf=document.createElement('div');
 shelf.className='px-clock';ctx.stage.after(shelf);
 const $=s=>panel.querySelector(s)||(s==='.pt-motion'?timebar:s.startsWith('.pt-motion ')?timebar.querySelector(s.slice(11)):null),buttons=[...panel.querySelectorAll('[data-tool]')];
 const timeline=$('.pt-motion input'),stamp=$('.pt-motion output'),speed=$('.pt-motion select'),play=$('.pt-play');
 const clock=playback(ctx.session);
 for(const [v,label] of speeds)speed.add(new Option(label,v));
 speed.onchange=()=>{clock.rate=speed.value;last=null};
 const lights=[...panel.querySelectorAll('[data-sky]')],gain=$('.pt-light input'),peel=$('.pt-more input'),parts=$('.pt-more select'),msg=$('small');
 const feature=art.querySelector('.pg-watch');
 let current,open='',timer=0,last=null,animated=false,chosen='',startAz=0,items='';
 function sync(){
   speed.value=speedValue(clock.rate);
   options.daylight=read('x-daylight','studio');
   options.exposure=Math.min(1.5,Math.max(.5,+read('x-exposure',1)||1));
   for(const b of lights)b.ariaPressed=String(b.dataset.sky===options.daylight);
   gain.value=Math.round(options.exposure*100);$('.pt-light output').value=gain.value+'%';
 }
 sync();
 function pause(){
   if(options.preview)options.preview.running=false;
   clock.release(pause);cancelAnimationFrame(timer);timer=0;last=null;
   play.textContent=+timeline.value===360?'Replay':'Play'
 }
 function show(name,focus=false){
   if(open==='motion'&&name!==open)pause();
   const old=current;
   open=name;current=buttons.find(b=>b.dataset.tool===name);
   for(const b of buttons)if(b.dataset.tool!=='bay'){
     const group=$('.pt-'+b.dataset.tool);group.hidden=b!==current;b.ariaExpanded=String(!group.hidden)
   }
   const pinned=name==='motion';
   (pinned?panel:shelf).append(timebar);
   timebar.hidden=false;shelf.classList.toggle('px-empty',pinned);
   art.classList.toggle('pt-open',!!name);
   art.classList.toggle('pt-playing',name==='motion');
   if(focus)(current?$('.pt-'+name+' header button'):old)?.focus({preventScroll:true})
 }
 function stop(){pause();if(get()?.pose.spin)get().set({spin:false})}
 async function hangar(){
   stop();show('');const b=$('[data-tool=bay]');
   if(b.disabled)return;b.disabled=true;
   try{const m=await import('./hangar.js?v=22');b.disabled=false;await m.enter(ctx)}
   catch{show('more');msg.textContent='Hangar unavailable. Reconnect and try again.'}
   finally{b.disabled=false}
 }
 for(const b of buttons)b.onclick=e=>{
   const name=b.dataset.tool;
   if(name==='bay')return hangar();
   if(name==='motion')stop();
   show(name===open?'':name,!e.detail)
 };
 for(const b of panel.querySelectorAll('header button'))b.onclick=()=>show('',true);
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();show('',true)}});
 art.addEventListener('pointerdown',e=>{if(open&&!panel.contains(e.target)&&!(open==='motion'&&e.target.matches('canvas')))show('')});
 function seek(value){
   const engine=get();if(!engine)return;
   const frame=Math.max(0,Math.min(360,value));
   timeline.value=Math.round(frame);stamp.value=(frame/30).toFixed(2)+' s';
   options.frame=frame/360;options.onTime?.(options.frame);
   if(animated||options.preview)engine.redraw();
   else engine.set({spin:false,az:startAz+Math.PI*2*options.frame});
   if(!timer)pause()
 }
 function tick(now){
   if(!timer||art.hidden||document.hidden||document.querySelector('dialog[open]'))return pause();
   const dt=last===null?0:Math.min(165,now-last);last=now;
   seek(clock.advance(options.frame,dt,12000)*360);
   if(options.frame>=1)return pause();
   timer=requestAnimationFrame(tick)
 }
 play.onclick=()=>{
   if(timer)return pause();
   stop();
   if(options.frame>=1)seek(0);
   clock.take(pause);if(options.preview)options.preview.running=true;play.textContent='Pause';timer=requestAnimationFrame(tick)
 };
 timeline.oninput=()=>{pause();seek(+timeline.value)};
 for(const [selector,step] of [['Previous',-1],['Next',1]])$('[aria-label="'+selector+' frame"]').onclick=()=>{pause();seek(+timeline.value+step)};
 for(const b of lights)b.onclick=()=>{save('x-daylight',b.dataset.sky);sync();get()?.redraw()};
 gain.oninput=()=>{options.exposure=gain.value/100;$('.pt-light output').value=gain.value+'%';get()?.redraw()};
 gain.onchange=()=>save('x-exposure',options.exposure);
 parts.onchange=()=>{
   options.onPick?.();const part=Number(parts.value);get()?.set({part,inspect:part>=0,spin:false,zoom:1,panX:0,panY:0},true);
   show('');art.querySelector('canvas').focus({preventScroll:true})
 };
 peel.oninput=()=>{
   $('.pt-more output').value=peel.value+'%';
   get()?.set({peel:+peel.value/100,spin:false,xray:false,solo:false,blue:0,spread:0})
 };
 $('[data-photo]').onclick=async e=>{
   const b=e.currentTarget;if(!get()||b.disabled)return;
   stop();b.disabled=true;msg.textContent='Rendering 3840 × 2160…';
   try{
     const url=URL.createObjectURL(await get().photo(true)),a=document.createElement('a');
     a.href=url;a.download='Atlas-'+id+'-4K.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
     msg.textContent='4K image ready.'
   }catch{msg.textContent='Image unavailable. Try Light quality.'}
   finally{b.disabled=false}
 };
 $('[data-ar]').onclick=async e=>{
   const b=e.currentTarget;if(b.disabled)return;
   stop();b.disabled=true;
   try{
     const [ar,view,catalog]=await Promise.all([import('./ar.js?v=20'),import('./view.js?v=22'),fetch('/atlas/study/catalog.json?v=20').then(r=>r.json())]);
     const data=await view.getModel(id),metric=read('metric',false);
     const units=x=>+(metric?x:x/.3048).toFixed(2)+(metric?' m':' ft');
     ar.openAR(document.body,data,catalog[id],units,view.surface,b)
   }catch{msg.textContent='AR preview unavailable. Check your connection.'}
   finally{b.disabled=false}
 };
 function status(s){
   options.compact=!s.full;
   if(animated!==s.animated||chosen===''){
     animated=s.animated;chosen=animated?'Mechanism':'Turntable';
     $('.pt-motion strong').textContent=animated?(s.presentation||'Motion'):'Turntable';
     if(!animated)startAz=s.pose.az-Math.PI*2*options.frame;
   }
   if(!animated&&!timer)startAz=s.pose.az-Math.PI*2*options.frame;
   const key=JSON.stringify(s.parts);
   if(key!==items){
     items=key;
     parts.replaceChildren(new Option('Whole model','-1'),...s.parts.map(([k,name])=>new Option(name,String(k))))
   }
   parts.value=String(s.pose.part);
   peel.value=Math.round(100*s.pose.peel);$('.pt-more output').value=peel.value+'%'
 }
 show('');
 if(feature)feature.setAttribute('aria-label','Watch feature');
 for(const event of ['keydown','pointerdown','touchstart','click','wheel'])shelf.addEventListener(event,e=>e.stopPropagation());
 return {status,sync,pause,hangar,seek,dismiss:()=>show(''),toggle:()=>play.click()}
}
