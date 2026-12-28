/* The study dialog is lazy. No WebGL context, comparison mesh or extra Three.js copy on page load. */
import {viewer,trace} from './view.js?v=2';
let files;
const root='/atlas/study/';
function library(){
 if(files)return files;
 const css=document.createElement('link');css.rel='stylesheet';css.href=root+'study.css?v=2';
 const ready=new Promise((ok,no)=>{css.onload=ok;css.onerror=no});document.head.append(css);
 return files=Promise.all([fetch(root+'catalog.json?v=2').then(r=>r.json()),ready]).then(r=>r[0]).catch(e=>{files=null;css.remove();throw e});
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
 dialog.innerHTML='<div class="as-head"><div class="as-name"><b></b><strong id="as-title"></strong></div><nav aria-label="Study tools"></nav><button class="as-close" type="button" aria-label="Close study" title="Close study · Escape">×</button></div><div class="as-content"></div>';
 const q=s=>dialog.querySelector(s),head=q('nav'),content=q('.as-content');
 q('.as-name b').textContent=id.toUpperCase()+'  /  STUDY';
 q('#as-title').textContent=self.name;
 const labels={compare:'3D studio',draw:'Drawings',tour:'Chapters',library:'Explore'};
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
   const list=(title,keys)=>{
     const group=node('div','as-links');
     for(const k of keys){
       if(!catalog[k]||k===id)continue;
       const a=node('a');a.href='/atlas/'+k+'/';
       a.append(node('b',null,k.toUpperCase()),node('strong',null,catalog[k].name),node('span',null,'↗'));
       group.append(a);
     }
     if(group.children.length)wrap.append(node('h2',null,title),group);
   };
   const bar=node('div','as-line');
   bar.append(node('h2',null,'On this sheet'));
   wrap.append(bar);
   const grid=node('div','as-line');
   for(const a of document.querySelectorAll('.w96-nav a')){
     const e=document.getElementById(a.hash.slice(1));
     if(e)grid.append(btn(a.innerText,()=>goTo(e)));
   }
   wrap.append(grid);
   const visited=recent().filter(k=>k!==id);
   if(visited.length){
     list('Recently viewed',visited);
     wrap.append(btn('Clear history',()=>{save('recent',[]);show('library')}));
   }
   const similar=Object.keys(catalog).filter(k=>catalog[k].group===self.group&&k!==id)
     .sort((a,b)=>Math.abs(self.ft-catalog[a].ft)-Math.abs(self.ft-catalog[b].ft)).slice(0,8);
   list('Related sheets',similar);
   content.append(wrap);
 }

 function draw(startPlate=false){
   const drawings=[...document.querySelectorAll('.panel .scroller svg')].filter(s=>s.id&&!s.closest('dialog'));
   if(!drawings.length){content.append(node('p',null,'Use Explore for the individual sections on this sheet.'));return}
   const controls=node('div','as-line as-ctrl'),pick=node('select'),surface=node('div','as-paper'),stage=node('div','as-scroll');
   const note=node('div','as-foot');
   pick.ariaLabel='Select drawing';
   drawings.forEach((svg,i)=>pick.add(new Option((i+1)+' · '+titleOf(svg),i)));
   if(self.mesh)pick.add(new Option('Model views · plan, side and front','model'));
   if(self.mesh&&startPlate)pick.value='model';
   else if(drawings[session.drawing])pick.value=String(session.drawing);
   let s,zoom=1,cleanup=()=>{},ticket=0;
   const model=btn('Model views',()=>{pick.value=pick.value==='model'?String(session.drawing||0):'model';change()});
   model.hidden=!self.mesh;
   const print=btn('Print',()=>window.print());
   const visit=btn('View on sheet',()=>goTo(s.closest('.panel')));
   const scale=()=>{surface.style.width=zoom*100+'%';surface.style.height=zoom*100+'%'};
   const bigger=btn('+',()=>{zoom=Math.min(5,zoom*1.35);scale()});
   const smaller=btn('−',()=>{zoom=Math.max(1,zoom/1.35);scale()});
   bigger.ariaLabel='Zoom in';smaller.ariaLabel='Zoom out';
   const reset=()=>{zoom=1;scale();stage.scrollTo(0,0)};
   const overlay=btn('3D outline',async()=>{
     if(overlay.ariaPressed==='true'){cleanup();cleanup=()=>{};overlay.ariaPressed='false';note.textContent=caption();return}
     const seq=++ticket;
     overlay.disabled=true;
     try{
       const result=await trace(ctx,s,surface,()=>seq===ticket);
       if(seq!==ticket)return;
       cleanup=result;overlay.ariaPressed='true';
       note.textContent='Amber shows the projected model at drawing scale. Outlines are centered. Exposed fittings and schematic parts can differ.';
     }catch{if(seq===ticket)note.textContent='This drawing does not have a compatible model projection.'}
     finally{overlay.disabled=false}
   });
   function caption(){return s.closest('.panel')?.querySelector('.phead p')?.textContent?.trim()||s.getAttribute('aria-label')||titleOf(s)}
   async function change(){
     const seq=++ticket;cleanup();cleanup=()=>{};reset();
     const fromModel=pick.value==='model';
     session.tab=fromModel?'plate':'draw';
     if(!fromModel)session.drawing=Number(pick.value);
     visit.hidden=fromModel;print.disabled=fromModel;
     model.textContent=fromModel?'Original drawings':'Model views';
     if(fromModel){
       overlay.hidden=true;surface.replaceChildren();note.textContent='Preparing model views…';
       try{
         const {plate}=await import('./plate.js?v=2');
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
     overlay.hidden=!(self.reg&&s.hasAttribute('data-mpu')&&(
        self.reg==='ft'?['plan','side'].includes(s.id):self.reg==='elev'?['ga','plan'].includes(s.id):s.id==='ga'));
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
     clone.setAttribute('preserveAspectRatio','xMidYMid meet');clone.setAttribute('role','img');
     surface.replaceChildren(clone);
     note.textContent=caption();
   }
   controls.append(pick,smaller,btn('Fit',reset),bigger,overlay,model,visit,print);
   stage.append(surface);content.append(controls,stage,note);
   pick.onchange=change;change();
   return ()=>{ticket++;cleanup()};
 }
 function show(name){
   const mode=name==='plate'?'draw':Object.hasOwn(labels,name)?name:self.mesh?'compare':'draw';
   session.tab=mode;
   done();done=()=>{};content.replaceChildren();content.dataset.tab=mode;const seq=++turn;
   for(const b of head.children)b.setAttribute('aria-pressed',String(b.dataset.tab===mode));
   if(mode==='draw')done=draw(name==='plate')||done;
   if(mode==='tour')transcript();
   if(mode==='library')explore();
   if(mode==='compare'){
     const alive=()=>turn===seq&&dialog.open;
     viewer(ctx,content,catalog,alive,()=>show('plate')).then(dispose=>{
       if(alive())done=dispose;else dispose?.();
     }).catch(e=>{
       if(!alive())return;
       console.warn('Atlas 3D study',e);
       content.replaceChildren(node('p','as-message','The 3D viewer could not start. Try Drawings or return to the live model.'));
     });
   }
 }
 for(const [key,label] of Object.entries(labels)){
   const b=btn(label,()=>show(key));b.dataset.tab=key;head.append(b);
 }
 q('.as-close').onclick=close;
 const key=e=>{
   if(!dialog.open)return;
   if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();close();return}
   if(e.target.tagName!=='CANVAS'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&(e.key.length===1||/^Arrow/.test(e.key)))e.stopImmediatePropagation();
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
   turn++;done();removeEventListener('keydown',key,true);dialog.remove();
   document.documentElement.classList.remove('as-show');
 },{once:true});
 document.body.append(dialog);dialog.showModal();document.documentElement.classList.add('as-show');show(page);
}
