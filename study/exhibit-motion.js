// The film passes normalized time. Every offset starts from the sheet's
// original pose, so the last frame can be scrubbed back to the first.
function ease(t,a,b){
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return u*u*(3-2*u)
}
// Soft starts avoid a sudden acceleration when an outline separates or
// a turntable reverses. The centre dwell remains available for inspection.
function coast(t,a,b){
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return u*u*u*(10+u*(6*u-15))
}
const reveal=(t,lag=0)=>coast(t,.12+lag,.42+lag)-coast(t,.65-lag,.93-lag);
const outlines=new Set(['r-08','r-10','p-31','p-22','p-23','p-28','a-22']);

// The source of each of these ten exhibits is a rigid exterior. A museum
// turntable rotates the complete model in its own centered display frame.
const profiles={
 'a-16':[.33,.35], 'x-02':[.53,0], 'n-01':[.42,.18], 'l-01':[.32,.21],
 'n-02':[.48,.13], 'l-07':[.4,.32], 'l-08':[.32,.39], 'e-01':[.2,.82],
 'i-02':[.49,.11], 'c-04':[.24,.64]
};
export function presentation(id){
 if(profiles[id])return 'Surface study';
 if(outlines.has(id)||id==='e-03')return 'Exploded view';
 if(id==='s-13')return 'Mooring sway';
 if(id==='s-06'||id==='p-01')return 'Wave motion';
 if(id==='p-03')return 'Optics';
 return ''
}
// Derive the viewing path from the range of the physical turntable.
// Broad shapes reveal their top face. Thin outlines hold a low profile.
export function surfaceShots(id){
 const profile=profiles[id];if(!profile)return null;
 const [yaw,roll]=profile,side=.29+.52*yaw;
 return [[0,'Profile',.025,.102],[.19,'Near edge',side,.23+.23*roll],
   [.4,'Upper contour',.12,.49+.58*roll],[.58,'Silhouette',-.04,.09],
   [.79,'Far edge',-side,.26+.27*yaw],[.94,'Surface light',-.15,.143],[1,'Profile',.025,.102]]
}
export function displayTurn(T,id){
 if(!profiles[id])return null;
 const [yaw,roll]=profiles[id],matrix=new T.Matrix4(),normal=new T.Matrix3(),angle=new T.Euler(0,0,0,'YXZ');
 return {matrix,normal,ranges:[],update(t){
   // Linger in profile for the narrated midpoint, then show the far side.
   const lift=coast(t,.084,.4)-coast(t,.4,.59)-.45*(coast(t,.61,.78)-coast(t,.8,1));
   const turn=coast(t,0,.235)-coast(t,.26,.58)-.96*(coast(t,.59,.8)-coast(t,.81,1));
   angle.set(roll*lift,-yaw*turn,0,'YXZ');matrix.makeRotationFromEuler(angle);normal.setFromMatrix4(matrix)
 }}
}
export function exhibitMotion(id,object,track,extent){
 const u=object.userData;
 if(id==='e-03'){
   // A reduced version of the headset sheet's illustrated Parts view.
   // The alternate face enclosure is hidden on this version of the model.
   const [shell,bar,pack,glasses]=object.children;
   if(shell?.children[0]?.name!=='shell')return;
   const separate=(node,label,x,y,lag)=>track(node,label,(t,p)=>{
     const amount=.36*reveal(t,lag);
     p.x+=x*amount;p.y+=y*amount
   });
   separate(shell,'Helmet shell',0,.09,0);
   separate(bar,'Front camera bar',.14,.05,.035);
   separate(pack,'Rear pack',-.14,.02,.035);
   separate(glasses,'Display glasses',.16,-.1,.075);
   return
 }
 if(id==='p-03'){
   // An inspection sweep about the existing two roof mounts. The nested
   // optical heads inherit the motion of their housings.
   for(const b of u.bd||[]){
     const {az,el}=b.userData;
     if(!az||!el)continue;
     const side=Math.sign(az.rotation.y);
     track(az,'Roof housings',(t,p,r)=>{r.y+=side*.32*reveal(t)});
     track(el,'Optical heads',(t,p,r)=>{r.z+=.14*reveal(t,.09)})
   }
   return
 }
 if(id==='s-06'||id==='p-01'||id==='s-13'){
   // Use the original waterline or tether pivot. Fade the sheet's wave
   // motion at each end so neither the model nor the framing jumps.
   const rad=Math.PI/180;
   track(object,id==='s-13'?'Mooring sway':'Hull motion',(t,p,r)=>{
     const s=16*t,a=ease(t,0,.13)-ease(t,.87,1);
     if(id==='s-13'){
       r.x+=a*.08*Math.sin(s*1.4)
     }else if(id==='p-01'){
       p.y+=a*.12*Math.sin(s*.6);
       r.x+=a*.006*Math.sin(s*.43)
     }else{
       p.y+=a*(.24*Math.sin(s*.58)+.1*Math.sin(s*1.07+1.3));
       r.x+=a*rad*(.9*Math.sin(s*.5)+.35*Math.sin(s*1.13+.7));
       r.z+=a*rad*(.38*Math.sin(s*.62+2)+.14*Math.sin(s*1.2))
     }
   });
   return
 }
 if(!outlines.has(id))return;
 // Diagram only. Pull the exterior silhouettes clear of their background
 // without changing their angles. The paired wings start on the centerline.
 // Each fin has a separate rotated parent with local +Z pointing outward.
 for(const {m,z} of u.wings||[]){
   const offset=Math.sign(z)*.044*extent[0];
   track(m,'Wing outline',(t,p)=>{p.z+=offset*reveal(t)})
 }
 for(const fin of u.fins||[]){
   const offset=Math.min(.4*fin.position.z,.02*extent[0]);
   track(fin,'Fin outline',(t,p)=>{p.z+=offset*reveal(t,.06)})
 }
}
