// Public links contain the camera and exhibit only. Never copy audio, device or visitor settings.
const bounded=(v,a,b)=>Math.max(a,Math.min(b,v));
export const flagships=['a-10','a-02','l-04','x-04','s-05'];
const ease=(t,a,b)=>{
 const q=bounded((t-a)/(b-a),0,1);return q*q*(3-2*q)
};
const mix=(a,b,t)=>a+(b-a)*t;
// A second camera pass follows the subject through a demonstration.
// The five travelling shots below are in fractions of the exhibit bounds,
// sampled at the actual mechanism pivots. Compute from the movie clock,
// never the last rendered frame, so seeking works in both directions.
function subject(id,t,zone){
 const pulse=(a,b,c,d)=>ease(t,a,b)-ease(t,c,d);
 if(id==='a-10'){
   const tail=ease(t,.415,.634);
   return [mix(.083,-.416,tail),mix(.107,-.17,tail),0,
     pulse(.102,.338,.64,.844),mix(2.32,1.82,tail)]
 }
 if(id==='a-02'){
   // Hold the whole planform first, then follow the opening tip panels.
   const split=ease(t,.47,.737);
   return [mix(-.27,-.332,split),-.014,mix(.125,.327,split),
     pulse(.475,.693,.782,.965),1.73]
 }
 if(id==='l-04'){
   const tilt=Math.PI*.5*ease(t,.22,.78);
   // Stay slightly inboard of the near rotor so the fixed engine
   // housing stays in the same shot as the turning head.
   return [.166+.12*Math.sin(tilt),-.029+.282*Math.cos(tilt),.236,
     pulse(.158,.366,.643,.894),1.65]
 }
 if(id==='x-04'){
   const stow=ease(t,.105,.175),entry=ease(t,.167,.299);
   return [.095*entry,mix(.38-.402*stow,-.215,entry),-.105*(1-stow),
     pulse(.003,.083,.15,.249)+pulse(.272,.392,.47,.637),mix(1.71,1.24,entry)]
 }
 if(id==='s-05'){
   const jet=ease(t,.245,.457),run=Math.max(0,(t-.42)/.44);
   const track=.2+.413*run*run,wide=ease(t,.718,.987);
   return [mix(.166,mix(track,.24,wide),jet),mix(-.24+.15*ease(t,.03,.32),-.06+.21*ease(t,.77,1),jet),
     mix(.294,.063,jet),ease(t,.038,.204),mix(mix(2.77,2.38,jet),.702,wide)]
 }
 const [u,v,z,dx,,dz]=zone;
 const detail=bounded(1-Math.max(dx,dz)*1.85,0,1);
 return [u,v,z,pulse(.16,.472,.6,.88),1.16+detail*.54]
}
export function followFeature(id,t,pose,zone,extent,width,height){
 if(!width||!height)return pose;
 const [a,b,c,weight,magnification]=subject(id,t,zone);
 if(!weight)return pose;
 const [l,h,s]=extent,{az,alt,panX,panY,zoom}=pose;
 const ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(alt),se=Math.sin(alt);
 // Match the viewer's orthographic projection. Limit the push on a
 // narrow phone or a shallow landscape stage without moving the focus.
 const aspect=Math.min(width/height,height/width);
 const gain=mix(1,magnification,Math.min(1,.63+.56*aspect));
 const viewW=Math.abs(ca)*l+Math.abs(sa)*s,viewH=Math.abs(se)*(Math.abs(sa)*l+Math.abs(ca)*s)+ce*h;
 const f=Math.min(.868*width/viewW,.784*height/viewH);
 const padX=Math.min(.46,viewW*f*zoom*.5/width),padY=Math.min(.43,viewH*f*zoom*.5/height);
 const z=mix(zoom,gain,weight);
 const x=(ca*a*l-sa*c*s)*f*z/width;
 const y=(se*(sa*a*l+ca*c*s)-ce*b*h)*f*z/height;
 return {...pose,zoom:z,panX:mix(bounded(panX,padX-.465,.465-padX),-x,weight),
   panY:mix(bounded(panY,padY-.445,.455-padY),-y,weight)}
}
export const openings={
 'a-10':['A vertical arrival','Look behind the cockpit as the lift fan door opens. The rear nozzle turns downward.','Watch the runway come closer as the aircraft settles into a vertical landing.'],
 'a-02':['Out of the hangar','Light travels across the swept wing, revealing a continuous leading edge.','Follow the trailing edge as the gear folds away and the split panels open.'],
 'l-04':['Two ways to fly','At first the proprotors lift the aircraft like a helicopter.','Their axes turn forward. The wing carries more of the lift as the aircraft gathers speed.'],
 'x-04':['From sunrise to touchdown','At first light the solar panels fold away. Look for the dark underside as the vehicle turns.','The glow fades. The landing gear extends as the spaceplane glides back to the runway.'],
 's-05':['A flight deck at sea','The deck rises and falls against the horizon. Follow the aircraft and the moving deck edge.','Look for the elevator joining two levels of the ship. The aircraft gives a sense of scale.']
};
export function readMoment(q){
 const data={mode:q.get('director'),reveal:null,pins:null,selected:'',solo:false,macro:false};
 if(q.has('skin')&&Number.isFinite(+q.get('skin')))data.reveal=bounded(+q.get('skin'),0,100);
 if(q.has('pins'))data.pins=q.get('pins')==='1';
 const sel=q.get('focus')||'';
 if(/^(?:p:[0-7]|m:[A-Za-z0-9 .()/-]{1,60})$/.test(sel)){
   data.selected=sel;data.solo=q.get('solo')==='1';data.macro=q.get('macro')==='1'
 }
 const a=q.get('orbit')?.split(',').map(Number);
 if(a?.length===5&&a.every(Number.isFinite))data.pose={az:bounded(a[0],-1000,1000),alt:bounded(a[1],-1.58,1.58),zoom:bounded(a[2],.42,6),panX:bounded(a[3],-1,1),panY:bounded(a[4],-1,1)};
 return data
}
export function momentUrl(id,t,d,pose,options){
 const u=new URL('https://cashio.us/atlas/'+id+'/'),q=u.searchParams;
 q.set('study','museum');q.set('room','feature');q.set('at',Number((t*(options.film?60:options.intro?24:16)).toFixed(3)));
 if(options.film)q.set('film','1');else if(options.intro)q.set('intro','1');
 if(d.mode!=='cinematic')q.set('director',d.mode);
 if(d.mode==='engineering')q.set('skin',d.reveal);
 q.set('pins',d.pins?1:0);
 if(d.selected){
   q.set('focus',d.selected);
   if(d.solo)q.set('solo',1);
   if(d.macro)q.set('macro',1)
 }
 if(options.view==='manual')q.set('orbit',[pose.az,pose.alt,pose.zoom,pose.panX,pose.panY].map(n=>Number(n.toFixed(5))).join(','));
 if(options.view!=='director')q.set('camera',options.view);
 if(options.layer!=='surface')q.set('overlay',options.layer);
 if(options.cut)q.set('cut',options.cut);
 if(options.weather!=='auto')q.set('weather',options.weather);
 if(options.speed!==1)q.set('rate',options.speed);
 if(options.plate)q.set('plate',1);
 return u.href
}
