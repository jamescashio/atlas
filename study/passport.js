import {el,button} from './guide.js?v=17';
import {routes} from './visit.js?v=17';

// Match the order of the floor plan. Each seal has its own engraved motif.
const wings=[
 ['ac','Flight','M16 3Q18 4 18 12L29 20V22L18 19V25L22 28H10L14 25V19L3 22V20L14 12Q14 4 16 3Z'],
 ['dr','Uncrewed','M11 13L21 23M11 23L21 13M4 9H14M18 9H28M4 26H14M18 26H28M9 9V13H23V9M9 26V23H23V26M13 18H19'],
 ['de','Space & defense','M16 7a9 9 0 1 0 .01 0M7 16C-6 30 12 24 22 17S31 4 23 9M25 3V7M23 5H27'],
 ['sh','Ships','M3 15L7 22H23L29 15ZM8 15V11H22V15M13 11V7H19V11M16 7V4M4 26Q7 23 10 26T16 26T22 26T28 26'],
 ['su','Undersea','M6 18Q6 14 12 14H21Q26 14 28 18Q26 22 21 22H12Q6 22 6 18ZM12 14V10H18V14M16 10V6H19M6 18H3M3 15V21'],
 ['ms','Flight systems','M6 23L20 9Q23 6 28 5Q27 10 24 13L10 27ZM14 15L5 17L9 20M19 19L17 28L14 24M4 28L6 26'],
 ['la','Land & robotics','M8 16H24a4 4 0 1 1 0 8H8a4 4 0 1 1 0-8ZM9 16L13 11H21L24 16M14 11V7H19V11M9 20H10M15 20H16M21 20H22'],
 ['el','Electronics','M16 15L10 27H22ZM16 12V15M11 7Q6 12 11 17M21 7Q26 12 21 17M7 4Q-1 12 7 20M25 4Q33 12 25 20'],
 ['so','Equipment','M5 18C5 2 27 2 27 18H21L19 25H11L9 18ZM5 14H27M12 18H16']
];
const day=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'});
const valid=t=>Number.isFinite(t)&&t>0&&t<8.64e15;
const plural=(n,word)=>n+' '+word+(n===1?'':'s');
function seal(path){
 const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
 s.setAttribute('viewBox','0 0 32 32');s.setAttribute('aria-hidden','true');p.setAttribute('d',path);s.append(p);return s
}
export function enter(ctx,host,catalog,open,goto){
 const ids=Object.keys(catalog),name=id=>catalog[id].subject||catalog[id].name;
 const app=el('section',null,'pp');host.append(app);
 const header=el('header',null,'pp-head'),ring=el('div',null,'pp-ring'),intro=el('div'),stats=el('p');
 const title=el('h2','Museum passport'),count=el('strong'),suggest=button('',()=>goto(suggest.dataset.id,'view'),'pp-next');
 ring.append(count,el('small','visited'));intro.append(title,stats);header.append(ring,intro,suggest);
 const stamps=el('div',null,'pp-stamps'),seals=new Map();
 stamps.setAttribute('role','group');stamps.ariaLabel='Filter by museum wing';
 const toolbar=el('div',null,'pp-tools'),all=button('All wings',()=>choose('')),filter=el('select'),find=el('input');
 filter.ariaLabel='Filter passport';
 for(const [id,label] of [['all','All exhibits'],['new','Not visited'],['seen','Visited'],['film','Films watched'],['watch','Films to watch']])filter.add(new Option(label,id));
 find.type='search';find.ariaLabel='Search passport';find.placeholder='Exhibit or code';
 toolbar.append(all,filter,find);
 const message=el('div',null,'pp-status'),list=el('div',null,'pp-list');
 message.setAttribute('role','status');
 const details=el('details',null,'pp-routes'),summary=el('summary'),tours=el('div');
 details.append(summary,tours,button('Guided visits',()=>open('tours')));
 const actions=el('div',null,'pp-actions'),notice=el('span');
 notice.setAttribute('role','status');
 const reset=button('Reset visits',()=>{
   if(!confirm('Clear all passport visits in this browser? Films watched, guided tours, favorites and other history will stay saved.'))return;
   ctx.save('passport',{});wing='';find.value='';filter.value='all';refresh();
   notice.textContent=visits.size?'Unable to clear saved visits.':'Passport visits cleared.'
 });
 actions.append(el('small','Progress stays in this browser.'),notice,button('Museum quiz',()=>open('quiz')),button('Museum floor',()=>open('floor')),reset);
 app.append(header,stamps,details,actions,toolbar,message,list);
 const visits=new Map(),films=new Set();
 let wing='';
 function choose(id){
   wing=id;find.value='';render();
   if(id&&innerWidth<=600)toolbar.scrollIntoView({block:'start'})
 }
 for(const [key,label,path] of wings){
   const stamp=button('',()=>choose(wing===key?'':key)),qty=el('small');
   stamp.dataset.wing=key;stamp.append(seal(path),el('strong',label),qty);
   stamps.append(stamp);seals.set(key,{stamp,qty,label,keys:ids.filter(id=>catalog[id].group===key)})
 }
 function render(){
   all.ariaPressed=String(!wing);
   for(const [k,{stamp}] of seals)stamp.ariaPressed=String(k===wing);
   const group=seals.get(wing),scope=group?.keys||ids,q=find.value.trim().toLowerCase();
   const matches=scope.filter(id=>{
     if(q&&!(id+' '+catalog[id].name+' '+name(id)).toLowerCase().includes(q))return false;
     return ({all:true,new:!visits.has(id),seen:visits.has(id),film:films.has(id),watch:!films.has(id)})[filter.value]
   });
   matches.sort((a,b)=>(visits.get(b)?.[1]||0)-(visits.get(a)?.[1]||0));
   message.textContent=(group?.label||'All wings')+'   ·   '+plural(matches.length,'exhibit');
   list.replaceChildren();
   if(!matches.length)list.append(el('p','No exhibits match these filters.'),button('Show all exhibits',()=>{filter.value='all';choose('')}));
   for(const id of matches){
     const v=visits.get(id),watched=films.has(id),row=el('article'),inspect=button('',()=>goto(id,'view')),text=el('span');
     row.dataset.id=id;row.dataset.visited=String(!!v);
     text.append(el('strong',name(id)),el('small',v?plural(v[2],'visit')+'   ·   '+day.format(v[1]):'Not visited'));
     if(v)inspect.title='First visited '+day.format(v[0])+' · Last visited '+day.format(v[1]);
     inspect.append(el('b',id.toUpperCase()),text);
     const play=button(watched?'Replay':'Watch',()=>goto(id,'feature'));
     play.ariaLabel=play.textContent+' '+name(id);row.append(inspect,play);list.append(row)
   }
   const next=scope.find(id=>!visits.has(id))||ids.find(id=>!visits.has(id));
   suggest.hidden=!next;
   if(next){
     suggest.dataset.id=next;suggest.textContent='Visit '+name(next)+'  ›';
     suggest.title='Not yet visited · '+next.toUpperCase()
   }
 }
 function refresh(){
   const data=ctx.read('passport',{}),progress=ctx.read('routes',{})||{};
   visits.clear();films.clear();let total=0;
   for(const id of ids){
     const v=data?.[id];
     if(Array.isArray(v)&&valid(v[0])&&valid(v[1])&&Number.isSafeInteger(v[2])&&v[2]>0){visits.set(id,v);total+=v[2]}
     if(ctx.read('seen.'+id,false))films.add(id)
   }
   count.textContent=visits.size+' / '+ids.length;
   ring.style.setProperty('--done',360*visits.size/ids.length+'deg');
   stats.textContent=plural(total,'visit')+'   ·   '+plural(films.size,'film')+' watched';
   reset.disabled=!visits.size;
   for(const {stamp,qty,keys,label} of seals.values()){
     const n=keys.filter(id=>visits.has(id)).length;
     stamp.dataset.state=n===keys.length?'done':n?'started':'new';
     stamp.ariaLabel=label+' · '+n+' of '+keys.length+' visited';
     qty.textContent=n===keys.length?'✓ Complete':n+' / '+keys.length;
   }
   tours.replaceChildren();let complete=0;
   for(const [k,[title,steps]] of Object.entries(routes)){
     const n=Number.isInteger(progress[k])?Math.max(0,Math.min(steps.length,progress[k])):0;
     const done=n===steps.length;if(done)complete++;
     tours.append(el('span',title+'   ·   '+(done?'Complete':n+' / '+steps.length)))
   }
   summary.textContent='Guided tours   ·   '+complete+' of '+Object.keys(routes).length+' complete';
   render()
 }
 filter.onchange=render;find.oninput=render;
 refresh();
 function sync(e){if(!e.key||/^atlas\.study\.(passport|routes|seen\.)/.test(e.key))refresh()}
 addEventListener('storage',sync);
 return ()=>{removeEventListener('storage',sync);app.remove()}
}
