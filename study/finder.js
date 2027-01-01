import {tours} from './galleries.js?v=20';
import {el,button,features} from './guide.js?v=23';
let shared;
const clean=t=>String(t).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
const flat=t=>clean(t).replaceAll(' ','');
const spaced=t=>' '+clean(t)+' ';
// "tank" should find a tank, not every fuel tank. Match the start of a word, read
// F-35, F35 and f 35 as one code, and join long words for an unfinished phrase.
const terms=t=>clean(String(t).replace(/\b([a-z]{1,3})[- ]?(\d{1,3}[a-z]?)\b/gi,'$1$2')).split(' ').filter(Boolean);
const stem=w=>w.length>4&&w.endsWith('s')&&!w.endsWith('ss')?w.slice(0,-1):w;
const has=(field,w)=>{
 const code=w.match(/^([a-z]{1,3})(\d{1,3}[a-z]?)$/);
 return field.words.includes(' '+(code?code[1]+' '+code[2]:stem(w)))||w.length>5&&!code&&field.flat.includes(w)
};
const weight={Name:46,Register:46,Exhibit:24,Interior:18,Component:18,Feature:14,Technology:8,Specification:7,Reference:3};
const name=v=>v.subject||v.name;
export function finder(catalog,initial='',home=false){
 const box=el('section',null,'xi-find'),line=el('label'),input=el('input'),results=el('div',null,'xi-hits');
 const count=el('small');count.setAttribute('role','status');
 const examples=el('div',null,'xi-examples');
 input.type='search';input.autocomplete='off';input.maxLength=90;input.placeholder='Designs, parts, specs or interiors';
 input.ariaLabel='Search all exhibits';input.value=initial;
 const scope=el('select');scope.ariaLabel='Search category';
 for(const [value,title] of [['','All results'],['Interior','Interiors'],['Component','Moving parts'],['Specification','Specifications'],['Knowledge','Features'],['Reference','Drawing notes']])scope.add(new Option(title,value));
 line.append(el('strong','Search Atlas'),input,scope);box.append(line,examples,count,results);
 for(const [label,s] of [['Lift fan','lift fan'],['Wingspan','wingspan'],['Solar array','solar array'],['Deck elevator','deck elevator']]){
   const b=button(label,()=>{input.value=s;input.focus();render()});examples.append(b)
 }
 let data=[],ready=false,limit=8,failed=false,query;
 function render(){
   if(query!==input.value){limit=8;query=input.value}
   const words=terms(query);
   const browsing=!words.length&&!!scope.value;
   results.replaceChildren();count.hidden=!words.length&&!browsing;examples.hidden=!!words.length||home||browsing;
   if(!words.length&&!browsing)return;
   if(!ready){count.textContent='Opening collection…';return}
   const hits=[],phrase=flat(query),exact=' '+clean(query);
   const allowed=kind=>!scope.value||kind===scope.value||scope.value==='Knowledge'&&['Feature','Technology'].includes(kind);
   for(const {id,title,place,story,fields} of data){
     if(!words.every(w=>fields.some(f=>has(f,w))))continue;
     const subset=fields.filter(f=>allowed(f.kind));
     if(scope.value&&!words.every(w=>has(fields[0],w)||has(fields[1],w)||subset.some(f=>has(f,w))))continue;
     let best;
     for(const f of subset){
       const found=words.filter(w=>has(f,w)).length;
       if(words.length&&!found)continue;
       const whole=words.length>0&&found===words.length;
       const rank=found*10+(whole?weight[f.kind]:0)+(f.words.includes(exact)?14:0)+(f.words.includes(exact+' ')?6:0)+(f.kind!=='Register'&&f.flat===phrase?30:0);
       if(!best||rank>best.rank)best={kind:f.kind,text:f.text,href:f.href,rank}
     }
     if(!best)continue;
     // Name and register matches read as a plain description, not as index text.
     if(['Name','Register','Exhibit'].includes(best.kind))Object.assign(best,{kind:place||'Exhibit',text:story||best.text});
     hits.push({id,title,...best})
   }
   // Equal matches keep the order of the register.
   hits.sort((a,b)=>b.rank-a.rank);
   count.textContent=(hits.length?hits.length+' matching exhibit'+(hits.length===1?'':'s'):'No exhibits found. Try a shorter phrase.')+(failed?' · Component and specification index unavailable.':'');
   for(const {id,title,kind,text,href} of hits.slice(0,limit)){
     const a=el('a');a.href='/atlas/'+id+'/'+href;
     const photo=el('img');photo.alt='';photo.loading='lazy';photo.src='/atlas/og/'+id+'.jpg';photo.decoding='async';a.append(photo);
     a.append(el('small',id.toUpperCase()+'  /  '+kind),el('strong',title),el('span',text));results.append(a)
   }
   if(hits.length>limit)results.append(button('Show more',()=>{const prev=limit;limit+=12;render();results.children[prev]?.focus()}))
 }
 async function load(){
   if(ready)return;
   const [library,index]=await Promise.all([features().catch(()=>({})),shared??=fetch('/atlas/scenes/search.json?v=21').then(r=>{if(!r.ok)throw Error();return r.json()}).catch(()=>{shared=null;return null})]);
   if(ready)return;
   failed=!index;
   data=Object.entries(catalog).map(([id,item])=>{
     const [parts=[],specs=[],facts=[],register]=index?.[id]||[],f=library[id];
     const [place,story,phrases='']=register||[];
     const film='?study=museum&room=feature&intro=1';
     // Register terms are separate phrases, so each one can match on its own.
     const list=[['Name',[id,item.name,item.subject].filter(Boolean).join(' · '),''],
       ['Exhibit',[place,story].filter(Boolean).join(' · '),''],
       ...phrases.split(', ').filter(Boolean).map(t=>['Register',t,'']),
       ...parts.map(label=>['Component',label,'?study=museum&room=engineer&at=6.4&director=engineering&focus=m%3A'+encodeURIComponent(label)+'&joint='+encodeURIComponent(label)+'&track=1']),
       ...specs.filter(s=>s.includes(' · ')).map(s=>['Specification',s,'#specs']),...facts.filter(s=>!s.startsWith('Element · ')).map(s=>['Reference',s,'#accTab'])];
     if(f)list.push(['Feature',f.title+' · '+f.cue,film],...f.lines.map(s=>['Technology',s,film]));
     if(tours[id]){
       const [title,...stops]=tours[id];
       list.push(['Interior',title,'?study=museum&room=inside']);
       for(const [stop,[label,detail]] of stops.entries())list.push(['Interior',label+' · '+detail,'?study=museum&room=inside&stop='+stop])
     }
     const fields=list.map(([kind,text,href])=>({kind,text,href,words:spaced(text),flat:flat(text)}));
     return {id,title:name(item),place,story,fields}
   });
   ready=true;render()
 }
 input.onfocus=load;input.oninput=()=>{render();load()};
 input.onkeydown=e=>{
   if(e.key==='Enter'&&results.firstElementChild?.matches('a')){e.preventDefault();results.firstElementChild.click()}
 };
 scope.onchange=()=>{limit=8;render();load()};
 if(initial||!home)load();render();return box
}
export function enter(ctx,body,catalog){
 const pane=el('div',null,'xi-library');pane.append(finder(catalog,ctx.session.query.get('q')||''));body.append(pane);
 pane.querySelector('input').focus({preventScroll:true})
}
