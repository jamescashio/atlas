import {el,button} from './guide.js?v=18';

// Native fullscreen where possible, full viewport in embedded browsers.
export function theater(art,main,timeline,words,tools){
 const dialog=art.closest('dialog')||document.querySelector('#atlas-study');
 const bar=el('div',null,'xi-transport'),copy=el('div',null,'xi-words'),scrub=timeline.cloneNode(false);
 scrub.ariaLabel='Cinema timeline';scrub.oninput=()=>{timeline.value=scrub.value;timeline.oninput()};
 const toggle=button('Play',()=>main.click()),exit=button('Exit cinema',()=>leave());
 const {speedMenu,quality,camera,soundControls,levels,say,readout,moment,ctx}=tools;
 const name=el('span'),time=el('time'),meta=el('div',null,'xii-meta');
 meta.style.order=-1;meta.append(name,time);
 const settings=el('section',null,'xii-settings');settings.hidden=true;settings.id='xii-settings';
 const mirrors=[];
 for(const [label,original] of [['Camera',camera],['Graphics',quality],['Speed',speedMenu]]){
   const field=el('label',label),control=original.cloneNode(true);
   control.ariaLabel='Cinema '+label.toLowerCase();
   control.onchange=()=>{original.value=control.value;original.onchange();sync()};
   mirrors.push([control,original]);field.append(control);settings.append(field)
 }
 const voice=button('Narration',()=>{say.click();sync()});
 voice.ariaLabel='Cinema narration';
 const cc=button('CC',()=>{subtitles=!subtitles;ctx.save('film-captions',subtitles);sync()});
 cc.ariaLabel='Cinema captions';cc.title='Toggle captions';
 const options=button('Settings',()=>drawer(settings.hidden));
 options.setAttribute('aria-controls',settings.id);options.ariaExpanded='false';
 let subtitles=ctx.read('film-captions',true)!==false;
 function drawer(open){
   settings.hidden=!open;options.ariaExpanded=String(open);
   if(open)settings.querySelector('select').focus();else options.focus({preventScroll:true});
   reveal()
 }
 let channelsAt,levelsAt;
 function moveChannels(on){
   if(on){
     channelsAt=document.createComment('music');levelsAt=document.createComment('levels');
     soundControls.before(channelsAt);levels.before(levelsAt);
     settings.append(soundControls,levels);soundControls.append(voice)
   }else{
     voice.remove();channelsAt?.replaceWith(soundControls);levelsAt?.replaceWith(levels)
   }
 }
 exit.className='xii-exit';exit.ariaLabel='Exit cinema';
 const enter=button('Cinema',async()=>{
   if(active)return;
   active=true;moveChannels(true);dialog.classList.add('xi-cinema');bar.hidden=false;copy.hidden=false;
   dialog.querySelector('.v7-nav').inert=true;dialog.querySelector('.fx-panel').inert=true;
   exit.focus({preventScroll:true});sync();reveal();
   if(!document.fullscreenElement&&document.fullscreenEnabled){
     try{await document.documentElement.requestFullscreen();owned=true;if(!active)release()}catch{}
   }
 });
 art.append(bar,copy);bar.append(toggle,scrub,cc,options,exit,meta,settings);bar.hidden=copy.hidden=true;
 let active=false,owned=false,timer;
 function sync(){
   if(!active)return;
   if(toggle.textContent!==main.textContent)toggle.textContent=main.textContent;
   scrub.value=timeline.value;
   if(name.textContent!==moment.textContent)name.textContent=moment.textContent;
   if(time.textContent!==readout.textContent)time.textContent=readout.textContent;
   for(const [mirror,source] of mirrors)if(mirror.value!==source.value)mirror.value=source.value;
   const label=say.ariaPressed==='true'?'Voice on':'Voice off';
   if(voice.textContent!==label)voice.textContent=label;
   voice.disabled=say.disabled;voice.ariaPressed=String(say.ariaPressed==='true');
   cc.ariaPressed=String(subtitles);copy.hidden=!subtitles;
   if(copy.textContent!==words.textContent)copy.textContent=words.textContent;
   scrub.setAttribute('aria-valuetext',timeline.getAttribute('aria-valuetext')||'')
 }
 function release(){
   if(owned&&document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{});
   owned=false
 }
 function leave(){
   if(!active)return;
   active=false;moveChannels(false);settings.hidden=true;options.ariaExpanded='false';clearTimeout(timer);dialog.classList.remove('xi-cinema','xi-idle');
   dialog.querySelector('.v7-nav').inert=false;const panel=dialog.querySelector('.fx-panel');if(panel)panel.inert=false;
   bar.hidden=copy.hidden=true;release();if(enter.isConnected)enter.focus({preventScroll:true})
 }
 function reveal(e){
   if(!active)return;
   if(e?.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!settings.hidden)drawer(false);else leave();return}
   if(e?.type==='pointerdown'&&!settings.hidden&&!settings.contains(e.target)&&e.target!==options)drawer(false);
   if(e?.type==='keydown'&&settings.hidden&&!e.target.matches('input,select,textarea')&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
     const key=e.key.toLowerCase();
     if(['k','c','j','l'].includes(key)){
       e.preventDefault();e.stopImmediatePropagation();
       if(key==='k')toggle.click();
       else if(key==='c')cc.click();
       else{scrub.value=+scrub.value+(key==='j'?-100:100);scrub.oninput()}
     }
   }
   dialog.classList.remove('xi-idle');clearTimeout(timer);
   if(settings.hidden&&(e?.type!=='keydown'||e.key!=='Tab'))timer=setTimeout(()=>{if(active)dialog.classList.add('xi-idle')},2700)
 }
 const controller=new AbortController(),{signal}=controller;
 for(const key of ['pointermove','pointerdown','keydown','focusin'])dialog.addEventListener(key,reveal,{capture:true,signal});
 document.addEventListener('fullscreenchange',()=>{if(owned&&!document.fullscreenElement)leave()},{signal});
 return {enter,sync,destroy(){controller.abort();leave()}}
}
