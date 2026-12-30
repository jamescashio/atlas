// A sectional model stays available for every exhibit. The interior
// galleries are optional interpretive scenes in their own coordinate space.
import {el,button} from './guide.js?v=16';
import {lens} from './lens.js?v=16';
import {tours} from './galleries.js?v=16';
const sliders={'a-01':['Canopy opening',23],'a-04':['Wheel angle',50],'a-06':['Canopy opening',17],
 's-01':['Privacy curtains',18],'c-06':['Table model turn',37],'p-29':['Wheel angle',50],'s-05':['Lift position',0],'x-04':['Bay covers',95],'a-13':['Ramp opening',93],'s-12':['Ramp opening',100],
 's-15':['Into hangar',48],'p-30':['Into hangar',67],'e-03':['Overlay strength',89]};
export function enter(ctx,host,catalog,open){
 const {id}=ctx,tour=tours[id],item=catalog[id],panel=el('aside',null,'ix-field'),stage=el('div',null,'ix-room');
 const {az,alt}=ctx.session.insideEntry||{},stop=ctx.session.insideStop??Number(ctx.session.query.get('stop'));
 let entering=true;
 delete ctx.session.insideEntry;delete ctx.session.insideStop;
 const label=el('small'),name=el('h2'),intro=el('p'),tabs=el('div',null,'ix-stops'),desc=el('p'),chip=el('span',null,'ix-chip'),tools=el('div',null,'ix-actions');
 const strip=el('div',null,'ix-mount'),title=item.subject||item.name;
 const level=el('input'),range=el('label'),meter=el('output');
 level.type='range';level.min=0;level.max=100;level.value=0;
 stage.append(strip,chip);host.append(stage,panel);
 const change=button('Model section',()=>start(!interior)),reset=button('Reset view',()=>{
   stopMovement();
   if(interior&&engine){level.value=sliders[id]?.[1]??72;level.oninput()}
   choose(0)
 });
 // Play the same linked mechanism as the slider, starting at the current
 // setting. Never start a motion demonstration without an explicit request.
 let mover=0,angle=0,previous=0;
 const demonstration=button('Play movement',()=>{
   if(mover){stopMovement();return}
   angle=Math.acos(1-.02*(+level.value));previous=performance.now();
   demonstration.textContent='Pause movement';demonstration.ariaPressed='true';
   mover=requestAnimationFrame(animate)
 });
 demonstration.hidden=true;
 function stopMovement(){
   cancelAnimationFrame(mover);mover=0;
   demonstration.textContent='Play movement';demonstration.ariaPressed='false'
 }
 function animate(now){
   if(!interior||!engine||!mover||document.hidden){stopMovement();return}
   const step=now-previous;
   if(step>=32){
     previous=now;angle+=Math.min(step,100)*.000803;
     const value=Math.round((1-Math.cos(angle))*50);
     if(+level.value!==value){level.value=value;level.oninput()}
   }
   mover=requestAnimationFrame(animate)
 }
 level.addEventListener('input',e=>{if(e.isTrusted)stopMovement()});
 level.addEventListener('pointerdown',stopMovement);
 level.addEventListener('keydown',stopMovement);
 const links=el('div',null,'ix-actions');
 links.append(button('Watch',()=>open('feature')),button('Inspect',()=>open('view')),button('Evidence',()=>open('sources')));
 const live=button('',()=>{engine.toggle();syncMotion()});
 function syncMotion(){
   live.hidden=!interior||!engine?.hasDisplays;
   if(!live.hidden){live.textContent=engine.live?'Pause displays':'Play displays';live.ariaPressed=String(engine.live)}
 }
 live.hidden=true;
 if(tour)tools.append(change);tools.append(reset,demonstration,live);
 panel.append(el('small','INSIDE   /   '+id.toUpperCase()),name,intro,tabs,label,desc,range,tools,links);
 let seq=0,interior,engine,selected=0,choices=[],canRender=!!tour;
 const quality=ctx.read('museum-quality','auto');
 function choose(i){
   if(!engine||!choices[i])return;
   selected=i;label.textContent='0'+(i+1)+'   /   '+choices[i][0];desc.textContent=choices[i][1];
   [...tabs.children].forEach((b,n)=>b.ariaPressed=String(n===i));
   if(interior){engine.visit(i);if(i===2&&id==='s-05'&&+level.value===0){level.value=43;level.oninput()}}
   else{
     level.value=i===0?40:i===1?64:0;level.oninput();
     engine.set({az:[.55,.03,-.39][i],alt:[.35,.15,.76][i],xray:i===2,zoom:1,panX:0,panY:0},true)
   }
 }
 async function start(inside){
   stopMovement();demonstration.hidden=true;
   const nonce=++seq;engine?.destroy();engine=null;strip.replaceChildren();tabs.replaceChildren();level.disabled=true;change.disabled=true;
   chip.textContent='Loading gallery…';interior=!!inside;live.hidden=true;
   try{
     if(inside){
       const {room}=await import('./roomcut.js?v=16');if(nonce!==seq)return;
       const a=await room(strip,id,quality);if(nonce!==seq){a?.destroy();return}
       if(a)engine=a;else{canRender=false;return start(false)}
     }else{
       const canvas=el('canvas');strip.append(canvas);canvas.tabIndex=0;canvas.ariaLabel='Model section. Drag to rotate or use arrow keys.';
       const a=await lens(ctx,item,canvas,{kind:'hangar',quality},()=>{});
       if(nonce!==seq){a.destroy();return}engine=a
     }
     choices=inside?tour.slice(1):[['Outer shell','Move the slider to fade the camera-facing surfaces.'],['Side view','Rotate the model to inspect the edges of the visible layers.'],['X-ray','Translucent surfaces let you see how the displayed forms overlap.']];
     name.textContent=inside?tour[0]:title;
     intro.textContent=inside?'Illustrative reconstruction. Placement, proportions and displays are schematic.':'This section uses the geometry available in the Atlas model. Empty areas may have no modeled interior.';
     chip.textContent=inside?'INTERIOR   /   ILLUSTRATION':'MODEL SECTION';
     change.textContent=inside?'Model section':'Interior gallery';
     change.disabled=false;change.hidden=!canRender;level.disabled=false;
     const [caption,initial]=inside?(sliders[id]||['Cabin light',72]):['Skin reveal',40];
     range.replaceChildren(el('span',caption),meter,level);level.ariaLabel=caption;
     for(const [i,[text]] of choices.entries())tabs.append(button(text,()=>choose(i)));
     level.oninput=()=>{
       const u=level.value/100;meter.textContent=level.value+'%';
       if(inside)engine.adjust(u);else engine.set({peel:u,xray:selected===2})
     };
     demonstration.hidden=!inside||!sliders[id];
     level.value=initial;syncMotion();choose(entering&&inside&&Number.isInteger(stop)&&choices[stop]?stop:0);level.oninput();
     if(entering&&!inside&&Number.isFinite(az)&&Number.isFinite(alt))engine.set({az,alt});
     entering=false;
     const ready=()=>{if(nonce===seq)host.dispatchEvent(new CustomEvent('atlas:inside-ready',{bubbles:true,detail:{id,interior:inside}}))};
     // Three renders the room immediately. Lens schedules its first frame.
     if(inside)ready();else requestAnimationFrame(ready);
   }catch(err){
     if(nonce!==seq)return;
     if(inside){canRender=false;console.warn('Interior gallery unavailable',err);return start(false)}
     chip.textContent='Reconnect to view this model.'
   }
 }
 if(!tour){
   const more=el('div',null,'ix-tours');more.append(el('small','ILLUSTRATED INTERIORS'));
   for(const k of Object.keys(tours)){const a=el('a',tours[k][0]+' ↗');a.href='/atlas/'+k+'/?study=museum&room=inside';more.append(a)}
   panel.append(more)
 }
 start(!!tour&&ctx.session.query.get('section')!=='1');
 return ()=>{seq++;stopMovement();engine?.destroy()}
}
