import {el,button} from './guide.js?v=15';

// Native fullscreen where possible, full viewport in embedded browsers.
export function theater(art,main,timeline,words){
 const dialog=art.closest('dialog')||document.querySelector('#atlas-study');
 const bar=el('div',null,'xi-transport'),copy=el('div',null,'xi-words'),scrub=timeline.cloneNode(false);
 scrub.ariaLabel='Cinema timeline';scrub.oninput=()=>{timeline.value=scrub.value;timeline.oninput()};
 const toggle=button('Play',()=>main.click()),exit=button('Exit cinema',()=>leave());
 const enter=button('Cinema',async()=>{
   if(active)return;
   active=true;dialog.classList.add('xi-cinema');bar.hidden=false;copy.hidden=false;
   dialog.querySelector('.v7-nav').inert=true;dialog.querySelector('.fx-panel').inert=true;
   exit.focus({preventScroll:true});sync();reveal();
   if(!document.fullscreenElement&&document.fullscreenEnabled){
     try{await document.documentElement.requestFullscreen();owned=true;if(!active)release()}catch{}
   }
 });
 art.append(bar,copy);bar.append(toggle,scrub,exit);bar.hidden=copy.hidden=true;
 let active=false,owned=false,timer;
 function sync(){
   if(!active)return;
   toggle.textContent=main.textContent;scrub.value=timeline.value;
   if(copy.textContent!==words.textContent)copy.textContent=words.textContent;
   scrub.setAttribute('aria-valuetext',timeline.getAttribute('aria-valuetext')||'')
 }
 function release(){
   if(owned&&document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{});
   owned=false
 }
 function leave(){
   if(!active)return;
   active=false;clearTimeout(timer);dialog.classList.remove('xi-cinema','xi-idle');
   dialog.querySelector('.v7-nav').inert=false;const panel=dialog.querySelector('.fx-panel');if(panel)panel.inert=false;
   bar.hidden=copy.hidden=true;release();if(enter.isConnected)enter.focus({preventScroll:true})
 }
 function reveal(e){
   if(!active)return;
   if(e?.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();leave();return}
   dialog.classList.remove('xi-idle');clearTimeout(timer);
   if(e?.type!=='keydown'||e.key!=='Tab')timer=setTimeout(()=>{if(active)dialog.classList.add('xi-idle')},2700)
 }
 const controller=new AbortController(),{signal}=controller;
 for(const key of ['pointermove','pointerdown','keydown','focusin'])dialog.addEventListener(key,reveal,{capture:true,signal});
 document.addEventListener('fullscreenchange',()=>{if(owned&&!document.fullscreenElement)leave()},{signal});
 return {enter,sync,destroy(){controller.abort();leave()}}
}
