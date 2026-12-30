import {lens} from './lens.js?v=22';
import {assessOutline,compareDrawing,dimensionCheck,rankOutlines,photoGuides} from './reference.js?v=22';
import {features} from './guide.js?v=22';
import {ambientMusic} from './soundstage.js?v=20';
import {events} from './history.js?v=20';
import {install,offline,installed,available,unpin} from './access.js?v=20';

const el=(tag,text,cls)=>{const v=document.createElement(tag);if(cls)v.className=cls;if(text)v.textContent=text;return v};
const button=(name,fn,cls)=>{const b=el('button',name,cls);b.type='button';b.onclick=fn;return b};
const img=k=>{const v=el('img');v.alt='';v.src='/atlas/og/'+k+'.jpg';v.loading='lazy';return v};
const row=(k,item,sub)=>{
 const a=el('a',null,'mx-entry');a.href='/atlas/'+k+'/?study=museum';
 const desc=el('div',item.name);desc.append(el('span',k.toUpperCase()+'   ·   '+sub));a.append(img(k),desc);return a
};
export const routes={
 stealth:['The evolution of stealth',[
  ['a-01','The F-22 combines a diamond wing with two canted fins. Follow its outline as the nose turns away.',.23,.79],
  ['a-10','The F-35B has a single rear opening and a broader body behind the cockpit. Look down on the shoulders of the wing.',-.6,1.0],
  ['a-02','The B-21 takes a different approach. The wings and center body merge into one continuous shape. There is no vertical tail.',.03,1.45],
  ['p-17','On KAAN the paired tail surfaces return. Compare the spacing of the two fins with the Raptor at the start of the tour.',-1.12,.43]]],
 space:['From runway to orbit',[
  ['a-23','Start with the X-59. Its exceptionally long nose dominates the side view. The flight deck sits near the center of the silhouette.',.1,.09],
  ['a-19','Quarterhorse explores high-speed atmospheric flight. Notice how the swept wing occupies the rear half of the plan view.',-.42,1.21],
  ['x-04','The X-37B returns from orbit to a runway. The contrast between the upper insulation and dark tiles is most visible from below.',.5,-.53]]],
 fleet:['Changing ship silhouettes',[
  ['s-03','On the Seawolf, follow the curve from the bow past the sail and back to the tapering stern.',.03,.11],
  ['s-01','The Virginia sheet presents several hull variants. The comparison model shows the longer Block V outline.',.55,.42],
  ['s-06','Above the waterline, Zumwalt’s superstructure slopes inward. Watch how the profile changes as the ship turns.',1.09,.23],
  ['s-05','Look down on the Ford. The starboard island leaves a large open deck with an angled landing area.',-.15,1.1]]],
 highlights:['Five signature exhibits',[
  ['a-01','The Raptor’s gold-tinted canopy stands out against its gray skin. Rotate toward the nose to see how the two shoulders frame it.',.89,.28],
  ['a-02','Compare that canopy with the low cockpit glazing on the Raider. The roof follows the sweep of the wing.',1.32,.26],
  ['a-10','On the F-35B, the distinctive door behind the cockpit marks the lift fan area. The museum’s exploded view separates this visual group.',.6,1.02],
  ['p-17','KAAN first flew in February 2024. The broad upper surfaces and twin tail are especially clear in plan view.',.17,1.23],
  ['x-04','The X-37B is an uncrewed orbital vehicle. Its small wings and outward-leaning tail are a sharp contrast to the other aircraft in this tour.',-.6,.43]]]
};
// The gold wash identifies the area described by each caption. Coordinates
// use the compact model's longest dimension. Mirrored features share a cue.
const cues={
 stealth:[[-.12,0,.24,.24,.09,.17],[.07,.03,.09,.15,.10,.14],[0,.02,.23,.23,.09,.29],[-.36,.075,.10,.15,.12,.095]],
 space:[[.30,0,0,.21,.08,.08],[-.23,.01,.17,.23,.07,.15],[-.05,-.066,0,.45,.065,.24]],
 fleet:[[.20,.066,0,.13,.10,.06],[.02,-.04,0,.32,.09,.07],[-.08,.055,0,.19,.11,.08],[-.15,.05,.08,.16,.13,.08]],
 highlights:[[.245,.035,0,.12,.053,.046],[.115,.039,0,.060,.04,.06],[.065,.04,0,.096,.054,.071],[-.36,.07,.11,.18,.11,.10],[-.33,.095,.15,.17,.136,.11]]
};
// Program a walk through existing exhibit records. The saved itinerary is
// local to this browser, like the favorites and individual tour progress.
function itinerary(ctx,catalog,start){
 const box=el('section',null,'v7-path'),bar=el('div',null,'mx-flex'),type=el('select'),length=el('select'),plan=el('ol'),status=el('p');
 type.ariaLabel='Choose a tour theme';length.ariaLabel='Number of tour stops';
 for(const n of [3,5,8])length.add(new Option('Up to '+n+' stops',n));
 const all=Object.keys(catalog),saved=ctx.read('itinerary',{}),keep=ids=>(Array.isArray(ids)?[...new Set(ids.filter(k=>typeof k==='string'&&Object.hasOwn(catalog,k)))]:[]);
 const favorites=keep(ctx.favorites()),previous=keep(saved?.ids),lists=ctx.read('lists',[]);
 const themes=new Map(),pick=(key,title,ids)=>{
   const set=keep(ids);if(set.length<2)return;
   themes.set(key,set);type.add(new Option(title,key))
 };
 pick('stars','Favorites',favorites);
 pick('highlights','Design in motion',['a-10','a-02','l-04','x-04','s-05']);
 pick('nearby','More like this exhibit',[ctx.id,...all.filter(k=>catalog[k].group===catalog[ctx.id].group)]);
 const recent=new Set(ctx.recent());
 pick('new','Beyond recent visits',all.filter(k=>!recent.has(k)));
 pick('air','Aircraft and drones',all.filter(k=>['ac','dr'].includes(catalog[k].group)));
 pick('water','At sea and underwater',all.filter(k=>['sh','su'].includes(catalog[k].group)));
 pick('land','Vehicles and robotics',all.filter(k=>catalog[k].group==='la'));
 if(Array.isArray(lists))lists.forEach((list,i)=>pick('set-'+i,list?.name||'Custom list',list?.ids));
 pick('previous','Last itinerary',previous);
 if(previous.length>1)type.value='previous';
 length.value=String(saved?.count||5);if(length.selectedIndex<0)length.value='5';
 let ids,progress,library;
 const play=button('Start my tour',()=>launch(0),'mx-primary'),resume=button('Resume my tour',()=>launch(progress));
 const shuffle=button('Shuffle',()=>refresh(true));
 const launch=index=>{
   if(!library||!ids.length)return;
   ctx.save('itinerary',{ids,count:+length.value});
   const steps=ids.map(id=>{
     const f=library[id],flying=['wing','tip','rotor','air','deck'].includes(f.kind);
     const back=['fins','stern','tail','jet','back'].includes(f.kind);
     const low=['lower','return','hull'].includes(f.kind);
     return [id,f.lines.join(' '),back?-1.08:.49,flying?1.03:low?-.48:.28]
   });
   start(['My tour',steps],index)
 };
 function refresh(randomize=false){
   const source=themes.get(type.value).slice();
   if(randomize)for(let i=source.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[source[i],source[j]]=[source[j],source[i]]}
   ids=source.slice(0,+length.value);plan.replaceChildren();
   for(const id of ids){
     const item=el('li');item.append(el('span',id.toUpperCase()+'  '),document.createTextNode(catalog[id].subject||catalog[id].name));plan.append(item)
   }
   progress=ctx.read('routes',{})?.custom||0;
   resume.hidden=!(progress>0&&progress<ids.length&&ids.join(',')===previous.join(','));
   play.disabled=resume.disabled=!library;
 }
 type.onchange=()=>refresh();length.onchange=()=>refresh();refresh();
 features().then(data=>{library=data;play.disabled=resume.disabled=false}).catch(()=>{status.textContent='Reconnect to load the exhibit notes for a personal tour.'});
 bar.append(type,length,shuffle,play,resume);status.setAttribute('role','status');
 box.append(el('h3','Build a personal tour'),el('p','Pick a theme or a saved collection with at least two exhibits. Shuffle to change the order.'),bar,plan,status);
 return box
}
export function routePanel(ctx,host,catalog){
 const get=()=>ctx.read('routes',{});let stop=()=>{};
 function list(){
   stop();host.scrollTop=0;host.replaceChildren();const group=el('div',null,'mx-tours');
   const personal=itinerary(ctx,catalog,(route,index)=>begin('custom',index,route));
   host.append(el('h2','Guided visits'),el('p','Follow a theme or build your own route. Captions follow the narration. Progress stays in this browser.'),personal,group);
   for(const [key,[title,stops]] of Object.entries(routes)){
     const card=el('article'),info=el('div'),n=get()[key]||0;
     const actions=el('div',null,'mx-flex');
     actions.append(button(n>0&&n<stops.length?'Resume':'Start',()=>begin(key,n>=stops.length?0:n),'mx-primary'));
     if(n>0&&n<stops.length)actions.append(button('Restart',()=>begin(key,0)));
     info.append(el('h3',title),el('p',n===stops.length?'Completed   ·   '+n+' stops':n?'Stop '+(n+1)+' of '+stops.length:stops.length+' exhibits'),actions);
     card.append(img(stops[0][0]),info);group.append(card)
   }
 }
 function begin(key,i=0,route=routes[key]){
   stop();host.scrollTop=0;const [title,steps]=route;let index=i,rev=0,reader=null,engine=null,timer,playing=true,started=0,remain=0,done=false,pending=false;
   let speak=ctx.read('museum-voice',true)&&!!window.speechSynthesis;
   const s=el('div',null,'mx-tour'),art=el('div',null,'mx-art'),canvas=el('canvas'),caption=el('div',null,'mx-speech'),side=el('aside');
   caption.setAttribute('aria-live','polite');canvas.tabIndex=0;canvas.ariaLabel='Guided visit model';
   const cap=el('div',null,'mx-cap'),label=el('b'),progress=el('small');cap.append(label,progress);art.append(canvas,cap,caption);
   const controls=el('div',null,'mx-flex'),nav=el('div',null,'mx-route'),message=el('p'),link=el('a','Open full exhibit');
   const mix=ambientMusic(controls);
   const save=n=>ctx.save('routes',{...get(),[key]:n});
   function cancel(){
     rev++;clearTimeout(timer);mix?.duck(false);if(reader){reader.onend=reader.onerror=null;reader=null;speechSynthesis.cancel()}
   }
   function reset(){cancel();engine?.destroy();engine=null}
   function finish(){
     if(index+1<steps.length){run(index+1);return}
     save(steps.length);playing=false;done=true;pause.textContent='Replay';engine?.set({spin:false});message.textContent='Tour complete. Your progress has been saved.'
   }
   function countdown(ms){
     remain=ms;started=performance.now();if(!playing)return;
     const r=rev;timer=setTimeout(()=>{if(playing&&r===rev)finish()},ms)
   }
   function narrate(){
     const r=rev,text=steps[index][1];remain=0;
     if(!speak||!window.speechSynthesis||!window.SpeechSynthesisUtterance){countdown(Math.max(7200,text.length*65));return}
     const utter=new SpeechSynthesisUtterance(text);
     utter.lang='en-GB';utter.rate=.94;
     try{utter.volume=mix?.volume??JSON.parse(localStorage.getItem('atlas.audio.levels.v7')||'{}').voice??1}catch{}
     mix?.duck(true);
     const voices=speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.startsWith('en'));
     const voice=voices.find(v=>v.lang==='en-GB')||voices[0];
     if(voice)utter.voice=voice;
     reader=utter;
     utter.onend=()=>{if(rev!==r||reader!==utter)return;reader=null;mix?.duck(false);countdown(1200)};
     utter.onerror=()=>{if(rev!==r||reader!==utter)return;reader=null;mix?.duck(false);message.textContent='Voice unavailable. Continuing with timed captions.';countdown(Math.max(7400,text.length*65))};
     speechSynthesis.speak(utter)
   }
   async function run(n){
     reset();index=n;save(n);done=false;const r=rev;pending=true;
     const [k,text,az,alt]=steps[n];
     label.textContent=k.toUpperCase()+'    /    '+catalog[k].name;progress.textContent=(n+1)+' OF '+steps.length+(key==='custom'?'   ·   My tour':'   ·   Gold marks the area in focus');caption.textContent=text;link.href='/atlas/'+k+'/?study=museum'+(key==='custom'?'&room=feature':'');link.textContent=key==='custom'?'Watch this feature':'Open full exhibit';
     for(const [j,b] of [...nav.children].entries())b.ariaPressed=String(j===index);
     message.textContent='';pause.textContent=playing?'Pause':'Continue';back.disabled=n===0;forward.textContent=n===steps.length-1?'Finish':'Next';
     try{
       const kind=k==='x-04'?'orbit':({sh:'sea',su:'underwater',la:'ground',ac:'sky',dr:'sky'})[catalog[k].group]||'hangar';
       const e=await lens({...ctx,id:k},{...catalog[k],extract:{profile:'compact'}},canvas,{kind,quality:'light',region:cues[key]?.[n]},()=>{});
       if(r!==rev){e.destroy();return}engine=e;e.set({az,alt,spin:playing,zoom:.89,panY:-.055},true);
       pending=false;if(playing)narrate()
     }catch{if(r===rev){pending=false;message.textContent='Model unavailable. Continuing with the caption.';if(playing)narrate()}}
   }
   function toggle(){
     if(done){playing=true;run(0);return}
     playing=!playing;pause.textContent=playing?'Pause':'Continue';engine?.set({spin:playing});
     if(pending)return;
     if(!playing){
       if(reader)cancel();else{clearTimeout(timer);remain=Math.max(300,remain-(performance.now()-started))}
     }else if(remain)countdown(remain);else narrate()
   }
   const pause=button('Pause',toggle,'mx-primary'),back=button('Back',()=>run(index-1)),forward=button('Next',()=>{if(index===steps.length-1){cancel();finish()}else run(index+1)});
   const audio=button(speak?'Voice on':'Voice off',()=>{
     speak=!speak;ctx.save('museum-voice',speak);audio.textContent=speak?'Voice on':'Voice off';audio.ariaPressed=String(speak);
     if(!pending&&playing){cancel();narrate()}
   });
   audio.ariaPressed=String(speak);audio.disabled=!window.speechSynthesis;
   steps.forEach(([k],n)=>nav.append(button((n+1)+'   '+catalog[k].name,()=>run(n))));
   controls.prepend(back,pause,forward);controls.append(audio);
   side.append(el('h2',title),controls,message,nav,link,el('p'),button('All tours',list));
   s.append(art,side);host.replaceChildren(s);
   const visibility=()=>{if(document.hidden&&playing)toggle()};document.addEventListener('visibilitychange',visibility);
   stop=()=>{reset();mix?.destroy();document.removeEventListener('visibilitychange',visibility)};
   run(i)
 }
 const k=ctx.session.query.get('route');
 if(Object.hasOwn(routes,k)&&!ctx.session.entered){ctx.session.entered=true;begin(k)}else list();
 return ()=>stop()
}

export const placesByCode={
 us:['United States',-99,39],ru:['Russia',95,61],cn:['China',104,35],jp:['Japan',138,37],il:['Israel',35,31],gb:['United Kingdom',-3,54],
 au:['Australia',134,-25],tr:['Türkiye',35,39],kr:['South Korea',128,36],de:['Germany',10,51],ee:['Estonia',25,59],ir:['Iran',53,32],
 gcap:['GCAP partners',-3,54],fr:['France',2,47],in:['India',79,22],eu:['European consortium',7,49],se:['Sweden',16,62],br:['Brazil',-51,-12],tw:['Taiwan',121,23],
 nl:['Netherlands',5,52],nde:['Norway and Germany',9,60],ca:['Canada',-106,57],es:['Spain',-4,40]
};
const regions={gcap:['gb','it','jp'],nde:['no','de']};
const members={it:['Italy',12,42],no:['Norway',10,61]};
const jointNotes={
 gcap:'The United Kingdom, Italy and Japan share the Global Combat Air Programme. Atlas counts the exhibit once.',
 nde:'Norway and Germany jointly develop the 3SM Tyrfing. Both markers open the same exhibit.',
 eu:'HYDIS is a European consortium. The marker represents the region as a whole and does not identify a facility.',
 gb:'Atlas groups SSN-AUKUS under the United Kingdom. The program involves Australia, the UK and the United States.'
};
function originGroup(key,count){
 const title=placesByCode[key][0];
 const points=(regions[key]||[key]).map(code=>{
   const [name,lon,lat]=placesByCode[code]||members[code];
   return {key:code,name,lon,lat}
 });
 return {key,title,members:points,count}
}
export function places(ctx,host,catalog){
 const ns='http://www.w3.org/2000/svg',svg=(tag,attrs)=>{const v=document.createElementNS(ns,tag);for(const [k,a] of Object.entries(attrs))v.setAttribute(k,a);return v};
 const {session}=ctx;
 let current=session.origin||catalog[ctx.id].origin,earth=null,flat=!!session.flatMap,disposed=false,groups=[];
 const wrap=el('div',null,'mx-columns mx-origins'),left=el('div'),right=el('div',null,'mx-place-list');
 const world=svg('svg',{viewBox:'0 0 1440 720',class:'mx-world','aria-label':'Program origins by country and partnership'});
 const select=el('select'),year=el('select'),bar=el('div',null,'mx-flex mx-place-filters');
 const sky=el('div',null,'mx-sphere-stage'),sheet=el('div'),switcher=el('div',null,'mx-place-tools'),total=el('small');
 const globeButton=button('Globe',()=>mode(false)),mapButton=button('Flat map',()=>mode(true));
 function mode(map){
   session.flatMap=flat=map;sheet.hidden=!map;sky.hidden=map;
   globeButton.ariaPressed=String(!map);mapButton.ariaPressed=String(map);
   earth?.update(groups,current,!map)
 }
 function fallback(){
   globeButton.disabled=true;globeButton.title='Globe unavailable. Use the flat map.';
   mode(true)
 }
 function choose(key){current=key;draw()}
 select.ariaLabel='Country or joint program';year.ariaLabel='Events through year';year.add(new Option('All exhibits','all'));
 for(const n of [1999,2010,2020,2023,2024,2025,2026])year.add(new Option('Milestones through '+n,n));
 year.value=session.originYear||'all';
 for(const [k,[name]] of Object.entries(placesByCode).sort((a,b)=>a[1][0].localeCompare(b[1][0])))select.add(new Option(name,k));
 function draw(){
   session.originYear=year.value;
   const cutoff=year.value==='all'?Infinity:+year.value;
   const list=events.filter(([n])=>n<=cutoff),codes=Object.keys(catalog).filter(k=>cutoff===Infinity||list.some(row=>row[1]===k));
   const counts={};
   for(const id of codes){const k=catalog[id].origin;counts[k]=(counts[k]||0)+1}
   groups=Object.keys(placesByCode).filter(k=>counts[k]).map(k=>originGroup(k,counts[k]));
   if(!counts[current])current=groups[0].key;
   for(const o of select.options)o.disabled=!counts[o.value];
   select.value=current;session.origin=current;
   total.textContent=groups.length+(groups.length===1?' origin':' origins')+' · '+codes.length+(codes.length===1?' exhibit':' exhibits');
   world.replaceChildren(svg('image',{href:'/atlas/study/land.svg',width:1440,height:720}));
   for(const {key:k,title,members:targets} of groups.sort((a,b)=>Number(a.key===current)-Number(b.key===current))){
     const g=svg('g',{role:'button',tabindex:0,'aria-label':title,'aria-pressed':String(current===k)});
     const c=svg('title',{});c.textContent=title;g.append(c);
     for(const {lon,lat} of targets){
       const x=720+4*lon,y=360-4*lat;
       g.append(svg('circle',{cx:x,cy:y,r:k===current?21:12,fill:k===current?'#ffcf76':'#8ed5f4',opacity:.24}),svg('circle',{cx:x,cy:y,r:k===current?9:6,fill:k===current?'#ffcf76':'#c4edff',stroke:'#051423','stroke-width':2}));
       if(current===k&&targets.length===1){const t=svg('text',{x:x+(x>1160?-17:17),y:y-14,'text-anchor':x>1160?'end':'start'});t.textContent=title;g.append(t)}
     }
     g.onclick=()=>choose(k);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(k);select.focus()}};
     world.append(g)
   }
   const matched=codes.filter(k=>catalog[k].origin===current);
   const heading=el('h3',placesByCode[current][0]+' · '+matched.length);
   heading.setAttribute('aria-live','polite');right.replaceChildren(heading);
   if(jointNotes[current]&&(current!=='gb'||matched.includes('p-20')))right.append(el('p',jointNotes[current],'mx-place-note'));
   const results=el('div',null,'mx-place-results');right.append(results);
   for(const k of matched){
     const history=list.filter(e=>e[1]===k).at(-1);
     const entry=row(k,catalog[k],history?history[0]+'  '+history[2]:'Open exhibit');
     entry.querySelector('img').loading='lazy';results.append(entry)
   }
   mode(flat)
 }
 year.onchange=draw;select.onchange=()=>choose(select.value);bar.append(select,year);
 sheet.append(world);switcher.append(globeButton,mapButton,total);
 left.append(switcher,sky,sheet,bar,el('small','Markers show approximate design origins. Partnership links identify members. A year filter uses the '+events.length+' selected events and hides undated exhibits. Land outlines from Natural Earth.','mx-place-source'));
 wrap.append(left,right);host.append(el('h2','Design origins'),wrap);draw();
 import('./globe.js?v=20').then(({globe})=>{
   if(disposed)return;
   earth=globe(sky,choose,fallback);mode(flat)
 }).catch(()=>{if(!disposed)fallback()});
 return ()=>{disposed=true;earth?.dispose()}
}

// Keep exact citations. A basis that cannot be tied to a single source
// stays attached to the original row and bibliography.
export function records(ctx,host,catalog,show){
 const clean=s=>(s||'').replace(/\s+/g,' ').trim();
 const norm=s=>clean(s).toLowerCase().replace(/[^a-z0-9]/g,'');
 const table=document.querySelector('#accTab'),spec=document.querySelector('#specs');
 const sources=[...document.querySelectorAll('#notes a[href],#chr-drawing-notes a[href]')].filter(a=>/^https?:/.test(a.href));
 const title=el('h2','Sources and model accuracy'),summary=el('p','Select a reference to see the source or the original sheet entry. Measured values describe the model. Surface finishes, display layers and interior positions are illustrative.');
 const tools=el('div',null,'mx-flex'),items=el('div'),list=el('div',null,'mx-stack'),count=el('p'),search=el('input');
 const view=el('select');view.ariaLabel='Evidence type';search.type='search';search.placeholder='Search this sheet';search.ariaLabel='Filter references';
 for(const [k,t] of [['checks','Model checks'],['spec','Specifications'],['sources','Bibliography']])view.add(new Option(t,k));
 const jump=target=>{host.closest('dialog').close();requestAnimationFrame(()=>ctx.jump(target))};
 const makeLink=(ref,label)=>{
   const a=el('a',label||ref.textContent.trim());a.href=ref.href;a.target='_blank';a.rel='noopener noreferrer';return a
 };
 function direct(tr,key,basis){
   const existing=tr.querySelector('a[href^="https://"],a[href^="http://"]');if(existing)return existing;
   const dimension=/^(?:model check · |3d check · )?(?:length|(?:wing)?span|height)\b/i.test(key);
   if(dimension){
     const lookup={'a-01':/US?\.?S?\.? Air Force F-22 Raptor fact sheet/i,'a-02':/TWZ.*finally know/i,'a-10':/F-35 variants and specifications/i,'x-04':/^X-37B Orbital Test Vehicle/,'p-17':/^TAI Kaan \(Wi/i};
     if(lookup[ctx.id])return sources.find(a=>lookup[ctx.id].test(a.textContent))
   }
   const n=norm(basis);
   if(n.length>=7&&!/computed|estimated|assum|notpublished|photograph|schematic|illustrative/.test(n)){
     const hits=sources.filter(a=>norm(a.textContent).includes(n));if(hits.length===1)return hits[0]
   }
 }
 function redraw(){
   const type=view.value,filter=clean(search.value).toLowerCase();items.replaceChildren();list.replaceChildren();let hits=0;
   if(type==='sources'){
     for(const a of sources)if(a.textContent.toLowerCase().includes(filter)){list.append(makeLink(a));hits++}
   }else{
     const parent=type==='checks'?table:spec;
     for(const [i,tr] of [...parent?.rows||[]].entries()){
       const cells=Array.from(tr.cells,c=>clean(c.innerText||c.textContent));
       if(cells.length<2||tr.closest('thead')||!cells.join(' ').toLowerCase().includes(filter))continue;
       const source=type==='checks'?cells.at(-1):tr.querySelector('a')?.textContent||'';
       const text=cells.join(' '),legacy=type==='checks'&&cells.length>=6;
       let state='record';
       if(/illustrative|notional|schematic|concept only/i.test(text))state='illustrative';
       else if(/estimated?|\best\b|not published|satellite meas|approx|\babout\b|≈/i.test(text)||ctx.id==='a-02'&&/length|span|height/i.test(cells[0]))state='estimated';
       else if(type==='checks'&&/measured|computed|%|mesh|drawn|within|built/i.test(text))state='model';
       else if(/\bpublished\b|confirmed/i.test(text))state='published';
       const card=el('div',null,'mx-kv'),name=el('div'),value=el('div'),basis=el('div');
       const tag=el('em',({estimated:'Estimate',illustrative:'Illustrative',model:'Model check',record:'Sheet record',published:'Published'})[state]);
       tag.dataset.state=state;name.append(tag,el('strong',cells[0]));
       value.textContent=legacy?'Reference '+cells[1]+'  /  Model '+cells[2]+'  ·  '+cells.slice(3,-1).join('  '):type==='checks'?cells.slice(1,-1).join('  ·  '):cells.slice(1).join('  ·  ');
       const ref=direct(tr,cells[0],source);
       if(ref)basis.append(makeLink(ref,source&&source.length<78&&!/computed/i.test(source)?source:clean(ref.textContent).slice(0,95)));
       else{
         if(source)basis.append(el('div',source));
         const target='atlas-'+ctx.id+'-'+type+'-'+i;
         if(!tr.id)tr.id=target;
         const a=el('a','Original entry');a.href='#'+tr.id;a.onclick=e=>{e.preventDefault();jump(tr)};basis.append(a);
       }
       card.append(name,value,basis);items.append(card);hits++
     }
   }
   count.textContent=hits?hits+' '+(hits===1?'entry':'entries'):'No matching entries. Try the bibliography.'
 }
 view.onchange=redraw;search.oninput=redraw;
 tools.append(view,search,button('Open drawings',()=>show('draw')));
 if(sources.length)tools.append(button('Sheet sources',()=>jump(sources[0].closest('section')||sources[0])));
 host.append(title,summary,tools,count,items,list);redraw();
 {
   const subject=catalog[ctx.id],rows=rankOutlines(catalog),current=rows.find(r=>r.id===ctx.id);
   const measured=rows.filter(r=>r.rank),flagged=measured.filter(r=>r.status==='review');
   const percent=n=>(100*n).toFixed(1)+'%';
   const provenance={cad:'CAD projection',profile:'Shared profile'};
   const sameSource=measured.filter(r=>provenance[catalog[r.id].referenceSource]).length;
   const differences={
     'a-14':'The model and the earlier CAD drawing show the same rotor angle. The blue tips extend beyond the model because the earlier drawing uses longer blades. Both spans are illustrative.',
     'a-16':'The side drawing and model both show the fins at 45°. Compare the projected height here with the full span on the front drawing.',
     'c-04':'The booster aligns. The drawing simplifies the shape of the glide vehicle and fins. Switch between the layers to see where the profiles separate.',
     'l-04':'The rotor blades account for much of the amber area here.',
     'l-05':'Both views show the carrier with the launcher stowed. The dashed outline marks a different pose and is excluded from the comparison.',
     'l-11':'Both views show the raised magazine from the side. The drawing represents the support struts as lines, while the model gives them thickness.',
     'l-03':'The dashed box in the plan shows the stowed position of the model. The solid box shows a different pose.',
     'e-01':'The comparison uses the deployed wings in the CHAMP drawing. It uses the original plan scale of 88 drawing units per metre.'
   };
   const label=current.rank?(current.status==='review'?'Check outline':'Compare outlines'):'No matched outline';
   const box=el('details',null,'mx-overlap'),caption=el('summary',(provenance[subject.referenceSource]||'Drawing review')+' · '+label);
   box.append(caption);tools.before(box);
   const queue=el('section',null,'mx-audit'),choose=el('select'),open=el('a','Open selected evidence');
   choose.ariaLabel='Outline review order';
   const groups=[['review','Review suggested'],['compared','Other comparisons'],['unavailable','No matched outline']];
   for(const [state,title] of groups){
     const group=el('optgroup');group.label=title;
     for(const r of rows.filter(a=>a.status===state)){
       const item=catalog[r.id],prefix=r.rank?r.rank+' · '+percent(r.score)+' · ':'';
       const source=provenance[item.referenceSource];
       group.append(new Option(prefix+r.id.toUpperCase()+' · '+(source?source+' · ':'')+(item.subject||item.name),r.id))
     }
     if(group.childElementCount)choose.append(group)
   }
   choose.value=ctx.id;
   choose.onchange=()=>{
     open.href='/atlas/'+choose.value+'/?study=museum&room=sources&review=1';
     open.hidden=choose.value===ctx.id;
     open.textContent='Review '+choose.value.toUpperCase()+' ↗'
   };
   choose.onchange();
   queue.style.marginTop='14px';
   queue.append(el('h3','Collection review'),el('small',measured.length+' compared · '+flagged.length+' flagged · '+(rows.length-measured.length)+' unscored'),
     el('small',(measured.length-sameSource)+' drawing comparisons · '+sameSource+' same-source checks'),choose,open,
     el('small','Saved comparisons rank the largest differences first. We flag overlap below 90% for review. A drop of more than 3 percentage points fails the visual check.'));
   for(const line of queue.querySelectorAll('small'))line.style.display='block';
   choose.style.cssText='margin:8px 0;width:100%';
   open.style.marginRight='1em';
   const drawingButton=(key,title)=>button(title,()=>{
     const pages=[...document.querySelectorAll('.panel .scroller svg')].filter(s=>s.id&&!s.closest('dialog'));
     ctx.session.drawing=Math.max(0,pages.findIndex(s=>s.id===key));
     ctx.session.part='';ctx.session.trace=subject.reg?key:'';
     ctx.session.ixMark=null;
     show('draw')
   });
   let metric=window.__unitsMode?window.__unitsMode()==='met':ctx.read('metric',false);
   const measurements=new WeakMap();
   function measurement(host,check){
     if(measurements.get(host)===check)return;
     if(!check){host.replaceChildren();measurements.delete(host);host.className='';return}
     measurements.set(host,check);
     const {label,model,reference,source}=check;
     const format=n=>(metric?n:n/.3048).toFixed(2)+(metric?' m':' ft');
     const maximum=Math.max(model,reference);
     const bars=el('div',null,'ev-bars'),delta=el('div',null,'ev-values'),change=button('',()=>{metric=!metric;update()});
     const rows=[['Model',model],[source?'Published':'Drawing',reference]].map(([heading,value])=>{
       const row=el('label',heading),track=el('i'),fill=el('b'),length=el('em');
       fill.style.width=(100*value/maximum)+'%';track.ariaHidden='true';track.append(fill);
       row.append(track,length);bars.append(row);
       return ()=>{length.textContent=format(value)}
     });
     function update(){
       for(const line of rows)line();
       change.textContent=metric?'Show feet':'Show metres';
       const gap=Math.abs(model-reference);
       delta.textContent=format(gap)===format(0)?'Equal at this precision':'The model spans '+format(gap)+(model>reference?' more':' less')+' along this axis.'
     }
     update();
     host.className='mx-dimension';host.setAttribute('data-metric','');
     host.replaceChildren(el('strong',label),bars,delta,change);
     host.append(el('small',source?source+'. This compares one dimension only.':'Projected extents depend on pose and drawing style. They do not establish the real size.'))
   }
   box.ontoggle=async()=>{
     if(!box.open||box.childElementCount>1)return;
     if(!current.rank){
       const guide=subject.outlineGuide;
       const links=el('div');
       if(guide)links.append(drawingButton(guide.drawing,guide.title));
       links.append(button('Model views',()=>show('plate')));
       const check=el('section');
       box.append(el('p','This sheet has no registered silhouette pair for scoring. '+(guide?.note||'Review the drawings and dimensions directly.')),check,links,queue);
       try{
         const dimension=await dimensionCheck(ctx.id);
         const photo=photoGuides[ctx.id];
         if(photo){
           const context=el('p',photo.note+' ','mx-photo-guide');
           context.append(makeLink(photo,photo.label+' ↗'));check.append(context)
         }
         if(dimension)measurement(check,dimension);
         else check.append(el('small','The exhibit gives no independent size reference for this model.'))
       }catch{check.textContent='Model dimensions are unavailable.'}
       return
     }
     const note=el('p','Projecting the model…');box.append(note);
     try{
       const fit=await compareDrawing(document,ctx.id,subject);
       if(!fit)throw Error('Drawing unavailable');
       const side=subject.sideOverlap?await compareDrawing(document,ctx.id,subject,1):null;
       const legend=el('div',null,'ev-legend'),layers=el('div',null,'ev-layers'),actions=el('div',null,'ev-actions'),readout=el('small',null,'ev-analysis'),check=el('section');
       layers.setAttribute('role','group');layers.ariaLabel='Silhouette layers';
       readout.setAttribute('role','status');
       const result=assessOutline(subject,fit.score);
       const flag=result.status==='regression'?'Review needed. Overlap has fallen more than 3 points. ':result.status==='review'?'Review suggested. ':'';
       const overview=percent(fit.score)+' overlap'+(side?' in plan view':'')+'. '+flag+(differences[ctx.id]||'');
       const elevation=ctx.id==='a-14'?'Compare the fuselage and landing gear. The plan view shows the difference at the blade tips.':
         ctx.id==='l-05'?'Compare the cab and wheel positions with the stowed carrier. The separate length check uses the published figure.':'';
       const choices=[['both','Overlay'],['differences','Differences'],['split','Split'],['model','Model'],['drawing','Drawing']];
       // Comparison links contain display settings only. The masks and
       // percentages are always recalculated from this exhibit on arrival.
       const query=ctx.session.query,initial=side&&query.get('projection')==='side'?side:fit;
       const start=choices.find(([key])=>key===query.get('outline'))?.[0]||'both';
       const locationKey=query.get('region');
       const selected=initial.area&&/^[0-8]$/.test(locationKey)?initial.areas[+locationKey]:null;
       const crop=selected&&(selected.model||selected.drawing||selected.overlap);
       let active=initial,layer=start,zoom=!!crop,region=crop?selected.id:initial.region,drag=null;
       const buttons=choices.map(([value,title])=>button(title,()=>{layer=value;display()}));
       const focus=button('Inspect region',()=>{zoom=!zoom;display()});
       const toggle=button('Side view',()=>{active=active===fit?side:fit;region=active.region;zoom=false;display()});
       const pane=el('div',null,'ev-pane'),frame=el('figure',null,'ev-frame');
       const detail=el('section',null,'ev-detail'),grid=el('div'),stats=el('output');
       grid.setAttribute('role','group');grid.ariaLabel='Share of all differing pixels by region';
       const cells=fit.areas.map(({id})=>button('',()=>{region=id;display()}));
       grid.append(...cells);detail.append(el('strong','Share of all differences'),grid,stats);pane.append(frame,detail);
       const scrub=el('section',null,'ev-scrub'),split=el('input');
       split.type='range';split.min=0;split.max=100;split.value=/^([0-9]{1,2}|100)$/.test(query.get('divider'))?query.get('divider'):50;
       split.ariaLabel='Move the model and drawing divider';
       scrub.append(el('b','Model'),split,el('b','Drawing'));
       const message=el('output',null,'ev-analysis');
       const copy=button('Copy comparison',async()=>{
         const link=new URL('/atlas/'+ctx.id+'/?study=museum&room=sources&review=1',window.location.origin);
         const q=link.searchParams;
         if(active!==fit)q.set('projection','side');
         if(layer!=='both')q.set('outline',layer);
         if(layer==='split')q.set('divider',split.value);
         if(zoom)q.set('region',region);
         try{await navigator.clipboard.writeText(link.href);message.textContent='Link copied. It opens this comparison.'}
         catch{const a=el('a','Link to this comparison');a.href=link.href;message.replaceChildren(a);a.focus()}
       });
       function paint(){
         if(message.hasChildNodes())message.replaceChildren();
         active.paint(layer,zoom?region:false,split.valueAsNumber/100);
         frame.style.setProperty('--ev-divider',split.value+'%');
         split.setAttribute('aria-valuetext',split.value+'% model on the left, '+(100-split.valueAsNumber)+'% drawing on the right')
       }
       split.oninput=paint;
       function dragWipe(e){
         if(e.pointerId!==drag||layer!=='split')return;
         const b=active.canvas.getBoundingClientRect();
         split.value=Math.round((e.clientX-b.left)*100/b.width);paint()
       }
       frame.onpointerdown=e=>{
         if(layer!=='split'||!e.isPrimary||e.button!==0)return;
         drag=e.pointerId;frame.setPointerCapture(drag);dragWipe(e)
       };
       frame.onpointermove=dragWipe;
       frame.onpointerup=frame.onpointercancel=frame.onlostpointercapture=e=>{if(e.pointerId===drag)drag=null};
       function display(){
         note.textContent=active===fit?overview:percent(active.score)+' overlap in side view. '+elevation;
         for(const [i,b] of buttons.entries())b.ariaPressed=String(choices[i][0]===layer);
         focus.hidden=!active.area;focus.textContent=zoom?'Whole outline':'Inspect region';
         focus.ariaPressed=String(zoom);detail.hidden=!zoom;
         scrub.hidden=layer!=='split';frame.classList.toggle('ev-split',!scrub.hidden);
         toggle.textContent=active===fit?'Side view':'Plan view';
         const label=choices.find(([value])=>value===layer)[1];
         const pct=percent(active.score)+' overlap';
         const selected=active.areas[zoom?region:active.region];
         const summary=selected?percent(selected.share)+' of differing pixels are in the '+selected.name+' region.':'The outlines coincide in this view.';
         const view=side?(active===fit?'Plan view. ':'Side view. '):'';
         const hint=layer==='split'?'Drag to compare the model on the left with the drawing on the right. ':layer==='differences'?'Shared areas are dimmed. ':'';
         readout.textContent=view+hint+summary+(side||zoom?' Whole outline · '+pct+'.':'');
         if(zoom){
           for(const a of active.areas){
             const b=cells[a.id],n=percent(a.share);
             b.disabled=!a.model&&!a.drawing&&!a.overlap;
             b.textContent=b.disabled?'—':n;
             b.ariaLabel=a.name+' · '+(b.disabled?'empty':n+' of differences');
             b.ariaPressed=String(region===a.id);
             b.style.setProperty('--cell','rgba(34, 132, 165, '+(.09+.53*a.share/active.share)+')')
           }
           stats.textContent='Pixels in this region · '+selected.model+' model only, '+selected.drawing+' drawing only, '+selected.overlap+' shared.'
         }
         measurement(check,active.dimension);
         paint();
         active.canvas.setAttribute('role','img');
         active.canvas.ariaLabel=view+label+'. '+pct+'. '+summary;
         frame.style.setProperty('--ev-width',Math.min(zoom?480:650,370*active.canvas.width/active.canvas.height)+'px');
         legend.replaceChildren();
         for(const [shade,text] of [['#91c1d0','Both '+percent(active.score)],['#ffba56','Model only '+percent(active.modelOnly)],['#4994ff','Drawing only '+percent(active.drawingOnly)]]){
           const key=el('span',text);key.style.borderLeftColor=shade;legend.append(key)
         }
         if(frame.firstChild!==active.canvas)frame.replaceChildren(active.canvas)
       }
       layers.append(...buttons);actions.append(focus);
       if(side)actions.append(toggle);
       actions.append(drawingButton(fit.key,'Open overlay'),copy);
       display();
       const source=subject.referenceSource==='cad'?'The CAD outline comes from this exhibit’s own 3D geometry. There is no independent outline for this view. ':subject.referenceSource==='profile'?'The model and drawing use a single profile. This measures agreement between views. There is no independent outline. ':'The compact model and drawing share a scale and origin. ';
       const how=el('small',source+'Overlap divides shared area by combined area. Inspect region starts at the largest difference. Select another square to see its pixel counts. Each detail shows a little extra context around the counted area. Changing the view leaves the original measurements intact.');
       box.append(legend,layers,pane,scrub,readout,actions,message,check,how);
       if(fit.photoGuide){
         const guide=fit.photoGuide,context=el('p',guide.note+' ','mx-photo-guide');
         context.append(makeLink(guide,guide.label+' ↗'));
         box.append(context)
       }
     }catch{note.textContent='The drawing could not be compared. Reopen this exhibit to try again.'}
     box.append(queue)
   };
   if(ctx.session.query.get('review')==='1')box.open=true
 }
 const mo=new MutationObserver(redraw);for(const t of [table,spec])if(t)mo.observe(t,{subtree:true,childList:true});
 return ()=>mo.disconnect()
}

export function archive(ctx,host,catalog,goto){
 const {id,read,save}=ctx;
 const left=el('div',null,'mx-stack'),right=el('div',null,'mx-stack'),wrap=el('div',null,'mx-columns');
 const title=el('h2','My collection'),tools=el('div',null,'mx-flex'),body=el('div'),msg=el('div',null,'mx-note');
 msg.setAttribute('role','status');let tab='Favorites';
 let lists=read('lists',[]);if(!Array.isArray(lists))lists=[];
 const saved=()=>read('pinned',[]).filter(k=>catalog[k]);
 const menu=el('select');menu.ariaLabel='Choose a collection';
 const name=el('input');name.maxLength=42;name.placeholder='Name a new list';name.ariaLabel='Collection name';
 function fill(){menu.replaceChildren();for(const k of ['Favorites','Recently viewed','Offline',...lists.map(a=>a.name)])menu.add(new Option(k,k));menu.value=tab}
 function change(){
   tab=menu.value;body.replaceChildren();
   const chosen=lists.find(x=>x.name===tab);
   const ids=chosen?chosen.ids:tab==='Offline'?saved():tab==='Recently viewed'?ctx.recent():ctx.favorites();
   if(chosen||tab==='Favorites'){
     const present=ids.includes(id);
     const b=button((present?'Remove ':'Add ')+id.toUpperCase()+(present?' from list':' to list'),()=>{
       if(chosen){chosen.ids=present?ids.filter(x=>x!==id):[id,...ids];save('lists',lists)}
       else host.closest('dialog').querySelector('.as-star')?.click();
       change()
     });body.append(b)
   }
   if(!ids.length)body.append(el('p','No saved exhibits in this list yet.'));
   for(const k of ids)if(catalog[k]){
     const tile=row(k,catalog[k],saved().includes(k)?'Offline copy saved':'Open exhibit');
     body.append(tile);
     if(tab==='Offline')body.append(button('Remove offline copy',async()=>{await unpin(k);save('pinned',saved().filter(x=>x!==k));change()}))
   }
 }
 menu.onchange=change;
 function create(){
   const value=name.value.trim();if(!value||[...menu.options].some(o=>o.value.toLowerCase()===value.toLowerCase())){msg.textContent='Choose a new list name.';return}
   lists.push({name:value,ids:[id]});save('lists',lists);tab=value;name.value='';fill();change();msg.textContent=id.toUpperCase()+' added to '+value
 }
 name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();create()}};
 const add=button('Create with '+id.toUpperCase(),create);
 tools.append(menu);left.append(tools,body);
 const actions=el('div',null,'mx-flex'),pin=button('Save '+id.toUpperCase(),()=>store([id]),'mx-primary'),batch=button('Save favorites',()=>store(ctx.favorites())),app=button('Install Atlas',async()=>{msg.textContent=await install()});
 async function store(keys){
   if(!keys.length){msg.textContent='Star an exhibit to save favorites.';return}
   pin.disabled=batch.disabled=true;
   let ok=0;
   try{for(const k of keys){
     msg.textContent='Saving '+k.toUpperCase()+'   ·   '+(ok+1)+' of '+keys.length+'…';
     await offline(k);save('pinned',[...new Set([k,...saved()])]);ok++
   }tab='Offline';fill();msg.textContent='Saved '+ok+' for offline viewing.'}
   catch(e){msg.textContent=ok+' saved. '+(e.message||'Reconnect and try again.')}
   finally{pin.disabled=batch.disabled=false;change()}
 }
 actions.append(pin,batch);right.append(el('h3','New collection'),name,add,el('h3','This device'),actions,app,
   el('p','Offline copies include the model, drawings, text and controls. External sources, streaming media and remote voices need a connection. Clearing browser data removes local collections.'),msg);
 wrap.append(left,right);host.append(title,el('p','Your favorites, lists and tour progress are stored on this device.'),wrap);fill();change();
 if(saved().length)available().then(keys=>{save('pinned',saved().filter(k=>keys.includes(k)));if(tab==='Offline')change()}).catch(()=>{});
 const sync=()=>{if(tab==='Favorites')change()};const obs=new MutationObserver(sync);obs.observe(host.closest('dialog').querySelector('.as-star'),{attributes:true,attributeFilter:['aria-pressed']});return ()=>obs.disconnect()
}
