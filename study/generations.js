import {el,button,features} from './guide.js?v=22';
import {getModel} from './view.js?v=22';
import {project} from './project.js?v=20';

// A themed pair is a visual comparison. Dates and projections are drawn from
// the individual exhibit records, never inferred from the order of the cards.
const threads=[
 ['a-10','l-04','Vertical lift','Look behind the cockpit of the F-35B, then out toward the tips of the MV-75 wing. A lift fan and tilting rotors put lift in very different places.'],
 ['a-04','a-02','Bomber shapes','Trace the long fuselage and separate tail on the Stratofortress. On the Raider the body and wing run together.'],
 ['l-04','a-14','Tilt and fold','The MV-75 tilts its rotor axes into forward flight. The SPRINT illustration explores a different idea, stopping and folding the blades.'],
 ['x-04','a-23','Returning to a runway','The X-37B has a compact wing and a bay that closes for return. Compare the long taper and narrow wing of the X-59 demonstrator.'],
 ['s-05','c-06','Carrier decks','Follow the runway markings and find the deck edges. Look at the island and how much open space lies ahead of it on each ship.'],
 ['x-01','a-01','Fighter generations','The early F-15 carrier aircraft here predates the F-22. The 1981 requirement in the Raptor record names the F-15 as the aircraft to replace. Compare the two tails and wing outlines.'],
 ['a-01','a-11','Beyond the Raptor','Compare the Raptor with the Atlas concept for the next generation. The F-47 shape is illustrative. The timeline separates projections from recorded events.'],
 ['s-03','s-01','Submarine generations','Start with the Seawolf class and compare the later Virginia class. Follow the sail, bow and stern surfaces in side view.'],
 ['s-01','s-11','Future submarine forms','Compare an existing submarine class with the projected outline for SSN(X). The drawing of a future design is an estimate.'],
 ['a-10','a-12','Vertical landing','One airframe remains horizontal during a vertical landing. The other design changes its entire attitude. Watch the side views together.']
];
const name=(catalog,k)=>catalog[k].subject||catalog[k].name;
const year=date=>Number(date.match(/\b(?:19|20)\d\d\b/)?.[0])||0;
const page=(k,room)=>'/atlas/'+k+'/?study=museum&room='+room;
function anchor(text,key,room){const a=el('a',text);a.href=page(key,room);return a}
function pick(label,items){
 const menu=el('select');menu.ariaLabel=label;
 for(const [key,title] of items)menu.add(new Option(title,key));return menu
}
export function enter(ctx,host,catalog){
 const ids=Object.keys(catalog),options=ids.map(k=>[k,k.toUpperCase()+' · '+name(catalog,k)]);
 const root=el('section',null,'xg'),head=el('header'),main=el('div',null,'xg-grid'),buttons=el('div',null,'xg-actions');
 const pair=pick('Design comparison',threads.map((r,i)=>[i,r[2]]).concat([['custom','Choose two exhibits']]));
 const a=pick('First design',options),b=pick('Second design',options);
 const from=threads.find(([x])=>x===ctx.id)||threads.find(([,y])=>y===ctx.id);
 const auto=from?from[0]===ctx.id?from[1]:from[0]:ids.find(j=>j!==ctx.id&&catalog[j].group===catalog[ctx.id].group)||ids.find(k=>k!==ctx.id);
 const q=ctx.session.query.get('with')?.toLowerCase();
 a.value=ctx.id;b.value=q!==ctx.id&&Object.hasOwn(catalog,q)?q:auto;
 const reason=el('p'),note=el('small','Atlas milestones   /   Related designs can have separate origins. A future date or concept outline is provisional.');
 const side=button('Side',()=>view(0)),plan=button('Plan',()=>view(1)),size=button('Same scale',()=>{common=!common;view(top)});
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const orbit=button('Orbit together',toggleOrbit),run=button('Play timeline',toggleTime);
 const now=el('p',null,'xg-event');
 const plots=[],cards=[a,b].map((menu,i)=>{
   const unit=el('section',null,'xg-card'),canvas=el('canvas'),title=el('b'),legend=el('small'),p=el('p'),links=el('div',null,'xg-actions');
   canvas.width=820;canvas.height=320;unit.append(menu,canvas,legend,title,p,links);main.append(unit);plots.push(canvas);
   return {legend,title,p,links,unit}
 });
 const strip=el('div',null,'xg-strip'),scrub=el('input'),readout=el('output'),rail=el('ol',null,'xg-rail');
 scrub.type='range';scrub.min=0;scrub.step=1;scrub.ariaLabel='Milestone date';
 head.append(el('small','ATLAS   /   DESIGN HISTORY'),el('h2','Generations'),pair);
 strip.append(readout,scrub);
 root.append(head,reason,buttons,main,el('h3','Engineering time machine'),note,strip,now,rail);host.append(root);
 let common=true,top=1,rev=0,models=[],events=[];
 const exact=(x,y)=>threads.findIndex(t=>t[0]===x&&t[1]===y||t[0]===y&&t[1]===x);
 const db=Promise.all([features(),fetch('/atlas/study/milestones.json?v=20').then(r=>r.json())]);
 let spin=0,last=0,angle=0,clock=0;
 function stopOrbit(){
   cancelAnimationFrame(spin);spin=0;last=0;orbit.ariaPressed='false';orbit.textContent='Orbit together'
 }
 function turn(t){
   if(!last||t-last>=50){
     angle+=Math.min(90,last?t-last:0)*.00043;last=t;
     paint(angle,.23+.12*Math.cos(angle))
   }
   spin=requestAnimationFrame(turn)
 }
 function toggleOrbit(){
   if(spin){stopOrbit();return}
   orbit.ariaPressed='true';orbit.textContent='Pause orbit';plan.ariaPressed=side.ariaPressed='false';
   if(reduced.matches){angle+=Math.PI/6;paint(angle,.28);orbit.textContent='Turn 30 degrees';return}
   spin=requestAnimationFrame(turn)
 }
 function stopTime(){
   clearInterval(clock);clock=0;run.ariaPressed='false';run.textContent='Play timeline'
 }
 function toggleTime(){
   if(clock){stopTime();return}
   if(+scrub.value>=+scrub.max)scrub.value=0;
   time();run.textContent='Pause timeline';run.ariaPressed='true';
   clock=setInterval(()=>{
     scrub.stepUp();time();
     if(+scrub.value>=+scrub.max)stopTime()
   },4800)
 }
 function stop(){stopTime();stopOrbit()}
 function visibility(){if(document.hidden)stop()}
 document.addEventListener('visibilitychange',visibility);
 function view(value){
   stopOrbit();angle=0;
   top=value;side.ariaPressed=String(!top);plan.ariaPressed=String(!!top);size.ariaPressed=String(common);
   paint(0,top?Math.PI/2:0,true)
 }
 function paint(az,alt,fixed=false){
   const scales=models.map(({extent:[x,y,z]})=>fixed?Math.min(752/x,270/(top?z:y)):
     Math.min(752/Math.hypot(x,z),270/(y+.35*Math.hypot(x,z))));
   models.forEach((m,i)=>{
     const c=plots[i],g=c.getContext('2d'),f=common?Math.min(...scales):scales[i];
     g.fillStyle='#071b2d';g.fillRect(0,0,820,320);g.strokeStyle='#12324b';g.lineWidth=1;
     for(let j=10;j<820;j+=32){g.beginPath();g.moveTo(j,0);g.lineTo(j,320);g.stroke();g.beginPath();g.moveTo(0,j);g.lineTo(820,j);g.stroke()}
     project(c,m,410,160,820,320,f,az,alt,{blue:true,tint:i?0xf6b976:0x77dce9});
     const id=i?b.value:a.value;
     c.ariaLabel=name(catalog,id)+(!fixed?' perspective':top?' plan':' side view');
     cards[i].legend.textContent=(catalog[id].estimate?'Estimated · ':'')+'Model length '+(m.extent[0]/.3048).toFixed(1)+' ft  /  '+m.extent[0].toFixed(2)+' m  ·  '+(common?'Same scale':'Fit to frame')
   })
 }
 function time(){
   const n=+scrub.value,active=events[n];if(!active)return;
   const title=active.d+'   /   '+name(catalog,active.k);
   cards.forEach(({unit},i)=>unit.classList.toggle('xg-current',i===active.i));
   now.textContent=rail.children[n].lastChild.textContent;
   readout.textContent=title;scrub.setAttribute('aria-valuetext',title);
   [...rail.children].forEach((li,i)=>{li.hidden=i>n;li.classList.toggle('xg-selected',i===n)});
   rail.scrollTop=rail.scrollHeight
 }
 scrub.oninput=()=>{stopTime();time()};
 async function render(src){
   stop();now.textContent='';events=[];orbit.disabled=run.disabled=true;
   cards.forEach(({unit})=>unit.classList.remove('xg-current'));
   if(a.value===b.value){const other=src===a?b:a;other.value=ids.find(k=>k!==src.value&&catalog[k].group===catalog[src.value].group)||ids.find(k=>k!==src.value)}
   const r=++rev,x=a.value,y=b.value,n=exact(x,y);
   pair.value=n<0?'custom':String(n);
   reason.textContent=threads[n]?.[3]||'Check how the two forms differ at the same scale. Dates below come from the individual Atlas records.';
   buttons.replaceChildren(plan,side,size,orbit,run,anchor('Compare in motion ↗',x,'duet&with='+y));
   models=[];rail.replaceChildren();scrub.disabled=true;readout.textContent='Loading milestones…';
   try{
     const [[texts,dates],...loaded]=await Promise.all([db,getModel(x),getModel(y)]);if(rev!==r)return;
     models=loaded;view(top);events=[];
     for(const [i,k] of [x,y].entries()){
       const card=cards[i];card.title.textContent=texts[k].title;card.p.textContent=texts[k].lines[0];
       card.links.replaceChildren(anchor('Engineering lab',k,'feature&lab=1'),anchor('Evidence',k,'sources'));
       for(const [d,text] of dates[k]||[]){
         const y=year(d);if(!y)continue;
         const parsed=Date.parse(d);events.push({k,d,text,y,i,sort:Number.isFinite(parsed)?parsed:Date.UTC(y,0,1)})
       }
     }
     events.sort((u,v)=>u.sort-v.sort);
     for(const [i,e] of events.entries()){
       const li=el('li'),stamp=button(e.d+' · '+e.k.toUpperCase(),()=>{stopTime();scrub.value=i;time()});
       li.dataset.side=e.i;
       const future=e.y>2026||/planned|projected|expected|targeted|proposed|forecast|earliest/i.test(e.text);
       li.append(stamp,el('span',(future?'Projection · ':'')+e.text));rail.append(li)
     }
     orbit.disabled=false;run.disabled=events.length<2;scrub.disabled=!events.length;scrub.max=Math.max(0,events.length-1);scrub.value=scrub.max;
     if(!events.length)readout.textContent='No dated records for these exhibits.';else time()
   }catch{if(r===rev)readout.textContent='Reconnect to compare these exhibits.'}
 }
 pair.onchange=()=>{const t=threads[pair.value];if(t){a.value=t[0];b.value=t[1];render()}else a.focus()};
 a.onchange=()=>render(a);b.onchange=()=>render(b);render();
 return ()=>{rev++;stop();document.removeEventListener('visibilitychange',visibility)}
}
