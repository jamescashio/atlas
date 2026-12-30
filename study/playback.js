// Studio and films share playback ownership and speed. Their timelines have
// different lengths. Only pass a normalized rig pose between them. Native
// mission scenes have their own events, which must be paused before takeover.
export const speeds=[['.1','0.1×'],['0.125','0.125×'],['.25','0.25×'],['.5','0.5×'],['1','1×'],['2','2×']];
export const speedValue=n=>speeds.find(([v])=>+v===Number(n))?.[0]||'1';
export function playback(session){
 if(session.controller15)return session.controller15;
 let owner=null,rate=1;
 const controller={
   get rate(){return rate},
   set rate(value){rate=+speedValue(value)},
   take(pause){
     if(owner!==pause)owner?.();
     const live=document.querySelector('#mPlay');
     if(live?.getAttribute('aria-pressed')==='true')live.click();
     owner=pause
   },
   release(pause){if(owner===pause)owner=null},
   advance(t,dt,duration){return Math.min(1,t+Math.min(100,Math.max(0,dt))*rate/duration)}
 };
 session.controller15=controller;
 return controller
}
