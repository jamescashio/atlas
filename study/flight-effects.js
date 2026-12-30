// Secondary motion in the museum copy only. All distances use the same
// metres as the sheet. This is illustrative motion, not engineering data.
const clamp=n=>Math.max(0,Math.min(1,n));
const ramp=(x,a,b)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const pulse=(x,a,b,c,d)=>ramp(x,a,b)-ramp(x,c,d);
const TAU=2*Math.PI;

// Remember only the vertices that need secondary motion. Before sampling
// a new frame restore the exact primary pose, including its normals. This
// also works when replay() short-circuits a repeated timestamp.
function patch(geo,select,normals=false){
 const {position:P,normal:N}=geo.attributes,p=P.array,n=N.array;
 const indices=[];
 for(let i=0;i<p.length;i+=3)if(select(p[i],p[i+1],p[i+2],i/3))indices.push(i);
 if(!indices.length)return null;
 const spans=[];
 for(const i of indices){
   const span=spans.at(-1);
   if(span&&i-span.end<84)span.end=i+3;
   else spans.push({start:i,end:i+3})
 }
 for(const span of spans){
   span.p=p.slice(span.start,span.end);
   if(normals)span.n=n.slice(span.start,span.end)
 }
 let changed=false;
 const upload=()=>{
   for(const {start,end} of spans){
     P.addUpdateRange?.(start,end-start);if(normals)N.addUpdateRange?.(start,end-start)
   }
   P.needsUpdate=true;if(normals)N.needsUpdate=true
 };
 return {
   restore(){
     if(!changed)return;
     for(const a of spans){p.set(a.p,a.start);if(normals)n.set(a.n,a.start)}
   },
   apply(fn){
     if(fn){
       for(const a of spans){
         a.p.set(p.subarray(a.start,a.end));if(normals)a.n.set(n.subarray(a.start,a.end))
       }
       for(const i of indices)fn(p,n,i)
     }
     if(changed||fn)upload();
     changed=!!fn
   }
 }
}

// The sheet has an upper sleeve, an inner piston and three tires. The
// fuselage settles about the main gear as the nose leg takes the load.
// Tire vertices inside the contact patch flatten on the fixed runway.
function landing(geo,extent,mesh){
 const ground=-extent[1]*.5;
 const legs=patch(geo,(x,y,z)=>y<ground+.99&&(
   Math.abs(x-4.35)<.6&&Math.abs(z)<.25||
   Math.abs(x+1.7)<.51&&Math.abs(Math.abs(z)-1.59)<.29));
 return {patch:legs,apply(t,guide){
   // Between conversion and descent the airframe reacts gently in
   // opposite directions through the roll and pitch axes. The corrections
   // die out before tire contact so the runway constraint remains exact.
   // A short lateral correction arrests the drift before touchdown.
   // With the Studio clock the aircraft climbs, so hold until lift-off.
   const hover=guide.intro?pulse(t,guide.movie15?.623:.36,guide.movie15?.676:.58,.75,.875):pulse(t,.57,.71,.84,.972);
   guide.slip=null;
   if(hover){
     mesh.rotation.x=hover*(.012*Math.sin(30*t)+.004*Math.sin(61*t));
     mesh.rotation.z=.009*hover*Math.sin(26*t-.78);
     mesh.position.y=.081*hover*Math.sin(29*t+.4);
     mesh.position.x=.16*hover*Math.sin(15*t+1.8);
     mesh.position.z=.32*hover*Math.sin(18*t+1.24);
     mesh.rotation.y=-.027*hover*Math.cos(18*t+1.24);
     guide.slip={x:mesh.position.x,y:mesh.position.y,z:mesh.position.z,yaw:mesh.rotation.y}
   }
   const active=guide.intro&&t>.78;
   const u=Math.max(0,(t-.94)*24);
   const settle=ramp(u,0,.22)*(.083+.103*Math.exp(-3.6*Math.max(0,u-.22))*Math.cos((u-.22)*10.8));
   const pitch=.012*pulse(t,.78,.89,.938,.962);
   if(active){mesh.rotation.z+=pitch;mesh.position.y+=1.7*pitch-settle}
   const cs=Math.cos(pitch),sn=Math.sin(pitch);
   legs?.apply(active&&settle>0?(p,n,i)=>{
     const h=p[i+1]-ground,z=p[i+2],nose=p[i]>0;
     const travel=nose?Math.max(0,settle-6.05*pitch):settle;
     const loss=Math.min(.038,travel*.205),load=1-ramp(h,.72,.94);
     // Move the piston into the sleeve. Keep hubs circular and put the
     // sidewall bulge only on rubber next to the ground.
     p[i+1]=Math.max((ground-mesh.position.y-sn*p[i])/cs,p[i+1]+load*(travel-loss));
     if(h<.15){
       const side=nose?z:z-Math.sign(z)*1.6;
       p[i+2]+=.27*loss*(1-ramp(h,.005,.15))*Math.sign(side)
     }
   }:null);
   guide.suspension=active?settle:0
 }}
}

function flyingWing(geo,extent,mesh){
 const half=extent[2]*.5;
 const wings=patch(geo,(x,y,z)=>Math.abs(z)>half*.29,true);
 return {patch:wings,apply(t,guide){
   const lift=pulse(t,.18,.43,.89,1),bank=pulse(t,.41,.685,.735,.965);
   const angle=(.198*bank-.027*pulse(t,.85,.939,.944,1));
   const gust=guide.intro?.046*pulse(t,.38,.484,.62,.73)*Math.sin(48*t):0;
   const bend=lift*(.27+.18*bank+.047*Math.cos(22*t)+gust);
   mesh.rotation.x=angle;
   guide.bank=angle;guide.flex=bend;
   wings?.apply(bend?(p,n,i)=>{
     const z=p[i+2],k=(Math.abs(z)/half-.29)/.71;
     p[i+1]+=bend*k*k;
     // Reorient the shading normal along the local deflection slope.
     n[i+2]-=2*bend*k*Math.sign(z)*n[i+1]/(.71*half)
   }:null)
 }}
}

function proprotors(geo,extent,mesh,state){
 const hubs=state.anchors;
 if(!hubs?.length)return;
 const X=hubs[0][0]*extent[0],Z=Math.abs(hubs[0][2]*extent[2]);
 const tips=[];
 const blades=patch(geo,(x,y,z,vertex)=>{
   if(y<2.57||y>3.17)return false;
   const r=Math.hypot(x-X,Math.abs(z)-Z);
   if(r>5&&r<5.46){
     const side=Math.sign(z),dx=(x-X)/r,dz=(z-side*Z)/r;
     const tip=tips.find(t=>t.side===side&&t.dx*dx+t.dz*dz>.75);
     if(!tip)tips.push({r,side,dx,dz,i:vertex*3,point:[]});
     else if(r>tip.r){tip.r=r;tip.i=vertex*3}
   }
   return r>.63&&r<5.46
 },true);
 // Read the disc normal from three separated tip vertices. This follows
 // the authored head through pitch and tilt, including any hub offset
 // between the detailed and recorded models.
 const tri=tips.filter(t=>t.side===1).slice(0,3);
 const positions=geo.attributes.position.array;
 function discAxis(fallback){
   if(tri.length===3){
     const [{i:a},{i:b},{i:c}]=tri,p=positions;
     const bx=p[b]-p[a],by=p[b+1]-p[a+1],bz=p[b+2]-p[a+2];
     const dx=p[c]-p[a],dy=p[c+1]-p[a+1],dz=p[c+2]-p[a+2];
     const x=by*dz-bz*dy,y=bz*dx-bx*dz;
     const d=Math.hypot(x,y)*Math.sign(x+y);
     if(Math.abs(d)>1)return [x/d,y/d]
   }
   return [Math.sqrt(1-fallback*fallback),fallback]
 }
 return {patch:blades,apply(t,guide,pose){
   const hubs=pose.anchors;if(!hubs?.length){blades?.apply(null);return}
   // Use the animated rotor centres, so a manually driven nacelle can
   // tilt independently of the film clock. The shaft is 3.13 m long.
   const [cx,cy]=discAxis(clamp((hubs[0][1]*extent[1]+.18)/3.13));
   // Transfer the blade load from the climbing phase to the wing as
   // the axes turn forward. The recorded hubs remain the pivots.
   const gain=guide.studio?pulse(t,0,.07,.93,1):1;
   const load=gain*(.058+.146*cy+.024*Math.sin(14*t));
   // Small cyclic load changes with blade azimuth. Fade them out as
   // the rotor axis moves into the cruise position.
   const cyclic=.08*cy*cy*Math.cos(12*t);
   const x=hubs[0][0]*extent[0],y=hubs[0][1]*extent[1];
   guide.rotorAxis=[cx,cy];
   blades?.apply((p,n,i)=>{
     const dx=p[i]-x,dy=p[i+1]-y,dz=p[i+2]-Math.sign(p[i+2])*Z;
     const r=Math.max(.01,Math.hypot(dx,dy,dz)),k=clamp((r-.63)/4.715);
     const cone=load*k*k*(1+.13*dz/r+cyclic*(dx*cy-dy*cx)/r);
     p[i]+=cx*cone;p[i+1]+=cy*cone;
     const slope=2*load*k*(n[i]*cx+n[i+1]*cy)/(4.715*r);
     n[i]-=slope*dx;n[i+1]-=slope*dy;n[i+2]-=slope*dz
   });
   const p=geo.attributes.position.array;
   for(const {point,i} of tips){point[0]=p[i];point[1]=p[i+1];point[2]=p[i+2]}
   guide.rotorTips=tips
 }}
}

// Build the little deck tractor as a single, independently disposable mesh.
// Its tyres contact the illustrated deck plane, measured from the texture
// vertices. It does not enter the ship's model bounds or comparison data.
function tractor(T,mesh,geo,guide){
 const {position,props}=geo.attributes;
 let a,b,normal;
 for(let i=0;i<position.count;i++)if(props.getZ(i)===2){
   const v=new T.Vector3().fromBufferAttribute(position,i);
   if(!a){a=v;continue}
   if(!b){if(v.distanceTo(a)>2)b=v;continue}
   const n=new T.Vector3().crossVectors(b.clone().sub(a),v.sub(a));
   if(Math.abs(n.y)>8){normal=n.normalize();break}
 }
 if(!normal||Math.abs(normal.y)<.98)return;
 if(normal.y<0)normal.negate();
 const positions=[],colors=[],p=new T.Vector3(),n=new T.Vector3();
 function add(shape,color,x,y,z){
   const g=shape.index?shape.toNonIndexed():shape;
   const c=new T.Color(color);
   for(let i=0;i<g.attributes.position.count;i++){
     p.fromBufferAttribute(g.attributes.position,i);n.fromBufferAttribute(g.attributes.normal,i);
     const light=.62+.32*n.y-.11*n.x+.11*n.z;
     positions.push(p.x+x,p.y+y,p.z+z);colors.push(c.r*light,c.g*light,c.b*light)
   }
   g.dispose();if(g!==shape)shape.dispose()
 }
 const box=(x,y,z,l,h,w,color)=>add(new T.BoxGeometry(l,h,w),color,x,y,z);
 const steel=0x39414a,yellow=0xf7ae25;
 box(0,.42,0,3.73,.34,1.54,steel);
 box(-.3,.76,0,3.28,.53,1.66,yellow);
 box(.78,1.04,0,.32,.67,1.57,yellow);
 box(1.44,.8,0,.9,.44,1.53,0xe7eced);
 box(.26,1.23,0,.17,.58,.82,steel);
 box(-1.19,1.43,-.59,.068,.9,.068,steel);
 box(-1.19,1.93,-.59,.19,.12,.19,0xff8833);
 for(const s of [-1,1]){
   box(1.89,.78,s*.51,.045,.15,.25,0xfff8d8);
   box(-.25,.79,s*.834,2.98,.12,.026,0x2c3440);
   for(const x of [-1.23,1.29]){
     add(new T.CylinderGeometry(.39,.39,.32,14).rotateX(Math.PI/2),0x171c21,x,.39,s*.81);
     add(new T.CylinderGeometry(.19,.19,.036,12).rotateX(Math.PI/2),0xa8b4b8,x,.39,s*.977)
   }
 }
 const buffer=new T.BufferGeometry(),material=new T.MeshBasicMaterial({vertexColors:true});
 buffer.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 buffer.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const tug=new T.Mesh(buffer,material);tug.name='Illustrative deck tractor';tug.raycast=()=>{};mesh.add(tug);
 const previous=mesh.onBeforeRender;
 function visible(...args){
   previous?.apply(this,args);
   tug.visible=mesh.geometry===geo&&!!guide.intro&&!guide.suppressExterior&&!guide.cut&&!guide.peel&&!guide.drive&&guide.layer==='surface'
 }
 mesh.onBeforeRender=visible;
 geo.addEventListener('dispose',()=>{
   mesh.remove(tug);if(mesh.onBeforeRender===visible)mesh.onBeforeRender=previous;
   buffer.dispose();material.dispose()
 });
 return t=>{
   tug.visible=!!guide.intro&&!guide.suppressExterior&&!guide.cut&&!guide.peel&&!guide.drive&&guide.layer==='surface';
   const u=ramp(t,0,.42),x=-29+15*u,z=18-.71*Math.sin(u*Math.PI);
   tug.position.set(x,a.y-((x-a.x)*normal.x+(z-a.z)*normal.z)/normal.y+.02,z);
   tug.rotation.set(Math.atan2(normal.z,normal.y),.148*Math.cos(u*Math.PI),-Math.atan2(normal.x,normal.y))
 }
}
function flightDeck(T,geo,mesh,guide){
 const {position:P,pigment:C}=geo.attributes;
 // Two yellow shirts already on the sheet. Find their actual positions
 // in either packing of the model instead of indexing a geometry buffer.
 const crew=[{x:80.5},{x:-67.5}];
 for(const member of crew){
   let y=0,z=0,n=0;
   for(let i=0;i<P.count;i++){
     if(Math.abs(P.getX(i)-member.x)>.57||P.getY(i)>-4.5||P.getY(i)<-6.5)continue;
     if(C.getX(i)>.78&&C.getY(i)>.5&&C.getZ(i)<.23){
       n++;y+=P.getY(i);z+=P.getZ(i)
     }
   }
   if(n>30){member.y=y/n;member.z=z/n}
 }
 const figures=patch(geo,(x,y,z)=>{
   const c=crew[x>0?0:1];
   return Math.abs(x-c.x)<.53&&Math.abs(z-c.z)<.55&&y>c.y-.92&&y<c.y+.74
 },true);
 const vehicle=tractor(T,mesh,geo,guide);
 return {patch:figures,apply(t,guide){
   const sea=guide.weather==='rain'?1.26:guide.weather==='clear'?.73:1;
   const a=sea*pulse(t,0,.13,.87,1);
   const roll=a*(.014*Math.sin(12.4*t)+.006*Math.sin(19.2*t+.55));
   const heave=a*(.39*Math.sin(13*t)+.14*Math.cos(19.4*t));
   mesh.rotation.x=roll;mesh.rotation.z=.0035*a*Math.sin(11*t+.9);mesh.position.y=heave;
   guide.roll=roll;guide.heave=heave;guide.seaPitch=mesh.rotation.z;
   vehicle?.(t);
   const angles=[.42*pulse(t,.16,.37,.68,.9),-.32*pulse(t,.26,.49,.72,.94)];
   figures?.apply((angles[0]||angles[1])?(p,n,i)=>{
     const j=p[i]>0?0:1,c=crew[j],x=p[i]-c.x,z=p[i+2]-c.z;
     const k=ramp(p[i+1],c.y-.92,c.y+.22),angle=k*angles[j],s=Math.sin(angle),v=Math.cos(angle);
     p[i]=c.x+x*v-z*s+.09*k*angles[j];p[i+2]=c.z+x*s+z*v;
     const old=n[i];n[i]=old*v-n[i+2]*s;n[i+2]=old*s+n[i+2]*v
   }:null)
 }}
}

// A bank reversal rolls the view from one side of the heat shield to
// the other. Level the wings well before the landing chapter.
function orbiter(mesh){
 return {apply(t,guide){
   const turn=guide.intro?.227*pulse(t,.18,.315,.344,.447)-.176*pulse(t,.397,.524,.546,.674):0;
   guide.bank=mesh.rotation.x=turn
 }}
}
export function cinematicMotion(T,id,bundle,guide,mesh){
 const {geo,extent,animate}=bundle;
 if(!mesh||!guide||!animate||!['a-10','a-02','l-04','s-05','x-04'].includes(id))return animate;
 const effect=id==='x-04'?orbiter(mesh):id==='a-10'?landing(geo,extent,mesh):id==='a-02'?flyingWing(geo,extent,mesh):
   id==='l-04'?proprotors(geo,extent,mesh,animate(0)):flightDeck(T,geo,mesh,guide);
 if(!effect)return animate;
 return (t,drive=guide.drive)=>{
   effect.patch?.restore();
   const state=animate(t,drive);
   mesh.rotation.set(0,0,0);mesh.position.set(0,0,0);
   // The same rig serves the Studio and the films. Restore the source
   // buffers for measured, isolated and sectional views and both Studio
   // endpoints, even if the last frame used a flight or wave response.
   const parked=guide.studio&&(t<=0||t>=1);
   if(!parked&&!guide.suppressExterior&&!guide.cut&&!guide.peel&&!drive&&!guide.movingLabel)effect.apply(t,guide,state);
   else{
     effect.patch?.apply(null);
     guide.bank=guide.flex=guide.roll=guide.heave=guide.seaPitch=guide.suspension=0;
     guide.rotorAxis=guide.rotorTips=guide.slip=null
   }
   return state
 }
}
