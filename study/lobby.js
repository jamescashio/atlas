import {finder} from './finder.js?v=15';
import {features,el,button} from './guide.js?v=15';
import {ambientMusic} from './soundstage.js?v=15';
import {roomtone} from './roomtone.js?v=15';
import {lobbyCheck} from './calibrate.js?v=15';

export async function lobby({read,save,recent}){
 const hall=document.querySelector('#hall'),bar=document.querySelector('.w6-bar'),buttons=document.querySelector('.as-visits');
 if(!hall||!bar||document.querySelector('.atlas-lobby'))return;
 const [catalog,library]=await Promise.all([fetch('/atlas/study/catalog.json?v=15').then(r=>r.json()),features()]);
 const keys=Object.keys(catalog),q=s=>hall.querySelector(s),motion=matchMedia('(prefers-reduced-motion:reduce)');
 const ago=recent().find(k=>catalog[k]);
 const today=keys[Math.floor(Date.now()/86400000)%keys.length];
 const latest=[...document.querySelectorAll('#cardsTop .card[data-code]')].slice(0,4).map(e=>e.dataset.code.toLowerCase()).filter(k=>catalog[k]);
 const path=(k,room)=>'/atlas/'+k+'/?study=museum&room='+room;
 const card=(key,kicker,tab='feature')=>{
   const a=el('a',null,'lobby-tile'),figure=el('img'),copy=el('div');
   figure.src='/atlas/og/'+key+'.jpg';figure.alt='';figure.loading='lazy';figure.decoding='async';
   a.href=path(key,tab);copy.append(el('small',kicker),el('strong',catalog[key].subject||catalog[key].name),el('span',library[key].title+'  ↗'));a.append(figure,copy);return a
 };
 const lobby=el('section',null,'atlas-lobby'),row=el('div',null,'lobby-cards'),topics=el('div',null,'lobby-categories'),top=el('div',null,'lobby-heading');
 const caption=el('div');caption.append(el('small','cAshIo AI     /     MUSEUM COLLECTION'),el('h2','Explore the Atlas'));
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
 if(ago)add(ago,'Continue exploring','view');else add('a-10','Start here · 24s opening','feature&intro=1');
 add(today,'Exhibit of the day');
 for(const k of latest)if(add(k,'Recently added'))break;
 for(const k of changed)if(row.children.length<4)add(k,'Updated exhibit');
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
   if(key){const img=el('img');img.alt='';img.src='/atlas/og/'+keys.find(k=>catalog[k].group===key)+'.jpg';img.loading='lazy';b.prepend(img)}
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
 lobby.append(top,panel,finder(catalog,'',true),row,picks,more,topics);if(buttons)lobby.append(buttons);bar.before(lobby);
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
