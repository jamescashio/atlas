import {features,el,button,chapter} from './guide.js?v=19';
import {getModel} from './view.js?v=19';
import {project} from './project.js?v=19';
let cache;
const history=()=>cache??=fetch('/atlas/study/milestones.json?v=19').then(r=>{if(!r.ok)throw Error();return r.json()}).catch(e=>{cache=null;throw e});
const name=(catalog,k)=>catalog[k].subject||catalog[k].name;
const link=(text,key,tab='feature')=>{const a=el('a',text);a.href='/atlas/'+key+'/?study=museum&room='+tab;return a};
const label=(a,text)=>{a.setAttribute('aria-label',text);return a};
const clean=x=>(x||'').replace(/\s+/g,' ').trim();
const words=t=>clean(t).toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/ +/).filter(w=>w.length>2&&!/^(and|are|the|its|how|what|where|when|this|did|does|can|has|that|you|about|why|with|was|show|tell|have|from|for|she|they|there|use|used|which|describe|explain)$/.test(w)).map(w=>w.replace(/s$/,''));
const syn={wingspan:'span',wide:'span',height:'high',tall:'height',long:'length',engine:'power',speed:'mach',fast:'speed',heavy:'weight',weigh:'weight',range:'distance',cost:'price',year:'date',built:'manufacturer',made:'manufacturer',flew:'flight',fly:'flight',fan:'lift',hover:'lift',land:'landing',return:'landing',launched:'launch',maiden:'first',powered:'engine'};
const terms=q=>[...new Set(words(q).flatMap(x=>[x,syn[x],...Object.keys(syn).filter(y=>syn[y]===x)]).filter(Boolean))];
function picker(catalog,k,text){
 const sel=label(el('select'),text);
 for(const id of Object.keys(catalog).sort((a,b)=>name(catalog,a).localeCompare(name(catalog,b))))sel.add(new Option(id.toUpperCase()+'   '+name(catalog,id),id));
 sel.value=k;return sel
}
// The feature script and the linked chapter are exhibit records. A source
// appears beside a factual row only if the row itself contains the link.
const guidePrompts={
 'a-10':['How does the lift fan work?',/lift fan|hover|swivel(?:ing)? nozzle/i],
 'a-02':['How does a flying wing turn?',/flying wing|trailing edge|elevons?/i],
 'l-04':['What tilts during conversion?',/tilt|proprotor|conversion/i],
 'x-04':['How does the spaceplane return?',/re.?entry|touchdown|heat shield|spaceplane return/i],
 's-05':['What makes the flight deck electric?',/electric flight deck|electromagnetic launch|flight deck electric/i]
};
export function curator(ctx,host,catalog,open){
 const k=ctx.id,item=catalog[k],left=el('article'),right=el('aside'),grid=el('div',null,'fx-research');
 const form=el('form',null,'fx-query'),q=label(el('input'),'Question about this exhibit'),submit=el('button','Ask','fx-go'),out=el('div',null,'fx-answer'),list=el('div',null,'fx-stack');
 q.type='search';q.maxLength=180;q.placeholder='Ask about the design, history or dimensions';submit.type='submit';out.setAttribute('aria-live','polite');
 form.append(q,submit);
 const hot=el('div',null,'ix-guides');
 left.append(el('small','ATLAS CURATOR    /    '+k.toUpperCase()),el('h2',name(catalog,k)),el('p','Explore the original chapters, milestones and specifications. Questions stay in this browser.'),form,hot,out);
 right.append(el('h3','Explore this exhibit'),list);grid.append(left,right);host.append(grid);
 const prompts=[guidePrompts[k]?.[0]||'What makes this design distinctive?','How big is the model?','How certain is this outline?','Which chapter shows the feature?','What is its history?','What are the sources?'];
 const sources=[...document.querySelectorAll('#notes a[href],#chr-drawing-notes a[href]')].filter(a=>/^https?:/.test(a.href));
 const sourceLink=a=>{
   const go=el('a',(clean(a.textContent)||a.hostname)+' ↗','ix-reference');
   go.href=a.href;go.target='_blank';go.rel='noopener noreferrer';return go
 };
 let seq=0;
 const ask=async query=>{
   const token=++seq;q.value=query;out.replaceChildren();
   const [library,events]=await Promise.all([features().catch(()=>({})),history().catch(()=>({}))]);if(token!==seq)return;
   let chapters=[];try{chapters=ctx.chapters()?.chapters?.()||[]}catch{}
   const f=library[k],clip=chapters[f?.beat],rows=[];
   const show=(tag,text,...actions)=>{
     const card=el('div',null,'fx-response'),bar=el('div',null,'ix-guides');
     card.append(el('small',tag),el('p',text));for(const a of actions)if(a)bar.append(a);
     if(bar.childElementCount)card.append(bar);out.append(card)
   };
   const related=(...ids)=>{
     const bar=el('div',null,'ix-guides');
     for(const i of ids)bar.append(button(prompts[i],()=>ask(prompts[i])));
     out.append(el('p','Follow up','ix-notes'),bar)
   };
   const evidence=()=>button('Open evidence',()=>open('sources'));
   const play=()=>button('Watch the feature',()=>open('feature'));
   const original=()=>clip?button('Chapter '+(f.beat+1)+' · '+(clip.title||f.cue),()=>chapter(ctx,f.beat,out)):null;
   if(/\b(accuracy|accurate|certain|reliable|estimate[ds]?|confidence|uncertain|trust)\b/i.test(query)){
     const score=item.referenceOverlap;
     const basis=item.estimate?'The Atlas outline is an estimate. ':'This is an illustrated reconstruction. ';
     const ref=item.referenceSource==='cad'?'a projection of the same CAD geometry':item.referenceSource==='profile'?'a drawing based on the same profile':'the matched Atlas drawing';
     const flag=score<.90?' This falls below the 90% review threshold.':'';
     const answer=Number.isFinite(score)?'The model silhouette overlaps '+ref+' by '+(score*100).toFixed(1)+'%.'+flag+' This measures consistency within Atlas. Check the cited dimensions separately.':'No suitable outline is available for comparison. Check individual dimensions in the exhibit record.';
     show('Drawing review',basis+answer,link('Review outline',k,'sources&review=1'),evidence());
     related(1,5);return
   }
   if(/\b(dimensions|size|how big|how large)\b/i.test(query)){
     const model=await getModel(k).catch(()=>null);if(token!==seq)return;
     if(model){
       const fmt=n=>Number((n/.3048).toFixed(2))+' ft ('+Number(n.toFixed(2))+' m)';
       const [x,y,z]=model.extent;
       show('Model bounds · Atlas comparison mesh','Length '+fmt(x)+', width '+fmt(z)+' and height '+fmt(y)+'. These values describe the displayed model in this pose. Check the specification sheet for published dimensions.',button('Compare at scale',()=>open('scale')),evidence());
       related(2,5);return
     }
   }
   if(/\b(sources?|citations?|bibliography|evidence|references?)\b/i.test(query)){
     show('Sheet bibliography','These references belong to the whole exhibit. Check an individual specification for its supporting citation.',evidence());
     for(const a of sources.slice(0,4)){const row=el('p',null,'ix-notes');row.append(sourceLink(a));out.append(row)}
     related(2,3);return
   }
   if(f&&/\bchapter\b/i.test(query)){
     show('Original scene · '+f.cue,clean(clip?.caption)||f.lines.join(' '),original(),play());
     related(0,5);return
   }
   if(f&&(query===prompts[0]||/signature|stand.?out|special|unique|next.?gen|distinctive|highlight|best feature/i.test(query)||guidePrompts[k]?.[1].test(query))){
     show(f.title,f.lines.join(' '),play(),original());
     out.append(el('p','From the Atlas feature script · '+f.cue,'ix-notes'));
     related(3,1,2);return
   }
   if(/\bhistory\b/i.test(query)&&events[k]?.length){
     const points=events[k];
     for(const i of new Set([0,Math.floor(points.length/2),points.length-1])){
       const [date,story]=points[i];show('Milestone · '+date,story)
     }
     out.append(button('Open design history',()=>open('evolution')));related(0,5);return
   }
   const seen=new Set();
   const put=(tag,text,action,weight=0,ref=null)=>{
     text=clean(text);if(!text||seen.has(text))return;seen.add(text);
     const search=new Set(words(tag+' '+text)),matches=terms(query).filter(w=>search.has(w));
     if(!matches.length)return;
     const score=matches.length*5+matches.filter(w=>words(tag).includes(w)).length*3+weight;
     rows.push({tag,text,action,score,ref})
   };
   chapters.forEach((v,i)=>put('Chapter '+(i+1)+' · '+(v.title||''),v.caption,button('Open chapter',()=>chapter(ctx,i,out))));
   for(const row of document.querySelectorAll('#specs tr,#accTab tr')){
     if(row.closest('thead'))continue;
     const cells=Array.from(row.cells,a=>clean(a.innerText||a.textContent));if(cells.length<2)continue;
     const a=row.querySelector('a[href^="https://"],a[href^="http://"]');
     put(cells[0],cells.slice(1).join('  ·  '),evidence(),1,a&&sourceLink(a))
   }
   for(const [date,event] of events[k]||[])put('Milestone · '+date,event,button('Open design history',()=>open('evolution')),/when|year|first|date/i.test(query)?3:0);
   if(f)put(f.title,f.lines.join(' '),play());
   if(!rows.length)show('No matching passage','Try a part name or a short phrase. The bibliography may contain more information.',evidence());
   for(const row of rows.sort((a,b)=>b.score-a.score).slice(0,4))show(row.tag,row.text,row.action,row.ref);
   related(0,2,5)
 };
 form.onsubmit=e=>{e.preventDefault();ask(q.value.trim())};
 for(const [i,title] of ['Signature feature','Dimensions','Accuracy','History','Sources'].entries())hot.append(button(title,()=>ask(prompts[[0,1,2,4,5][i]])));
 list.append(el('p','Select a question or enter your own.','ix-notes'));
 for(const text of prompts)list.append(button(text,()=>ask(text)));
 list.append(button('Explore design history',()=>open('evolution')),button('Check original sources',()=>open('sources')));
 ask(prompts[0]);return ()=>{seq++}
}
// Branches refer to the individual records in milestones.json. They group
// documented prototypes, ships or flights within the selected program.
const programs={
 'a-01':['Advanced Tactical Fighter',['YF-22',1],['YF-23',2],['F-22',3],['Raptor 2.0 model',11]],
 'a-02':['Raider test aircraft',['First flight',7],['Second aircraft',9],['Operational testing',12]],
 'a-05':['Collaborative Combat Aircraft',['YFQ-42A',4],['YFQ-44A',5],['YFQ-48A',13]],
 'a-10':['Joint Strike Fighter · F-35B',['BF-1',1],['First vertical landing',2],['BF-105',12]],
 'p-17':['KAAN prototypes',['P0',0],['Three prototypes',1],['P1',2]],
 'x-04':['X-37 program',['X-37A',2],['X-37B',3],['OTV-6',8],['OTV-7',10],['OTV-8',13]],
 's-03':['Seawolf class',['Seawolf',2],['Connecticut',3],['Jimmy Carter',6]],
 's-05':['Ford class',['Ford',0],['Kennedy',7],['Enterprise',16],['Doris Miller',14]],
 's-06':['Zumwalt class',['Zumwalt',4],['Michael Monsoor',13],['Lyndon B. Johnson',14]],
 'p-24':['A26 class',['Blekinge',3],['Skåne',4]],
 'p-30':['F-110 class',['Bonifaz',0],['Roger de Lauria',1]]
};
function program(id,events){
 const [title,...items]=programs[id],box=el('section',null,'fx-program'),nodes=el('div'),detail=el('p');
 detail.setAttribute('aria-live','polite');box.append(el('b',title),nodes,detail);
 for(const [label,index] of items){
   const b=button(label,()=>{
     for(const node of nodes.children)node.ariaPressed=String(node===b);
     const [date,story]=events[index];detail.replaceChildren(el('strong',date+'  ·  '),document.createTextNode(story))
   });
   nodes.append(b)
 }
 nodes.firstElementChild.click();return box
}
export function evolution(ctx,host,catalog,open){
 const k=ctx.id,section=el('div',null,'fx-research'),tree=el('article'),aside=el('aside'),pickerA=picker(catalog,k,'Design history'),target=el('div'),branches=el('div',null,'fx-branches');
 const select=label(el('select'),'Compare design families');
 for(const [value,title] of [['same','Same category'],['kind','Similar forms'],['nation','Same program origin']])select.add(new Option(title,value));
 tree.append(el('small','DESIGN EVOLUTION'),el('h2','From concept to milestones'),pickerA,target);
 aside.append(el('h3','Follow a design thread'),select,el('p','Explore a common feature, category or origin. These connections do not imply direct descent.'),branches);section.append(tree,aside);host.append(section);
 let active=true;
 Promise.all([history(),features()]).then(([dates,entries])=>{
   if(!active)return;
   const draw=()=>{
     const id=pickerA.value,item=catalog[id];
     target.replaceChildren(el('h3',name(catalog,id)),el('p',entries[id].title),link('Watch signature feature',id),el('br'),link('Compare generations',id,'generations'));
     if(programs[id])target.append(program(id,dates[id]));
     const line=el('ol',null,'fx-tree');target.append(line);
     for(const [date,text] of dates[id]){
       const li=el('li');li.append(el('b',date),el('span',text));
       if(/planned|projected|targeted|expected|proposed|forecast|earliest/i.test(text)||Number(date.match(/\d{4}/)?.[0])>2026)li.className='fx-future';
       line.append(li)
     }
     const peers=Object.keys(catalog).filter(j=>id!==j&&(select.value==='nation'?catalog[j].origin===item.origin:select.value==='kind'?entries[id].kind===entries[j].kind:catalog[j].group===item.group));
     branches.replaceChildren();if(!peers.length)branches.append(el('p','No matching designs. Choose another grouping.'));
     for(const other of peers){
       const row=el('div'),b=button(name(catalog,other),()=>{pickerA.value=other;draw();host.scrollTop=0});
       const pair=link('Compare',id,'scale&with='+other);row.append(b,el('small',entries[other].title),pair);branches.append(row)
     }
   };
   pickerA.onchange=select.onchange=draw;draw()
 }).catch(()=>target.textContent='Reconnect to reload the milestone index.');
 return ()=>{active=false}
}

export function scale(ctx,host,catalog,show){
 const k=Object.hasOwn(catalog,ctx.session.first)?ctx.session.first:ctx.id,other=ctx.session.second||ctx.session.query.get('with');
 const ids=[k,(Object.hasOwn(catalog,other)&&other!==k)?other:({'a-01':'p-17','a-10':'a-01','s-01':'s-03','p-17':'a-01','x-04':'a-23'}[k]||Object.keys(catalog).find(x=>x!==k&&catalog[x].group===catalog[k].group)||'a-01')];
 const remembered=ctx.session.scaleSelection;
 if(remembered?.ids.length)ids.splice(0,ids.length,...remembered.ids);
 const sizes=el('table',null,'v7-scale-table');sizes.ariaLabel='Model dimensions at a shared scale';
 const stage=el('section',null,'fx-scale'),tools=el('div',null,'fx-controls'),rows=el('div',null,'fx-pick'),canvas=el('canvas'),describe=el('div',null,'fx-notes'),stats=el('p');
 canvas.setAttribute('role','img');canvas.ariaLabel='Same-scale model comparison with ground references';
 const plane=label(el('select'),'Projection'),ref=label(el('select'),'Scale reference');
 for(const [key,text] of [['side','Side'],['plan','Overhead'],['front','Front']])plane.add(new Option(text,key));
 const refs=[['Person · 6 ft',1.8288],['Passenger car · 15 ft',4.572],['Football field · 120 yd',109.728],['100 m track',100]];
 refs.forEach(([text],n)=>ref.add(new Option(text,n)));
 const plus=button('Add exhibit',()=>{const j=Object.keys(catalog).find(x=>!ids.includes(x)&&catalog[x].group===catalog[ids[0]].group)||Object.keys(catalog).find(x=>!ids.includes(x));ids.push(j);populate();draw()});
 const go=button('Compare in 3D',()=>{
   const {session}=ctx;
   [session.first,session.second]=ids;
   session.pose={view:plane.value,wipe:50,guide:['person','car','field',''][+ref.value],print:false,cut:100,zoom:1,panX:0,panY:0,stack:false,focused:false};
   show('compare')
 },'fx-go');
 if(remembered){plane.value=remembered.plane;ref.value=remembered.ref}
 let n=0,closed=false,metric=remembered?.metric??ctx.read('metric',false);
 const units=button(metric?'Metres':'Feet',()=>{metric=!metric;units.textContent=metric?'Metres':'Feet';draw()});
 const pairs=[
   ['a-10','a-01','plan','F-35B and F-22A','Look behind the canopies for the space occupied by the F-35B lift fan. Compare the outlines of the two tails.'],
   ['a-02','a-01','front','B-21 and F-22A','Follow the upper edges of the aircraft. The B-21 has no vertical fins, while the F-22A has two.'],
   ['l-04','a-14','plan','MV-75 and X-76','Compare the rotor positions at the wingtips. Play the highlights to see how each design changes in flight.'],
   ['x-04','a-23','side','X-37B and X-59','Trace the nose profiles. Compare the compact spaceplane with the long, slender X-59.'],
   ['s-05','s-06','plan','Ford and Zumwalt','Follow the edge of the flight deck and the hull beneath it. Compare that outline with the narrower destroyer.'],
   ['s-08','s-07','plan','Manta Ray and Orca','Compare the wide gliding surfaces of Manta Ray with the long, narrow hull of Orca.']
 ];
 const pair=label(el('select'),'Suggested comparisons'),prompt=el('p');
 pair.add(new Option('Suggested comparisons',''));
 pairs.forEach(([a,b,view,name],i)=>pair.add(new Option(name,i)));
 pair.onchange=()=>{
   if(!pair.value){prompt.hidden=true;return}
   const [a,b,view]=pairs[+pair.value];ids.splice(0,ids.length,a,b);plane.value=view;populate();draw()
 };
 tools.append(plus,plane,ref,units,go,pair);
 stage.append(el('small','SCALE EXPLORER'),el('h2','Compare at the same scale'),rows,tools,prompt,canvas,stats,sizes,describe);host.append(stage);
 function populate(){
   const i=ids.length===2?pairs.findIndex(([a,b])=>ids[0]===a&&ids[1]===b):-1;
   pair.value=i<0?'':String(i);prompt.hidden=i<0;prompt.textContent=pairs[i]?.[4]||'';
   rows.replaceChildren();
   ids.forEach((id,i)=>{
     const sel=picker(catalog,id,'Exhibit '+(i+1)),box=el('div');
     Array.from(sel.options).forEach(o=>o.disabled=o.value!==id&&ids.includes(o.value));
     sel.onchange=()=>{ids[i]=sel.value;populate();draw()};box.append(sel);
     if(i>=2)box.append(button('Remove',()=>{ids.splice(i,1);populate();draw()}));rows.append(box)
   });plus.disabled=ids.length>=4;
   go.textContent=ids.length>2?'Compare first two in 3D':'Compare in 3D'
 }
 const len=v=>Number((metric?v:v/.3048).toFixed(2))+(metric?' m':' ft');
 async function draw(){
   const turn=++n;
   try{
     const [library,...group]=await Promise.all([features(),...ids.map(getModel)]);
     if(turn!==n||closed)return;
     const top=plane.value==='plan',front=plane.value==='front',axis=front?2:0;
     const w=Math.max(260,Math.min(1440,stage.clientWidth)),space=w<520?20:35,i=+ref.value,r=refs[i][1];
     const max=Math.max(r,...group.map(x=>x.extent[axis]));
     const hmax=Math.max(i===0?r:0,...group.map(x=>x.extent[top?2:1]));
     const scale=Math.min((w-2*space)/max,Math.min(255,w*.46)/hmax);
     const size=Math.max(98,hmax*scale+56),h=size*ids.length+Math.max(94,i===0?r*scale+69:0);
     const dpr=Math.min(devicePixelRatio,1.7);canvas.width=Math.floor(w*dpr);canvas.height=Math.floor(h*dpr);
     const g=canvas.getContext('2d');g.scale(dpr,dpr);
     g.fillStyle='#071624';g.fillRect(0,0,w,h);g.strokeStyle='#23374a';g.lineWidth=1;
     for(let x=space;x<=w-space+1;x+=Math.max(15,(w-2*space)/20)){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}
     describe.replaceChildren();
     const heading=sizes.createTHead();heading.replaceChildren();
     const labels=heading.insertRow();
     for(const title of ['Model','Length','Width','Height']){
       const column=el('th',title);column.scope='col';labels.append(column)
     }
     const body=sizes.tBodies[0]||sizes.createTBody();body.replaceChildren();
     group.forEach((model,j)=>{
       const id=ids[j],item=catalog[id],ext=model.extent;
       const summary=body.insertRow(),row=el('th',(item.estimate?'≈ ':'')+id.toUpperCase());
       row.scope='row';summary.append(row);
       for(const val of [ext[0],ext[2],ext[1]])summary.append(el('td',len(val)));
       const width=ext[axis]*scale,y=j*size;
       g.fillStyle='#dae7ee';g.font='600 14px system-ui';g.textAlign='left';g.fillText(name(catalog,id),space,y+23,w-2*space-92);
       g.fillStyle='#ffd48e';g.font='13px monospace';g.textAlign='right';g.fillText((item.estimate?'≈ ':'')+len(ext[axis]),w-space,y+23,90);
       project(canvas,model,space+width/2,y+size/2+10,Math.max(6,width+5),Math.max(6,ext[top?2:1]*scale+5),scale,front?Math.PI/2:0,top?Math.PI/2:0);
       g.fillStyle='#3c5569';g.fillRect(space,y+size-8,width,1);
       const card=el('article'),delta=ext[axis]-group[0].extent[axis];
       const relative=j===0?'Reference '+(front?'width':'length')+' · '+len(ext[axis]):
         (Math.abs(delta)<.005?'Same '+(front?'width':'length')+' as ':len(Math.abs(delta))+' '+(front?(delta>0?'wider':'narrower'):(delta>0?'longer':'shorter'))+' than ')+ids[0].toUpperCase();
       card.append(el('small',id.toUpperCase()+'   /   '+(item.estimate?'ESTIMATE':'MODEL')),el('h3',library[id].title),el('strong',relative),el('p',library[id].lines[0]),link('Play highlight',id));describe.append(card)
     });
     const base=h-19,x=space,span=r*scale;
     g.fillStyle='#fed593';g.textAlign='left';g.font='13px system-ui';g.fillText(refs[i][0]+'   ·   shared scale',space,size*ids.length+23,w-2*space);
     if(!i){
       g.save();g.translate(x+span*.21,base);
       g.fillRect(-span*.21,0,span*.42,1);g.fillRect(-span*.21,-span,span*.42,1);
       g.fillRect(-span*.21,-span,1,span);
       g.beginPath();g.arc(0,-span*.93,span*.07,0,Math.PI*2);g.fill();
       g.beginPath();g.moveTo(-.072*span,-.84*span);g.lineTo(.072*span,-.84*span);g.lineTo(.054*span,-.46*span);g.lineTo(-.054*span,-.46*span);g.fill();
       g.lineCap='round';g.strokeStyle=g.fillStyle;g.lineWidth=span*.053;
       for(const s of [-1,1]){
         g.beginPath();g.moveTo(span*s*.064,-span*.81);g.lineTo(span*s*.135,-span*.52);
         g.moveTo(span*s*.034,-span*.49);g.lineTo(span*s*.079,-span*.028);g.stroke()
       }
       g.restore()
     }else{g.fillRect(x,base,span,2);g.fillRect(x,base-6,1,14);g.fillRect(x+span,base-6,1,14)}
     if(i===1){g.fillRect(x,base-19,span,10);g.fillRect(x+.23*span,base-28,span*.51,10);for(const a of [.18,.82]){g.beginPath();g.arc(x+a*span,base-8,Math.min(8,.075*span),0,Math.PI*2);g.fill()}}
     if(i>1)for(let t=0;t<=(i===2?12:10);t++)g.fillRect(x+t*span/(i===2?12:10),base-23,1,22);
     const [a,b]=group.map(x=>x.extent[axis]);
     const ratio=a/b,dimension=front?'width':'length',factor=ratio>=.01?ratio.toFixed(2):ratio.toPrecision(2);
     const plans=group.map((v,j)=>({id:ids[j].toUpperCase(),value:v.extent[axis]})).sort((a,b)=>b.value-a.value);
     const spread=plans.length>2?' Across the group, '+plans[0].id+' and '+plans.at(-1).id+' differ most in '+dimension+'.':'';
     stats.textContent=ids[0].toUpperCase()+' is '+factor+'× the model '+dimension+' of '+ids[1].toUpperCase()+'. Difference in '+dimension+' is '+len(Math.abs(a-b))+'.'+spread+' Dimensions reflect the model envelopes. The ≈ symbol marks estimates.';
   }catch{if(!closed&&turn===n)stats.textContent='This comparison needs each model saved or an internet connection.'}
 }
 plane.onchange=ref.onchange=draw;populate();draw();
 let lastWidth=0;const ro=new ResizeObserver(()=>{if(lastWidth!==stage.clientWidth){lastWidth=stage.clientWidth;draw()}});ro.observe(stage);
 return ()=>{closed=true;n++;ro.disconnect();ctx.session.scaleSelection={ids,plane:plane.value,ref:ref.value,metric}}
}
