// Public links contain the camera and exhibit only. Never copy audio, device or visitor settings.
const bounded=(v,a,b)=>Math.max(a,Math.min(b,v));
export const flagships=['a-10','a-02','l-04','x-04','s-05'];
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
 q.set('study','museum');q.set('room','feature');q.set('at',Number((t*(options.intro?24:16)).toFixed(3)));
 if(options.intro)q.set('intro','1');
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
