import {presentation,surfaceShots} from './exhibit-motion.js?v=21';
// Camera direction and sequence markers for Atlas films.
// Each shot shares the mechanism clock. Angles are radians, t is normalized.
const shows={
 'e-03':[[0,'Helmet',.78,.28],[.21,'Shell',.43,.45],[.43,'Glasses',.22,.07],[.63,'Camera bar',1.1,.24],[.83,'Rear pack',-.71,.23],[1,'Together',-.3,.16]],
 's-06':[[0,'Hull',.45,.2],[.26,'Bow',.86,.13],[.5,'Waterline',.15,.085],[.76,'Front',1.45,.18],[1,'Profile',.12,.16]],
 's-13':[[0,'Sensor',.5,.22],[.24,'Body',.08,.32],[.49,'End view',1.18,.17],[.74,'Sway',.48,.08],[1,'Profile',.05,.11]],
 'p-01':[[0,'Ship',.46,.24],[.25,'Waterline',.1,.1],[.46,'Deck',-.23,.59],[.74,'Stern',-1.14,.42],[1,'Profile',-.04,.16]],
 'p-03':[[0,'Shelter',.51,.21],[.24,'Roof',.22,.64],[.47,'Housings',-.44,.29],[.69,'Optics',-.78,.18],[.89,'Side',-.18,.14],[1,'Profile',.07,.2]],
 'a-10':[[0,'Approach',.48,.22],[.17,'Doors open',.33,.65],[.42,'Lift fan',-.27,.84],[.64,'Nozzle turns',-1.02,.09],[.88,'Hover',-.14,.08],[1,'Balance',.21,.16]],
 'a-02':[[0,'Departure',.55,.14],[.23,'Gear up',.24,.41],[.42,'Wing profile',-.4,.92],[.61,'Trailing edge',-1.39,1.33],[.85,'Bank',-1.87,.46],[1,'Cruise',-2.14,.25]],
 'l-04':[[0,'Hover',.77,.25],[.22,'Rotor hubs',1.26,.44],[.46,'Tilt',.24,.1],[.72,'Conversion',-.38,.29],[.9,'Forward flight',-.95,.47],[1,'Cruise',-1.17,.27]],
 'x-04':[[0,'Orbit',-.47,.32],[.23,'Underside',-.25,-.57],[.43,'Heat shield',.43,-1.05],[.64,'Glide',.58,-.14],[.74,'Gear down',.45,.24],[.94,'Landing',-.09,.19],[1,'Rollout',-.34,.19]],
 's-05':[[0,'At sea',.56,.18],[.18,'Flight deck',.29,.54],[.41,'Line up',-.42,.89],[.65,'Launch',-.75,.58],[.81,'Climb',-.42,.26],[1,'Underway',.09,.21]],
 'a-01':[[0,'Cruise',.34,.19],[.26,'Aft view',-.67,.39],[.53,'Supercruise',-1.1,.08],[.8,'Airflow',-.38,.16],[1,'Flyby',.7,.25]],
 's-08':[[0,'Descent',.46,.2],[.28,'Glide',.03,-.33],[.52,'Wing profile',-.41,.72],[.76,'Climb',-1.06,.47],[1,'Level',-1.4,.16]],
 'a-23':[[0,'Long nose',.4,.25],[.32,'Flight deck',.25,.5],[.62,'Profile',-.12,.12],[.88,'Forward view',1.04,.3],[1,'Cruise',1.2,.35]]
};
// Optional 24-second opening films. Camera marks and the atmosphere share an
// absolute clock, so a jump or a replay always returns to the same shot.
// [time, chapter, bearing, elevation, magnification, horizontal, vertical]
const openings={
 'a-10':[
   [0,'Inbound',1.17,.139,.62,.095,-.08],[.16,'Doors',.38,.285,.925,.01,-.08],
   [.39,'Lift fan',-.214,.925,1.04,-.024,-.052],[.6,'Hover',-.99,.215,.954,.02,-.07],
   [.77,'Descent',-.432,.103,.933,.02,-.01],[.94,'Touchdown',.12,.083,1.036,0,.033],[1,'Parked',.203,.124,.98,0,.041]],
 'a-02':[
   [0,'Hangar',1.52,.066,.71,0,.05],[.135,'First light',1.29,.165,.9,0,.065],
   [.28,'Reveal',.92,.21,.98,0,.01],[.44,'Climb',-.036,.566,.937,.022,-.04],
   [.66,'Planform',-1.18,1.28,1,0,0],[.85,'Bank',-1.98,.48,.89,0,-.01],[1,'Cruise',-2.57,.15,.67,-.08,-.05]],
 'l-04':[
   [0,'Hover',1.44,.12,.69,0,.04],[.19,'Proprotors',1.12,.53,.95,.02,0],
   [.43,'Transition',.435,.242,1.012,.01,-.01],[.66,'Conversion',-.35,.13,.89,-.02,-.01],
   [.82,'Climb',-.86,-.23,.84,-.035,0],[1,'Cruise',-1.23,.22,.65,.06,-.07]],
 'x-04':[
   [0,'Dawn',-.83,.19,.62,-.1,-.05],[.15,'Sunrise',-.36,.41,.84,-.016,-.055],
   [.34,'Reentry',-.08,-.62,.95,.02,0],[.53,'Heat shield',.64,-.89,.97,.01,0],
   [.73,'Approach',.782,.116,.765,.02,-.08],[.94,'Flare',.04,.077,1.018,.01,.015],[1,'Rollout',-.36,.14,.91,-.055,.035]],
 's-05':[
   [0,'At sea',1.06,.114,.62,.035,.04],[.16,'Deck lift',.67,.325,.982,-.02,.044],
   [.34,'Flight deck',.03,.68,1.025,0,.02],[.56,'Deck run',-.54,.89,1.035,0,0],
   [.77,'Departure',-1.02,.39,.95,.015,.007],[.91,'Climb',-.54,.21,.76,0,.025],[1,'Underway',-.17,.146,.63,0,.045]]
};
const overview=[[0,'Arrival',.45,.23],[.22,'Approach',.6,.3],[.48,'Feature',.35,.45],[.71,'Detail',-.26,.32],[.9,'Profile',-.13,.16],[1,'Overview',0,.16]];
// Opening reels use the authored feature viewpoint as the hero shot. A
// survey of a broad deck needs different camera heights from a stationary
// object or a low pass over a wing. The frame clock remains seekable.
const families={
 deck:'c-02 c-06 p-18',
 ship:'s-04 s-09 s-10 s-12 s-15 x-03 p-29 p-30',
 dive:'s-01 s-02 s-03 s-07 s-11 s-14 p-13 c-10 p-20 p-21 p-19 c-12 p-24 p-25 p-26 p-27',
 vehicle:'l-02 l-03 l-05 l-09 l-10 l-12 p-02 p-10 p-09 p-12 ir-01 c-08',
 station:'e-02 e-04 l-11 r-06 p-04',
 fold:'a-07 a-08 a-09 a-15 a-21 l-06 p-32 r-09',
 sweep:'a-03 a-04 a-05 a-06 a-11 a-17 a-18 a-19 a-20 x-01 r-01 r-05 r-07 c-01 c-03 c-05 c-07 c-09 c-11 p-05 p-06 p-07 p-08 p-11 p-14 p-15 p-16'
};
const cameraType=new Map(Object.entries(families).flatMap(([type,ids])=>ids.split(' ').map(id=>[id,type])));
const specials={
 'a-14':[[0,'Nacelles',.89,.2,.72,.06,-.03],[.22,'Rotor discs',.41,.72,.9,.01,0],[.48,'Spin down',-.2,.86,.99,0,0],[.74,'Folding',-.84,.49,.93,0,0],[1,'Profile',-.16,.17,.81,.055,.01]],
 'a-12':[[0,'Approach',.94,.13,.66,0,.01],[.22,'Balance',.25,.29,.94,0,0],[.53,'Transition',-.19,.23,.99,0,0],[.76,'Upright',-.58,.48,.94,.01,0],[1,'Vertical',-.95,.24,.73,.04,.01]],
 'a-13':[[0,'Transport',.48,.27,.74,-.07,.03],[.21,'Tail',-.25,.31,.92,.018,0],[.48,'Ramp',-1.27,.075,1.035,.04,.01],[.73,'Cargo bay',-1.08,.25,.98,.01,0],[1,'Profile',-.32,.46,.71,-.08,-.035]],
 'p-17':[[0,'Silhouette',.6,.08,.72,.047,.014],[.25,'Rear quarter',-.52,.23,.92,.027,0],[.49,'Twin fins',-1.44,.14,1.04,0,-.01],[.73,'Sweep',-.73,.78,.95,.022,0],[1,'Profile',.03,.26,.81,-.035,-.028]]
};
export function openingShots(id,fallback){
 if(openings[id]||specials[id])return openings[id]||specials[id];
 const src=shows[id]||fallback||surfaceShots(id)||overview;
 const rigid=presentation(id)==='Surface study';
 if(shows[id]||rigid||presentation(id)==='Exploded view'){
   return src.map(([t,name,az,alt])=>{
     const focus=Math.sin(t*Math.PI)**2;
     return [t,name,az,alt,(rigid?.81:.73)+(rigid?.17:.28)*focus,-.062*Math.cos(t*Math.PI),.024*Math.sin(2*t*Math.PI)]
   })
 }
 const [, ,az,alt]=src[2],s=az<0?-1:1;
 const form=cameraType.get(id)||'study';
 // [opening, lead, subject, second angle, exit]. Let the camera cross the
 // centreline once, then settle into a wide closing composition.
 const routes={
   ship:[['Waterline',-.67*s,.09],['Hull',-.16*s,.16],['Deck',az,alt],['Upper works',.91*s,.52],['Underway',.36*s,.17]],
   deck:[['Horizon',-.83,.105],['Deck edge',-.25,.3],['Plan',.14,1.15],['Island',.72,.61],['Wake',.99,.15]],
   dive:[['Descent',-.6*s,.32],['Beam',-.18*s,-.09],['Hull',az,alt],['Contour',.68*s,.45],['Depth',.27*s,.11]],
   vehicle:[['Approach',-.76*s,.123],['Ground level',-.16*s,.088],['Chassis',az,Math.max(.12,alt)],['Roof',.79*s,.68],['Profile',.16*s,.24]],
   station:[['Base',-.51*s,.12],['Silhouette',-.09*s,.184],['Structure',az,alt],['Above',.83*s,.72],['Profile',.12*s,.22]],
   sweep:[['Approach',-.82*s,.15],['Pass',-.34*s,.39],['Contours',az,alt],['Bank',.74*s,.55],['Departure',1.03*s,.23]],
   fold:[['Outline',-.63*s,.23],['Span',-.26*s,.62],['Movement',az,alt],['Plan',.18*s,1.31],['Edge',-.45*s,.23]],
   study:[['Form',-.51*s,.16],['Contour',-.22*s,.41],['Feature',az,alt],['Change',.58*s,.59],['Shape',.13*s,.19]]
 };
 const wide=form==='deck'||form==='dive'||form==='sweep';
 return routes[form].map(([name,a,b],i)=>[
   [0,.22,.51,.755,1][i],name,a,b,[wide?.664:.757,.93,1.018,.939,.736][i],
   [.074*s,.028*s,0,-.018*s,-.065*s][i],[.033,-.012,0,-.015,.039][i]
 ])
}
export function openingPose(id,t,pose,marks=openingShots(id)){
 const read=track(marks,t);
 const preserve=!(openings[id]||specials[id]);
 const follow=preserve?.52*Math.sin(Math.PI*t)**2:0;
 return {...pose,az:read(2),alt:read(3),zoom:read(4),
   panX:read(5)+follow*pose.panX,panY:read(6)+follow*pose.panY}
}
export function track(marks,t){
 let i=0;while(i<marks.length-2&&t>=marks[i+1][0])i++;
 const a=marks[i],b=marks[i+1],span=b[0]-a[0],u=clamp((t-a[0])/span,0,1);
 // Monotone Hermite tangents avoid stalls on long pans and overshoot at
 // direction changes. In particular the runway horizon never flips over.
 function read(j){
   function slope(n){
     if(!n||n===marks.length-1)return 0;
     const p=marks[n-1],q=marks[n],r=marks[n+1];
     const l=(q[j]-p[j])/(q[0]-p[0]),h=(r[j]-q[j])/(r[0]-q[0]);
     return l*h>0?2*l*h/(l+h):0
   }
   return a[j]+(b[j]-a[j])*u*u*(3-2*u)+span*u*(1-u)*((1-u)*slope(i)-u*slope(i+1))
 }
 return read
}
export function environment(id,item){
 if(id==='x-04')return 'orbit';
 if(item.group==='sh'||id==='x-03')return 'sea';
 if(item.group==='su')return 'underwater';
 if(['la','el'].includes(item.group)||['l-03','l-05','l-10','l-11','p-02'].includes(id))return 'ground';
 if(['a-02','a-01','a-23','a-20','l-04','a-13','x-01','a-03','a-19','a-18','a-05'].includes(id))return 'sky';
 if(item.group==='ac')return 'runway';
 return 'hangar'
}
export const hasCockpit=(id,item)=>['a-01','a-02','a-04','a-06','a-10','a-11','a-13','a-23','l-04','x-01','r-05','r-07','p-11','p-14','p-15','p-16','p-17','c-01','c-05','c-11'].includes(id);
const clamp=(a,b,c)=>Math.max(b,Math.min(a,c));
export function direction(id,entry,env,zone){
 const ship=env==='sea',ground=ship||env==='ground',start=entry.kind==='fins'?-.48:.46;
 const [u,v,z,dx,dy,dz,az,alt]=zone;
 const angle=b=>ground?Math.max(b,.11):b;
 const study=presentation(id);
 const staged=study==='Surface study'?surfaceShots(id):
   study==='Exploded view'?[[0,'Profile',.16,.19],[.2,'Silhouette',.41,.37],[.43,'Outlines',.14,.82],[.64,'Shape',-.32,.47],[.87,'Return',-.46,.21],[1,'Profile',.09,.17]]:null;
 const shots=shows[id]||staged||[[0,'Overview',start,.24],[.24,'Approach',start+(az-start)*.44,angle(.19+alt*.28)],[.51,'Feature',az,angle(alt)],[.76,'Detail',az+(az>0?-.27:.27),angle(alt*.67+.12)],[1,'Profile',-.04,ship?.23:.13]];
 return {shots,at(t,continuous=false){
   let ix=0;while(ix<shots.length-2&&shots[ix+1][0]<=t)ix++;
   const left=shots[ix],right=shots[ix+1];
   let k=clamp((t-left[0])/(right[0]-left[0]),0,1);k=k*k*(3-2*k);
   // A continuous documentary move carries velocity through camera marks.
   // Other views keep their original start/stop framing at every mark.
   const read=continuous?track(shots,t):j=>left[j]+(right[j]-left[j])*k;
   const a=read(2),b=read(3);
   const p=Math.sin(Math.PI*t)**2;
   return {az:a,alt:b,panX:-Math.cos(a)*u*.63*p,panY:entry.kind==='lift'?-.055*p:Math.cos(b)*v*.15*p,zoom:.96+.08*p}
 }}
}
export function closePose(zone,extent,canvas){
 const [u,v,z,dx,dy,dz,az,alt]=zone,ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(alt),se=Math.sin(alt);
 const w=canvas.clientWidth||640,h=canvas.clientHeight||400,[l,y,d]=extent;
 const zoom=clamp(1/Math.max(.1,dx*1.65,dz*1.6*d/l),1.28,2.77);
 const f=zoom*Math.min(.868*w/(Math.abs(ca)*l+Math.abs(sa)*d),.784*h/(Math.abs(se)*(Math.abs(sa)*l+Math.abs(ca)*d)+ce*y));
 return {az,alt,zoom,panX:-(ca*u*l-sa*z*d)*f/w,panY:(ce*v*y-se*(sa*u*l+ca*z*d))*f/h}
}
export function demonstration(g,{x,y,sa,ca,se,ce,f,w,h,extent:s},guide){
 if(guide.intro&&guide.layer==='surface')return;
 const [u,v,z,dx,dy,dz]=guide.zone,t=guide.time,kind=guide.kind;
 const point=(a,b,c)=>[x+f*(ca*a*s[0]-sa*c*s[2]),y+f*(se*(sa*a*s[0]+ca*c*s[2])-ce*b*s[1])];
 const size=Math.min(w,h),px=Math.max(1,size/560),gold='#ffce79';
 const targets=guide.moving?[guide.moving]:guide.anchors||[[u,v,z]];
 g.save();g.lineCap='round';g.lineJoin='round';
 const line=(a,b,off,c='#b8ebff',cycles=5)=>{
   const q=(t*cycles+off)%1;
   const at=m=>[a[0]+(b[0]-a[0])*m,a[1]+(b[1]-a[1])*m];
   g.globalAlpha=Math.sin(q*Math.PI)*.83;g.strokeStyle=c;g.beginPath();g.moveTo(...at(.8*q));g.lineTo(...at(.8*q+.2));g.stroke()
 };
 g.lineWidth=1.42*px;
 if(guide.layer==='flow'||guide.layer==='surface'&&['jet','lift','hull','return'].includes(kind)){
   if(kind==='lift'){
     const k=clamp((t-.31)/.33,0,1);
     for(const i of [-1,0,1]){
       if(t>.31)line(point(.07+i*.019,-.12,0),point(.07+i*.04,-1.14,0),.34*(i+1));
       line(point(-.405+i*.02,-.02,0),point(-.74+.27*k+i*.02,-1.03*k,0),.39*(i+1),gold)
     }
   }else if(kind==='rotor'){
     const k=clamp((t-.22)/.56,0,1);
     for(const [a,b,c] of targets)for(let j=-2;j<=2;j++)line(point(a,b,c+j*.044),point(a-k*.43,b-(1-k)*1.1,c+j*.071),.42*(j+2))
   }else if(kind!=='return'||t<.66){
     const n=guide.layer==='flow'?13:6;
     for(let i=0;i<n;i++){
       const j=i/(n-1)-.5,d=kind==='return'||kind==='hull'?-.31:.21;
       line(point(.58,d+j*.94,.32+j*.52),point(-.62,d+j*1.08,.34+j*.56),.43*i,kind==='return'?'#ffbe80':'#caedff',6)
     }
   }
 }
 for(const [a,b,c] of targets){
   const pos=point(a,b,c),r=size*(.023+.011*Math.sin(t*8)**2);
   if(guide.layer==='energy'){
     for(const j of [-1,1])line(point(0,0,0),point(a+j*.08,b,c),j===1?0:.47,'#87ffdd',7)
   }
   if(guide.layer==='heat'&&!guide.web){
     const fade=g.createRadialGradient(...pos,0,...pos,size*.17);fade.addColorStop(0,'#ff7c3e88');fade.addColorStop(1,'#ef611200');
     g.fillStyle=fade;g.globalAlpha=.85;g.fillRect(0,0,w,h)
   }
   if(guide.layer==='clean'||guide.cut>0)continue;
   g.strokeStyle=guide.layer==='energy'?'#94ffde':gold;g.globalAlpha=.83;
   for(let j=0;j<4;j++){g.beginPath();g.arc(...pos,r,j*1.571+.25,j*1.571+1.32);g.stroke()}
   if(kind==='fins'){g.globalAlpha=.7;g.beginPath();g.moveTo(...point(u,0,c*.7));g.lineTo(...point(u,.48,c*1.24));g.stroke()}
 }
 g.restore()
}
