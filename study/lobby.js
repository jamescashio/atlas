import {tours} from './galleries.js?v=20';
import {finder} from './finder.js?v=20';
import {features,el,button} from './guide.js?v=20';
import {ambientMusic} from './soundstage.js?v=20';
import {roomtone} from './roomtone.js?v=20';
import {lobbyCheck} from './calibrate.js?v=20';

export async function lobby({read,save,recent}){
 const hall=document.querySelector('#hall'),bar=document.querySelector('.w6-bar'),buttons=document.querySelector('.as-visits');
 if(!hall||!bar||document.querySelector('.atlas-lobby'))return;
 const [catalog,library]=await Promise.all([fetch('/atlas/study/catalog.json?v=20').then(r=>r.json()),features()]);
 const keys=Object.keys(catalog),q=s=>hall.querySelector(s),motion=matchMedia('(prefers-reduced-motion:reduce)');
 const ago=recent().find(k=>catalog[k]);
 const today=keys[Math.floor(Date.now()/86400000)%keys.length];
 const latest=[...document.querySelectorAll('#cardsTop .card[data-code]')].slice(0,4).map(e=>e.dataset.code.toLowerCase()).filter(k=>catalog[k]);
 const path=(k,room)=>'/atlas/'+k+'/?study=museum&room='+room;
 // Use the unlettered exhibit photographs. The social preview contains a second title.
 const covers=new Map([...document.querySelectorAll('#cardsTop .card[data-code]')].map(e=>{
   const img=e.querySelector('.shot img');
   return [e.dataset.code.toLowerCase(),img?.dataset.src||img?.getAttribute('src')]
 }));
 const cover=key=>covers.get(key)||'/atlas/og/'+key+'.jpg';
 const card=(key,kicker,tab='feature',detail=library[key].title)=>{
   const a=el('a',null,'lobby-tile'),figure=el('img'),copy=el('div');
   figure.alt='';figure.loading='lazy';figure.decoding='async';figure.src=cover(key);
   const art=el('div',null,'pg-cover');art.append(figure,el('small',key.toUpperCase()));
   a.href=path(key,tab);copy.append(el('small',kicker),el('strong',catalog[key].subject||catalog[key].name),el('span',detail+'  ↗'));a.append(art,copy);return a
 };
 const lobby=el('section',null,'atlas-lobby'),row=el('div',null,'lobby-cards'),topics=el('div',null,'lobby-categories'),top=el('div',null,'lobby-heading');
 const caption=el('div');caption.append(el('h2','Explore the Atlas'),el('p',keys.length+' interactive exhibits from 20 countries and three joint programs.'));
 const pause=button('Pause rotation',()=>{spin=!spin;sync()}),sound=button('Sound off'),controls=el('div',null,'lobby-settings');
 controls.append(pause,sound);
 const mix=ambientMusic(controls),silence=roomtone(sound,()=>mix?.effectsLevel??.4);
 const panel=el('div',null,'lobby-prefs'),graphics=el('label','Graphics'),select=el('select');
 panel.id='atlas-preferences';panel.hidden=true;
 const settings=button('Settings',()=>{panel.hidden=!panel.hidden;settings.setAttribute('aria-expanded',String(!panel.hidden))});
 settings.setAttribute('aria-controls',panel.id);settings.setAttribute('aria-expanded','false');
 for(const [key,name] of [['auto','Auto'],['fine','High'],['ultra','Ultra'],['light','Light']])select.add(new Option(name,key));
 select.value=read('museum-quality','auto');select.onchange=()=>save('museum-quality',select.value);
 graphics.append(select);panel.append(graphics);mix?.sliders(panel);
 panel.append(lobbyCheck({read},select));
 panel.addEventListener('input',silence.update);
 panel.append(el('small','Saved on this device for Watch and Inspect. Music plays only when you turn it on. The Midnight Watch · Take 2'));
 controls.append(settings);top.append(caption,controls);
 const changed=['a-10','x-04','p-17','a-01','s-15','p-30','p-29'].filter(k=>k!==today&&k!==ago);
 const unique=new Set();
 const add=(k,t,room)=>{if(!k||unique.has(k))return false;unique.add(k);row.append(card(k,t,room));return true};
 const paused=read('last-film',null);
 const resume=ago&&paused?.id===ago&&Number.isFinite(paused.at)&&paused.at>0&&paused.at<(paused.film?60:paused.intro?24:16);
 if(resume)add(ago,'Resume at '+paused.at.toFixed(1)+' s','feature&at='+paused.at+(paused.film?'&film=1':paused.intro?'&intro=1':''));
 else if(ago)add(ago,'Continue exploring','view');else add('a-10','Start here · 60s film','feature&film=1');
 add(today,'Exhibit of the day');
 for(const k of latest)if(add(k,'Recently added'))break;
 for(const k of changed)if(row.children.length<4)add(k,'Updated exhibit');
 // One shelf keeps the register close even as the gallery grows.
 const shelf=el('div',null,'xii-shelf'),choices=el('div'),pager=el('div'),counter=el('span');
 const highlights=[...row.children];
 const spotlight=[['a-10','Lift fan door'],['a-02','Split tip surfaces'],['l-04','Tilting proprotors'],['x-04','Solar array'],['s-05','Deck elevator']];
 const sets=[
   ['For you',highlights],
   ['Inside · '+Object.keys(tours).length,Object.keys(tours).map(k=>()=>card(k,'Interior   /   '+k.toUpperCase(),'inside',tours[k][0]))],
   ['Moving parts',spotlight.map(([k,label])=>()=>card(k,'Engineering lab','engineer&at=6.4&joint='+encodeURIComponent(label)+'&track=1',label))],
   ['Films',spotlight.map(([k])=>()=>card(k,'Feature film   /   60 s','feature&film=1'))]
 ];
 let current=0,index=0;
 const older=button('‹',()=>display(current,index-1)),newer=button('›',()=>display(current,index+1));
 older.ariaLabel='Previous selection';newer.ariaLabel='Next selection';counter.setAttribute('aria-live','polite');
 pager.append(older,counter,newer);
 for(const [i,[name]] of sets.entries())choices.append(button(name,()=>display(i,0)));
 shelf.append(choices,pager);shelf.ariaLabel='Museum selections';
 function display(i,start){
   current=i;const set=sets[i][1],length=set.length;
   index=Math.min(Math.max(0,start),length-4);
   if(start<0)index=length-4;
   if(start>length-4)index=0;
   Array.from(choices.children).forEach((b,n)=>b.ariaPressed=String(n===i));
   row.replaceChildren(...set.slice(index,index+4).map(make=>typeof make==='function'?make():make));row.scrollLeft=0;
   pager.hidden=length<=4;counter.textContent=(index+1)+'–'+(index+4)+' / '+length
 }
 display(0,0);
 const type=document.getElementById('w6t'),search=document.getElementById('w6q'),country=document.getElementById('w6c');
 function syncTopics(){
   for(const b of topics.children)b.ariaPressed=String(b.dataset.key===type.value)
 }
 if(type)for(const opt of type.options){
   const key=opt.value,name=opt.text.replace(/\s*\(\d+\)$/,'').replace('Land vehicles and robots','Land & robotics');
   const b=button(name,()=>{
     if(search){search.value='';search.dispatchEvent(new Event('input',{bubbles:true}))}
     if(country){country.value='';country.dispatchEvent(new Event('change',{bubbles:true}))}
     type.value=key;type.dispatchEvent(new Event('change',{bubbles:true}));syncTopics();
     document.querySelector('#cardsTop').scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'})
   });b.dataset.key=key;
   if(key){const img=el('img');img.alt='';img.loading='lazy';img.src=cover(keys.find(k=>catalog[k].group===key));b.prepend(img)}
   topics.append(b)
 }
 type?.addEventListener('change',syncTopics);syncTopics();
 const more=el('details',null,'lobby-more');more.append(el('summary','New and updated exhibits'));
 const changes=el('div',null,'lobby-cards');for(const k of [...new Set([...latest,...changed])].slice(0,8))changes.append(card(k,latest.includes(k)?'New in the register':'Revised presentation'));more.append(changes);
 const picks=el('div',null,'xi-recent');
 const suggest=()=>{
   const visited=recent().filter(id=>catalog[id]),last=visited[0];picks.replaceChildren();
   if(last){
     picks.append(el('span','Because you visited '+(catalog[last].subject||catalog[last].name)+'   '));
     const next=keys.filter(k=>!visited.includes(k)&&catalog[k].group===catalog[last].group)
       .sort((a,b)=>Number(library[b].kind===library[last].kind)-Number(library[a].kind===library[last].kind));
     for(const k of next.slice(0,2)){const link=el('a',catalog[k].subject||catalog[k].name);link.href=path(k,'feature&intro=1');picks.append(link)}
     if(!next.length)picks.replaceChildren()
   }
   for(const [tab,label] of [['map','Globe'],['quiz','Quiz'],['passport','Passport']]){
     const a=el('a',label);a.href=path(last||'a-10',tab);picks.append(a)
   }
 };
 suggest();addEventListener('storage',suggest);
 document.addEventListener('click',e=>{if(e.target.closest('.as-recent button'))setTimeout(suggest,0)},true);
 const register=el('h2','All exhibits','pg-register');
 lobby.append(top,panel,finder(catalog,'',true),shelf,row,picks,more);
 if(buttons)lobby.append(buttons);
 lobby.append(register,topics);bar.before(lobby);
 const strip=el('div',null,'lobby-strip'),enter=el('a','Walk the museum   ↗'),play=el('a','▶   Signature feature');
 play.className='lobby-play';strip.append(play,enter);
 const actions=q('.hl-go'),visit=q('.as-museum');
 if(actions&&visit){
   const study=q('.as-hall:not(.as-museum)');actions.replaceChild(play,visit);
   actions.replaceChild(enter,study);enter.className='as-hall as-museum';play.className='as-hall lobby-play';
   // Keep the original link state in sync for the compact register too.
   const syncLinks=()=>{
     const k=q('.hl-open')?.pathname.split('/')[2]||'a-01';
     if(!catalog[k])return;
     play.href=path(k,'feature');enter.href=path(k,'hall');
     play.title=library[k].title;play.ariaLabel='Play signature feature · '+library[k].title;
     const lead=q('.hl-line');if(lead){lead.textContent=library[k].lines[0];lead.title=library[k].title}
   };
   syncLinks();new MutationObserver(syncLinks).observe(q('.hl-open'),{attributes:true,attributeFilter:['href']});
 }
 const opts=[...hall.querySelectorAll('.hl-pick button[data-k]')];
 // Reuse the hall controls so deep links, rotation and keyboard selection agree.
 const dock=q('.hl-pick'),advance=step=>{
   const i=opts.findIndex(b=>b.hasAttribute('aria-current'));
   const next=opts[i<0?(step>0?0:opts.length-1):(i+step+opts.length)%opts.length];
   next?.click()
 };
 const cycle=el('div',null,'pg-cycle'),prev=button('‹',()=>advance(-1)),next=button('›',()=>advance(1)),position=el('span');
 prev.ariaLabel='Previous featured model';next.ariaLabel='Next featured model';
 cycle.append(prev,position,next);
 if(dock&&opts.length){
   dock.before(cycle);
   const reflect=()=>{
     const i=opts.findIndex(b=>b.hasAttribute('aria-current'));
     position.textContent=i===-1?'All six':(i+1)+' / '+opts.length;
     const target=i<0?dock.querySelector('.hl-all'):opts[i];
     if(target&&dock.scrollWidth>dock.clientWidth){
       const b=target.getBoundingClientRect(),r=dock.getBoundingClientRect();
       if(b.right>r.right||b.left<r.left)dock.scrollLeft+=b.left-r.left-(r.width-b.width)/2
     }
   };
   new MutationObserver(reflect).observe(dock,{subtree:true,attributes:true,attributeFilter:['aria-current','aria-pressed']});
   reflect()
 }
 const updates=q('.w6-new');
 if(updates)more.insertBefore(updates,changes);
 let spin=!motion.matches&&!location.hash.includes('cmp='),clock,internal=false;
 function sync(){
   clearInterval(clock);pause.textContent=spin?'Pause rotation':'Rotate exhibits';pause.ariaPressed=String(spin);
   if(spin)clock=setInterval(()=>{
     if(document.hidden||scrollY>hall.offsetHeight*.5||hall.dataset.mode==='all'||hall.matches(':focus-within')&&document.activeElement?.matches('input,select'))return;
     const now=opts.findIndex(x=>x.getAttribute('aria-current')==='true'||x.getAttribute('aria-pressed')==='true');
     if(now<0)return;internal=true;opts[(now+1)%opts.length].click();internal=false;
   },22000)
 }
 const hold=()=>{if(internal||!spin)return;spin=false;sync()};
 hall.addEventListener('pointerdown',hold);hall.addEventListener('keydown',hold);motion.addEventListener('change',hold);
 addEventListener('pagehide',()=>clearInterval(clock));addEventListener('pageshow',sync);sync();
 hall.classList.add('v6-front');
}
