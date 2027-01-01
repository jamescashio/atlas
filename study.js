/* The register, visits and stable section jumps need no 3D downloads. */
(()=>{
 'use strict';
 const $=s=>document.querySelector(s), id=location.pathname.match(/\/atlas\/([a-z]{1,2}-\d\d)(?:\/|$)/)?.[1];
 const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('atlas.study.'+k))??f}catch{return f}};
 const save=(k,v)=>{try{localStorage.setItem('atlas.study.'+k,JSON.stringify(v))}catch{}};
 const recent=()=>[read('recent',[])].flat().filter(k=>typeof k==='string'&&/^[a-z]{1,2}-\d\d$/.test(k)).slice(0,10);
 const favorites=()=>{
   try{const a=JSON.parse(localStorage.getItem('atlas.fav')||'[]');return Array.isArray(a)?a.filter(k=>typeof k==='string'&&/^[A-Z]{1,2}-\d\d$/.test(k)).map(k=>k.toLowerCase()):[]}catch{return []}
 };
 const favorite=k=>{
   const a=new Set(favorites());
   if(a.has(k))a.delete(k);else a.add(k);
   try{localStorage.setItem('atlas.fav',JSON.stringify([...a].map(k=>k.toUpperCase())));return true}catch{return false}
 };
 const bookmark=()=>{
   const url=read('bookmark','');
   return typeof url==='string'&&/^\/atlas\/[a-z]{1,2}-\d\d\/\?study=compare(?:&[a-z]+=[a-z0-9.-]+)*$/i.test(url)?url:'';
 };
 const chapters=()=>window.W71||window.AtlasSubTour;
 const make=(text,fn)=>{
   const b=document.createElement('button');b.type='button';b.className='as-trigger';
   b.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5"/></svg>';
   const span=document.createElement('span');span.textContent=text;b.append(span);b.onclick=fn;return b;
 };
 const style=document.createElement('style');
 style.textContent=`html body .as-trigger.as-trigger{box-sizing:border-box;display:inline-flex;gap:7px;align-items:center;justify-content:center;padding:0 12px;min-height:39px;line-height:1;font-size:14px;font-family:inherit;font-weight:700;border:1px solid #bca065;color:#ffdb87;background:#18232d;white-space:nowrap;cursor:pointer;border-radius:3px}
html body .as-trigger:hover,html body .as-trigger:focus-visible{background:#ffdb87;color:#091723}
.as-trigger svg{flex:none}
html body .w96-dk:has(.as-trigger){grid-template-columns:repeat(5,minmax(0,1fr))!important}
html body .w96-dk .as-trigger.as-trigger{display:flex;flex:1 1 20%;flex-direction:column;gap:4px;border:none;border-top:2px solid #ebc575;background:#132332;min-width:0;padding:0 1px;border-radius:0;font-size:12px}
body .w96-dk:has(.as-trigger) button[data-k]{font-size:min(3.1vw,12px)!important;min-width:0;flex:1 1 20%!important}
@media(max-width:600px){html body .chr-in .as-trigger.as-trigger{display:none}}
@media(min-width:601px) and (max-width:1190px){html body .chr-in .as-trigger.as-trigger{padding:0 7px}.chr-in .as-trigger span{display:none}}
.as-hub{display:flex;flex-wrap:wrap;align-items:center;gap:9px;padding:6px 0 14px}
.hall .hl-go:has(.as-hall){container:atlasActions / inline-size;gap:8px}
.hall[data-mode="one"] .hl-go:has(.as-museum:not([hidden])){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%}
.hall[data-mode="one"] .hl-go:has(.as-museum:not([hidden])) a{min-width:0;white-space:nowrap;justify-content:center;box-sizing:border-box}
.hall .hl-go .as-hall{border-color:#75bcdc;color:#b8e9ff;background:#0c2438}
.hall .hl-go .as-hall:hover,.hall .hl-go .as-hall:focus-visible{color:white;background:#164568}
.hall .hl-go .as-hall[hidden],.hall[data-mode="all"] .hl-go .as-hall{display:none}
@media(max-width:899px){
 .hall[data-mode="one"] .hl-cap:has(.as-hall){display:flex;flex-direction:column}
 .hall[data-mode="one"] .hl-cap:has(.as-hall) :is(.hl-line,.hl-figs){order:2}
 .hall[data-mode="one"] .hl-go:has(.as-hall){margin:10px 0 6px}
}
@media(max-width:359px){
 html.w96 body #topnav:has(.tn-home){padding-inline:4px;gap:1px}
 html.w96 body #topnav .tn-home{font-size:16px!important;letter-spacing:0!important;padding-inline:2px}
 html.w96 body #topnav .hbrand{margin-left:0}
}
@container atlasActions (max-width:600px){
 .hall .hl-go:has(.as-hall:not([hidden])) a{padding-inline:13px;font-size:16px;gap:6px;justify-content:center}
}
@container atlasActions (max-width:505px){
 .hall .hl-go:has(.as-hall:not([hidden])) .hl-open b{display:none}
 .hall .hl-go:has(.as-hall:not([hidden])) a{font-size:15px;padding-inline:10px}
}
@container atlasActions (max-width:412px){
 .hall .hl-go:has(.as-hall:not([hidden])) a{font-size:14px;padding-inline:7px}
 .hall .hl-go:has(.as-hall:not([hidden])) .hl-demo span{display:none}
 .hall .hl-go:has(.as-hall:not([hidden])) .hl-demo:after{content:'Guided demo'}
}
@container atlasActions (max-width:319px){
 .hall .hl-go:has(.as-hall:not([hidden])) .hl-demo:after{content:'Demo'}
}
.as-hub small a{color:#ffdb87;text-decoration:underline}
.as-hub small{color:#afc7d6;font-size:14px}
.as-recent{display:flex;gap:7px;align-items:center;overflow:auto;padding:3px 0 8px;font:600 13px/1.2 system-ui,sans-serif;color:#bbd0de}
.as-recent a,.as-recent button{display:inline-block;white-space:nowrap;color:#bde4ff;background:#102337;border:1px solid #34516a;padding:9px 11px;border-radius:3px;cursor:pointer}
.as-recent b{color:#f4c877;white-space:nowrap}
.as-recent a:hover{border-color:#f4c877}.as-recent a.as-bookmark{color:#ffdb87;border-color:#bca065}
.as-recent button{font:inherit;color:#afbfcd;margin-left:auto}
html body .as-notice{position:fixed;left:50%;bottom:75px;transform:translateX(-50%);padding:12px 18px;z-index:2147483610;background:#102537;border:1px solid #d7bf79;color:white}`;
 // The Pages build links these stylesheets before the first paint. Keep the
 // original order either way: this block first, then the shared stylesheets.
 const linked=$('link[rel=stylesheet][href^="/atlas/study/"]');
 if(linked)linked.before(style);else document.head.append(style);
 document.documentElement.classList.add(id?'pg-sheet':'pg-home');
 const sheetLink=href=>{
   if($('link[rel=stylesheet][href="'+href+'"]'))return;
   const item=document.createElement('link');
   item.rel='stylesheet';item.href=href;document.head.append(item)
 };
 const pegasus=file=>sheetLink('/atlas/study/'+file+'.css?v='+(['folio','pegasus-sheet'].includes(file)?25:file==='pegasus-home'?26:20));
 // The title card leaves once the stage stops moving. The card has its own time limit.
 const settled=async()=>{
   let last='',same=0;
   // A slow machine adds the top bar and the studio frame late. Wait for both.
   // Inside a frame the sheet keeps its plain layout and has no studio.
   const built=()=>!id||window.top!==window||($('.chr-bar')&&$('#v3dPanel.pg-lab'));
   for(let n=0;n<60&&(same<3||!built());n++){
     await new Promise(r=>setTimeout(r,70));
     const now=['#hall','#v3dPanel','#v3dStage','.atlas-lobby','.fl-plate'].map(s=>{const r=$(s)?.getBoundingClientRect();return r?[r.top,r.width,r.height].map(Math.round).join():''}).join('|');
     same=now===last?same+1:0;last=now
   }
   window.AtlasBoot?.('settled')
 };
 pegasus('pegasus');
 const manifest=document.createElement('link');manifest.rel='manifest';manifest.href='/atlas/atlas.webmanifest';document.head.append(manifest);
 import('/atlas/study/access.js?v=20').then(m=>m.prepare()).catch(()=>{});
 if(id){
   sheetLink('/atlas/study/exhibit.css?v=20');
   pegasus('folio');pegasus('pegasus-sheet');pegasus('hangar');pegasus('studio');pegasus('companion');
 }
 function notice(t){
   const x=document.createElement('div');x.className='as-notice';x.setAttribute('role','status');x.textContent=t;
   document.body.append(x);setTimeout(()=>x.remove(),3500);
 }
 // A cross-document fade and an immediately opening modal compete for
 // the top layer. Skip the fade only when navigating directly into Study.
 function goDirect(url){
   const fade=$('#softnav')?.sheet;
   if(!fade||fade.disabled){location.assign(url);return}
   fade.disabled=true;
   const restore=()=>{fade.disabled=false;removeEventListener('pageshow',restore)};
   addEventListener('pageshow',restore);setTimeout(restore,4000);
   requestAnimationFrame(()=>requestAnimationFrame(()=>location.assign(url)));
 }
 function register(){
   const list=$('.w6-hits'),pick=$('.c74-pairs');
   const hall=$('#hall'),sheet=$('#hall .hl-open');
   if(hall&&sheet){
     const shortcut=document.createElement('a');
     shortcut.className='as-hall';shortcut.textContent='Study';
     const sync=()=>{
       const code=sheet.pathname.match(/^\/atlas\/([a-z]{1,2}-\d\d)\/?$/i)?.[1];
       shortcut.hidden=visit.hidden=!code||hall.dataset.mode==='all';
       if(!code)return;
       shortcut.href='/atlas/'+code.toLowerCase()+'/?study=compare';
       visit.href='/atlas/'+code.toLowerCase()+'/?study=museum';
       visit.setAttribute('aria-label','Open '+code.toUpperCase()+' in the Museum');
       shortcut.title='Study '+code.toUpperCase()+' · compare models, see drawings and replay chapters';
       shortcut.setAttribute('aria-label',shortcut.title);
     };
     const visit=document.createElement('a');visit.className='as-hall as-museum';visit.textContent='Museum';
     visit.href='/atlas/a-01/?study=museum';
     visit.onclick=e=>{if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button)return;e.preventDefault();e.stopPropagation();sync();if(!visit.hidden)goDirect(visit.href)};
     sheet.after(shortcut,visit);sync();
     const observer=new MutationObserver(sync);
     observer.observe(sheet,{attributes:true,attributeFilter:['href']});
     observer.observe(hall,{attributes:true,attributeFilter:['data-mode']});
     shortcut.onclick=e=>{
       if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button)return;
       e.preventDefault();e.stopPropagation();sync();
       if(!shortcut.hidden)goDirect(shortcut.href);
     };
   }
   if(list){
     const draw=()=>{
       $('.as-recent')?.remove();
       const items=recent(),saved=bookmark();if(!items.length&&!saved)return;
       // Older register builds also render a clicked-links row. Keep one actual visit list.
       const older=$('.w6-rec');if(older&&items.length)older.style.display='none';
       const row=document.createElement('div');row.className='as-recent';row.dataset.w6v='sheets';
       if(saved){
         const link=document.createElement('a');link.className='as-bookmark';
         link.textContent='Open saved view · '+saved.split('/')[2].toUpperCase();link.href=saved;row.append(link);
       }
       if(items.length){const head=document.createElement('b');head.textContent='Recently viewed';row.append(head)}
       for(const code of items.slice(0,6)){
         const shot=$('article.card a.shot[href*="/'+code+'/"]');if(!shot)continue;
         const a=document.createElement('a');a.href=shot.href;
         a.textContent=code.toUpperCase()+' · '+(shot.closest('article').querySelector('h3,h2')?.firstChild?.textContent?.trim()||'Open');
         row.append(a);
       }
       const b=document.createElement('button');b.type='button';b.textContent='Clear history';b.title='Clear recent exhibits and passport visits';b.onclick=()=>{save('recent',[]);save('last-film',null);save('passport',{});try{localStorage.removeItem('atlas.seen')}catch{}draw()};
       if(items.length)row.append(b);list.after(row);
     };
     draw();addEventListener('pageshow',draw);
     addEventListener('storage',e=>{if(e.key==='atlas.study.recent'||e.key==='atlas.study.bookmark'||!e.key)draw()});
   }
   if(list){
     const browse=document.createElement('div');browse.className='as-hub as-visits';browse.dataset.w6v='sheets';
     const more=document.createElement('details');
     more.className='as-more';
     const summary=document.createElement('summary');
     summary.textContent='More views';
     const menu=document.createElement('div');
     more.append(summary,menu);
     browse.append(
       make('Explore 114 Exhibits',()=>jump($('#cardsTop')||list)),
       make('Compare at 1:1 Scale',()=>goDirect('/atlas/a-01/?study=compare')),
       make('Guided Museum',()=>goDirect('/atlas/a-01/?study=museum')),more);
     more.addEventListener('keydown',e=>{
       if(e.key==='Escape'){more.open=false;summary.focus()}
     });
     document.addEventListener('pointerdown',e=>{if(!more.contains(e.target))more.open=false});
     for(const [label,tail,id='a-01'] of [['Museum','museum'],['Engineering lab','museum&room=feature&lab=1&at=6.4','a-10'],['Museum floor','museum&room=floor','a-10'],['Passport','museum&room=passport','a-10'],['Generations','museum&room=generations','a-10'],['Documentary','museum&room=documentary','a-10'],['Side by side','museum&room=duet','a-10'],['3D studio','compare'],['Walk','museum&room=hall'],['Curator','museum&room=curator'],['Scale','museum&room=scale'],['Evolution','museum&room=evolution'],['Guided tours','museum&room=tours'],['Origins','museum&room=map'],['My collection','museum&room=shelf'],['Gallery','compare&gallery=1'],['Timeline','timeline']]){
       const button=make(label,()=>goDirect('/atlas/'+id+'/?study='+tail));
       if(tail!=='museum'&&tail!=='compare')menu.append(button);
     }
     list.after(browse);
   }
   if(!pick)return;
   const panel=document.createElement('div');panel.className='as-hub';
   const go=make('Compare in 3D',async()=>{
     go.disabled=true;
     try{
       const data=await (await fetch('/atlas/study/catalog.json?v=20')).json();
       const pair=['a','b'].map(x=>{
         const sel=$('#c74'+x);
         return (sel.selectedOptions[0]?.textContent.match(/[a-z]{1,2}-\d\d/i)?.[0]||sel.value).toLowerCase();
       });
       const supported=pair.filter(k=>data[k]?.mesh);
       if(supported.length<2||supported[0]===supported[1]){
         subtitle.textContent=supported.length<2?'Only the drawing comparison is available for this pair. ':'Choose two different subjects. ';
         const a=document.createElement('a');
         a.href='/atlas/'+(supported[0]||'a-01')+'/?study=compare';
         a.textContent='Browse 3D models from '+(supported[0]||'a-01').toUpperCase();subtitle.append(a);return;
       }
       goDirect('/atlas/'+supported[0]+'/?study=compare&with='+supported[1]);
     }catch{notice('The 3D library is unavailable. Try again.')}finally{go.disabled=false}
   });
   const subtitle=document.createElement('small');subtitle.textContent='Rotate two subjects together at the same scale. For multi-part scenes, Study identifies the selected subject.';
   subtitle.setAttribute('role','status');
   const hint=subtitle.textContent;
   for(const sel of document.querySelectorAll('#c74a,#c74b'))sel.addEventListener('change',()=>subtitle.textContent=hint);
   panel.append(go,subtitle);pick.before(panel);
 }

 // Recheck while deferred drawings settle. Cancel on the first manual gesture.
 let pending;
 function jump(target){
   pending?.abort();if(!target)return;
   const ctrl=pending=new AbortController();
   for(const e of ['wheel','touchstart','pointerdown','keydown','pagehide'])
     addEventListener(e,()=>ctrl.abort(),{signal:ctrl.signal,passive:true,capture:true});
   window.W108?.all?.();
   const settle=()=>{
     if(ctrl.signal.aborted||!target.isConnected)return;
     const y=Math.max(0,$('.chr-bar')?.getBoundingClientRect().bottom||0)+(target.id==='v3dPanel'?0:$('nav.w96-nav')?.offsetHeight||0)+10;
     const gap=target.getBoundingClientRect().top-y;
     if(Math.abs(gap)>2&&target.offsetHeight>0)window.scrollBy({top:gap,behavior:'instant'});
   };
   settle();
   for(const ms of [45,140,300,560,900,1450,2200,3100])setTimeout(settle,ms);
   setTimeout(()=>ctrl.abort(),3200);
 }
 function onJump(ev){
   const el=ev.target.closest?.('.w96-dk [data-k],nav.w96-nav a');
   if(!el||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey||ev.button>0)return;
   let section=el.hash;
   if(el.dataset.k){
     const links=[...document.querySelectorAll('nav.w96-nav a')];
     section=({draw:links.find(a=>/Elevation|Plan/i.test(a.textContent))?.hash||links[2]?.hash,
       spec:links.find(a=>a.textContent==='Specs')?.hash,cmp:'#w96cmp',demo:'#v3dPanel'})[el.dataset.k];
   }
   if(!section?.startsWith('#'))return;
   const node=document.getElementById(section.slice(1));if(!node)return;
   ev.preventDefault();ev.stopImmediatePropagation();jump(node);
 }
 // Keep the selection for this sheet when the dialog closes or switches tabs.
 // Study links may arrive before the original WebGL scene has initialized.
 const query=new URLSearchParams(location.search);
 const session={tab:query.get('study'),first:id,second:query.get('with')?.toLowerCase(),query};
 let stamped=false;
 session.visit=room=>{
   if(stamped||!id||window.top!==window||['passport','generations','floor','quiz','search','map'].includes(room))return;
   const visits=read('passport',{}),now=Date.now();
   if(visits&&typeof visits==='object'&&!Array.isArray(visits)){
     const stamp=visits[id];visits[id]=[+stamp?.[0]||now,now,(+stamp?.[2]||0)+1];save('passport',visits)
   }
   stamped=true;save('recent',[id,...recent().filter(x=>x!==id)].slice(0,10))
 };
 let loading;
 async function open(){
   if(loading)return;
   loading=true;
   try{
     const study=await import('/atlas/study/main.js?v=24');
     await study.open({id,read,save,chapters,recent,jump,notice,goDirect,session,favorites,favorite,bookmark},session.tab);
   }catch(err){console.warn('Atlas study',err);notice('Could not open Study. The sheet is still available.')}
   finally{loading=false}
 }
 // The live page keeps its own scene, camera paths, and label shortcuts.
 // Route shortcuts to the original controls so the two surfaces never drift.
 function exhibit(){
   const panel=$('#v3dPanel.w96v'),stage=$('#v3dStage'),title=$('#v3dPanel .w96-t');
   if(!panel||!stage||!title||title.querySelector('.ax-studio'))return;
   const icon=path=>'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
   const link=document.createElement('button');
   link.type='button';link.className='ax-studio';link.setAttribute('aria-haspopup','dialog');
   link.innerHTML=icon('M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10')+'Compare';
   link.onclick=()=>{session.tab='compare';open()};
   const group=document.createElement('div');group.className='ax-links';
   const visit=document.createElement('button');visit.className='ax-museum';visit.type='button';visit.textContent='Museum';
   visit.setAttribute('aria-haspopup','dialog');visit.onclick=()=>{session.tab='museum';session.room='view';open()};
   group.append(link,visit);title.append(group);
   const row=$('#w96cmp .w96-ch'),peer=$('#w96s');
   if(row&&peer){
     const compare=document.createElement('button');compare.type='button';compare.className='ax-compare';
     compare.textContent='Compare in 3D';compare.setAttribute('aria-haspopup','dialog');
     compare.onclick=()=>{
       session.tab='compare';session.first=id;session.second=peer.value.toLowerCase();
       session.pose={view:'iso',zoom:1,cut:'100',stack:false,print:false};
       open();
     };
     row.append(compare);
   }
   let frame=0;
   const measure=()=>{
     frame=0;
     const height=title.offsetHeight+'px';
     if(panel.style.getPropertyValue('--ax-header')!==height)panel.style.setProperty('--ax-header',height);
   };
   new ResizeObserver(()=>{if(!frame)frame=requestAnimationFrame(measure)}).observe(title);
   const bar=document.createElement('div');
   bar.className='ax-bar';bar.setAttribute('role','group');bar.setAttribute('aria-label','Quick model controls');
   const cams=[...document.querySelectorAll('#camSeg button[data-cam],#v3dStage .camrow button[data-cam]')];
   if(cams.length){
     const field=document.createElement('label');field.className='ax-camera';
     field.innerHTML=icon('M3 6h4l2-3h6l2 3h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0')+'Camera'+icon('m6 9 6 6 6-6');
     const menu=document.createElement('select');menu.setAttribute('aria-label','Choose camera angle');
     menu.add(new Option('Camera angle',''));menu.options[0].disabled=true;
     cams.forEach(c=>menu.add(new Option(c.textContent.trim(),c.dataset.cam)));
     menu.onchange=()=>{const c=cams.find(n=>n.dataset.cam===menu.value);menu.value='';c?.click()};
     menu.value='';field.append(menu);bar.append(field);
   }
   const toggle=(name,path,fn)=>{
     const b=document.createElement('button');b.type='button';b.innerHTML=icon(path)+name;b.onclick=fn;
     bar.append(b);return value=>b.setAttribute('aria-pressed',String(value));
   };
   const on=$('#lblSeg [data-lbl="1"],#v3dDock [data-lab="all"]'),off=$('#lblSeg [data-lbl="0"],#v3dDock [data-lab="off"]');
   if(on&&off){
     const showing=()=>off.getAttribute('aria-pressed')!=='true';
     let touched=false;
     const pressed=toggle('Parts','M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',()=>{
       touched=true;(showing()?off:on).click();save('labels',showing());
     });
     const sync=()=>pressed(showing());
     new MutationObserver(sync).observe(off,{attributes:true,attributeFilter:['aria-pressed']});sync();
     for(const b of [on,off])b.addEventListener('click',e=>{if(e.isTrusted){touched=true;save('labels',b===on)}});
     // Wait for the sheet to finish wiring its native controls. Avoid overriding
     // a tour already in progress or a visitor's own choice during startup.
     let tries=0;
     const start=setInterval(()=>{
       if(!window.W104?.view&&++tries<140)return;
       clearInterval(start);
       if(touched||!window.W104?.view||chapters()?.on||query.has('demo')||location.hash.startsWith('#v-'))return;
       if(!read('labels',false)&&showing())off.click();
       sync();
     },75);
   }
   if(stage.querySelector(':scope>.hud')){
     let data=read('telemetry',false)===true;
     const paint=()=>{stage.classList.toggle('ax-data',data);pressed(data)};
     const pressed=toggle('Data','M2 12h5l3-9 4 18 3-9h5',()=>{data=!data;save('telemetry',data);paint()});
     paint();
   }
   if(bar.childElementCount){
     // Let the controls handle their own gestures without starting a drag.
     for(const key of ['pointerdown','mousedown','touchstart','click','dblclick'])bar.addEventListener(key,e=>e.stopPropagation());
     stage.append(bar);
     // The sheet can construct its toolbar after DOMContentLoaded.

   }
   panel.classList.add('ax-exhibit');measure();
   import('/atlas/study/pegasus.js?v=25').then(async m=>{
     m.install({id,read,save,open,session,stage,panel,query});
     // The first drawing moves up beside the model. Wait for it, briefly.
     for(let n=0;n<12&&!$('.fl-plate');n++)await new Promise(r=>setTimeout(r,60));
   }).catch(e=>console.warn('Studio preview unavailable',e)).finally(settled);
 }

 function init(){
   if(!id){
     register();
     sheetLink('/atlas/study/lobby.css?v=20');sheetLink('/atlas/study/finder.css?v=21');pegasus('pegasus-home');
     import('/atlas/study/lobby.js?v=24').then(m=>m.lobby({read,save,recent})).catch(e=>console.warn('Museum lobby',e)).finally(settled);return
   }
   addEventListener('atlas-units',e=>{if(e.detail?.mode)save('metric',e.detail.mode==='met')});
   session.visit(query.get('room'));
   const button=()=>{const b=make('Study',e=>{e.stopPropagation();open()});
     b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-label','Study · 3D comparison, drawings and chapters');
     b.title=b.getAttribute('aria-label');return b};
   function insert(){
     if(!$('.w96-dk')||!$('.chr-in')||!$('#v3dPanel .w96-t'))return false;
     exhibit();
     if(!$('.w96-dk .as-trigger')){
       $('.w96-dk').append(button());
       const before=$('.chr-in .w96-lk')||$('.chr-in .w96-mo');
       if(before)before.before(button());else $('.chr-in').append(button());
     }
     return true;
   }
   if(!insert()){let n=0;const t=setInterval(()=>{if(insert()||++n>80)clearInterval(t)},100)}
   addEventListener('click',onJump,true);
   // A plain feature link opens the complete sheet. Keep explicit film,
   // chapter, camera, workshop and shared-time links in their own players.
   const inline=query.get('study')==='museum'&&query.get('room')==='feature'&&
     [...query.keys()].every(k=>['study','room','rev','calm','source'].includes(k)||k.startsWith('utm_'));
   if(inline)session.tab=null;
   else if(query.has('study'))open();
   addEventListener('keydown',e=>{
     if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.key!=='/'||e.target.closest?.('input,textarea,select,[contenteditable=true]')||$('dialog[open]')||chapters()?.on)return;
     e.preventDefault();e.stopImmediatePropagation();session.tab='library';session.search=true;open();
   },true);
   import('/atlas/study/exhibit.js?v=22').then(m=>m.enhance({id,session,open,read})).catch(()=>{
     notice('Part shortcuts are unavailable. The original exhibit controls remain active.');
   });
 }
 addEventListener('atlas-chapter',e=>{if(id&&Number.isInteger(e.detail))save('cue.'+id,e.detail)});
 if(document.readyState==='complete')init();else document.addEventListener('DOMContentLoaded',init,{once:true});
})();
