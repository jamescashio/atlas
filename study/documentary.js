import {button,el,features,featureUrl} from './guide.js?v=20';
import {direction,environment,demonstration} from './cinema.js?v=20';
import {zoneFor} from './feature.js?v=20';
import {lens} from './lens.js?v=20';
import {soundstage} from './soundstage.js?v=20';
import {loadScene} from './scenes.js?v=20';

const flagships=['a-10','a-02','l-04','x-04','s-05'];
const pad=n=>String(n).padStart(2,'0');
const clamp=t=>Math.min(1,Math.max(0,t));
const time=t=>'0:'+pad(Math.floor(t*16));

// Every playlist resolves to catalogue IDs. Eras refer to the earliest
// dated milestone in Atlas, which may precede the variant shown on screen.
const technologies={
 ac:'Aircraft and flight research',dr:'Drones',sh:'Surface ships',su:'Underwater systems',
 ms:'Missiles and carriers',la:'Land vehicles',de:'Defense and space',el:'Electronic systems',so:'Personal equipment'
};
const achievements={
 'Hover and vertical lift':'a-10 l-04 a-14 a-12 l-06',
 'Flying wings and tailless flight':'a-02 r-01 c-01 c-07 c-11 r-07 a-17',
 'From test flight to orbit':'x-04 a-18 x-01 a-19 a-23',
 'Flight at sea':'s-05 c-06 p-18 c-02 s-15 p-32 a-07',
 'Moving and folding wings':'c-05 r-05 r-09 a-09 a-21',
 'Electric and hybrid mobility':'l-02 p-10 p-09',
 'Sensors, optics and displays':'e-03 a-23 p-11 e-02 p-03 p-04',
 'Modular undersea designs':'s-07 s-14 s-03 c-10',
 'Underwater propulsion and steering':'s-08 p-20 p-21 p-19 p-25 p-26 p-27 c-12'
};
const partners={gcap:'GCAP partners',nde:'Norway and Germany',eu:'European consortium',tr:'Türkiye'};
function collections(catalog,events,reel){
 const all=Object.keys(catalog),groups=new Map([['all',all],['five',flagships]]);
 const names=Intl.DisplayNames&&new Intl.DisplayNames(['en'],{type:'region'});
 const origin=k=>partners[k]||names?.of(k.toUpperCase())||k.toUpperCase();
 const add=(label,kind,choices)=>{
   const group=el('optgroup');group.label=label;
   for(const [key,title,ids] of choices){
     if(!ids.length)continue;
     const value=kind+'-'+key;
     groups.set(value,ids);group.append(new Option(title+' · '+ids.length,value))
   }
   if(group.children.length)reel.append(group)
 };
 add('Guided collections','series',[
   ['stealth','The Evolution of Stealth',['a-01','a-10','a-02','a-11']],
   ['silent','Silent Hunters',['s-03','s-01','s-07','s-11']],
   ['space','The Space Frontier',['x-01','x-02','x-03','x-04']]
 ]);
 function facet(label,key,display){
   const values=[...new Set(all.map(k=>catalog[k][key]))];
   add(label,key,values.map(v=>[v,display(v),all.filter(k=>catalog[k][key]===v)]).sort((a,b)=>a[1].localeCompare(b[1])))
 }
 facet('Country or joint program','origin',origin);
 facet('Technology','group',k=>technologies[k]||k);
 const dates=new Map(all.map(k=>[k,Math.min(...(events[k]||[]).map(([date])=>+(date.match(/(?:19|20)\d{2}/)?.[0]||Infinity)))]));
 add('Era · first recorded Atlas milestone','era',[[0,1999,'Before 2000'],[2000,2009,'2000–2009'],[2010,2019,'2010–2019'],[2020,2023,'2020–2023'],[2024,Infinity,'2024 onward']].map(([start,end,label])=>
   [start,label,all.filter(k=>Number.isFinite(dates.get(k))&&dates.get(k)>=start&&dates.get(k)<=end).sort((a,b)=>dates.get(a)-dates.get(b))]));
 add('Engineering achievement','design',Object.entries(achievements).map(([label,keys])=>[keys.split(' ')[0],label,keys.split(' ').filter(k=>catalog[k])]));
 return groups
}
// The two authored scene beats always start at 0:00 and 0:08. Within
// each beat the sentence timings follow word count, with extra precision
// on the five hero mechanisms. Narration can hold, never overrun, a cue.
const marks={'a-10':[0,3.3,8,11.6],'a-02':[0,4.3,8,11.2,14.1],'l-04':[0,3.5,8],'x-04':[0,3.6,8,12],'s-05':[0,8,11.1]};
function sentences(key,lines){
 const cues=[];
 lines.forEach((line,beat)=>{
   const parts=line.trim().split(/(?<=[.!?])\s+/),count=s=>s.split(/\s+/).length,total=count(line);
   let offset=0;
   for(const text of parts){
     cues.push({at:(beat+offset/total)/2,text});
     offset+=count(text)
   }
 });
 if(cues.length===marks[key]?.length)cues.forEach((cue,i)=>cue.at=marks[key][i]/16);
 return cues
}

function highlight(key,guide,t){
 // Illustration cues use the same normalized timeline as doors, control
 // surfaces and gear. A cutaway is only useful on the detailed model.
 const pulse=(a,b)=>t>a&&t<b?Math.sin(Math.PI*(t-a)/(b-a))**2:0;
 guide.peel=key==='a-10'&&guide.detailed?.74*pulse(.18,.75):0;
 guide.layer=key==='x-04'&&t>.23&&t<.62?'heat':
   (key==='a-02'||key==='l-04')&&t>.32&&t<.71?'flow':'surface';
 return guide.peel>.14?'Illustrative cutaway':guide.layer==='heat'?'Illustrative heating':guide.layer==='flow'?'Illustrative airflow':''
}
function order(ids,start){
 const n=ids.indexOf(start);
 return n<=0?ids:[...ids.slice(n),...ids.slice(0,n)]
}

// One 3D stage and one audio context persist across the reel. A chapter
// clock stops at each caption boundary until the narrator finishes.
export function documentary(ctx,host,catalog,open){
 const {id,session}=ctx,reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const sound=soundstage(),root=el('article',null,'dc-player'),main=el('section',null,'dc-main');
 const stage=el('div',null,'dc-screen'),tag=el('span'),shot=el('span'),grade=el('span'),status=el('p',null,'dc-status');
 const caption=el('div',null,'dc-caption'),title=el('h2'),words=el('p'),body=el('div',null,'dc-body');
 const notes=el('div',null,'dc-slates'),badge=el('span'),control=el('div',null,'dc-controls'),line=el('div',null,'dc-line');
 const timeline=el('input'),readout=el('output'),queue=el('aside',null,'dc-queue'),chapter=el('select'),reel=el('select'),list=el('div',null,'dc-list');
 const volume=el('details',null,'dc-volume'),levels=el('div',null,'dc-levels'),channels=el('div',null,'dc-channels');
 const row=el('div',null,'dc-access'),label=el('span','ATLAS   /   DOCUMENTARY'),count=el('span');
 const series=session.query.get('series');
 const initial=session.v8Doc||(/^(stealth|silent|space)$/.test(series)?{reel:'series-'+series}:null);
 const script=el('div',null,'dc-script'),transcript=button('Transcript',()=>{
   script.hidden=!script.hidden;words.hidden=!script.hidden;transcript.ariaExpanded=String(!script.hidden);
   if(!script.hidden)follow()
 },'dc-transcript');
 script.hidden=!initial?.transcript;words.hidden=!script.hidden;
 script.id='dc-script';script.setAttribute('role','group');script.ariaLabel='Select a sentence to seek';
 transcript.setAttribute('aria-controls',script.id);transcript.ariaExpanded=String(!script.hidden);
 let programmes,cues=[],sentence=-1;
 let ids=[],library,engine,guide,director,canvas,entry,current,index=0,phase=-1,t=0,epoch=0,activeSource;
 let play=!initial&&!reduced.matches&&!document.hidden,voice=false,reader,closed=false,busy=true,failed=false,ended=false;
 let frame=0,then=0,stamp='',pending=false,transition=0,waiting=false;
 const next=button('Next',()=>skip(1)),prev=button('Prev',()=>skip(-1));
 const go=button('Play',()=>toggle(), 'dc-go'),listen=button('Listen',()=>narrate(!voice));
 const visit=button('Open in Watch  ↗',()=>{
   pause();
   if(current===id){
     session.v7Frame={id,t,speed:1,layer:'surface',cut:0,view:'director',voice:false};
     open('feature')
   }else{const target=new URL(featureUrl(current,t));ctx.goDirect(target.pathname+target.search)}
 },'dc-visit');
 const mix=el('div',null,'dc-mix'),progress=el('span');
 row.append(label,count);stage.tabIndex=0;stage.ariaLabel='Play or pause with Space. Use the left and right arrow keys to change chapter.';
 status.setAttribute('role','status');notes.append(tag,grade);stage.append(notes,shot,status);
 title.setAttribute('aria-live','polite');caption.append(transcript,badge,title,words,script);
 reel.ariaLabel='Documentary playlist';chapter.ariaLabel='Documentary chapter';
 reel.add(new Option('Five flagships','five'));
 reel.add(new Option('All '+Object.keys(catalog).length+' exhibits','all'));
 prev.ariaLabel='Previous chapter';next.ariaLabel='Next chapter';
 go.title='Play or pause (Space)';listen.disabled=!window.speechSynthesis||!window.SpeechSynthesisUtterance;
 timeline.type='range';timeline.min='0';timeline.max='1000';timeline.step='any';timeline.value='0';timeline.ariaLabel='Documentary timeline';
 timeline.oninput=()=>{pause();seek(+timeline.value/1000)};
 line.append(timeline,readout);
 sound.sliders(levels,()=>{if(voice&&play&&!busy){silence();speak()}});
 volume.append(el('summary','Volume'),levels);
 channels.append(listen,sound.button('music'),sound.button('effects'),volume);
 control.append(prev,go,next);mix.append(control,channels);
 body.append(caption,line,mix);
 queue.append(row,reel,chapter,list,progress,visit);
 main.append(stage,body);root.append(main,queue);host.append(root);
 function playlist(name,start,offset=0){
   if(!programmes.has(name))name='all';
   reel.value=name;
   const base=programmes.get(name);
   ids=name==='all'||name==='five'?order(base,id):base;
   list.replaceChildren();chapter.replaceChildren();
   ids.forEach((k,i)=>{
     const item=catalog[k],name=item.subject||item.name;
     chapter.add(new Option(pad(i+1)+'    '+name,k));
     const b=button('',()=>jump(i)),media=el('img'),info=el('span');
     media.src='/atlas/og/'+k+'.jpg';media.alt='';media.loading='lazy';media.decoding='async';
     info.append(el('small',pad(i+1)+'   /   '+k.toUpperCase()),el('b',name));
     b.append(media,info);list.append(b)
   });
   jump(Math.max(0,ids.indexOf(start)),offset)
 }
 function controls(){
   prev.disabled=!index;next.disabled=index>=ids.length-1;go.disabled=busy&&!play;
   reel.disabled=chapter.disabled=!library;
   for(const b of script.children)b.disabled=busy||failed;
   timeline.disabled=busy||failed;visit.disabled=busy;
   go.textContent=failed?'Retry':play?'Pause':ended?'Replay':'Play';
   stage.classList.toggle('dc-paused',!play);root.dataset.play=play?'on':'off'
 }
 function tab(){
   chapter.value=current;count.textContent='CHAPTER '+pad(index+1)+' / '+pad(ids.length);
   Array.from(list.children).forEach((b,i)=>b.setAttribute('aria-current',i===index?'true':'false'));
   const b=list.children[index];
   if(b.offsetTop<list.scrollTop||b.offsetTop+b.offsetHeight>list.scrollTop+list.clientHeight)
     list.scrollTop=Math.max(0,b.offsetTop-12);
   progress.textContent=index<ids.length-1?'Up next · '+(catalog[ids[index+1]].subject||catalog[ids[index+1]].name):'Final chapter';
   tag.textContent=current.toUpperCase()+'   /   '+(catalog[current].subject||catalog[current].name);
   badge.textContent='CHAPTER '+pad(index+1)+'   /   '+pad(ids.length)
 }
 function stopClock(){cancelAnimationFrame(frame);then=frame=0;waiting=false}
 function silence(){
   if(reader){reader.onend=reader.onerror=null;reader=null;window.speechSynthesis?.cancel()}
   sound.duck(false)
 }
 function narrate(value){
   voice=value;listen.textContent=voice?'Voice on':'Listen';listen.ariaPressed=String(voice);
   if(!voice){silence();wake();return}
   if(!play)toggle();else if(!busy)speak()
 }
 function speak(){
   if(!voice||reader||!entry||phase<0||failed||!play||busy)return;
   const utter=reader=new SpeechSynthesisUtterance((sentence===0?catalog[current].name+'. ':'')+cues[sentence].text);
   utter.lang='en-GB';utter.rate=.97;utter.volume=sound.volume;
   const voices=speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.startsWith('en'));
   const voiceName=voices.find(v=>v.lang==='en-GB')||voices[0];if(voiceName)utter.voice=voiceName;
   utter.onend=()=>{if(utter!==reader)return;reader=null;sound.duck(false);wake()};
   utter.onerror=()=>{if(utter!==reader)return;reader=null;narrate(false);status.textContent='Voice unavailable. Continuing with captions.'};
   sound.duck(true);
   try{speechSynthesis.speak(utter)}catch{utter.onerror()}
 }
 function follow(){
   const target=script.children[sentence];if(!target)return;
   for(const btn of script.children)btn.setAttribute('aria-current',btn===target?'time':'false');
   if(script.hidden)return;
   if(target.offsetTop<script.scrollTop||target.offsetTop+target.offsetHeight>script.scrollTop+script.clientHeight)
     script.scrollTop=Math.max(0,target.offsetTop-4)
 }
 function transcriptFor(key){
   sentence=-1;cues=sentences(key,entry.lines);
   script.replaceChildren(...cues.map(({text,at})=>{
     const b=button('',()=>{
       if(busy||failed||closed)return;
       silence();then=0;waiting=false;seek(at);
       if(play)start()
     });
     const seconds=+(at*16).toFixed(1);
     b.append(el('span','0:'+(seconds<10?'0':'')+seconds),el('span',text));b.dataset.at=String(at);return b
   }));
 }
 function seek(value){
   if(!engine||busy)return;
   t=clamp(value);const part=t<.5?0:1;
   if(phase!==part){phase=part;words.textContent=entry.lines[phase]}
   const nextCue=cues.findLastIndex(c=>t>=c.at);
   if(sentence!==nextCue){sentence=nextCue;follow();speak()}
   const sceneTime=reduced.matches&&play?(phase===0?.28:.74):t;
   const target=highlight(current,guide,sceneTime)||director.shots.findLast(s=>s[0]<=sceneTime)?.[1];
   if(shot.textContent!==target)shot.textContent=target;
   if(guide.time!==sceneTime||!stamp){
     guide.time=sceneTime;
     const pose=director.at(sceneTime,true);
     engine.set({...pose,part:-1,spin:false,inspect:false})
   }
   sound.sync(t,engine.pose.az,engine.pose.zoom,1);
   timeline.value=t*1000;
   const marker=time(t)+' / 0:16';
   if(stamp!==marker){stamp=marker;readout.textContent=marker;timeline.setAttribute('aria-valuetext',marker)}
   if(ended&&t<1){ended=false;controls()}
 }
 function wake(){
   if(frame||busy||closed||!play||failed)return;
   if(waiting&&!reader){waiting=false;sound.playback(true)}
   frame=requestAnimationFrame(tick)
 }
 function start(){
   if(!engine||busy)return;
   sound.hold(false);sound.playback(true);speak();wake()
 }
 function tick(now){
   frame=0;if(!play||closed||busy)return;
   const target=t+Math.min(125,then?now-then:0)/16000;then=now;
   if(reader&&target>=(cues[sentence+1]?.at??1)){then=0;waiting=true;sound.playback(false);return}
   seek(target);
   if(t<1){wake();return}
   ctx.save('seen.'+current,true);
   if(index+1<ids.length){jump(index+1);return}
   ended=true;pause();status.textContent='Documentary complete';shot.textContent='End'
 }
 function pause(){play=false;stopClock();silence();sound.playback(false);sound.hold(true);controls()}
 function toggle(){
   if(play){pause();return}
   if(failed){play=true;jump(index,t);return}
   play=true;
   if(ended){jump(0);return}
   if(t>=1)seek(0);
   controls();start()
 }
 function skip(d){if(index+d>=0&&index+d<ids.length)jump(index+d)}
 function leave(){
   stopClock();silence();sound.playback(false);
   engine?.destroy();engine=null;activeSource?.abort();clearTimeout(transition)
 }
 async function jump(n,offset=0){
   leave();const nonce=++epoch;
   busy=true;failed=ended=false;phase=-1;stamp='';t=offset;index=n;current=ids[n];
   const key=current,item=catalog[key];entry=library[key];sound.changeScene(key,item.group);
   transcriptFor(key);tab();controls();title.textContent=entry.title;words.textContent=entry.lines[offset<.5?0:1];
   grade.textContent='';shot.textContent='';timeline.value=offset*1000;readout.textContent=time(offset)+' / 0:16';
   status.textContent='Preparing chapter…';
   // Keep the last rendered frame during a rapid series of selections.
   const prior=stage.querySelector('canvas.dc-current,canvas.dc-before');stage.querySelectorAll('canvas').forEach(c=>{if(c!==prior)c.remove()});
   if(prior)prior.className='dc-before';
   canvas=el('canvas',null,'dc-await');canvas.ariaLabel=item.name;canvas.tabIndex=-1;stage.prepend(canvas);
   const changed=state=>{
     if(nonce!==epoch||closed)return;
     guide.web=state.web;guide.detailed=state.full;pending=state.pending;
     const text=(item.estimate?'Estimated outline · ':'')+(state.full?'Detailed 3D'+(state.presentation?' · '+state.presentation:''):state.web?'Compact 3D':'Software 3D');
     if(grade.textContent!==text)grade.textContent=text
   };
   try{
     const kind=environment(key,item),zone=zoneFor(key,entry);
     director=direction(key,entry,kind,zone);
     guide={zone,kind:entry.kind,time:offset,paint:demonstration,layer:'surface',cut:0};
     const daylight=ctx.read('x-daylight','studio'),exposure=+ctx.read('x-exposure','1');
     guide.daylight=daylight;
     const opts={kind,quality:ctx.read('museum-quality','auto'),guide,daylight,exposure};
     const controller=activeSource=new AbortController();
     if(key!==id)opts.source=async()=> (await loadScene(key,controller.signal)).source;
     const nextEngine=await lens({...ctx,id:key},item,canvas,opts,changed);
     if(nonce!==epoch||closed){nextEngine.destroy();return}
     engine=nextEngine;
     const initialTime=reduced.matches&&play?(offset<.5?.28:.74):offset;
     guide.time=initialTime;highlight(key,guide,initialTime);
     engine.set({...director.at(initialTime,true),part:-1,spin:false,inspect:false});
     await new Promise(r=>requestAnimationFrame(r));
     if(nonce!==epoch||closed)return;
     if(!prior)canvas.className='dc-current';
     // Let the detailed scene settle without blocking slow or offline devices.
     for(let i=0;pending&&i<18&&nonce===epoch&&!closed;i++)await new Promise(r=>setTimeout(r,100));
     if(nonce!==epoch||closed)return;
     if(prior){
       // The outgoing frame dissolves over the already posed new scene.
       // Do not fade both images against black at the same time.
       canvas.className='dc-current dc-ready';prior.className='dc-out';
       transition=setTimeout(()=>prior.remove(),530)
     }
     busy=false;status.textContent='';controls();seek(offset);if(play)start()
   }catch{
     if(nonce!==epoch||closed)return;
     busy=false;failed=true;pause();leave();stage.querySelectorAll('canvas').forEach(c=>c.remove());canvas=null;
     status.textContent='Chapter unavailable. Reconnect and retry, or choose another chapter.'
   }
 }
 function keydown(e){
   if(e.altKey||e.metaKey||e.ctrlKey||e.target.closest('select,input,summary,button'))return;
   if(e.key===' '){e.preventDefault();toggle()}
   else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();skip(e.key==='ArrowRight'?1:-1)}
 }
 function visibility(){if(document.hidden)pause()}
 stage.onclick=()=>{stage.focus({preventScroll:true});toggle()};
 root.addEventListener('keydown',keydown);document.addEventListener('visibilitychange',visibility);
 reel.onchange=()=>playlist(reel.value,['all','five'].includes(reel.value)?id:null);
 chapter.onchange=()=>jump(chapter.selectedIndex);
 controls();sound.hold(!play);status.textContent='Loading documentary…';
 const lookup=new AbortController();
 const records=fetch('/atlas/study/milestones.json?v=20',{signal:lookup.signal}).then(r=>r.ok?r.json():{}).catch(()=>({}));
 Promise.all([features(),records]).then(([data,events])=>{
   if(closed)return;
   programmes=collections(catalog,events,reel);
   label.textContent=programmes.size+' PLAYLISTS';
   library=data;playlist(initial?.reel||(flagships.includes(id)?'five':'all'),initial?.current||(initial?.reel?.startsWith('series-')?null:id),initial?.t||0)
 }).catch(()=>{if(!closed){pause();status.textContent='Reconnect and reopen the documentary to load the chapters.'}});
 return ()=>{
   lookup.abort();if(current)session.v8Doc={current,reel:reel.value,t,transcript:!script.hidden};
   closed=true;epoch++;leave();sound.destroy();document.removeEventListener('visibilitychange',visibility)
 }
}
