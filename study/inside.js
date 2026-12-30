// A sectional model stays available for every exhibit. The five interior
// galleries are optional interpretive scenes in their own coordinate space.
import {el,button} from './guide.js?v=14';
import {lens} from './lens.js?v=14';
import {flagships} from './moment.js?v=14';
const tours={
 'a-10':['Single-seat cockpit',['Flight deck','Look over the seat toward the broad display. The curved frame follows the canopy.'],['Pilot view','The view from the seat places the instrument panel below the forward sightline.'],['Seat & harness','The belts cross the backrest and meet at the seat cushion.']],
 'a-02':['Flying wing cockpit',['Crew stations','Two seats share the space behind an angled windscreen.'],['Forward view','Look past the shared instrument panel through the sloping windows.'],['Center console','The central console divides the two crew positions.']],
 'l-04':['Tiltrotor cabin',['Cabin','A central aisle runs between the seat rows. Curved ribs follow the body.'],['Flight deck','Compare the forward seats with the space available in the cabin.'],['Cabin seating','The rows face the aisle. Look for the floor tracks and the side windows.']],
 'x-04':['Orbital bay',['Open bay','Two hinged covers frame the exposed compartment. This illustration leaves the bay empty.'],['Bay rails','Metal rails stand out against the fabric-like lining.'],['End wall','Look down the long axis of the bay. The rounded bulkhead follows the surrounding shell.']],
 's-05':['Below the flight deck',['Hangar','Trusses span the open working floor beneath the flight deck.'],['Deck level','Follow the painted lanes across the hangar toward the lift.'],['Elevator','The platform connects the hangar with the upper deck. Drag the slider to change its height.']]
};
export function enter(ctx,host,catalog,open){
 const {id}=ctx,tour=tours[id],item=catalog[id],panel=el('aside',null,'ix-field'),stage=el('div',null,'ix-room');
 const label=el('small'),name=el('h2'),intro=el('p'),tabs=el('div',null,'ix-stops'),desc=el('p'),chip=el('span',null,'ix-chip'),tools=el('div',null,'ix-actions');
 const strip=el('div',null,'ix-mount'),title=item.subject||item.name;
 const level=el('input'),range=el('label'),meter=el('output');
 level.type='range';level.min=0;level.max=100;level.value=0;
 stage.append(strip,chip);host.append(stage,panel);
 const change=button('Model section',()=>start(!interior)),reset=button('Reset view',()=>choose(0));
 const links=el('div',null,'ix-actions');
 links.append(button('Watch',()=>open('feature')),button('Inspect',()=>open('view')),button('Evidence',()=>open('sources')));
 if(tour)tools.append(change);tools.append(reset);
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
   const nonce=++seq;engine?.destroy();engine=null;strip.replaceChildren();tabs.replaceChildren();level.disabled=true;change.disabled=true;
   chip.textContent='Loading gallery…';interior=!!inside;
   try{
     if(inside){
       const {room}=await import('./roomcut.js?v=14');if(nonce!==seq)return;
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
     const caption=!inside?'Skin reveal':id==='s-05'?'Lift position':id==='x-04'?'Bay covers':'Cabin light';
     range.replaceChildren(el('span',caption),meter,level);level.ariaLabel=caption;
     for(const [i,[text]] of choices.entries())tabs.append(button(text,()=>choose(i)));
     level.oninput=()=>{
       const u=level.value/100;meter.textContent=level.value+'%';
       if(inside)engine.adjust(u);else engine.set({peel:u,xray:selected===2})
     };
     level.value=inside?(id==='s-05'?0:id==='x-04'?95:72):40;choose(0);level.oninput();
   }catch(err){
     if(nonce!==seq)return;
     if(inside){canRender=false;console.warn('Interior gallery unavailable',err);return start(false)}
     chip.textContent='Reconnect to view this model.'
   }
 }
 if(!tour){
   const more=el('div',null,'ix-tours');more.append(el('small','ILLUSTRATED INTERIORS'));
   for(const k of flagships){const a=el('a',tours[k][0]+' ↗');a.href='/atlas/'+k+'/?study=museum&room=inside';more.append(a)}
   panel.append(more)
 }
 start(!!tour&&ctx.session.query.get('section')!=='1');
 return ()=>{seq++;engine?.destroy()}
}
