import {playback,speeds,speedValue} from './playback.js?v=20';
import {program} from './movie.js?v=21';
import {theater} from './theater.js?v=22';
import {workshop} from './workshop.js?v=22';
import {calibrate} from './calibrate.js?v=22';
import {controls} from './director.js?v=22';
import {soundstage} from './soundstage.js?v=20';
import {readMoment,momentUrl,openings,followFeature} from './moment.js?v=20';
import {linked} from './linked.js?v=22';
import {openingPose,openingShots,direction,environment,hasCockpit,closePose} from './cinema.js?v=21';
import {lens} from './lens.js?v=22';
import {button,el,chapter,features,report} from './guide.js?v=22';
import {zoneFor,spotlight} from './focus.js?v=22';
export {zoneFor,regionKeys} from './focus.js?v=22';
const clamp=n=>Math.max(0,Math.min(1,n));
export function film(ctx,host,catalog,open,show){
 const {id,session}=ctx,item=catalog[id],art=el('div',null,'mx-art fx-screen'),side=el('aside',null,'fx-panel');
 const canvas=el('canvas'),pilot=el('canvas',null,'v7-pilot');canvas.tabIndex=0;canvas.ariaLabel='Animated exhibit. Drag to rotate. Space plays or pauses. Comma and period step by one frame.';
 pilot.hidden=true;pilot.ariaLabel='Illustrated cockpit perspective';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),tag=el('div',id.toUpperCase()+'   /   '+(item.subject||item.name),'fx-chip');
 tag.dataset.code=id.toUpperCase();
 const title=el('h2','Loading exhibit…'),words=el('p','','fx-words'),timeline=el('input'),row=el('div',null,'fx-controls'),readout=el('output'),stat=el('p','','fx-status');
 timeline.type='range';timeline.min=0;timeline.max=1000;timeline.step='any';timeline.ariaLabel='Feature timeline';
 const opts={group:item.group,quality:ctx.read('museum-quality','auto'),kind:environment(id,item)};
 const sound=soundstage(id,item.group);
 const saved=session.v7Frame?.id===id?session.v7Frame:null;
 let engine,entry,guide,director,frame=0,t=0,prev=0,playing=false,closed=false,reader,voice=false,phase=-1,shown=-1,speed=saved?.speed||1,view='director',status,inside,manual=false,unit='',announce=-1;
 const q=session.query,fromStudio=!!session.fromStudio15,fromPose=session.resume15;
 const resume=!fromStudio&&saved&&!!(session.v7From||session.v7Returning);
 let movie=session.movie15===true||(fromStudio?false:resume?!!saved.film:q.get('film')==='1');
 delete session.resume15;delete session.movie15;delete session.fromStudio15;
 let reel,returnToCamera=false,rejoin;
 const flag=Object.hasOwn(openings,id);
 let opening=!movie&&!fromStudio&&(resume?!!saved.intro:q.get('intro')==='1'),duration=movie?60000:opening?24000:16000;
 const restored=resume?saved.director:fromStudio?{}:readMoment(q);
 const transport=playback(session);
 if(!fromStudio&&resume)transport.rate=saved.speed;
 else if(!fromStudio&&q.has('rate'))transport.rate=q.get('rate');
 speed=transport.rate;
 const plates=linked(id,item,session,()=>{pause();show('draw')});
 plates.panel.open=resume?!!saved.plate:q.get('plate')==='1';
 const main=button('Play',()=>playing?pause():play(),'fx-go');
 const reset=button('Replay',()=>{returnToCamera=false;rejoin=null;pause();modes.reset();modes.cameraChanged('director');view='director';camera.value=view;clearInside();manual=false;seek(0);play()});
 const say=button('Listen',()=>{
   if(voice){mute();return}
   voice=true;say.textContent='Voice on';say.ariaPressed='true';if(playing)speak(phase);else play()
 });
 const detail=button('Inspect in 3D',()=>open('view')),source=button('Play original scene  ↗',()=>{pause();chapter(ctx,entry.beat,stat)}),evidence=button('Evidence',()=>open('sources'));
 const share=button('Copy moment',async()=>{
   pause();const momentLink=momentUrl(id,t,modes.save(),engine.pose,{view,cut:cut.valueAsNumber,layer:layers.value,weather:weather.value,speed,film:movie,intro:opening,plate:plates.panel.open});
   const extra=lab.params(),url=momentLink+(extra?'&'+extra:'');
   try{await navigator.clipboard.writeText(url);stat.textContent='Link copied. It opens paused at this moment.'}
   catch{const link=el('a','Link to this moment');link.href=url;stat.replaceChildren(link);link.focus()}
 });
 function select(label,values,active){
   const s=el('select');s.ariaLabel=label;
   for(const [key,name] of values)s.add(new Option(name,key));s.value=active;return s
 }
 const speedMenu=select('Playback speed',speeds,speedValue(speed));
 speedMenu.onchange=()=>{transport.rate=speed=+speedMenu.value;prev=0};
 const quality=select('Graphics quality',[['auto','Auto'],['fine','High'],['ultra','Ultra'],['light','Light']],opts.quality);
 const bench=calibrate(ctx,quality);
 const modes=controls({id,art,canvas,open,get:()=>({engine,guide,entry,status,layer:layers.value}),choose,pause,session});
 opts.onPick=modes.picked;
 const layers=select('Illustrated overlay',[['surface','Feature'],['clean','None'],['flow',item.group==='su'||item.group==='sh'?'Water flow':'Airflow'],['heat','Heat'],['energy','Energy']],saved?.layer||'surface');
 const cut=el('input');cut.type='range';cut.min=0;cut.max=100;cut.step=1;cut.value=Math.round(100*(session.v7Cut??saved?.cut??0));delete session.v7Cut;cut.ariaLabel='Section depth';
 const camera=select('Camera angle',[['director','Auto camera'],['wide','Wide tracking'],['chase','Chase'],['overhead','Overhead'],['close','Component'],['profile','Side'],['manual','Free orbit']],'director');
 if(hasCockpit(id,item))camera.add(new Option('Cockpit','pilot'));
 const weather=select('Weather',[['auto','Auto'],['clear','Clear'],['mist','Mist'],['rain','Rain']],'auto');
 const use=(s,v)=>{if([...s.options].some(o=>o.value===v))s.value=v};
 use(weather,resume?saved.weather:q.get('weather')||ctx.read('ix-weather','auto'));
 if(!resume){
   use(layers,q.get('overlay'));
   if(q.has('cut')&&Number.isFinite(+q.get('cut')))cut.value=+q.get('cut')
 }
 weather.onchange=()=>{guide.weather=weather.value;ctx.save('ix-weather',weather.value);seek(t)};
 const stage=el('div',null,'v7-direct'),moment=el('span'),still=el('span',null,'fx-grade');
 const back=button('−1',()=>step(-1)),forward=button('+1',()=>step(1));
 back.ariaLabel='Previous frame';forward.ariaLabel='Next frame';back.title='Previous frame (comma)';forward.title='Next frame (period)';
 const nav=el('div',null,'v7-transport'),stops=el('div',null,'v7-markers'),strip=el('div',null,'v7-strip');
 const options=el('div',null,'v7-toggles'),mix=el('details',null,'v7-mix'),levels=el('div',null,'v7-levels');
 const labels=(label,widget)=>{const box=el('label',label);box.append(widget);return box};
 const notice=el('p',null,'v7-note'),readPart=el('div',null,'v7-pick'),palette=el('div',null,'v7-palette'),links=el('div',null,'fx-controls fx-links');
 const pick=el('select');pick.ariaLabel='Model part';pick.add(new Option('Whole model','-1'));
 pick.onchange=()=>{const n=+pick.value;pause();clearInside();modes.cameraChanged('manual');view='manual';camera.value=view;manual=true;guide.closeUp=true;modes.picked(n);engine.set({part:n,inspect:n>=0,zoom:1,panX:0,panY:0,spin:false})};
 function showNote(){
   const info=[];
   if(view==='pilot')info.push('Illustrative cockpit view.');
   else if(guide?.cut>0)info.push('Section through the display model. Interior shapes are illustrative.');
   else if(guide&&['heat','flow','energy'].includes(guide.layer))info.push('Illustrative '+layers.selectedOptions[0].text.toLowerCase()+' overlay. No measured values.');
   if(status?.presentation==='Exploded view')info.push('Illustrated separation shows the parts more clearly. The spacing is for display only.');
   if(status?.presentation==='Surface study'&&guide.layer==='surface')info.push('The whole model turns under a moving light. Pause to inspect the contour.');
   if(status&&!status.full&&!status.pending)info.push(status.web?'Compact model. High detail adds moving parts where available.':'Software view. Detailed motion needs WebGL.');
   notice.textContent=info.join(' ');notice.hidden=!info.length
 }
 // A copied link can land mid-shot before detailed geometry arrives.
 // Reframe a paused movie after an upgrade or viewport change, leaving
 // free-orbit, engineering and manually selected poses untouched.
 function reframe(){
   const state=modes.save();
   if(!closed&&engine&&!playing&&view==='director'&&!opening&&session.room!=='engineer'&&!guide.drive&&
     !guide.follow&&state.mode==='cinematic'&&!state.selected)seek(t)
 }
 function changed(state){
   if(status&&status.full!==state.full)queueMicrotask(reframe);
   status=state;if(guide)guide.web=state.web;
   const sig=state.full+'-'+state.pending+'-'+state.web+'-'+state.parts.map(a=>a[0]).join('.');
   if(unit!==sig){
     unit=sig;pick.length=1;
     for(const [i,title] of state.parts)pick.add(new Option(title,i));
     still.textContent=(item.estimate?'Estimated outline   ·   ':'')+(state.pending?'Loading details':state.full?'Detailed 3D'+(state.presentation?' · '+state.presentation:''):state.web?'Compact 3D':'Software 3D');showNote()
   }
   if(pick.value!==String(state.pose.part)){
     pick.value=String(state.pose.part);readPart.textContent=state.pose.part>=0?(pick.selectedOptions[0]?.text||'Selected section'):'';
     readPart.hidden=!readPart.textContent
   }
 }
 function step(n){pause();const frames=duration*.03;seek((Math.round(t*frames)+n)/frames);main.textContent=t>=1?'Replay':'Play'}
 function clearInside(){
   inside?.destroy();inside=null;pilot.hidden=true;canvas.style.visibility='';layers.disabled=cut.disabled=pick.disabled=false;announce=-1
 }
 async function choose(key,keep=false){
   clearInside();rejoin=null;returnToCamera=false;view=key;camera.value=key;manual=key==='manual';guide.closeUp=key==='close';
   modes.cameraChanged(key,keep);
   if(!keep)engine.set({part:-1,inspect:false,solo:false,spin:false});
   if(key==='pilot'){
     layers.disabled=cut.disabled=pick.disabled=true;
     try{
       const {cockpit}=await import('./cockpit.js?v=21');if(closed||view!=='pilot')return;
       pilot.hidden=false;inside=cockpit(pilot,id);inside.draw(t);canvas.style.visibility='hidden'
     }catch{clearInside();camera.value=view='director';stat.textContent='Cockpit unavailable. Showing the exterior.'}
   }
   seek(t);showNote()
 }
 camera.onchange=()=>choose(camera.value);
 quality.onchange=()=>{opts.quality=quality.value;ctx.save('museum-quality',opts.quality);if(engine){modes.reset();engine.change();seek(t)}};
 layers.onchange=()=>{guide.layer=layers.value;seek(t);showNote()};
 cut.oninput=()=>{pause();guide.cut=+cut.value/100;seek(t);showNote()};
 const resetCut=button('Reset',()=>{cut.value=0;cut.oninput();layers.value='surface';layers.onchange()});resetCut.ariaLabel='Reset overlay and section';
 const cutting=el('div',null,'v7-cut');cutting.append(labels('Section',cut),resetCut);
 if(opts.kind!=='underwater'&&opts.kind!=='orbit')palette.append(labels('Weather',weather));
 palette.append(labels('Overlay',layers),labels('Part',pick),cutting);
 const settings=el('details',null,'v7-details');settings.append(el('summary','Weather, layers & cutaway'),palette);
 if(+cut.value||saved?.tools)settings.open=true;
 const soundControls=el('div',null,'v7-channels');
 if(sound.hasScore)soundControls.append(sound.button('music'));soundControls.append(sound.button('effects'));
 sound.sliders(levels,()=>{if(voice&&playing){cancelSentence();speak(phase)}});
 mix.append(el('summary','Volume'),levels);
 const qualityBox=labels('Graphics',quality);options.append(qualityBox,soundControls,mix);
 stat.setAttribute('role','status');words.setAttribute('aria-live','polite');
 links.append(evidence,share);
 row.append(main,reset,say);nav.append(back,forward,readout,speedMenu);
 stage.append(moment,camera);art.append(canvas,pilot,tag,readPart,stage);readPart.hidden=true;
 strip.append(timeline,stops,nav);
 const lab=workshop(ctx,art,opts,()=>({engine,guide,status,view}),()=>{
   pause();if(view!=='manual')choose('manual',true)
 },pause,n=>seek(movie?reel.toFilm(n):n),modes.focus,k=>{if(k){layers.value=k;layers.onchange()}return layers.value},cut,resume?saved.lab:null);
 opts.onFrame=(elapsed,info)=>{bench.sample(elapsed,info);lab.frame(elapsed,info)};
 const transcript=el('details',null,'xl-script'),captions=el('div');
 transcript.append(el('summary','Transcript'),captions);
 let sentences=[],lineStart=0;
 function script(){
   captions.replaceChildren();sentences=[];lineStart=0;
   lines().forEach((line,n)=>{
     const chunks=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter('en',{granularity:'sentence'}).segment(line)].map(x=>x.segment):[line];
     let offset=0;
     for(const sentence of chunks){
       const start=lineTime(n)+(lineTime(n+1)-lineTime(n))*offset/Math.max(1,line.length),pos=offset;
       const stamp=String(Math.floor(start*duration/1000)).padStart(2,'0');
       const b=button('0:'+stamp+'   '+sentence.trim(),()=>{
         const keep=playing||voice;pause();guide.drive=null;seek(start);lineStart=pos;if(keep)play()
       });
       sentences.push({start,b});captions.append(b);offset+=sentence.length
     }
   })
 }
 const cinema=theater(art,main,timeline,words,{speedMenu,quality,camera,soundControls,levels,say,readout,moment,ctx});
 const slow=button('Narrated ½×',()=>{
   pause();speedMenu.value='.5';speedMenu.onchange();
   if(window.speechSynthesis){voice=true;say.textContent='Voice on';say.ariaPressed='true'}
   play()
 });
 let dolly;
 function enterInside(){
   if(!engine||closed||dolly)return;
   pause();clearInside();
   if(reduced.matches){open('inside');return}
   guide.follow=false;guide.drive=null;
   const {az,alt,zoom}=engine.pose;
   engine.set({az:az*.82,alt:alt*.54,zoom:Math.max(zoom,2.65),panX:-.13,panY:.1,spin:false,part:-1,inspect:false,solo:false},true);
   dolly=setTimeout(()=>{
     if(closed)return;
     const {az,alt}=engine.pose;
     session.insideEntry={az,alt,image:engine.capture()};open('inside')
   },865)
 }
 const extras=el('div',null,'ix-shortcuts');
 function changeReel(kind){
   pause();movie=kind==='movie';opening=kind==='intro';duration=movie?60000:opening?24000:16000;
   returnToCamera=false;rejoin=null;guide.intro=opening||movie;phase=-1;announce=-1;shown=-1;
   guide.movie15=null;guide.follow=false;guide.focusDepth=0;lineStart=0;
   guide.drive=null;modes.reset();clearInside();camera.value=view='director';modes.cameraChanged(view);manual=false;guide.closeUp=false;
   populate();seek(0);if(!reduced.matches)play()
 }
 const intro=button('',()=>changeReel(opening?'feature':'intro'));
 const long=button('',()=>changeReel(movie?'feature':'movie'),'fx-minute');
 long.ariaLabel='Play the 60-second film';
 const into=button('Inside',enterInside);
 extras.append(intro,long,cinema.enter,into,slow);
 extras.append(button('Drawings',()=>{plates.panel.open=!plates.panel.open;if(plates.panel.open)plates.panel.scrollIntoView({block:'nearest'})}));
 function prologue(){
   if(flag)return openings[id];
   const name=item.subject||item.name;
   const lead=({sh:'Viewed from a distance, the deck and hull of',su:'Below the surface, the curves of',ac:'Against the sky, the contours of',dr:'Against the sky, the contours of',la:'At ground level, the proportions of'})[item.group];
   const start=lead?lead+' '+name+' come into view. ':name+'. ';
   return [name+'  /  '+entry.title,start+entry.lines[0],entry.lines[1]]
 }
 const lines=()=>movie?reel.captions.map(a=>a[2]):opening?prologue().slice(1):entry.lines;
 const lineTime=n=>movie?(reel.captions[n]?.[0]??60)/60:Math.min(1,.5*n);
 function populate(){
   script();
   title.textContent=movie?reel.title:opening?prologue()[0]:entry.title;
   long.textContent=movie?'Feature · 16s':'Film · 60s';
   long.ariaLabel=long.title=movie?'Return to the 16-second feature':'Play the 60-second film';
   intro.textContent=opening?'Feature · 16s':'Opening · 24s';
   intro.title=opening?'Return to the feature film':'Play the cinematic opening';
   director=direction(id,entry,opts.kind,guide.zone);
   if(opening)director.shots=openingShots(id,director.shots)||director.shots;
   stops.replaceChildren();
   for(const [time,text] of (movie?reel:director).shots.slice(0,-1)){
     const go=button(text,()=>{pause();seek(time);main.textContent='Play'});
     go.title=text+' · '+Number((time*duration/1000).toFixed(2))+' s';stops.append(go)
   }
 }
 side.append(modes.panel,title,still,words,strip,row,lab.panel,extras,plates.panel,transcript,options,bench.element,settings,notice,button('Play documentary',()=>open('documentary'),'dir-doc'),source,detail,links,stat);host.append(art,side);
 function cancelSentence(){
   if(reader){reader.onboundary=reader.onend=reader.onerror=null;reader=null;window.speechSynthesis?.cancel()}
   sound.duck(false)
 }
 function mute(){
   voice=false;lineStart=0;cancelSentence();say.textContent='Listen';say.ariaPressed='false';
   if(playing&&!frame)frame=requestAnimationFrame(tick)
 }
 function speak(n){
   if(!voice||reader||n>=lines().length||n<0)return;
   const from=lineStart,u=reader=new SpeechSynthesisUtterance(lines()[n].slice(from));
   u.onboundary=e=>{if(reader===u&&e.name==='word'&&Number.isInteger(e.charIndex))lineStart=from+e.charIndex};u.rate=speed<1?.81:.95;u.lang='en-GB';u.volume=sound.volume;
   const voices=window.speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.startsWith('en'));const v=voices.find(q=>q.lang==='en-GB')||voices[0];if(v)u.voice=v;
   sound.duck(true);
   u.onend=()=>{if(reader!==u)return;reader=null;lineStart=0;sound.duck(false);if(playing&&!frame)frame=requestAnimationFrame(tick)};
   u.onerror=()=>{if(reader!==u)return;reader=null;mute();stat.textContent='Voice unavailable. Continuing with captions.'};
   speechSynthesis.speak(u)
 }
 function seek(fraction){
   if(!engine||!guide)return;
   if(!playing&&Math.abs(fraction-t)>.00001)lineStart=0;
   t=clamp(fraction);const n=movie?reel.captions.findLastIndex(a=>a[0]<=60*t+1e-8):t<.5?0:1;
   const current=sentences.findLast(s=>s.start<=t);
   for(const s of sentences){const active=s===current?'true':'false';if(s.b.ariaCurrent!==active)s.b.ariaCurrent=active}
   if(n!==phase){phase=n;words.textContent=lines()[n];if(voice&&playing)speak(n)}
   const stamp=Math.round(t*duration*.03);timeline.value=t*1000;
   if(shown!==stamp){shown=stamp;readout.textContent=(stamp/30).toFixed(2)+' / '+(duration/1000)+' s';timeline.setAttribute('aria-valuetext',readout.textContent)}
   const shots=movie?reel.shots:director.shots;
   const ix=shots.slice(0,-1).findLastIndex(a=>a[0]<=t+1e-9);
   if(announce!==ix){
     announce=ix;moment.textContent=(view==='pilot'?'Illustration  ·  ':'')+shots[ix][1];
     Array.from(stops.children).forEach((b,i)=>b.ariaPressed=String(i===ix))
   }
   const sample=movie?reel.sample(t,guide.desired||guide.zone,status?.extent||[1,1,1],canvas.clientWidth,canvas.clientHeight,view==='wide',reduced.matches):null;
   guide.time=sample?.clock??t;modes.apply(guide.time);
   const stageMode=modes.save();
   const directed=movie&&['director','wide'].includes(view)&&stageMode.mode==='cinematic'&&!stageMode.selected&&
     !guide.drive&&!guide.follow&&!guide.cut&&layers.value==='surface'&&!guide.study;
   guide.movie15=sample;
   guide.focusDepth=directed?sample.focusDepth:0;
   if(movie&&stageMode.mode==='cinematic'&&!stageMode.selected&&status?.full&&!guide.drive&&!guide.follow&&!guide.cut&&layers.value==='surface'&&view!=='pilot'){
     guide.peel=sample.peel;
     if(sample.peel>.01){
       const badge=art.querySelector('.dir-badge');
       if(badge&&!badge.hasAttribute('data-reel')){badge.hidden=false;badge.textContent='CUTAWAY  /  ILLUSTRATION';badge.dataset.reel=''}
     }
   }
   const badge=!guide.peel&&art.querySelector('[data-reel]');
   if(badge){
     delete badge.dataset.reel;
     if(stageMode.mode==='cinematic'&&layers.value==='surface')badge.hidden=true
   }
   if(inside){inside.draw(guide.time)}
   else if(manual)engine.redraw();
   else {
     const pose=view==='chase'?{az:-1.12,alt:.23,panX:0,panY:0,zoom:.93}:
       view==='overhead'?{az:0,alt:1.53,panX:0,panY:0,zoom:.96}:
       view==='profile'?{az:0,alt:.045,panX:0,panY:0,zoom:.96}:
       view==='close'&&status?closePose(guide.zone,status.extent,canvas):director.at(reduced.matches?.52:t,true);
     let shot=opening&&['director','wide'].includes(view)?openingPose(id,reduced.matches?.52:t,pose,director.shots):pose;
     if(directed){
       shot=sample.pose;guide.closeUp=sample.close;
     }else if(view==='director'){
       const mode=modes.save();
       // Keep the opening wide for context. Only the narrated feature
       // track pushes in. Component inspection owns its own camera.
       const tracking=!movie&&!opening&&!reduced.matches&&mode.mode==='cinematic'&&!mode.selected&&
         !guide.drive&&!guide.follow&&!guide.cut&&layers.value==='surface'&&status;
       guide.closeUp=false;
       if(tracking){
         const next=followFeature(id,t,shot,guide.desired||guide.zone,status.extent,canvas.clientWidth,canvas.clientHeight);
         guide.closeUp=next!==shot;shot=next
       }
     }
     if(rejoin){
       let k=clamp((t-rejoin.t)*duration/1300);k=k*k*(3-2*k);
       for(const key of ['az','alt','zoom','panX','panY']){
         let a=rejoin.pose[key],d=shot[key]-a;
         if(key==='az')d=Math.atan2(Math.sin(d),Math.cos(d));
         shot[key]=a+d*k
       }
       if(k>=1)rejoin=null;else guide.closeUp=true
     }
     engine.set({...shot,spin:false})
   }
   cinema.sync();sound.sync(guide.time,engine.pose.az,engine.pose.zoom,speed,guide.intro,guide.weather)
 }
 function remember(){
   if(playing&&guide&&engine&&t>0)ctx.save('last-film',t>=.994?null:{id,intro:opening,film:movie,at:+(t*duration/1000).toFixed(2)})
 }
 function pause(){
   transport.release(pause);remember();rejoin=null;lab.stopPart();playing=false;if(guide){guide.running=false;if(guide.trails)engine?.redraw()}main.textContent=t>=1?'Replay':'Play';cancelAnimationFrame(frame);frame=0;prev=0;cancelSentence();sound.playback(false);cinema.sync()
 }
 function tick(now){
   frame=0;if(!playing||closed)return;
   const next=transport.advance(t,prev?now-prev:0,duration);prev=now;
   if(reader&&next>=lineTime(phase+1)){prev=0;return}
   seek(next);
   if(t>=1){pause();ctx.save('seen.'+id,true);return}
   frame=requestAnimationFrame(tick)
 }
 function play(){
   if(!engine)return;
   if(returnToCamera&&movie&&!reduced.matches&&t<1&&!guide.drive&&!guide.follow&&!modes.save().selected){
     rejoin={t,pose:{...engine.pose}};
     camera.value=view='director';manual=false;modes.cameraChanged(view,true)
   }
   returnToCamera=false;
   lab.stopPart();guide.drive=null;guide.running=true;
   transport.take(pause);if(t>=1)seek(0);playing=true;main.textContent='Pause';prev=0;
   sound.playback(true);cinema.sync();if(voice)speak(phase);
   if(!frame)frame=requestAnimationFrame(tick)
 }
 timeline.oninput=()=>{pause();seek(+timeline.value/1000);main.textContent=t>=1?'Replay':'Play'};
 const grab=()=>{if(!guide||!engine)return;returnToCamera=returnToCamera||movie&&view==='director'&&modes.save().mode==='cinematic';guide.focusDepth=0;pause();manual=true;camera.value=view='manual';modes.cameraChanged('manual',true);guide.closeUp=true};
 for(const e of ['pointerdown','wheel'])canvas.addEventListener(e,grab,{passive:true});
 canvas.addEventListener('keydown',e=>{
   if(e.key===' '){e.preventDefault();playing?pause():play()}
   else if(e.key===','||e.key==='.'){e.preventDefault();step(e.key==='.'?1:-1)}
   else if(e.key.startsWith('Arrow')||['+','-','='].includes(e.key))grab()
 });
 const visibility=()=>{if(document.hidden)pause()};document.addEventListener('visibilitychange',visibility);
 const listeners=new AbortController();window.addEventListener('pagehide',remember,{signal:listeners.signal});
 const resize=new ResizeObserver(reframe);resize.observe(canvas);
 listeners.signal.addEventListener('abort',()=>resize.disconnect(),{once:true});
 const buttons=[intro,long,cinema.enter,slow,into,weather,main,reset,say,share,source,timeline,back,forward,camera,cut,pick,layers,resetCut];
 for(const b of buttons)b.disabled=true;
 (async()=>{
   entry=(await features())[id];if(closed)return;
   const zone=zoneFor(id,entry);
   title.textContent=entry.title;
   director=direction(id,entry,opts.kind,zone);
   reel=program(id,entry,director);
   guide=opts.guide={zone,linked:plates,intro:opening||movie,weather:weather.value,kind:entry.kind,time:0,paint:(g,frame,info)=>{
     if(!guide.clean&&!guide.study&&!engine?.pose.solo&&!info.movingLabel)spotlight(g,frame,info,id);
     modes.paint(g,frame,info)
   },layer:layers.value,cut:cut.value/100};
   const e=await lens(ctx,item,canvas,opts,changed);
   if(closed){e.destroy();return}
   engine=e;for(const b of buttons)b.disabled=false;say.disabled=!window.speechSynthesis;
   if(session.room==='engineer')lab.panel.open=true;
   else if(session.v7From==='feature'&&resume)lab.panel.open=false;
   slow.disabled=!window.speechSynthesis;populate();lab.initial();
   const at=fromStudio?null:q.get('at'),linkedTime=at!==null&&Number.isFinite(+at)&&+at>=0&&+at<=duration/1000;
   modes.start(restored,q.get('director'));
   if(!resume&&!fromStudio&&q.has('camera')){
     use(camera,q.get('camera'));view=camera.value;manual=view==='manual';guide.closeUp=manual||view==='close';modes.cameraChanged(view,true)
   }
   if(resume){
     voice=saved.voice&&!!window.speechSynthesis;if(voice){say.textContent='Voice on';say.ariaPressed='true'}
     view=saved.view;camera.value=view;manual=view==='manual';guide.closeUp=manual||view==='close';
     modes.cameraChanged(view,true);
     if(manual)engine.set({...saved.pose,solo:false,inspect:false,part:-1});
   }
   const parked=fromStudio&&!movie&&Number.isFinite(fromPose?.t);
   if(parked){
     const {az,alt,zoom,panX,panY}=fromPose;
     if([az,alt,zoom,panX,panY].every(Number.isFinite)){
       camera.value=view='manual';manual=true;guide.closeUp=true;modes.cameraChanged(view,true);
       engine.set({az,alt,zoom,panX,panY,spin:false})
     }
   }
   seek(parked?fromPose.t:resume?saved.t:linkedTime?+at*1000/duration:0);
   if(view==='pilot')choose(view);
   if(parked||resume||linkedTime||lab.panel.open||reduced.matches||document.hidden||manual)pause();else play();
   showNote();
   function studio(room){
     const engineering=room==='engineer';
     if(engineering){pause();if(view==='pilot')choose('manual');side.prepend(lab.panel)}
     else row.after(lab.panel);
     host.classList.toggle('xii-engineer',engineering);
     lab.panel.open=engineering;host.scrollTop=side.scrollTop=0;
     engine.redraw()
   }
   host.dataset.studio='';host.addEventListener('atlas:mode',e=>studio(e.detail),{signal:listeners.signal});
   if(session.room==='engineer')studio('engineer');
   const issue=report(ctx,()=>({view:'feature',time:t,pose:engine.pose,light:opts.kind,detail:opts.quality,camera:view,cut:guide.cut,overlay:guide.layer}));
   issue.ontoggle=()=>{if(issue.open)pause()};side.append(issue)
 })().catch(err=>{if(!closed){console.warn('Feature player',err);stat.textContent='Reconnect to load this feature or open the saved model.';title.textContent=item.name}});
 return ()=>{
   if(engine&&fromStudio){
     const {az,alt,zoom,panX,panY}=engine.pose;
     const clock=id==='a-02'&&guide.intro?Math.max(0,(guide.time-.27)/.73):guide.time;
     session.back15={t:clock,az,alt,zoom,panX,panY}
   }
   if(engine)session.v7Frame={id,t,lab:lab.params(),film:movie,intro:opening,weather:weather.value,plate:plates.panel.open,kind:opts.kind,pose:{...engine.pose,spin:false},cut:guide.cut,layer:layers.value,view,voice,speed,tools:settings.open,director:modes.save()};
   closed=true;listeners.abort();clearTimeout(dolly);cinema.destroy();pause();clearInside();bench.destroy();sound.destroy();engine?.destroy();document.removeEventListener('visibilitychange',visibility)
 }
}
