import {el,button,features} from './guide.js?v=20';
import {getModel} from './view.js?v=20';
import {project} from './project.js?v=20';

// Wing signs use projections of actual Atlas exhibits. Nine compact meshes,
// never 114 scenes, and no extra WebGL contexts while choosing a gallery.
const wings=[
 ['ac','Flight','a-10'],['dr','Uncrewed','a-05'],['de','Space & defense','x-04'],
 ['sh','Ships','s-05'],['su','Undersea','s-01'],['ms','Flight systems','a-16'],
 ['la','Land & robotics','l-02'],['el','Electronics','e-04'],['so','Equipment','e-03']
];
const badge=i=>String.fromCharCode(65+i);
const index=n=>String(n).padStart(2,'0');
function picture(canvas,data,group){
 const [l,h,w]=data.extent,plan=['ac','dr','de'].includes(group);
 const az=plan?-.19:-.34,alt=plan?1.23:group==='so'?.23:.48;
 const ca=Math.cos(az),sa=Math.abs(Math.sin(az)),width=ca*l+sa*w;
 const height=(sa*l+ca*w)*Math.sin(alt)+h*Math.cos(alt);
 project(canvas,data,150,71,300,142,Math.min(270/width,136/height),az,alt,{tint:0xa6cde7})
}
export function enter(ctx,body,catalog,open,goto){
 const {session}=ctx,ids=Object.keys(catalog),name=k=>catalog[k].subject||catalog[k].name;
 const groups=wings.map(([g])=>ids.filter(k=>catalog[k].group===g));
 const lookup=k=>groups.findIndex(keys=>keys.includes(k));
 const root=el('section',null,'fp'),map=el('div',null,'fp-map'),panel=el('aside',null,'fp-station');
 const head=el('header'),title=el('h2','Museum floor'),legend=el('span',wings.length+' wings   /   '+ids.length+' exhibits');
 const search=el('input');search.type='search';search.placeholder='Find an exhibit or code';search.ariaLabel='Search all museum exhibits';
 head.append(title,legend,search);
 const plan=el('div',null,'fp-plan');plan.setAttribute('role','group');plan.ariaLabel='Museum wings';
 const buttons=[],queue=[],history=new Map();
 const plate=el('div',null,'fp-plate'),titleCode=el('small'),label=el('h3'),note=el('p'),links=el('div',null,'fp-links');
 const enterHall=life=>{session.station=key;session.life=life;open('hall')};
 links.append(button('Watch',()=>goto(key,'feature'),'fx-go'),button('Inspect',()=>goto(key,'view')),
   button('Inside',()=>goto(key,'inside')),button('Guide',()=>goto(key,'curator')),
   button('Walk the hall',()=>enterHall(false)),button('Life size',()=>enterHall(true)));
 plate.append(titleCode,label,note,links);plate.setAttribute('aria-live','polite');
 const heading=el('div',null,'fp-count'),rack=el('div',null,'fp-rack');
 const wing=el('strong'),count=el('span');heading.append(wing,count);
 const hint=el('p','Choose a wing, then a station. Models on this plan use display scale.','fp-hint');
 map.append(plan,hint);panel.append(plate,heading,rack);root.append(head,map,panel);body.append(root);
 let key=ids.includes(session.station)?session.station:ctx.id,active=lookup(key),closed=false,stories,raf;
 function mark(){
   for(const [i,b] of buttons.entries())b.ariaPressed=String(active===i);
   session.station=key;history.set(active,key);
   titleCode.textContent='Wing '+badge(active)+'   /   '+index(groups[active].indexOf(key)+1)+'   ·   '+key.toUpperCase();
   label.textContent=name(key);note.textContent=stories?.[key]?.title||wings[active][1];
   for(const b of rack.children)if(b.dataset.id)b.ariaPressed=String(b.dataset.id===key)
 }
 function listing(){
   const q=search.value.trim().toLowerCase();
   root.classList.toggle('fp-searching',!!q);
   const items=q?ids.filter(k=>(k+' '+name(k)+' '+catalog[k].name+' '+wings[lookup(k)][1]).toLowerCase().includes(q)):groups[active];
   if(items.length&&!items.includes(key)){key=items[0];active=lookup(key)}
   wing.textContent=q?'Across all wings':badge(active)+'   /   '+wings[active][1];
   count.textContent=items.length+(items.length===1?' station':' stations');
   rack.replaceChildren();rack.scrollTop=0;
   for(const id of items){
     const b=button('',()=>{key=id;active=lookup(id);mark();
       if(innerWidth<=820)plate.scrollIntoView({block:'nearest'})});
     b.dataset.id=id;
     b.append(el('span',id.toUpperCase()),el('span',name(id)));
     rack.append(b)
   }
   if(!items.length)rack.append(el('p','No matching exhibits. Try another name or code.'),button('Clear search',()=>{search.value='';listing();search.focus()}));
   mark();
   const chosen=rack.querySelector('[aria-pressed=true]');
   if(chosen&&rack.scrollHeight>rack.clientHeight)rack.scrollTop=chosen.getBoundingClientRect().top-rack.getBoundingClientRect().top-(rack.clientHeight-chosen.offsetHeight)*.5
 }
 function choose(i){
   search.value='';active=i;key=history.get(i)||wings[i][2];listing()
 }
 for(const [i,[group,title,hero]] of wings.entries()){
   const b=button('',()=>choose(i),'fp-wing'),canvas=el('canvas');
   b.ariaLabel='Wing '+badge(i)+' · '+title+' · '+groups[i].length+' exhibits';
   b.onkeydown=e=>{
     const d=({ArrowRight:1,ArrowLeft:-1,ArrowDown:3,ArrowUp:-3})[e.key];if(!d)return;
     e.stopPropagation();e.preventDefault();
     const next=(i+d+wings.length)%wings.length;buttons[next].focus();choose(next)
   };
   const meta=el('span');meta.append(el('b',badge(i)),el('small',index(groups[i].length)));
   canvas.width=300;canvas.height=142;canvas.setAttribute('aria-hidden','true');
   b.append(meta,canvas,el('strong',title));buttons.push(b);plan.append(b);
   queue.push([hero,canvas,group])
 }
 search.oninput=listing;search.onkeydown=e=>{if(e.key==='Enter')rack.querySelector('[data-id]')?.focus()};
 listing();
 features().then(data=>{if(!closed){stories=data;mark()}}).catch(()=>{});
 async function load(){
   while(queue.length&&!closed){
     const [id,canvas,g]=queue.shift();
     try{const model=await getModel(id);if(!closed)picture(canvas,model,g)}
     catch{if(!closed)canvas.replaceWith(el('span',id.toUpperCase(),'fp-code'))}
   }
 }
 raf=requestAnimationFrame(()=>{load();load()});
 return ()=>{closed=true;cancelAnimationFrame(raf);queue.length=0;root.remove()}
}
