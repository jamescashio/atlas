import {el,button,features} from './guide.js?v=15';
let shared;
const clean=t=>String(t).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
const flat=t=>clean(t).replaceAll(' ','');
const name=v=>v.subject||v.name;
export function finder(catalog,initial='',home=false){
 const box=el('section',null,'xi-find'),line=el('label'),input=el('input'),results=el('div',null,'xi-hits');
 const count=el('small');count.setAttribute('role','status');
 const examples=el('div',null,'xi-examples');
 input.type='search';input.autocomplete='off';input.maxLength=90;input.placeholder='Search designs, components, specifications or technology';
 input.ariaLabel='Search all exhibits';input.value=initial;
 line.append(el('strong','Search Atlas'),input);box.append(line,examples,count,results);
 for(const [label,s] of [['Lift fan','lift fan'],['Wingspan','wingspan'],['Solar array','solar array'],['Deck elevator','deck elevator']]){
   const b=button(label,()=>{input.value=s;input.focus();render()});examples.append(b)
 }
 let data=[],ready=false,limit=8,failed=false,query;
 function render(){
   if(query!==input.value){limit=8;query=input.value}
   const words=clean(query).split(' ').filter(Boolean);
   results.replaceChildren();count.hidden=!words.length;examples.hidden=!!words.length||home;
   if(!words.length)return;
   if(!ready){count.textContent='Opening collection…';return}
   const hits=[];
   for(const {id,title,fields,all} of data){
     if(!words.every(w=>all.includes(w)))continue;
     const ranked=fields.map(([kind,text,href],index)=>{
       const str=flat(text),exact=str===flat(query);
       const rank=words.filter(w=>str.includes(w)).length*10+(exact?9:0)+(str.includes(flat(query))?5:0);
       return {kind,text,href,rank,index}
     }).sort((a,b)=>b.rank-a.rank||a.index-b.index);
     hits.push({id,title,...ranked[0]})
   }
   hits.sort((a,b)=>b.rank-a.rank||a.title.localeCompare(b.title));
   count.textContent=(hits.length?hits.length+' matching exhibit'+(hits.length===1?'':'s'):'No exhibits found. Try a shorter phrase.')+(failed?' · Component and specification index unavailable.':'');
   for(const {id,title,kind,text,href} of hits.slice(0,limit)){
     const a=el('a');a.href='/atlas/'+id+'/'+href;
     a.append(el('small',id.toUpperCase()+'  /  '+kind),el('strong',title),el('span',text));results.append(a)
   }
   if(hits.length>limit)results.append(button('Show more',()=>{const prev=limit;limit+=12;render();results.children[prev]?.focus()}))
 }
 async function load(){
   if(ready)return;
   const [library,index]=await Promise.all([features().catch(()=>({})),shared??=fetch('/atlas/scenes/search.json?v=15').then(r=>{if(!r.ok)throw Error();return r.json()}).catch(()=>{shared=null;return null})]);
   if(ready)return;
   failed=!index;
   data=Object.entries(catalog).map(([id,item])=>{
     const [parts=[],specs=[],facts=[]]=index?.[id]||[],f=library[id];
     const film='?study=museum&room=feature&intro=1';
     const fields=[['Exhibit',[id,item.name,item.subject,item.origin].filter(Boolean).join(' · '),film],
       ...parts.map(label=>['Component',label,'?study=museum&room=engineer&at=6.4&director=engineering&focus=m%3A'+encodeURIComponent(label)+'&joint='+encodeURIComponent(label)+'&track=1']),
       ...specs.map(s=>['Specification',s,'#specs']),...facts.map(s=>['Program',s,'#accTab'])];
     if(f)fields.push(['Feature',f.title+' · '+f.cue,film],...f.lines.map(s=>['Technology',s,film]));
     return {id,title:name(item),fields,all:fields.map(a=>flat(a[1])).join(' ')}
   });
   ready=true;render()
 }
 input.onfocus=load;input.oninput=()=>{render();load()};
 if(initial||!home)load();render();return box
}
export function enter(ctx,body,catalog){
 const pane=el('div',null,'xi-library');pane.append(finder(catalog,ctx.session.query.get('q')||''));body.append(pane);
 pane.querySelector('input').focus({preventScroll:true})
}
