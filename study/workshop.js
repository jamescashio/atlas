import {el,button} from './guide.js?v=20';

const flagship={
 'a-10':['From flight to hover','Forward flight','Hover','Lift fan door','Watch the upper door uncover the fan as the rear nozzle turns down.'],
 'a-02':['Flying wing controls','Departure','Cruise','Split tip surfaces','Use the airflow overlay to see how the air passes over the wing. Try moving the split surfaces near the tips.'],
 'l-04':['Tiltrotor conversion','Vertical lift','Forward flight','Tilting proprotors','Follow the rotor axes as they tilt. The blades keep turning with their hubs.'],
 'x-04':['Orbit to landing','In orbit','Touchdown','Bay doors','Watch the panels fold and the bay close before the glide and landing.'],
 's-05':['Flight deck activity','Hangar level','Departure','Deck elevator','Move the elevator independently. The parked aircraft follows its platform.']
};
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const val=(v,f,a=0,b=1)=>v!=null&&v!==''&&Number.isFinite(+v)?clamp(+v,a,b):f;
const lightNames={studio:'Scene lighting',day:'Day',sunset:'Sunset',night:'Night'};
function range(name,max=100,min=0){
 const e=el('input');e.type='range';e.ariaLabel=name;e.min=min;e.max=max;e.step=1;return e
}
function select(name,entries){
 const s=el('select');s.ariaLabel=name;
 for(const [key,text] of Object.entries(entries))s.add(new Option(text,key));
 return s
}
const row=(...items)=>{const r=el('div',null,'xl-row');r.append(...items);return r};
const label=(name,control)=>{const l=el('label',name);l.append(control);return l};
const pressed=(b,v)=>b.ariaPressed=String(!!v);
const percent=(slider,meter)=>{meter.textContent=slider.value+'%';slider.setAttribute('aria-valuetext',meter.textContent)};

export function workshop(ctx,art,opts,read,manual,pause,seek,focus,overlay,cut,saved){
 const {id,session}=ctx,q=saved?new URLSearchParams(saved):session.query;
 const story=flagship[id]||['Motion study','First frame','Last frame','','Drag to study the motion. The controls follow the geometry available for this exhibit.'];
 const panel=el('details',null,'xl-lab'),title=el('summary','Engineering lab'),body=el('div',null,'xl-tools');
 panel.append(title,body);body.inert=true;panel.open=q.get('lab')==='1'||q.has('joint')||q.has('field')||q.has('track');
 const drive=range('Coordinated motion',1000),stage=el('div',null,'xl-ends');
 stage.append(el('span',story[1]),el('span',story[2]));
 const parts=select('Moving assembly',{}),travel=range('Assembly travel',1000),pct=el('output');
 const explainer=el('p',story[4]),single=el('div',null,'xl-component');
 const release=button('Rejoin film',()=>{const {guide,engine}=read();guide.drive=null;focus('');engine.redraw()});
 const trails=button('Ghost poses',()=>{const {guide,engine}=read();pause();guide.trails=!guide.trails;pressed(trails,guide.trails);engine.redraw()});
 const action=button('Trace airflow',()=>{pause();overlay(overlay()==='flow'?'surface':'flow')});
 const shareInfo=el('small','Move a part to hold it independently. Play restores synchronized movement.');
 const choices=row(trails,release);single.append(label('Independent assembly',parts),row(travel,pct),choices,shareInfo);
 const state=el('small',null,'xl-info');
 body.append(el('h3',story[0]),drive,stage,explainer);
 if(id==='a-02')body.append(action);
 const follow=button('Track assembly',()=>{
   const {guide,engine}=read();manual();guide.follow=!guide.follow;
   if(guide.follow){guide.trailLabel=parts.value;focus('m:'+parts.value)}
   pressed(follow,guide.follow);engine.redraw()
 });
 // Play one authored interval without advancing the whole-exhibit clock.
 let raf=0,previous=0,phase=0;
 const cycle=button('Play part',()=>{
   if(raf){stopPart();return}
   const {engine,guide}=read(),name=parts.value;
   if(!name||!guide.interval)return;
   manual();focus('m:'+name);guide.trailLabel=name;
   const [lo,hi]=guide.interval(name);
   const held=(+travel.value/1000);
   phase=Math.acos(1-2*held);
   if(held>.999)phase=Math.PI;
   previous=0;pressed(cycle,true);cycle.textContent='Pause part';
   const run=now=>{
     if(!panel.isConnected||!panel.open||document.hidden||read().view==='pilot'||parts.value!==name||!guide.interval){stopPart();return}
     phase+=Math.min(100,previous?now-previous:0)*Math.PI/2600;previous=now;
     guide.drive={label:name,value:lo+(hi-lo)*(.5-.5*Math.cos(phase))};
     engine.redraw();raf=requestAnimationFrame(run)
   };
   raf=requestAnimationFrame(run)
 },'xii-cycle');
 function stopPart(){
   if(!raf)return;
   cancelAnimationFrame(raf);raf=previous=0;pressed(cycle,false);cycle.textContent='Play part'
 }
 pressed(cycle,false);pressed(follow,false);
 const playback=row(cycle,follow);playback.classList.add('xii-part-actions');
 single.insertBefore(playback,choices);
 const field=select('Engineering visualization',{'':'Off',wind:['sh','su'].includes(opts.group)?'Water tunnel':'Wind tunnel',thermal:'Thermal',forces:'Forces'});
 const note=el('small','Illustrative diagrams only. Pressure, temperature and forces are not measured.');
 field.onchange=()=>{
   const {guide,engine}=read();manual();guide.study=field.value;
   if(guide.study)overlay('clean');
   engine.redraw()
 };
 const split=range('Before and after divider',100),divider=range('Compare configurations',100);
 split.value=divider.value=50;divider.className='xi-divider';divider.hidden=true;art.append(divider);
 const changeSplit=e=>{const {guide,engine}=read();split.value=divider.value=e.target.value;guide.divider=+split.value/100;engine.redraw()};
 split.oninput=divider.oninput=changeSplit;
 const hold=button('Save before view',()=>{
   const {guide,engine}=read();manual();
   if(guide.reference){releaseSplit();return}
   engine.freeze();guide.divider=.5;split.value=divider.value=50;
   guide.matchAngle=true;guide.swapped=false;pressed(match,true);pressed(swap,false);compare.hidden=false;
   divider.hidden=splitBox.hidden=false;hold.textContent='Clear comparison';pressed(hold,true);engine.redraw()
 });
 const splitBox=label('Before / after',split);splitBox.hidden=true;
 const match=button('Link angles',()=>{
   const {guide,engine}=read();guide.matchAngle=!guide.matchAngle;
   pressed(match,guide.matchAngle);engine.redraw()
 });
 const swap=button('Swap sides',()=>{
   const {guide,engine}=read();guide.swapped=!guide.swapped;
   pressed(swap,guide.swapped);engine.redraw()
 });
 const compare=row(match,swap);compare.hidden=true;
 function releaseSplit(){
   const {guide,engine}=read();guide.reference=null;guide.baseline=null;guide.matchAngle=guide.swapped=false;compare.hidden=true;
   divider.hidden=splitBox.hidden=true;hold.textContent='Save before view';pressed(hold,false);engine.redraw()
 }
 body.append(single,state,label('Diagram',field),note,hold,splitBox,compare,el('small','Save a pose, move the film or a part, then drag the divider. Rotate to see both poses from the same angle.'));
 const spread=range('Exploded spacing'),space=el('output'),axis=select('Section axis',{0:'Length',1:'Height',2:'Width'}),reverse=button('Reverse',()=>{const {guide,engine}=read();pause();guide.sliceReverse=!guide.sliceReverse;pressed(reverse,guide.sliceReverse);engine.redraw()});
 const slice=range('Cutaway depth'),marker=el('output');
 const reset=button('Reassemble',()=>{pause();const {engine,guide}=read();spread.value=0;slice.value=cut.value=0;guide.cut=0;guide.sliceReverse=false;pressed(reverse,false);guide.drive=null;guide.follow=false;pressed(follow,false);releaseSplit();guide.study=field.value='';guide.trails=false;pressed(trails,false);guide.sliceAxis=0;axis.value='0';focus('');engine.set({spread:0,part:-1,solo:false,inspect:false},true)});
 body.append(el('h3','Structure'),row(label('Spacing',spread),space),row(label('Cut plane',axis),reverse),row(slice,marker),reset,el('small','Separation and section positions are illustrative.'));
 const light=select('Time of day',lightNames),exposure=range('Light level',150,50),level=el('output');
 const save=button('Save clean 4K',async()=>{
   const {engine}=read();pause();save.disabled=true;status.textContent='Rendering the model…';
   try{
     const blob=await engine.photo(true);if(!panel.isConnected)return;
     const link=el('a','Save PNG again');link.download='Atlas-'+id.toUpperCase()+'-'+light.value+'.png';
     link.href=URL.createObjectURL(blob);status.replaceChildren(link);link.click();
     setTimeout(()=>URL.revokeObjectURL(link.href),60000)
   }catch{status.textContent='Image unavailable. Try Light graphics.'}
   finally{save.disabled=false}
 });
 const status=el('small'),clean=button('Hide labels',()=>{const {guide,engine}=read();guide.clean=!guide.clean;art.classList.toggle('xl-clean',guide.clean);pressed(clean,guide.clean);engine.redraw()});
 const stats=el('output',null,'xl-stats');stats.ariaLive='off';
 body.append(el('h3','Photography'),label('Lighting',light),row(label('Level',exposure),level),row(clean,save),status,stats);
 const initial=()=>{const {guide,engine}=read();if(!engine)return;
   body.inert=false;
   field.value=q.get('field')||'';guide.study=field.value;guide.follow=q.get('track')==='1';pressed(follow,guide.follow);
   const lighting=q.get('sun')||ctx.read('x-daylight','studio');
   guide.daylight=light.value=Object.hasOwn(lightNames,lighting)?lighting:'studio';
   guide.exposure=val(q.get('exposure')||ctx.read('x-exposure',1),1,.5,1.5);
   exposure.value=Math.round(100*guide.exposure);percent(exposure,level);
   guide.sliceAxis=Math.round(val(q.get('axis'),0,0,2));axis.value=String(guide.sliceAxis);
   guide.sliceReverse=q.get('reverse')==='1';pressed(reverse,guide.sliceReverse);
   guide.trails=q.get('ghost')==='1';pressed(trails,guide.trails);
   guide.clean=q.get('clean')==='1';pressed(clean,guide.clean);art.classList.toggle('xl-clean',guide.clean);
   engine.set({spread:val(q.get('spread'),0)});
 };
 drive.oninput=()=>{const {guide}=read();guide.drive=null;manual();seek(+drive.value/1000)};
 let signature='',pending=q.get('joint'),updated=false;
 const selectPart=()=>{const {guide,engine}=read();manual();guide.drive=null;guide.trailLabel=parts.value;focus(parts.value?'m:'+parts.value:'');engine.redraw()};
 parts.onchange=selectPart;
 travel.oninput=()=>{
   const {guide,engine}=read();manual();
   const name=parts.value;if(!name)return;
   const [lo,hi]=guide.interval(name);
   guide.drive={label:name,value:lo+(hi-lo)*(+travel.value/1000)};guide.trailLabel=name;
   if(guide.movingLabel!==name)focus('m:'+name);engine.redraw()
 };
 spread.oninput=()=>{manual();const {engine}=read();if(engine.pose.solo||engine.pose.inspect)focus('');engine.set({spread:+spread.value/100})};
 axis.onchange=()=>{const {engine,guide}=read();pause();guide.sliceAxis=+axis.value;engine.redraw()};
 slice.oninput=()=>{manual();cut.value=slice.value;cut.oninput()};
 light.onchange=()=>{const {guide,engine}=read();guide.daylight=light.value;ctx.save('x-daylight',light.value);engine.redraw()};
 exposure.oninput=()=>{const {guide,engine}=read();guide.exposure=+exposure.value/100;ctx.save('x-exposure',guide.exposure);percent(exposure,level);engine.redraw()};
 let count=0,since=0,last=0;
 function frame(_,info){
   if(!panel.open)return;
   const {engine,guide,status:quality,view}=read();if(!engine||!guide)return;
   if(!last||info.now-last>450){since=info.now;count=0}last=info.now;count++;
   if(info.now-since>=550||count===1){
     const fps=count>1?Math.round(1000*(count-1)/(info.now-since))+' fps':'Still';
     stats.textContent=info.w+' × '+info.h+'   /   '+fps+'   /   '+(info.quality==='auto'?Math.round(100*info.budget)+'% auto'+(info.measured?' · '+info.measured+' ms median':''):info.quality);
     since=info.now;count=1
   }
   hold.disabled=field.disabled=view==='pilot';pressed(follow,guide.follow);
   drive.value=Math.round(1000*guide.time);drive.setAttribute('aria-valuetext',Math.round(guide.time*100)+'%');
   const labels=guide.interval?(guide.regions||[]).map(x=>x.label):[];
   const sig=quality?.full+'|'+labels.join('|');
   if(signature!==sig){
     signature=sig;parts.replaceChildren();
     for(const name of labels)parts.add(new Option(name,name));
     const chosen=[pending,guide.drive?.label,guide.movingLabel,story[3],labels[0]].find(n=>labels.includes(n));
     parts.value=chosen||'';guide.trailLabel=chosen;
     if(chosen&&chosen===pending&&q.has('jointAt'))guide.drive={label:chosen,value:val(q.get('jointAt'),guide.clock)};
     if(chosen)pending=null;
     single.hidden=!labels.length;
     if(!labels.length&&quality?.full){
       state.textContent='This exhibit rotates as one object. Ghost poses compare its orientation.';
       state.after(trails)
     }else{
       choices.prepend(trails);
       state.textContent=labels.length?'':quality?.pending?'Loading moving assemblies…':'Compact view. Independent moving parts require detailed WebGL graphics.'
     }
     if(!updated&&chosen){updated=true;engine.redraw()}
   }
   if(labels.length){
     if(!guide.drive&&labels.includes(guide.movingLabel))parts.value=guide.movingLabel;
     guide.trailLabel=parts.value;
     const [lo,hi]=guide.interval(parts.value);
     travel.value=Math.round(clamp(((guide.drive?.value??guide.clock)-lo)/(hi-lo))*1000);
     pct.textContent=Math.round(travel.value/10)+'%';travel.setAttribute('aria-valuetext',pct.textContent);
     release.disabled=!guide.drive
   }
   spread.value=Math.round(100*engine.pose.spread);percent(spread,space);slice.value=cut.value;percent(slice,marker);
   save.disabled=view==='pilot'||save.disabled&&status.textContent.startsWith('Rendering');
 }
 panel.ontoggle=()=>{stopPart();const r=read();if(panel.open&&r.engine){if(r.view==='pilot')manual();else pause();r.engine.redraw()}};
 function params(){
   const {guide:g,engine}=read(),p=new URLSearchParams();
   if(!g||!engine)return '';
   if(panel.open||g.drive||g.trails)p.set('lab','1');
   if(g.study)p.set('field',g.study);
   if(g.follow){p.set('track','1');if(g.trailLabel)p.set('joint',g.trailLabel)}
   if(g.drive){p.set('joint',g.drive.label);p.set('jointAt',g.drive.value.toFixed(5))}
   if(g.trails)p.set('ghost','1');
   if(g.clean)p.set('clean','1');
   if(g.sliceAxis)p.set('axis',g.sliceAxis);
   if(g.sliceReverse)p.set('reverse','1');
   if(engine.pose.spread)p.set('spread',engine.pose.spread.toFixed(3));
   p.set('sun',g.daylight);p.set('exposure',g.exposure);
   return p.toString()
 }
 return {panel,initial,frame,params,stopPart}
}
