// A short sample of the actual exhibit, including compositing. The renderer
// reports paint duration and the animation clock measures delivered frames.
import {el,button} from './guide.js?v=19';
const names={auto:'Auto',fine:'High',ultra:'Ultra',light:'Light'};
const storage='graphics-check-v8',count=16;
function profile(){
 return matchMedia('(pointer: coarse), (max-width: 720px)').matches?'mobile':'desktop'
}
function resultFor(ctx){
 const r=ctx.read(storage,null);
 if(!r||r.screen!==profile()||!Object.hasOwn(names,r.setting)||!Object.hasOwn(names,r.suggest))return null;
 if(![r.stamp,r.ms,r.fps,r.n].every(Number.isFinite)||Date.now()-r.stamp>604800000)return null;
 return r
}
const describe=r=>r.n+' frames at '+names[r.setting]+' · '+r.fps+' fps · '+r.ms+' ms median draw time'+(!r.web?' · Software':'');
function apply(select,r){
 if(!r||!Object.hasOwn(names,r.suggest))return;
 select.value=r.suggest;
 select.dispatchEvent(new Event('change',{bubbles:true}))
}
// Keep explicit choices intact. A fast compact drawing cannot establish
// that the detailed model will also sustain the top graphics presets.
function recommend(r,frame,slowFrame){
 if(!r.web||r.fps<20||r.ms>45||slowFrame>80)return 'light';
 if(!frame.full||frame.reduced)return 'auto';
 if(r.setting==='ultra'&&r.fps>=43&&slowFrame<=32)return 'ultra';
 if(r.fps<30||slowFrame>46||r.ms>25)return 'auto';
 if(r.screen==='desktop'&&r.fps>=54&&r.ms<=6&&slowFrame<21)return 'ultra';
 if(r.setting==='fine'||r.setting==='ultra'||(r.screen==='desktop'&&r.fps>=44&&r.ms<14))return 'fine';
 return 'auto'
}
export function calibrate(ctx,select){
 const element=el('details',null,'v8-check'),head=el('summary','Graphics check'),badge=el('span');
 const note=el('p'),buttons=el('div'),use=button('',()=>apply(select,result)),again=button('Retest',reset);
 head.append(badge);buttons.append(use,again);element.append(head,note,buttons);
 const force=ctx.session?.query?.get('calibrate')==='1'&&!ctx.session?.tested;
 let result=force?null:resultFor(ctx),closed=false,request,identity,last,skip=3,ms=[],gaps=[];
 if(force){ctx.session.tested=true;element.open=true}
 function render(message){
   const r=result;
   badge.textContent=r?names[r.suggest]+' suggested':'Measuring…';
   note.textContent=r?describe(r)+'. '+(r.suggest===select.value?'Your current setting matches.':'Only Apply changes your setting.'):message||'Sampling this model. Your graphics setting stays unchanged.';
   use.hidden=!r||r.suggest===select.value;
   use.textContent=r?'Apply '+names[r.suggest]:'Apply';
   again.hidden=!r;
   if(r)element.dataset.suggest=r.suggest;else delete element.dataset.suggest
 }
 function reset(){
   result=null;identity=null;render();request?.()
 }
 function sample(time,frame){
   if(closed||frame.id!==ctx.id)return;
   request=frame.redraw;
   if(result||document.hidden||frame.pending)return;
   if(frame.paused){identity=null;badge.textContent='Paused';note.textContent='Return to the 3D model to finish the check.';return}
   const key=[frame.quality,frame.web,frame.full,profile()].join('/');
   if(key!==identity){
     identity=key;last=0;skip=3;gaps.length=ms.length=0;render()
   }
   if(skip-- > 0||!last||frame.now<=last){
     last=frame.now;request();return
   }
   gaps.push(frame.now-last);last=frame.now;ms.push(time);
   const span=gaps.reduce((n,d)=>n+d,0);
   if(ms.length<count&&(ms.length<5||span<1500)){request();return}
   const n=ms.length;
   ms.sort((a,b)=>a-b);gaps.sort((a,b)=>a-b);
   const r={screen:profile(),setting:select.value,stamp:Date.now(),n,web:frame.web,
     fps:Math.round(1000*n/span),ms:Math.round(ms[Math.floor(n/2)]*10)/10};
   r.suggest=recommend(r,frame,gaps[Math.floor(.8*n)]);
   result=r;ctx.save(storage,r);render()
 }
 const changed=()=>{if(result)render()};
 const resume=()=>{if(!document.hidden&&!result){identity=null;request?.()}};
 select.addEventListener('change',changed);
 document.addEventListener('visibilitychange',resume);render();
 return {element,sample,destroy(){
   closed=true;request=null;select.removeEventListener('change',changed);
   document.removeEventListener('visibilitychange',resume)
 }}
}
export function lobbyCheck(ctx,select){
 const row=el('div',null,'lobby-bench'),status=el('span'),run=el('a','Check graphics on the F-35B  ↗');
 run.href='/atlas/a-10/?study=museum&room=feature&at=7.2&calibrate=1';
 const use=button('',()=>apply(select,resultFor(ctx)));
 function render(){
   const r=resultFor(ctx);use.hidden=!r||r.suggest===select.value;status.hidden=!r;
   status.textContent=r?names[r.suggest]+' suggested · '+describe(r):'';
   use.textContent=r?'Apply '+names[r.suggest]:'Apply'
 }
 row.append(status,use,run);render();
 select.addEventListener('change',render);addEventListener('pageshow',render);
 return row
}
