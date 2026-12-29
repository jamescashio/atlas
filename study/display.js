/* Side elevations drawn to one physical scale with the orthographic viewer.
   The field includes two end zones. Guides stay upright while the model turns. */
const guides={
 person:[.635,1.8288,'Person','<circle cx="31" cy="11" r="11"/><path d="M25 21h12l2 5 12 4 6 31 4 19-5 2-8-20-5-16 1 33 4 25-3 32 2 38 7 3v3H38l-5-51-3-26-4 34-5 43H6v-3l8-4 1-42-2-28 5-25 1-32-6 20-6 16-5-2 9-49 12-5z"/>',62,180],
 car:[4.572,1.46304,'Car','<path d="M0 35l4-13 22-4 17-14q4-3 12-3h33q7 0 12 4l21 13 23 5q6 2 6 16l-12 2a14 14 0 0 0-28 0H42a14 14 0 0 0-28 0L1 39Z"/><path fill="#092339" d="M36 18 49 6h17v12Zm34 0V6h18q4 0 8 3l15 9Z"/><circle cx="28" cy="37" r="11"/><circle cx="124" cy="37" r="11"/><g fill="#153447"><circle cx="28" cy="37" r="6"/><circle cx="124" cy="37" r="6"/></g>',150,48],
 field:[109.728,48.768,'Football field','<rect width="360" height="160" fill="#286657"/><path fill="#73dac2" fill-opacity=".27" d="M0 0h30v160H0zM330 0h30v160h-30z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M1 1H359V159H1Z'+Array.from({length:11},(_,i)=>'M'+(30+i*30)+' 1v158').join('')+'"/>',360,160]
};
export function reference(host){
 const sel=host.querySelector('.as-guide'),lane=document.createElement('div');
 lane.className='as-lane';lane.hidden=true;
 host.querySelector('.as-canvas').after(lane);
 function setup(key,metric){
   const ref=guides[key];sel.value=ref?key:'';
   lane.hidden=!ref;lane.replaceChildren();
   if(!ref)return;
   const [w,h,name,shape,x,y]=ref,dim=key==='person'?h:w;
   lane.innerHTML='<svg aria-hidden="true" viewBox="0 0 '+x+' '+y+'" preserveAspectRatio="none" fill="currentColor">'+shape+'</svg><span></span>';
   const size=metric?+dim.toFixed(2)+' m':key==='field'?'120 yd':+(dim/.3048).toFixed(2)+' ft';
   lane.lastChild.textContent=name+' · '+size+(key==='person'?' tall':key==='car'?' long':' incl. end zones');
   lane.title='Same scale as the model. '+(key==='field'?'Plan view.':'Upright side reference.');
 }
 function fit(scale,zoom){
   const ref=guides[sel.value];
   if(!ref||lane.hidden)return scale;
   const [w,h]=ref;
   const px=Math.min(scale,(lane.clientHeight-23)/h,lane.clientWidth*.9/w)*zoom;
   const svg=lane.firstChild;
   svg.style.width=w*px+'px';svg.style.height=h*px+'px';
   return px/zoom;
 }
 return {setup,fit,sel};
}

// A bounded range, operable by touch, pointer, Home / End and arrow keys.
// Only a narrow strip catches the pointer. The rest still turns the models.
export function divider(el,request){
 const line=document.createElement('div');line.className='as-wipe';line.hidden=true;
 line.tabIndex=0;line.setAttribute('role','slider');line.ariaLabel='Reveal subject A';
 line.setAttribute('aria-valuemin','0');line.setAttribute('aria-valuemax','100');
 line.innerHTML='<b aria-hidden="true">‹ ›</b>';el.append(line);
 let percent=50;
 function set(value){
   percent=Math.max(0,Math.min(100,Math.round(value)));
   line.style.left=percent+'%';line.setAttribute('aria-valuenow',percent);
   line.setAttribute('aria-valuetext',percent+'% A, '+(100-percent)+'% B');request();
 }
 function move(e){
   const r=el.getBoundingClientRect();set((e.clientX-r.x)/r.width*100);
 }
 line.onpointerdown=e=>{line.setPointerCapture(e.pointerId);move(e)};
 line.onpointermove=e=>{if(line.hasPointerCapture(e.pointerId))move(e)};
 line.onkeydown=e=>{
   const v={ArrowRight:percent+2,ArrowLeft:percent-2,End:100,Home:0}[e.key];
   if(v!==undefined){e.preventDefault();e.stopPropagation();set(v)}
 };
 return {set,get value(){return percent},show:on=>{line.hidden=!on}};
}

// The gallery borrows the studio's renderer. It never opens a second copy of
// the live exhibit. Full-window playback also works without the Fullscreen API.
export function gallery(dialog,canvas,keys,describe,show,exit,reduced){
 const bar=document.createElement('div');
 bar.className='as-reel';bar.hidden=true;
 bar.innerHTML='<button data-move="-1" aria-label="Previous exhibit">‹</button><button data-move="0">Pause</button><button data-move="1" aria-label="Next exhibit">›</button><button data-move="exit">Exit gallery</button>';
 const title=document.createElement('div');title.className='as-credit';title.hidden=true;
 title.innerHTML='<small></small><strong></strong>';
 const stage=canvas.parentElement;
 stage.append(title,bar);
 let index=0,playing=false,idle,advance,serial=0,fade,owns=false;
 const active=()=>!bar.hidden;
 const pause=bar.children[1];
 function reveal(){
   if(!active())return;
   clearTimeout(idle);bar.classList.remove('as-quiet');title.classList.remove('as-quiet');
   if(playing)idle=setTimeout(()=>{bar.classList.add('as-quiet');title.classList.add('as-quiet')},4100);
 }
 function schedule(){
   clearTimeout(advance);
   if(playing&&!document.hidden)advance=setTimeout(()=>step(1),16000);
 }
 async function step(d){
   const turn=++serial;
   clearTimeout(advance);
   index=(index+d+keys.length)%keys.length;
   const k=keys[index];reveal();
   const ok=await show(k,playing);
   if(!active()||turn!==serial)return;
   fade?.cancel();
   if(ok&&!reduced.matches)fade=canvas.animate([{opacity:.12},{opacity:1}],{duration:940,easing:'ease-out'});
   title.firstChild.textContent='ATLAS    /    '+k.toUpperCase()+'    ·    '+(index+1)+' OF '+keys.length;
   title.lastChild.textContent=ok?describe(k):'Model unavailable';
   schedule();
 }
 function play(on){
   playing=on;pause.textContent=on?'Pause':'Play';show(null,on);reveal();schedule();
 }
 function key(e){
   if(!active())return;
   if(e.key==='Escape')stop();
   else if(e.key==='ArrowLeft'||e.key==='ArrowRight')step(e.key==='ArrowLeft'?-1:1);
   else if(e.key===' '&&e.target.tagName!=='BUTTON')play(!playing);
   else if(e.key==='Tab'){reveal();return}
   else return;
   e.stopImmediatePropagation();e.preventDefault();
 }
 function pointer(e){if(e.target===canvas&&active()&&playing)play(false);reveal()}
 function onFull(){if(owns&&!document.fullscreenElement&&active())stop()}
 function open(k,full){
   if(active())return;
   bar.hidden=title.hidden=false;index=keys.indexOf(k);playing=true;pause.textContent='Pause';
   dialog.classList.add('as-gallery');canvas.focus({preventScroll:true});
   window.addEventListener('keydown',key,true);
   stage.addEventListener('pointermove',reveal);
   stage.addEventListener('pointerdown',pointer,true);
   bar.addEventListener('focusin',reveal);
   document.addEventListener('visibilitychange',schedule);
   document.addEventListener('fullscreenchange',onFull);
   if(full&&!document.fullscreenElement&&document.fullscreenEnabled){
     document.documentElement.requestFullscreen?.().then(()=>{owns=true;if(!active())document.exitFullscreen().catch(()=>{})}).catch(()=>{});
   }
   step(0);
 }
 function stop(dispose=false){
   if(!active())return;
   serial++;playing=false;clearTimeout(advance);clearTimeout(idle);fade?.cancel();
   window.removeEventListener('keydown',key,true);
   stage.removeEventListener('pointermove',reveal);stage.removeEventListener('pointerdown',pointer,true);
   bar.removeEventListener('focusin',reveal);
   document.removeEventListener('visibilitychange',schedule);
   document.removeEventListener('fullscreenchange',onFull);
   dialog.classList.remove('as-gallery');bar.hidden=title.hidden=true;
   if(owns&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
   owns=false;exit(dispose);
 }
 bar.onclick=e=>{
   const move=e.target.dataset.move;if(!move)return;
   if(move==='exit')stop();else if(move==='0')play(!playing);else step(+move);
 };
 return {active,open,stop};
}
