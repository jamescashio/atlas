// A sectional model stays available for every exhibit. The interior
// galleries are optional interpretive scenes in their own coordinate space.
import {el,button} from './guide.js?v=15';
import {lens} from './lens.js?v=15';
const tours={
 'a-10':['Single-seat cockpit',['Flight deck','Look over the seat toward the broad display. The curved frame follows the canopy.'],['Pilot view','The view from the seat places the instrument panel below the forward sightline.'],['Seat & harness','The belts cross the backrest and meet at the seat cushion.']],
 'a-02':['Flying wing cockpit',['Crew stations','Two seats share the space behind an angled windscreen.'],['Forward view','Look past the shared instrument panel through the sloping windows.'],['Center console','The central console divides the two crew positions.']],
 'l-04':['Tiltrotor cabin',['Cabin','A central aisle runs between the seat rows. Curved ribs follow the body.'],['Flight deck','Compare the forward seats with the space available in the cabin.'],['Cabin seating','The rows face the aisle. Look for the floor tracks and the side windows.']],
 'x-04':['Orbital bay',['Open bay','Two hinged covers frame the exposed compartment. This illustration leaves the bay empty.'],['Bay rails','Metal rails stand out against the fabric-like lining.'],['End wall','Look down the long axis of the bay. The rounded bulkhead follows the surrounding shell.']],
 's-05':['Below the flight deck',['Hangar','Trusses span the open working floor beneath the flight deck.'],['Deck level','Look past the deck crew and tow tractor to see the elevator lane.'],['Elevator','The platform connects the hangar with the upper deck. Drag the slider to raise the tractor.']],
 'a-23':['X-59 external vision',['Cockpit','The long nose leaves no conventional forward windshield. A display occupies that space.'],['Pilot view','Compare the upper landscape with the lower instrument panel.'],['Camera display','The moving landscape illustrates the idea of a forward camera feed.']],
 'a-13':['C-130J cargo hold',['Rear opening','The ramp meets a wide floor beneath a series of curved ribs.'],['Cargo rollers','Look along the low rows of rollers under the two strapped pallets.'],['Ramp','Lower the ramp to see the transition from the hold to the loading area.']],
 's-12':['Landing ship bow',['Cargo deck','The vehicle lane runs along the deck to an opening at the bow.'],['Driver’s view','Look between the two edge posts toward the water.'],['Bow ramp','Move the ramp to see how it bridges the gap between ship and shore.']],
 's-15':['Frigate hangar',['Stern deck','A landing circle marks the open deck behind the hangar.'],['Transfer','Move the helicopter from the circle to covered parking. The blades are shown folded.'],['Inside the hangar','Look out toward the stern from behind the parking space.']],
 'p-30':['F-110 shared spaces',['Stern openings','Two adjacent bays face the same stretch of deck.'],['Multipurpose bay','The pallets and handling equipment suggest one use of the smaller space.'],['Hangar threshold','Move the helicopter into shelter and compare the widths of the openings.']],
 'e-03':['Headset optics',['Inside the helmet','Two lenses sit below the helmet rim and the forward camera bar.'],['Lens overlay','Adjust the overlay to see the illustration fade through the transparent lens.'],['Camera bar','Turn the model to compare the forward sensor housings with the lens frames.']]
};
const sliders={'s-05':['Lift position',0],'x-04':['Bay covers',95],'a-13':['Ramp opening',93],'s-12':['Ramp opening',100],
 's-15':['Into hangar',48],'p-30':['Into hangar',67],'e-03':['Overlay strength',89]};
export function enter(ctx,host,catalog,open){
 const {id}=ctx,tour=tours[id],item=catalog[id],panel=el('aside',null,'ix-field'),stage=el('div',null,'ix-room');
 const {az,alt}=ctx.session.insideEntry||{},stop=ctx.session.insideStop;
 let entering=true;
 delete ctx.session.insideEntry;delete ctx.session.insideStop;
 const label=el('small'),name=el('h2'),intro=el('p'),tabs=el('div',null,'ix-stops'),desc=el('p'),chip=el('span',null,'ix-chip'),tools=el('div',null,'ix-actions');
 const strip=el('div',null,'ix-mount'),title=item.subject||item.name;
 const level=el('input'),range=el('label'),meter=el('output');
 level.type='range';level.min=0;level.max=100;level.value=0;
 stage.append(strip,chip);host.append(stage,panel);
 const change=button('Model section',()=>start(!interior)),reset=button('Reset view',()=>choose(0));
 const links=el('div',null,'ix-actions');
 links.append(button('Watch',()=>open('feature')),button('Inspect',()=>open('view')),button('Evidence',()=>open('sources')));
 const live=button('',()=>{engine.toggle();syncMotion()});
 function syncMotion(){
   live.hidden=!interior||!engine?.hasDisplays;
   if(!live.hidden){live.textContent=engine.live?'Pause displays':'Play displays';live.ariaPressed=String(engine.live)}
 }
 live.hidden=true;
 if(tour)tools.append(change);tools.append(reset,live);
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
   chip.textContent='Loading gallery…';interior=!!inside;live.hidden=true;
   try{
     if(inside){
       const {room}=await import('./roomcut.js?v=15');if(nonce!==seq)return;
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
 return ()=>{seq++;engine?.destroy()}
}
