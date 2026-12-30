import {el,button} from './guide.js?v=15';
import {partNote} from './parts.js?v=15';

// Short interpretive labels for the parts actually present on a given model.
const notes=[
 [/^(Wing|Fin) outline$/,'The illustration moves exterior surfaces apart so you can trace their outlines. The gap is for viewing only.'],
 [/Helmet shell/,'The shell rises in this exploded illustration, revealing the space above the display.'],
 [/Front camera bar/,'The bar sits above the glasses. Watch the two layers separate in the exploded view.'],
 [/Rear pack/,'Turn to the side to see the rear pack separate from the back of the helmet.'],
 [/Display glasses/,'The lenses move below the camera bar in the illustration so you can see their shape.'],
 [/Hull motion/,'Watch the hull move against the waterline. The angle and height of each wave are illustrative.'],
 [/Mooring sway/,'The sensor body rocks around its attachment point. The motion is illustrative.'],
 [/Roof housings/,'The housing carries the optical head as it turns on the illustrated mount.'],
 [/Optical heads/,'Compare the angle of the optical head with the housing beneath it.'],
 [/^Lift fan$/,'Behind the cockpit, the fan pushes air downward. The rear nozzle turns so the two ends of the aircraft share the lift.'],
 [/^Driveshaft$/,'This shaft connects the engine to the lift fan behind the cockpit. The moving cutaway shows their relationship.'],
 [/Swiveling nozzle/,'Watch the exhaust turn downward as the lift fan starts. Both ends of the aircraft now contribute to lift.'],
 [/fan door|Auxiliary inlets/i,'Watch the upper openings change shape as the lift system transitions between forward flight and hover.'],
 [/Lower doors|Lift louvers/,'The lower panels open beneath the fan. Rotate the model to see the path through the airframe.'],
 [/Roll outlets/,'These outlets sit away from the centerline. Their separation helps the aircraft balance in hover.'],
 [/Elevons/,'On a flying wing, these surfaces combine the roles of an elevator and ailerons. Watch their paired movement.'],
 [/Split tip|Split trailing/,'Upper and lower panels separate near the wing edge. Opening the pair creates drag on that side.'],
 [/Intake covers/,'Watch the outline above the inlet change and compare it with the rest of the upper wing.'],
 [/Tilting proprotors|Tilting nacelles|Vertical transition/,'Watch the axis of rotation turn from vertical toward horizontal. The rotors change from supporting weight to pulling the aircraft forward.'],
 [/Blade pitch/,'The blades twist about their own long axes. This changes the angle at which they meet the air.'],
 [/Rotor blades|Proprotors/,'The blades sweep out a disk. Use the side camera to see the tilt and the overhead view to see the span.'],
 [/Solar mast/,'The support swings the solar array into the bay so the doors can close for the return to Earth.'],
 [/Solar array/,'The panels collect sunlight in orbit. Watch the separate sections fold into a stack before the bay closes.'],
 [/Body flap/,'This broad panel sits beneath the tail. It changes the pitch of the vehicle during the glide.'],
 [/Bay doors/,'The doors change the outer contour. Follow the center seam as they open and close.'],
 [/Deck aircraft/,'The aircraft moves from the flight deck into the air. Compare its path with the length of the deck.'],
 [/Deck elevator/,'The moving platform carries aircraft between the hangar level and the flight deck. Watch its edge meet the deck.'],
 [/Deck panel/,'This panel rises from the deck behind the aircraft and returns flush with the surrounding surface.'],
 [/Folding wings|Wingtip panels|Blade hinges|Folding arms/,'Trace the hinge line. Folding the outer sections changes the footprint without changing the size of the inner structure.'],
 [/gear|wheel doors|wheel wells|wheel covers/i,'Watch the wheels and their covers as the aircraft changes between its ground and flight configurations.'],
 [/Glide surfaces|planes$/,'These surfaces change the direction of water flowing past the body. Look for the small change in their angle.'],
 [/flaps|trailing edge|stabilizers/i,'The moving edge changes the surface presented to the airflow. Compare its angle with the fixed structure.'],
 [/Rotor|propeller/i,'Look at the hub and then the tips. The tips travel much farther than the center in each revolution.'],
 [/Support|ramp/i,'Follow the outer edge as this assembly moves relative to the fixed body. A side view makes the travel easier to see.'],
 [/Suspension|Hip joints|Knees/,'Follow the pivot as the lower assembly moves relative to the body. The joint allows the two sections to move independently.'],
 [/wheels|sprockets|idlers|track links/i,'Watch the running gear from the side. The contact surfaces move relative to the frame above them.'],
 [/Mast|array|rotating|tilting head|sensor head/i,'This assembly changes orientation without turning the entire platform. Compare its travel with the fixed base.']
];
const pad=n=>String(n+1).padStart(2,'0');
const modeNames={cinematic:'Cinematic',engineering:'Engineering',xray:'X-ray',comparison:'Comparison',free:'Free explore'};
const modeKey=k=>Object.hasOwn(modeNames,k)&&k!=='comparison'?k:'cinematic';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

export function controls({id,art,canvas,open,get,choose,pause,session}){
 const panel=el('section',null,'dir-panel'),bar=el('div',null,'dir-bar'),mode=el('select'),pinSwitch=button('Pins',()=>togglePins(!pins));
 mode.ariaLabel='Director mode';
 for(const [v,t] of Object.entries(modeNames))mode.add(new Option(t,v));
 const label=el('label','Director');label.append(mode);
 pinSwitch.title='Show component markers';pinSwitch.ariaLabel='Component hotspots';
 bar.append(label,pinSwitch);
 const details=el('div',null,'dir-settings'),cut=el('label','Skin reveal'),peel=el('input'),value=el('output');
 peel.type='range';peel.min=0;peel.max=100;peel.value=66;peel.ariaLabel='Skin reveal';
 cut.append(peel,value);cut.className='dir-peel';
 const select=el('select'),solo=button('Isolate',()=>isolate(!get().engine.pose.solo));
 select.ariaLabel='Focus component';solo.ariaLabel='Isolate component';
 const macro=button('Macro',()=>magnify(!close));macro.ariaLabel='Macro, Magnify component';
 const actions=el('div',null,'dir-focus'),note=el('p'),card=el('div',null,'dir-card'),badge=el('div',null,'dir-badge');
 actions.append(select,solo,macro);card.append(actions,note);details.append(cut,card);panel.append(bar,details);
 const overlay=el('div',null,'dir-pins');art.append(overlay,badge);badge.hidden=true;
 let close=false,pending=null,pins=false,current='cinematic',items=[],selected='',sig='',nodes=[],view='director',active=false,oldCue='';
 function togglePins(on){
   pins=on;pinSwitch.ariaPressed=String(on);overlay.hidden=!on||view==='pilot';
   syncCard();get().engine?.redraw()
 }
 function syncCard(){
   const state=get(),g=state.guide,engine=state.engine;
   if(!g||!engine)return;
   const item=items.find(a=>a.key===selected);
   cut.hidden=current!=='engineering'||view==='pilot';value.textContent=peel.value+'%';
   card.hidden=view==='pilot'||(!pins&&!item);details.hidden=cut.hidden&&card.hidden;
   select.value=item?.key||'';solo.disabled=!item;macro.disabled=!item;macro.ariaPressed=String(close);macro.textContent=close?'Fit':'Macro';macro.ariaLabel=macro.textContent+', Magnify component';
   solo.ariaPressed=String(!!engine.pose.solo);solo.textContent=engine.pose.solo?'Restore':'Isolate';
   if(!item){
     note.textContent=state.status?.presentation==='Surface study'?'Play to see the model turn. Follow the light across its contours.':g.regions?.length?'Select a numbered part, then play to follow its motion.':'Select a section to examine it from any angle.';
   }else{
     const help=item.moving?notes.find(([pattern])=>pattern.test(item.label))?.[1]:partNote(id,item.part,state.entry);
     note.textContent=help||state.entry.lines[0]
   }
   for(const b of nodes)b.ariaPressed=String(b.dataset.key===selected)
 }
 function clear(){
   const {engine,guide}=get();close=false;selected='';guide.movingLabel='';guide.closeUp=false;
   engine.set({part:-1,inspect:false,solo:false,zoom:1,panX:0,panY:0});syncCard()
 }
 function focus(key){
   const {engine,guide}=get(),item=items.find(a=>a.key===key);
   if(!item){clear();return}
   if(key!==selected)close=false;
   if(key!==selected&&engine.pose.inspect)engine.set({solo:false,zoom:1,panX:0,panY:0});
   selected=key;guide.movingLabel=item.moving?item.label:'';
   engine.set({part:item.part,inspect:false,spin:false});syncCard()
 }
 function magnify(on){
   if(!selected)return;
   const {engine,guide}=get();close=on;
   if(on)choose('manual',true);
   guide.closeUp=on||engine.pose.solo;
   engine.set({inspect:guide.closeUp,zoom:on?1.12:1,panX:0,panY:0,spin:false});syncCard()
 }
 function isolate(on){
   const {engine,guide}=get();if(!selected)return;
   if(on)choose('manual',true);
   close=false;guide.closeUp=on;
   engine.set({solo:on,inspect:on,part:items.find(a=>a.key===selected)?.part??-1,panX:0,panY:0,zoom:1,spin:false});
   syncCard()
 }
 function setMode(k,initial=false){
   const {engine,guide}=get();
   if(!engine)return;
   if(k==='comparison'){mode.value=current;session.duetAt=guide.time;open('duet');return}
   current=modeKey(k);mode.value=current;close=false;selected='';guide.movingLabel='';
   engine.set({xray:current==='xray',part:-1,solo:false,inspect:false,panX:0,panY:0,zoom:1});
   if(!initial)choose(current==='free'?'manual':'director');
   if(current==='free'&&!initial)pause();
   togglePins(current==='engineering'||current==='xray');
   apply(guide.time);syncCard()
 }
 mode.onchange=()=>setMode(mode.value);
 select.onchange=()=>focus(select.value);
 peel.oninput=()=>{const {engine,guide}=get();guide.peel=+peel.value/100;value.textContent=peel.value+'%';engine.redraw()};
 function apply(t){
   const {guide,status,layer}=get();if(!guide)return;
   const film=!guide.intro&&current==='cinematic'&&layer==='surface'&&view!=='pilot'&&!guide.cut&&!selected;
   guide.peel=current==='engineering'?+peel.value/100:film&&id==='a-10'&&status?.full&&t>.18&&t<.78?.78*Math.sin(Math.PI*(t-.18)/.6)**2:0;
   guide.layer=film&&id==='x-04'&&t>.24&&t<.62?'heat':film&&['a-02','l-04'].includes(id)&&t>.32&&t<.70?'flow':layer;
   const cue=view==='pilot'?'':current==='xray'?'X-RAY  /  ILLUSTRATION':current==='engineering'||guide.peel>.1?'CUTAWAY  /  ILLUSTRATION':guide.layer==='heat'?'THERMAL VIEW  /  ILLUSTRATION':guide.layer==='flow'?'FLOW  /  ILLUSTRATION':'';
   if(cue!==oldCue){badge.textContent=oldCue=cue;badge.hidden=!cue}
 }
 function paint(g,frame,guide){
   if(!active)return;
   const group=(guide.regions||[]).map(p=>({...p,moving:true,key:'m:'+p.label}));
   const partList=guide.hotspots.map(p=>({...p,key:'p:'+p.part}));
   items=[...group,...partList];
   const key=items.map(p=>p.key+'-'+p.label).join('|');
   if(sig!==key){
     sig=key;select.replaceChildren(new Option('All components',''));
     overlay.replaceChildren();nodes=[];
     for(const [i,p] of items.entries()){
       select.add(new Option(pad(i)+'  '+p.label,p.key));
       const b=button(pad(i),()=>focus(selected===p.key?'':p.key),'dir-pin');
       b.ariaLabel=p.label;b.title=p.label;b.dataset.key=p.key;b.hidden=true;
       nodes.push(b);overlay.append(b)
     }
     if(selected&&!items.some(p=>p.key===selected))clear();
     syncCard()
   }
   if(pending&&(!get().status?.pending||get().status?.full)){
     const data=pending;pending=null;
     if(items.some(p=>p.key===data.selected)){
       focus(data.selected);
       if(data.solo)isolate(true);
       if(data.macro)magnify(true);
     }
     if(data.pose)get().engine.set(data.pose);
   }
   guide.linked?.update(items,selected,k=>{togglePins(true);focus(k)});
   if(!pins||view==='pilot'||guide.clean)return;
   const {engine}=get(),w=canvas.clientWidth,h=canvas.clientHeight,narrow=w<540,seen=[];
   if(!w||!h)return;
   const ratio=w/frame.w,top=narrow?45:75,bottom=h-(narrow?52:68),margin=narrow?20:26;
   const order=items.map((p,i)=>i);if(selected)order.sort((a,b)=>Number(items[b].key===selected)-Number(items[a].key===selected));
   const count=narrow?3:5;
   g.save();g.scale(1/ratio,1/ratio);
   for(const i of order){
     const p=items[i],b=nodes[i],on=p.key===selected;
     const x=p.x*ratio,y=p.y*h/frame.h;
     if(seen.length>=count||engine.pose.solo||!Number.isFinite(x+y)||x<0||x>w||y<0||y>h||bottom<=top){b.hidden=true;continue}
     let dest;
     for(let j=0;j<12;j++){
       const a=(i%2?1:-1)*Math.PI/2+Math.round(j/2)*(j%2?1:-1)*.68;
       const r=(narrow?36:57)+(j>7?25:0);
       const u=clamp(x+Math.cos(a)*r,margin,w-margin),v=clamp(y+Math.sin(a)*r,top,bottom);
       if(seen.every(([X,Y])=>Math.hypot(X-u,Y-v)>(narrow?38:50))){dest=[u,v];break}
     }
     if(!dest){b.hidden=true;continue}
     seen.push(dest);b.hidden=false;
     b.style.transform='translate('+Math.round(dest[0])+'px,'+Math.round(dest[1])+'px) translate(-50%,-50%)';
     g.beginPath();g.moveTo(x,y);g.lineTo(...dest);g.strokeStyle='rgba(3,17,27,.73)';g.lineWidth=3;g.stroke();
     g.strokeStyle=on?'#ffda8a':'#c2edff';g.lineWidth=1;g.stroke();
     g.beginPath();g.arc(x,y,on?4:2.6,0,2*Math.PI);g.fillStyle=g.strokeStyle;g.fill()
   }
   g.restore()
 }
 function picked(part){
   if(!active)return;
   if(part<0){clear();return}
   const key='p:'+part;
   if(!items.some(p=>p.key===key))return;
   focus(key)
 }
 function cameraChanged(k,keep=false){
   view=k;
   if(!keep&&active&&selected)clear();
   overlay.hidden=!pins||view==='pilot';pinSwitch.disabled=view==='pilot';
   if(active){syncCard();apply(get().guide.time)}
 }
 return {panel,paint,picked,focus,apply,cameraChanged,
   start(saved,key){
     active=true;mode.disabled=false;pinSwitch.disabled=false;
     if(saved?.reveal!=null)peel.value=saved.reveal;
     setMode(saved?.mode||key,true);
     if(saved?.pins!=null)togglePins(saved.pins);
     if(saved?.selected||saved?.pose)pending=saved;
     if(current==='free'&&!saved?.pose)choose('manual',true);
   },
   save:()=>({mode:current,reveal:peel.value,pins,selected,solo:!!get().engine?.pose.solo,macro:close}),
   reset:()=>{if(active)clear()}
 }
}
