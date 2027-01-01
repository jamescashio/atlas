/* The study dialog is lazy. No WebGL context, comparison mesh or extra Three.js copy on page load. */
import {viewer,trace} from './view.js?v=22';
import {entries,choose,calls} from './exhibit.js?v=20';
let files;
const root=new URL('./',import.meta.url).href;
function library(){
 if(files)return files;
 const styles=['study.css','nav.css','documentary.css','director.css','calibrate.css','duet.css','museum9.css','phase10.css','phase11.css','phase12.css','evidence.css','globe.css','finder.css','pegasus-museum.css'].map(file=>{
   const link=document.createElement('link');link.rel='stylesheet';link.href=root+file+'?v='+(['finder.css','pegasus-museum.css'].includes(file)?21:20);return link
 });
 const ready=styles.map(link=>new Promise((ok,no)=>{link.onload=ok;link.onerror=no;document.head.append(link)}));
 return files=Promise.all([fetch(root+'catalog.json?v=20').then(r=>r.json()),...ready]).then(r=>r[0]).catch(e=>{files=null;styles.forEach(link=>link.remove());throw e});
}
const node=(tag,cls,text)=>{
 const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;
};
const btn=(name,fn,cls='')=>{
 const b=node('button',cls,name);b.type='button';b.onclick=fn;return b;
};
function titleOf(svg){
 return svg.closest('.panel')?.querySelector('h2,h3')?.textContent.trim().split('·')[0].trim().slice(0,62)||svg.ariaLabel||svg.id;
}

export async function open(ctx,page){
 const {id,chapters,jump,read,save,recent,session}=ctx;
 const catalog=await library(),self=catalog[id];
 if(!self||document.querySelector('#atlas-study'))return;
 const tour=chapters();
 if(tour?.on)tour.stop(false);
 const dialog=node('dialog');dialog.id='atlas-study';dialog.setAttribute('aria-labelledby','as-title');
 dialog.innerHTML='<header class="mx-pages v7-nav"><div class="as-head"><div class="as-name"><b></b><strong id="as-title"></strong></div><nav aria-label="Study tools"></nav><button class="as-close" type="button" aria-label="Close study" title="Close study · Escape">×</button></div><div class="v7-ribbon"><nav aria-label="More study tools" id="v7-tools"></nav></div></header><div class="as-content"></div>';
 const q=s=>dialog.querySelector(s),head=q('nav'),content=q('.as-content');
 const brand=node('a','pg-atlas');
 brand.href='/atlas/';brand.title='Atlas home';brand.ariaLabel='Atlas home';
 brand.innerHTML='<img src="/atlas/study/pegasus-wordmark.svg" alt=""><span>Atlas</span>';
 q('.as-head').prepend(brand);
 q('.as-name b').textContent=id.toUpperCase();
 q('#as-title').textContent=self.name;
 q('#as-title').title=self.name;
 const symbol=path=>{
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
   const line=document.createElementNS(svg.namespaceURI,'path');
   line.setAttribute('d',path);svg.append(line);return svg
 };
 const panel=btn('',()=>setWide(!dialog.classList.contains('pg-wide')),'pg-panel-toggle');
 panel.append(symbol('M5 3.5h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2v-13q0-2 2-2ZM15 4v16'));
 function setWide(wide){
   dialog.classList.toggle('pg-wide',wide);
   panel.ariaExpanded=String(!wide);
   panel.ariaLabel=panel.title=wide?'Show inspector':'Hide inspector'
 }
 q('.as-close').before(panel);
 const star=btn('',()=>{
   if(!ctx.favorite(id)){star.title='Browser storage is unavailable';return}
   mark();
   if(session.tab==='library')show('library');
 },'as-star');
 function mark(){
   const yes=ctx.favorites().includes(id);
   star.setAttribute('aria-pressed',String(yes));star.textContent=yes?'★':'☆';
   star.title=yes?'Remove this sheet from favorites':'Add this sheet to favorites';
   star.setAttribute('aria-label',star.title);
 }
 mark();q('.as-name').append(star);
 const refresh=e=>{if(e.key==='atlas.fav'){mark();if(session.tab==='library')show('library')}};
 addEventListener('storage',refresh);
 const labels={museum:'Museum',compare:'Compare',draw:'Drawings',tour:'Chapters',timeline:'Timeline',library:'Library'};
 const rooms={passport:'Passport',generations:'Generations',floor:'Museum floor',inside:'Inside',feature:'Watch',view:'Explore',engineer:'Engineer',quiz:'Quiz',search:'Search',tours:'Discover',sources:'Evidence',hall:'Walk',curator:'Curator',evolution:'Evolution',shelf:'My collection',map:'Origins',scale:'Scale',duet:'Side by side',documentary:'Documentary'};
 const sections={view:['inside','draw','sources','map'],feature:['documentary','tour','duet'],engineer:['inside','draw','generations'],compare:['duet','generations','scale','draw']};
 const tools=q('#v7-tools'),ribbon=q('.v7-ribbon'),trail=[];
 let here=null;
 const previous=btn('‹ Back',()=>{
   const target=trail.pop();if(target)show(target.name,target.room,true)
 },'v7-back');
 previous.ariaLabel='Back to previous view';ribbon.prepend(previous);
 const more=btn('All tools',()=>expand(!ribbon.classList.contains('v7-open')),'v7-all');
 more.setAttribute('aria-controls',tools.id);ribbon.append(more);
 function expand(on){
   ribbon.classList.toggle('v7-open',on);more.ariaExpanded=String(on);more.textContent=on?'Less':'All tools'
 }
 function control(key,parent){
   const room=Object.hasOwn(rooms,key);
   const b=btn(room?rooms[key]:labels[key],()=>room?show('museum',key):show(key));
   if(room)b.dataset.room=key;else b.dataset.tab=key;
   parent.append(b);return b
 }
 const glyphs={
   view:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10',
   feature:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM10 8l6 4-6 4Z',
   engineer:'M2 7h4m4 0h12M2 17h12m4 0h4M6 4h4v6H6zM14 14h4v6h-4z',
   compare:'M3 5h6v14H3zM15 5h6v14h-6zM12 2v20'
 };
 for(const key of Object.keys(sections))control(key,head).prepend(symbol(glyphs[key]));
 const shortcuts=['search','library','tours','map','quiz','passport','documentary','duet','draw','tour','timeline','scale','hall','curator','evolution','sources','shelf','inside','floor','generations'];
 const buttons=Object.fromEntries(shortcuts.map(k=>[k,control(k,tools)]));
 function syncNav(mode,room){
   const current=room||mode,focus=document.activeElement;
   const stage=['view','feature','engineer','inside'].includes(current);
   panel.hidden=!stage;dialog.classList.toggle('pg-stage',stage);setWide(false);
   const restore=tools.contains(focus)||focus===previous;
   const active=sections[current]?current:({inside:'view',draw:'view',tour:'feature',duet:'compare',documentary:'feature',scale:'compare',sources:'view',evolution:'compare',generations:'compare',passport:'view',curator:'view'})[current]||'view';
   for(const b of head.children)b.ariaPressed=String((b.dataset.tab||b.dataset.room)===active);
   previous.hidden=!trail.length;
   const order=[...new Set([current,'search',...sections[active],...shortcuts])];
   for(const key of order){
     const b=buttons[key];if(!b)continue;
     b.ariaPressed=String(key===current);tools.append(b)
   }
   // Five links stay on the bar. The rest wait under All tools.
   [...tools.children].forEach((b,i)=>b.classList.toggle('v7-more',i>4));
   expand(false);tools.scrollLeft=0;
   if(restore)(focus.hidden?head.querySelector('[aria-pressed=true]'):focus)?.focus({preventScroll:true})
 }
 let done=()=>{},turn=0;
 const close=()=>dialog.close();
 const goTo=el=>{close();requestAnimationFrame(()=>jump(el))};
 function transcript(){
   const tour=chapters(),pos=read('cue.'+id,-1);
   let all=[];
   try{all=tour?.chapters?.()||[]}catch{}
   const wrap=node('div','as-list');
   const start=i=>{
     if(!Number.isInteger(i)||!all[i])return;
     const b=document.getElementById('tourBtn');if(!b||b.disabled)return;
     close();tour.startAt=i;b.click();
     if(!tour.on)tour.startAt=0;
     requestAnimationFrame(()=>jump(document.getElementById('v3dPanel')));
   };
   const bar=node('div','as-line');
   bar.append(node('h2',null,'Guided tour'),node('small',null,all.length+' chapters'));
   if(all.length){
     if(pos>=0&&all[pos])bar.append(btn('Resume '+(pos+1),()=>start(pos),'as-active'));
     bar.append(btn('Play from start',()=>start(0)));
     const film=btn('Cinematic camera',()=>{save('cinema',!read('cinema',true));syncCamera()});
     const reduce=matchMedia('(prefers-reduced-motion:reduce)');
     function syncCamera(){
       film.disabled=reduce.matches;film.ariaPressed=String(!film.disabled&&read('cinema',true));
       film.textContent=film.disabled?'Reduced motion':film.ariaPressed==='true'?'Cinematic camera':'Standard camera';
     }
     syncCamera();bar.append(film);
     if(window.argusVoice){
       const toggle=btn('',()=>{window.argusVoice();sync()});
       function sync(){const on=document.querySelector('.chr-voice')?.getAttribute('aria-pressed')==='true';
         toggle.textContent=on?'Voice on':'Voice off';toggle.setAttribute('aria-pressed',String(on))}
       sync();bar.append(toggle);
     }
   }
   wrap.append(bar);
   if(!all.length){
     const status=node('p',null,'Loading the guided tour…');wrap.append(status);
     let tries=0;
     const timer=setInterval(()=>{
       if(++tries>60){
         clearInterval(timer);
         status.textContent='The guided tour could not load. Drawings and Explore are still available.';
         wrap.append(btn('Retry',()=>show('tour')));return;
       }
       try{if(chapters()?.chapters?.()?.length)show('tour')}catch{}
     },250);
     done=()=>clearInterval(timer);
   }
   for(const [i,b] of all.entries()){
     const row=btn('',()=>start(i),'as-row');
     row.setAttribute('aria-label','Play chapter '+(i+1)+' · '+b.title);
     if(i===pos)row.classList.add('as-mark');
     const info=node('span');
     info.append(node('strong',null,b.title||'Chapter '+(i+1)),node('span',null,b.caption));
     row.append(node('b',null,String(i+1).padStart(2,'0')),info,node('i',null,'▶'));
     wrap.append(row);
   }
   content.append(wrap);
 }
 function explore(){
   const wrap=node('div','as-list');
   const list=(title,keys,parent=wrap)=>{
     const group=node('div','as-links');
     for(const k of keys){
       if(!catalog[k]||k===id)continue;
       const a=node('a');a.href='/atlas/'+k+'/';
       a.append(node('b',null,k.toUpperCase()),node('strong',null,catalog[k].name),node('span',null,'↗'));
       group.append(a);
     }
     if(group.children.length)parent.append(node('h2',null,title),group);
   };
   const bar=node('div','as-line');
   const search=node('input','as-search');
   search.type='search';search.placeholder='Find a sheet by code or name';search.ariaLabel=search.placeholder;
   const results=node('div');results.setAttribute('aria-live','polite');
   const browse=node('div');
   wrap.append(search,results,browse);
   const keys=Object.keys(catalog);
   const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]/g,'');
   const names=keys.map(k=>[k,fold([k,catalog[k].name,catalog[k].subject||''].join(' '))]);
   search.oninput=()=>{
     const parts=search.value.trim().split(/\s+/).map(fold).filter(Boolean);
     results.replaceChildren();browse.hidden=!!parts.length;
     if(!parts.length)return;
     const matches=names.filter(([k,name])=>k!==id&&parts.every(p=>name.includes(p))).map(a=>a[0]);
     if(!matches.length)results.append(node('p',null,'No other sheets match your search.'));
     else list(matches.length+' matching '+(matches.length===1?'sheet':'s'),matches,results);
   };
   search.onkeydown=e=>{if(e.key==='Enter')results.querySelector('a')?.click()};
   if(session.search){session.search=false;requestAnimationFrame(()=>search.focus())}
   const pos=keys.indexOf(id);
   const nav=node('div','as-line as-near');
   for(const [label,k] of [['‹ Previous',keys[pos-1]],['Next ›',keys[pos+1]]]){
     if(!k)continue;
     const a=node('a',null,label+'  '+k.toUpperCase()+' · '+catalog[k].name);a.href='/atlas/'+k+'/';nav.append(a);
   }
   browse.append(nav);
   bar.append(node('h2',null,'On this sheet'),node('small',null,'Press / on a sheet to search'));
   browse.append(bar);
   const grid=node('div','as-line');
   for(const a of document.querySelectorAll('.w96-nav a')){
     const e=document.getElementById(a.hash.slice(1));
     if(e)grid.append(btn(a.innerText,()=>goTo(e)));
   }
   browse.append(grid);
   const saved=ctx.bookmark();
   if(saved){
     const actions=node('div','as-line');
     actions.append(btn('Open saved view · '+saved.split('/')[2].toUpperCase(),()=>ctx.goDirect(saved)),btn('Forget view',()=>{save('bookmark','');show('library')}));
     browse.append(actions);
   }
   list('Favorites',ctx.favorites(),browse);
   const visited=recent().filter(k=>k!==id);
   if(visited.length){
     list('Recently viewed',visited,browse);
     browse.append(btn('Clear history',()=>{save('recent',[]);save('last-film',null);save('passport',{});try{localStorage.removeItem('atlas.seen')}catch{}show('library')}));
   }
   const similar=Object.keys(catalog).filter(k=>catalog[k].group===self.group&&k!==id)
     .sort((a,b)=>Math.abs(self.ft-catalog[a].ft)-Math.abs(self.ft-catalog[b].ft)).slice(0,8);
   list('Related sheets',similar,browse);
   content.append(wrap);
 }

 function draw(startPlate=false){
   const drawings=[...document.querySelectorAll('.panel .scroller svg')].filter(s=>s.id&&!s.closest('dialog'));
   if(!drawings.length){content.append(node('p',null,'Use Explore for the individual sections on this sheet.'));return}
   const controls=node('div','as-line as-ctrl'),pick=node('select'),surface=node('div','as-paper'),stage=node('div','as-scroll');
   const note=node('div','as-foot');
   const selected=()=>session.part??session.query.get('part');
   const choice=btn('Focus in 3D',()=>{
     const n=selected();if(!n)return;
     if(!choose(n)){choice.textContent='Model loading…';setTimeout(()=>{choice.textContent='Focus in 3D'},1100);return}
     goTo(document.getElementById('v3dPanel'));
   },'as-return');
   choice.hidden=true;
   pick.ariaLabel='Select drawing';
   drawings.forEach((svg,i)=>pick.add(new Option((i+1)+' · '+titleOf(svg),i)));
   if(self.mesh)pick.add(new Option('Model views · plan, side and front','model'));
   const requested=session.query.get('drawing');
   if(requested&&session.drawing==null){
     const index=drawings.findIndex(s=>s.id===requested);
     if(index>=0)session.drawing=index;
   }
   if(self.mesh&&startPlate)pick.value='model';
   else if(drawings[session.drawing])pick.value=String(session.drawing);
   let s,zoom=1,cleanup=()=>{},ticket=0;
   const model=btn('Model views',()=>{pick.value=pick.value==='model'?String(session.drawing||0):'model';change()});
   model.hidden=!self.mesh;
   const print=btn('Print',()=>window.print());
   const visit=btn('View on sheet',()=>goTo(s.closest('.panel')));
   stage.tabIndex=0;stage.setAttribute('aria-label','Drawing. Use plus or minus to zoom, arrow keys to pan and 0 to fit.');
   function scale(to=zoom,x=stage.clientWidth/2,y=stage.clientHeight/2){
     const prev=zoom;zoom=Math.min(6,Math.max(1,to));
     const left=(stage.scrollLeft+x)*zoom/prev-x,top=(stage.scrollTop+y)*zoom/prev-y;
     surface.style.width=zoom*100+'%';surface.style.height=zoom*100+'%';
     stage.dataset.zoomed=String(zoom>1);stage.scrollTo(left,top);
     bigger.disabled=zoom>=6;smaller.disabled=zoom<=1;
     fit.textContent=zoom===1?'Fit':Math.round(zoom*100)+'%';
   }
   const bigger=btn('+',()=>scale(zoom*1.35));
   const smaller=btn('−',()=>scale(zoom/1.35));
   bigger.ariaLabel='Zoom in';smaller.ariaLabel='Zoom out';
   const reset=()=>{scale(1);stage.scrollTo(0,0)};
   const fit=btn('Fit',reset);fit.ariaLabel='Fit drawing to window';
   let drag;
   stage.onpointerdown=e=>{
     if(zoom===1||e.button||e.pointerType==='touch'||e.target.closest('.as-call'))return;
     e.preventDefault();stage.setPointerCapture(e.pointerId);stage.focus();
     drag=[e.clientX+stage.scrollLeft,e.clientY+stage.scrollTop];
   };
   stage.onpointermove=e=>{if(drag)stage.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY)};
   stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=()=>{drag=null};
   stage.ondblclick=e=>{
     const b=stage.getBoundingClientRect();
     if(zoom>1)reset();else scale(2.4,e.clientX-b.left,e.clientY-b.top);
   };
   stage.onwheel=e=>{
     if(!e.ctrlKey)return;
     e.preventDefault();const b=stage.getBoundingClientRect();
     scale(zoom*Math.exp(-.004*e.deltaY),e.clientX-b.left,e.clientY-b.top);
   };
   stage.onkeydown=e=>{
     if(['-','+','=','0'].includes(e.key)){e.preventDefault();if(e.key==='0')reset();else scale(zoom*(e.key==='-'?1/1.35:1.35))}
   };
   const units=btn('',()=>{
     const value=!(window.__unitsMode?window.__unitsMode()==='met':read('metric',false));
     save('metric',value);window.__setUnits?.(value?'met':'imp');change();
   });
   const share=btn('Copy link',async()=>{
     const u=new URL('/atlas/'+id+'/',location.origin),model=pick.value==='model';
     u.searchParams.set('study',model?'plate':'draw');
     if(!model)u.searchParams.set('drawing',s.id);
     if(!model&&overlay.ariaPressed==='true')u.searchParams.set('outline','1');
     if(!model&&!choice.hidden)u.searchParams.set('part',selected());
     try{await navigator.clipboard.writeText(u.href);share.textContent='Copied';setTimeout(()=>share.textContent='Copy link',1600)}
     catch{const input=node('input','as-url');input.readOnly=true;input.value=u.href;input.ariaLabel='Drawing link';share.after(input);input.select();input.onblur=()=>input.remove()}
   });
   const overlay=btn('3D outline',async()=>{
     if(overlay.ariaPressed==='true'){cleanup();cleanup=()=>{};overlay.ariaPressed='false';note.textContent=caption();return}
     const seq=++ticket;
     overlay.disabled=true;
     try{
       const result=await trace({...ctx,registration:self},s,surface,()=>seq===ticket);
       if(seq!==ticket)return;
       cleanup=result;overlay.ariaPressed='true';
       note.textContent=(session.ixMark?.key===s.id?'Gold marker · '+session.ixMark.label+' (approximate). ':'')+'Amber shows the model at the drawing’s scale. Outlines include visible fittings. Schematic shapes and poses can differ.';
     }catch{if(seq===ticket)note.textContent='This drawing does not have a compatible model projection.'}
     finally{overlay.disabled=false}
   });
   function caption(){return s.closest('.panel')?.querySelector('.phead p')?.textContent?.trim()||s.getAttribute('aria-label')||titleOf(s)}
   async function change(){
     const seq=++ticket;cleanup();cleanup=()=>{};reset();choice.hidden=true;
     const fromModel=pick.value==='model';
     const metric=window.__unitsMode?window.__unitsMode()==='met':read('metric',false);
     units.textContent=metric?'Use feet':'Use metres';
     surface.toggleAttribute('data-metric',fromModel);
     overlay.ariaPressed='false';
     session.tab=fromModel?'plate':'draw';
     if(!fromModel)session.drawing=Number(pick.value);
     visit.hidden=fromModel;print.disabled=fromModel;
     model.textContent=fromModel?'Original drawings':'Model views';
     if(fromModel){
       overlay.hidden=true;surface.replaceChildren();note.textContent='Preparing model views…';
       try{
         const {plate}=await import('./plate.js?v=22');
         if(ticket!==seq)return;
         const drawing=await plate(ctx,self,()=>seq===ticket);
         if(ticket!==seq)return;
         surface.replaceChildren(drawing);print.disabled=false;
         note.textContent=(self.profile?'Schematic based on the published profile. ':'')+'Plan, side and front use the same scale. Dimensions include visible fittings on the simplified model. For illustration only.';
       }catch(e){if(ticket===seq)note.textContent='Model views unavailable. Choose an original drawing above.'}
       return;
     }
     s=drawings[Number(pick.value)];
     overlay.ariaPressed='false';
     // The Virginia plan changes length with the selected block. The model depicts Block V.
     const box=s.viewBox.baseVal;
     const matchesBlock=id!=='s-01'||Math.abs(box.width+2*box.x-self.ft)<1;
     overlay.hidden=!(matchesBlock&&self.reg&&(s.hasAttribute('data-mpu')||self.sheetScale&&s.id===self.drawing)&&(
        self.reg==='ft'?['plan','side'].includes(s.id):self.reg==='elev'?['ga','plan'].includes(s.id):
        s.id===(self.drawing||'ga')&&(!self.drawingScale||Math.abs(1/s.dataset.mpu-self.drawingScale)<.02)));
     const clone=s.cloneNode(true);
     clone.classList.remove('rv-wait','rv-go','plotting','preplot');
     const ids=new Map();
     for(const n of [clone,...clone.querySelectorAll('[id]')]){if(!n.id)continue;ids.set(n.id,'as-print-'+n.id);n.id='as-print-'+n.id}
     for(const n of [clone,...clone.querySelectorAll('*')]){
       for(const {name,value} of [...n.attributes]){
         if(name.startsWith('on'))n.removeAttribute(name);
         else if(value.includes('#'))n.setAttribute(name,value.replace(/#([\w.-]+)/g,(m,x)=>ids.has(x)?'#'+ids.get(x):m));
       }
     }
     clone.querySelectorAll('[tabindex]').forEach(e=>e.removeAttribute('tabindex'));
     const source=[...s.querySelectorAll('*')];
     const markers=calls(id,s).map(([el,n])=>[source.indexOf(el),n]);
     const children=clone.querySelectorAll('*'),buttons=[];
     const highlight=n=>{
       session.part=n;
       let match=false;
       for(const [el,key] of buttons){
         el.classList.toggle('as-chosen',key===n);
         if(key===n)match=true;
       }
       const name=entries().find(e=>e.n===n)?.name;
       choice.hidden=!match;
       if(match){
         choice.textContent='Focus #'+n+' in 3D';choice.title=name||choice.textContent;
         if(name)note.textContent='#'+n+' · '+name+' — Select Focus to see this part on the live model.';
       }
     };
     for(const [i,n] of markers){
       const el=children[i];if(!el||!/^\d+$/.test(n))continue;
       el.removeAttribute('data-n');el.classList.remove('hl');el.classList.add('as-call');
       el.setAttribute('tabindex','0');el.setAttribute('role','button');
       el.setAttribute('aria-label','Locate part '+n+' '+(entries().find(x=>x.n===n)?.name||''));
       el.onclick=e=>{e.stopPropagation();highlight(n)};
       el.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();e.stopPropagation();highlight(n)}};
       buttons.push([el,n]);
     }
     clone.setAttribute('preserveAspectRatio','xMidYMid meet');clone.setAttribute('role',buttons.length?'group':'img');
     surface.replaceChildren(clone);
     note.textContent=caption();highlight(selected());
     if(!overlay.hidden&&seq===1&&(session.trace===s.id||session.query.get('outline')==='1'&&requested===s.id))overlay.click();
     session.trace='';
   }
   controls.append(pick,smaller,fit,bigger,overlay,choice,model,units,visit,share,print);
   stage.append(surface);content.append(controls,stage,note);
   pick.onchange=change;change();
   return ()=>{ticket++;cleanup()};
 }
 function show(name,target,returning=false){
   const mode=name==='plate'?'draw':Object.hasOwn(labels,name)?name:self.mesh?'compare':'draw';
   const choice=target||session.room||session.query.get('room')||(session.query.has('route')?'tours':'view');
   const room=mode==='museum'?(Object.hasOwn(rooms,choice)?choice:'view'):null;
   if(here&&!returning&&(here.mode!==mode||here.room!==room)){
     trail.push(here);if(trail.length>24)trail.shift()
   }
   // Watch and Engineer share one camera, WebGL scene, and sound mix.
   // Switching tabs must not discard a comparison or restart narration.
   const studio=['engineer','feature'],film=content.querySelector('.mx-page[data-studio]');
   if(film&&studio.includes(here?.room)&&studio.includes(room)){
     session.v7From='feature';session.v7Returning=returning;session.room=room;
     here={name,mode,room};syncNav(mode,room);content.scrollTop=0;
     film.dispatchEvent(new CustomEvent('atlas:mode',{detail:room}));return
   }
   done();done=()=>{};content.removeAttribute('data-metric');content.replaceChildren();content.dataset.tab=mode;const seq=++turn;
   session.tab=mode;session.visit?.(room);
   session.v7From=here?.room==='engineer'?'feature':here?.room;session.v7Returning=returning;
   if(room)session.room=room;
   here={name,mode,room};syncNav(mode,room);
   content.scrollTop=0;
   if(mode==='draw')done=draw(name==='plate')||done;
   if(mode==='tour')transcript();
   if(mode==='library')explore();
   if(mode==='museum'){
     import('./museum.js?v=24').then(m=>{
       if(seq===turn&&dialog.open)done=m.museum(ctx,content,catalog,show);
     }).catch(e=>{if(seq===turn){console.warn('Museum',e);content.textContent='Museum unavailable. Open 3D studio to inspect the model.'}});
   }
   if(mode==='timeline'){
     import('./history.js?v=20').then(m=>{
       if(seq===turn&&dialog.open)m.history(ctx,catalog,content);
     }).catch(()=>{if(seq===turn)content.textContent='Timeline unavailable. Open Explore to browse the collection.'});
   }
   if(mode==='compare'){
     const alive=()=>turn===seq&&dialog.open;
     viewer(ctx,content,catalog,alive,()=>show('plate'),drawing=>{
       const pages=[...document.querySelectorAll('.panel .scroller svg')].filter(s=>s.id&&!s.closest('dialog'));
       session.drawing=Math.max(0,pages.findIndex(s=>s.id===drawing));
       session.trace=drawing;session.part='';show('draw');
     }).then(dispose=>{
       if(alive())done=dispose;else dispose?.();
     }).catch(e=>{
       if(!alive())return;
       console.warn('Atlas 3D study',e);
       content.replaceChildren(node('p','as-message','The 3D viewer could not start. Try Drawings or return to the live model.'));
     });
   }
 }
 q('.as-close').onclick=close;
 const key=e=>{
   if(!dialog.open)return;
   if(dialog.classList.contains('xi-cinema')||dialog.classList.contains('mx-kiosk')||dialog.classList.contains('as-gallery')||dialog.querySelector('.as-ar[open]')||(e.key!=='Escape'&&e.target.closest('.as-wipe,.as-call')))return;
   if(e.key==='Escape'){
     e.stopImmediatePropagation();e.preventDefault();
     if(ribbon.classList.contains('v7-open')){expand(false);more.focus()}
     else if(dialog.classList.contains('as-immersive'))q('[data-act=focus]')?.click();else close();
     return;
   }
   if(e.target.closest?.('.as-search,.as-scroll,.mx')||e.target.tagName==='CANVAS')return;
   if(e.target.tagName!=='CANVAS'&&!e.target.closest('.as-scroll')&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&(e.key.length===1||/^Arrow/.test(e.key)))e.stopImmediatePropagation();
 };
 addEventListener('keydown',key,true);
 const outside=e=>{
   const r=dialog.getBoundingClientRect();
   return e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);
 };
 let hitBackdrop=false;
 dialog.addEventListener('pointerdown',e=>{hitBackdrop=outside(e)});
 dialog.addEventListener('click',e=>{if(hitBackdrop&&outside(e))close();hitBackdrop=false});
 dialog.addEventListener('close',()=>{
   turn++;done();removeEventListener('storage',refresh);removeEventListener('keydown',key,true);dialog.remove();
   document.documentElement.classList.remove('as-show');
 },{once:true});
 document.body.append(dialog);dialog.showModal();document.documentElement.classList.add('as-show');show(page);
}
