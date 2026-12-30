import {exhibitMotion,presentation} from './exhibit-motion.js?v=21';
// The film uses the original exhibit's pivots and axes. Only the museum
// copy of the vertex buffers is posed. Seeking never changes the live sheet.
const eased=(t,a,b)=>{const s=Math.max(0,Math.min(1,(t-a)/(b-a)));return s*s*(3-2*s)};
const TAU=2*Math.PI;
const wave=t=>Math.sin(TAU*t);
const down=(t,a=.04,b=.25)=>1-eased(t,a,b);

const travel=t=>4.2*eased(t,.04,.94);
const vehicle=id=>['l-02','l-09','r-06','p-12','l-12','p-09','p-10','ir-01'].includes(id);
const runningGear=(id,object)=>!vehicle(id)?null:id==='l-02'?object.userData:object.parent?.userData;
// Smooth the start and finish of a powered hinge. Both angular speed
// and acceleration go to zero at the stops. All poses are seekable.
function hinge(t,a,b){
 const q=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return q*q*q*(10+q*(-15+6*q))
}
// Integral of a smooth change of rotor speed, in turns of the clock.
// Unlike ramp(t)*t, this cannot overshoot the final angular velocity.
function spool(t,start,end){
 if(t<=start)return 0;
 if(t>=end)return t-.5*(end+start);
 const u=(t-start)/(end-start);
 return (end-start)*u*u*u*(1-.5*u)
}
const transition=t=>Math.PI*.5*hinge(t,.18,.75);
function rig(id,object,track,extent,interior){
 const U=object.userData,child=object.children;
 exhibitMotion(id,object,track,extent);
 const turn=(node,label,axis,value)=>track(node,label,(t,p,r)=>{r[axis]=value(t)});
 const amount=t=>hinge(t,.2,.49)-hinge(t,.78,.96);
 const signature=U.atlasRig;
 if(id==='a-01'&&signature){
   for(const {flaps} of signature.noz)for(const {fg,j} of flaps){
     track(fg,'Vectoring paddles',(t,p,r)=>{r.z+=Math.PI/9*(amount(t)-2*hinge(t,.54,.68)+hinge(t,.78,.96))})
   }
   for(const {hg,s} of signature.bays.main)turn(hg,'Ventral doors','x',t=>-s*105*Math.PI/180*amount(t));
   for(const {hg,s,axis} of signature.bays.side)track(hg,'Side doors',(t,p,r)=>{
     r.setFromQuaternion(hg.quaternion.clone().setFromAxisAngle(axis,s*115*Math.PI/180*amount(t)))
   });
   for(const {tr,s} of signature.sw)track(tr,'Trapeze rails',(t,p,r)=>{
     const k=hinge(t,.37,.56)-hinge(t,.68,.82);
     r.x=-s*25*Math.PI/180*k;p.z+=s*1.6*k;p.y-=.5*k
   });
   return
 }
 if(id==='a-02'&&signature){
   for(const {hg,s} of signature.doors)turn(hg,'Bay doors','x',t=>-s*100*Math.PI/180*amount(t));
   turn(signature.launcher,'Rotary mechanism','x',t=>Math.PI*.25*(hinge(t,.48,.7)-hinge(t,.74,.91)));
   track(signature.bayCut,'Bay cover',(t,p,r,s)=>{s.y*=Math.max(.001,1-amount(t))})
 }
 if(id==='l-01'){
   track(U.st1,'Lower stage',(t,p)=>{p.y-=.7*amount(t)});
   track(U.st2,'Upper stage',(t,p)=>{p.y+=.5*amount(t)});
   track(U.gl,'Glide body',(t,p,r)=>{p.y+=1.8*amount(t);r.z-=.12*amount(t)});
   return
 }
 if(id==='c-04'){
   track(child[8],'Glide body',(t,p,r)=>{p.x+=1.2*amount(t);r.z+=.15*amount(t)});
   return
 }
 if(id==='a-20'){
   for(const j of U.jets||[])track(j,'Air jets',(t,p,r,s)=>{
     const k=amount(t);
     s.x*=.001+k*(.7+.3*Math.cos(32*t+j.userData.e.z))
   });
   return
 }
 if(id==='c-06'){
   for(const g of U.jbd||[])turn(g,'Deck deflectors','z',t=>-.87*amount(t));
   for(const g of U.shut||[])track(g,'Launch shuttle',(t,p)=>{
     const k=hinge(t,.54,.78)-hinge(t,.8,.96);
     p.x+=k*24*Math.cos(g.rotation.y);p.z-=k*24*Math.sin(g.rotation.y)
   });
   track(child[11],'Deck elevators',(t,p)=>{p.y-=3.5*amount(t)});
   return
 }
 if(id==='l-02'&&U.tur)track(U.tur,'Turret',(t,p,r)=>{r.y+=.42*amount(t)});
 if(id==='s-01')object.traverse(o=>{
   if(o.userData.mastTravel)track(o,'Masts',(t,p)=>{p.y+=o.userData.mastTravel*amount(t)})
 });
 if(id==='s-02')for(const i of [5,6,7])track(child[i],'Masts',(t,p)=>{p.y+=1.8*amount(t)});
 if(id==='a-10'){
   const door=t=>hinge(t,.13,.47),swivel=t=>hinge(t,.31,.64);
   turn(U.fanDoor,'Lift fan door','z',t=>-1.15*door(t));
   for(const g of U.aux||[])turn(g,'Auxiliary inlets','z',t=>-.85*hinge(t,.17,.406));
   for(const {g,s} of U.vdoors||[])turn(g,'Lower doors','x',t=>-s*1.3*hinge(t,.145,.39));
   for(const {g} of U.roll||[])turn(g,'Roll outlets','z',t=>1.2*hinge(t,.22,.45));
   for(const v of U.vanes||[])turn(v,'Lift louvers','z',t=>.45*(1-swivel(t)));
   for(const g of U.tsm||[])turn(g,'Swiveling nozzle','z',t=>-95*Math.PI/540*swivel(t));
   const spin=t=>TAU*18*Math.max(0,t-.21)*eased(t,.21,.40);
   for(const {m,sp} of U.fans||[])turn(m,'Lift fan','y',t=>sp*(.3+spin(t)));
   turn(interior?.userData.drive,'Driveshaft','x',spin);
   return t=>eased(t,.56,.86)*(2.65+.07*wave(t*2))
 }
 if(id==='a-02'){
   // Spanwise pairs move together for pitch and oppositely for bank.
   // The outboard panels lead the bank while the root carries trim.
   const trim=t=>.11*(hinge(t,.18,.32)-hinge(t,.44,.59));
   const bank=t=>.23*(hinge(t,.32,.51)-1.62*hinge(t,.59,.75)+.62*hinge(t,.79,.94));
   // The trailing surfaces have their own pivots. The main panels and
   // wingtip brakes use different axes in the drawing model.
   for(let i=29;i<=36;i++){
     const node=child[i];if(node?.children[0]?.name!=='Flaperon')continue;
     const weight=[.68,.87,1,.44][(i-29)>>1],side=i%2?1:-1;
     turn(node,'Elevons','z',t=>trim(t)*(1.3-.5*weight)+side*weight*bank(t))
   }
   for(let i=37;i<=40;i++)turn(child[i],'Split tip surfaces','z',t=>(i%2?-.48:.48)*(i<39?1:.72)*(hinge(t,.53,.73)-hinge(t,.74,.93)));
   turn(child[41],'Center trailing edge','z',t=>1.46*trim(t)-.05*(hinge(t,.64,.77)-hinge(t,.81,.94)));
   if(signature)return;
   for(const i of [46,49,51])track(child[i],'Landing gear',(t,p,r,s)=>{
     const u=i===46?hinge(t,.04,.167):hinge(t,.064,.20);
     p.y+=u*(i===46?1.6:1.4);r.z=u*Math.PI/2;
     s.multiplyScalar(Math.max(.0001,down(u,.84,1)))
   });
   for(const i of [47,48,50,52])turn(child[i],'Wheel covers','x',t=>(1-hinge(t,i<49?.143:.182,i<49?.211:.245))*(i===52?1:-1)*(i<50?1.31:1.396));
   for(const i of [11,18])turn(child[i],'Intake covers','z',t=>.50*down(t,.04,.20));
   return t=>11*eased(t,0,.25)
 }
 if(id==='l-04'){
   for(const {g,head,s} of U.pyl||[]){
     turn(g,'Tilting proprotors','z',t=>Math.PI*.5*hinge(t,.22,.78));
     turn(head,'Rotor blades','y',t=>s*TAU*(16.5*t-3*spool(t,.22,.78)));
     for(const pg of head.userData.pitch||[])turn(pg,'Blade pitch','x',t=>s*(10+24*hinge(t,.22,.78))*Math.PI/180)
   }
   for(const leg of U.gear||[]){
     const axis=leg.userData.ax;
     track(leg,'Landing gear',(t,p,r,s)=>{
       const u=axis==='z'?hinge(t,.27,.407):hinge(t,.291,.44);r[axis==='z'?'z':'x']=(axis==='x-'?1:-1)*1.55*u;
       s.multiplyScalar(Math.max(.0001,down(u,.86,1)))
     })
   }
   return t=>.04+4.8*eased(t,.02,.39)
 }
 if(id==='x-04'){
   // Stow the existing three-panel array before closing the bay for
   // reentry. These poses use the illustrated bay and mast from X-04.
   if(U.arr){
     const {G0,mg,P}=U.arr;
     const raise=t=>down(t,.105,.175),top=t=>.09+1.36*raise(t);
     track(mg,'Solar mast',(t,p,r,s)=>{p.y=top(t);p.z=-.68*(1-raise(t));s.y=p.y+.08});
     track(G0,'Solar array',(t,p)=>{p.y=top(t)+.03;p.z=-.68*(1-raise(t))});
     for(const [i,panel] of P.entries())if(i)track(panel,'Solar array',(t,p,r)=>{
       const fold=(i%2?1:-1)*eased(t,.015,.105);
       r.x=fold*(Math.PI-.035);p.y=.026*fold
     });
     for(const {g,s} of U.doors)turn(g,'Bay doors','x',t=>s*2.35*down(t,.17,.24))
   }
   for(const {leg,dr,side,main} of U.legs||[]){
     track(dr,'Wheel doors',(t,p,r)=>{
       const a=hinge(t,main?.68:.695,main?.745:.76)*1.35;
       r.x=side*a;p.y-=Math.sin(a)*(main?.15:.13)
     });
     track(leg,'Landing gear',(t,p,r,s)=>{
       r.z=(main?-1:1)*1.78*(1-hinge(t,main?.722:.747,main?.864:.88));
       s.multiplyScalar(Math.max(.0001,eased(t,.715,.765)));
       // A brief compression on touchdown settles back to the static pose.
       const impact=main?.94:.95;
       p.y+=.026*Math.sin(Math.PI*eased(t,impact,impact+.05))
     });
     for(const wheel of leg.children.filter(o=>o.geometry?.type==='CylinderGeometry'&&Math.abs(o.rotation.x)>1)){
       // The mains touch before the nose. A short spin-up gives way
       // to a rolling wheel that slows as the orbiter runs out.
       const touch=main?.94:.95;
       turn(wheel,'Rolling wheels','y',t=>{
         const u=Math.max(0,(t-touch)/(1-touch));
         return -TAU*2.1*(spool(u,0,.12)-.75*spool(u,.48,1))/.745
       })
     }
   }
   // The drawing bakes the flap's offset from the nose into its vertices.
   // Keep its forward edge fixed as the aft edge deflects. Rotating the
   // node alone swings the entire plate around the nose during reentry.
   if(U.flap){
     const a=U.flap.geometry.attributes.position;
     let x=Infinity,lo=Infinity,hi=-Infinity;
     for(let i=0;i<a.count;i++){
       x=Math.min(x,a.getX(i));lo=Math.min(lo,a.getY(i));hi=Math.max(hi,a.getY(i))
     }
     const y=(lo+hi)*.5;
     track(U.flap,'Body flap',(t,p,r)=>{
       r.z=-.15*wave(eased(t,.51,.97))
     },false,[x,y,0])
   }
   return t=>5*down(t,.56,.94)+.026*Math.sin(Math.PI*eased(t,.94,.99))
 }
 if(id==='s-05'){
   // The moving aircraft and the aircraft riding the edge lift are
   // separate in the source. Keep their motion independent during seeking.
   const jet=child.find(g=>g.userData.nozzles&&Math.abs(g.position.z+9)<.3);
   track(jet,'Deck aircraft',(t,p,r)=>{
     const u=eased(t,.15,.41),a=Math.max(0,(t-.42)/.44);
     p.x=93-3*u-139*a*a;
     p.y+=16*eased(t,.77,1);
     r.z=-.16*eased(t,.75,.90)
   });
   const edge=child[33],plane=child.find(g=>g.userData.nozzles&&Math.abs(g.position.z+30.4)<.3);
   if(edge?.children[0]?.geometry?.type==='ShapeGeometry'&&plane){
     const lift=t=>11.4*(1-hinge(t,.03,.32));
     track(edge,'Deck elevator',(t,p)=>{p.y=-lift(t)});
     track(plane,'Deck elevator',(t,p)=>{p.y=21.05-lift(t)})
   }
   const panel=child[135]?.children[0];
   if(panel?.userData.st){
     const angle=t=>.98*(hinge(t,.15,.33)-hinge(t,.66,.83));
     turn(panel,'Deck panel','z',angle);
     for(const strut of panel.userData.st)track(strut,'Deck panel',(t,p,r,s)=>{
       const a=angle(t),x=1.7*Math.cos(a),y=1.7*Math.sin(a)+.02;
       p.x=(3.4+x)*.5;p.y=y*.5;r.z=Math.atan2(y,x-3.4)-Math.PI*.5;
       s.y=Math.hypot(x-3.4,y);if(a<.05)s.setScalar(.0001)
     })
   }
   return
 }
 // Group names here belong to the source models. Resolve only recognised
 // hinges and shafts. A one-piece model stays rigid in its feature film.
 const array=node=>Array.isArray(node)?node:node?[node]:[];
 const swing=(node,label,axis,value)=>{
   if(!node||!axis?.isVector3)return;
   const q=node.quaternion.clone();
   track(node,label,(t,p,r)=>r.setFromQuaternion(q.setFromAxisAngle(axis,value(t))))
 };
 const cycle=t=>wave(eased(t,.24,.89));
 const stow=t=>hinge(t,.08,.29);
 const hide=(s,k)=>{if(k>.99)s.setScalar(.0001)};
 const soar=t=>4*eased(t,.01,.26);
 // The mast top is a rotating three-piece assembly in the first two
 // ship scenes. The third has a pedestal with a single rotating bar.
 if(['s-04','s-09','x-03'].includes(id)){
   const hull=child[0]?.children;
   const antenna=id==='s-04'?hull?.[61]?.children[9]:id==='s-09'?hull?.[23]:hull?.[5]?.children[0];
   if(antenna?.isGroup&&antenna.children.length===(id==='x-03'?2:3))
     turn(antenna,'Mast antenna','y',t=>t*TAU*2.75)
 }
 if(id==='s-08'){
   // Recover the hinge line from the two ends of each existing glider
   // panel. The inboard edge has already been moved to the local origin.
   const modules=child[0]?.children||[];
   for(const mod of modules.slice(1,7)){
     for(const g of mod.children){
       if(!g.isGroup)continue;
       const side=Math.sign(g.position.z);
       if(g.children.length===1&&Math.abs(g.position.z)>6){
         turn(g,'Pod propellers','x',t=>side*TAU*8*(eased(t,.02,.24)+eased(t,.73,.98)));
         continue
       }
       if(g.children.length!==2||!g.children[0].geometry)continue;
       const p=g.children[0].geometry.attributes.position;
       let end=0;
       for(let i=0;i<p.count;i++)end=Math.max(end,Math.abs(p.getZ(i)));
       let x=Infinity;
       for(let i=0;i<p.count;i++)if(Math.abs(p.getZ(i))>end-.004)x=Math.min(x,p.getX(i));
       if(end<.3||!Number.isFinite(x))continue;
       const axis=g.position.clone().set(x,0,side*end).normalize();
       swing(g,'Glide surfaces',axis,t=>side*.14*wave(t)+.045*wave(t*2))
     }
   }
 }
 if(id==='a-21'||id==='r-09'){
   for(const {m,z} of U.wings||[])turn(m,'Folding wings','y',t=>-z*1.25*down(t,.19,.67))
 }
 if(id==='e-04'||id==='p-04'){
   const unit=id==='e-04'?U:child.find(g=>g.userData.az)?.userData;
   if(unit?.az&&unit.el){
     track(unit.az,'Rotating base',(t,p,r)=>{r.y+=.48*cycle(t)});
     track(unit.el,'Tilting head',(t,p,r)=>{r.z+=.14*wave(eased(t,.12,.81))})
   }
 }
 if(id==='l-11')for(const jack of U.jack||[]){
   const y=t=>.42-.40*eased(t,.10,.40);
   track(jack.userData.pad,'Support pads',(t,p)=>{p.y=y(t)});
   track(jack.userData.col,'Support columns',(t,p,r,s)=>{p.y=(.31+y(t))*.5;s.y=Math.max(.02,.31-y(t))})
 }
 if(id==='i-01')for(const g of U.bip||[]){
   track(g,'Folding supports',(t,p,r)=>{const u=eased(t,.14,.61);r.x=g.userData.s*.28*u;r.z=(1-u)*Math.PI*.485})
 }
 if(id==='a-01'){
   for(const i of [33,36,39])track(child[i],'Landing gear',(t,p,r,s)=>{
     const k=i===33?hinge(t,.06,.256):stow(t);
     p.y+=k*(i===33?1.28:.70);r.z=k*Math.PI/2;
     if(i!==33)p.z-=Math.sign(p.z)*1.30*eased(k,.4,1);
     hide(s,k)
   });
   for(const i of [34,35,38,41])track(child[i],'Wheel doors',(t,p,r)=>{r.x*=down(t,.24,.36)});
   for(const i of [37,40])track(child[i],'Wheel wells',(t,p,r,s)=>hide(s,eased(t,.24,.36)));
   return soar
 }
 if(id==='a-04'){
   for(const node of child){
     const {slide,ch,rot,leg,side,z}=node.userData;
     if(slide&&rot){
       track(slide,'Sliding flaps',(t,p)=>{p.x=ch*(-.96+.95*down(t,.16,.46))});
       turn(rot,'Flaps','z',t=>-.55*down(t,.16,.46))
     }
     if(leg)track(leg,'Landing gear',(t,p,r,s)=>{
       const k=stow(t);r.x=(side||-Math.sign(z))*k*Math.PI/2;hide(s,k)
     })
   }
   return soar
 }
 if(id==='a-09'){
   for(const {pv,s} of U.wings||[])turn(pv,'Folding wings','y',t=>-s*((U.sw||4)*Math.PI/180+down(t,.12,.72)*(90-(U.sw||4))*Math.PI/180))
 }
 if(id==='a-15'){
   for(const [i,g] of array(U.wing).entries())turn(g,'Folding wings','y',t=>(i?1:-1)*1.536*down(t,.12,.65));
   for(const [i,g] of array(U.can).entries())turn(g,'Foreplanes','y',t=>(i?1:-1)*1.43*down(t,.18,.71))
 }
 if(id==='a-12'){
   const body=child.find(o=>o.userData.nz);
   if(body){
     track(body,'Vertical transition',(t,p,r)=>{
       // The source origin is at the tail. Keep the midpoint in shot.
       const mid=extent[0]*.5;
       r.z=transition(t);r.x=0;
       p.x+=mid*(1-Math.cos(r.z));p.y-=mid*Math.sin(r.z)
     });
     turn(body.userData.nz,'Nozzle','z',t=>-.22*Math.sin(Math.PI*eased(t,.2,.78)))
   }
   return t=>extent[0]*.5*Math.sin(transition(t))+4*down(t,.55,.92)
 }
 if(id==='a-13'){
   // Four six-blade hubs are children of the aircraft group, each with
   // its own translucent propeller disc.
   object.traverse(o=>{
     if(o.isGroup&&o.children.length===7&&o.children.at(-1).geometry?.type==='CircleGeometry'&&o.children[0].isGroup)
       turn(o,'Propellers','x',t=>TAU*10*t)
   })
 }
 if(id==='s-01'){
   object.traverse(o=>{
     if(o.isGroup&&o.children.length===9&&o.children.every(b=>b.geometry?.type==='BoxGeometry')&&Math.abs(o.position.x)>50)
       turn(o,'Rotor','x',t=>TAU*6*t)
   })
 }
 if(id==='s-02'||id==='s-03'){
   const group=id==='s-02'?child:child[2]?.children||[];
   const rotor=group.find(o=>o.isGroup&&Math.abs(o.position.x-(id==='s-02'?162.8:102.8))<.1);
   turn(rotor,'Rotor','x',t=>TAU*6*t);
   if(id==='s-02')turn(child[10],'Forward planes','z',t=>.08*cycle(t));
   for(const node of group){
     const g=node.children[1];
     if(node.children[0]?.isMesh&&g?.isGroup&&g.position.x>85)turn(g,'Stern planes','y',t=>.10*wave(t+node.rotation.x/TAU))
   }
 }
 if(id==='s-14'||id==='c-10'||id==='p-13')object.traverse(o=>{
   if(!o.isGroup)return;
   const {x}=o.position,n=o.children.length;
   const single=id==='s-14'&&x===-5&&n===5||id==='c-10'&&x===-9.5&&n===7;
   if(single||id==='p-13'&&n===4&&o.parent.userData.prop===1)turn(o,'Propellers','x',t=>-TAU*7*t)
 });
 if(id==='c-02')track(U.lift,'Deck elevator',(t,p)=>{p.y-=3.5*(eased(t,.2,.45)-eased(t,.58,.86))});
 if(id==='s-12'){
   turn(U.bow,'Bow ramp','z',t=>-(Math.PI/2+.22)*eased(t,.14,.52));
   turn(U.stern,'Stern ramp','z',t=>(Math.PI/2+.15)*eased(t,.49,.83))
 }
 if(id==='l-06'){
   for(const {piv,ph,fold,dep,ri,s} of U.arms||[]){
     turn(piv,'Folding arms','y',t=>fold+(dep-fold)*eased(t,.06,.38));
     turn(ph,'Propellers','y',t=>s*(ri?1:-1)*TAU*16*spool(t,.38,.485))
   }
   return t=>.4*eased(t,.40,.66)
 }
 if(id==='p-02'&&Math.abs(U.er?.rotation.z||0)<.02){
   const truck=object.children[0];
   for(const node of truck?.children||[]){
     const rim=Math.abs(node.position.y-.67)<.001&&Math.abs(Math.abs(node.position.z)-1.02)<.001;
     if(rim&&node.isMesh&&Math.abs(node.rotation.x-Math.PI/2)<.001)turn(node,'Wheels','y',t=>-travel(t)/.67)
   }
 }
 const vehicleData=runningGear(id,object);
 if(vehicleData){
   // Keep the running gear planted while the sprung body pitches and
   // settles. The little oscillation dies away again when the wheels stop.
   const {body,d,S,wheels,wh,idl,spr}=vehicleData,run=d?.run||S?.run||S;
   const wheel=(node,name,radius)=>track(node,name,(t,p,r)=>{r.z=-travel(t)/radius},true);
   for(const w of wheels||Object.values(wh||{}).flat())wheel(w.m||w,'Road wheels',run.wr);
   for(const m of idl||[])wheel(m,'Idlers',run.idl[2]);
   for(const m of spr||[])wheel(m,'Sprockets',run.spr[2]);
   track(body,'Suspension',(t,p,r)=>{
     const envelope=Math.sin(Math.PI*eased(t,.04,.94)),v=travel(t);
     // Axles pass over the same low rise in succession. Use distance
     // for the road input, time for the damped response to braking.
     const bump=x=>Math.exp(-x*x);
     const front=bump((v-1.25)*3.3),rear=bump((v-2.57)*3.3);
     const rebound=Math.max(0,t-.73);
     r.z+=envelope*(.017*(front-rear)+.009*wave(t))-.009*wave(5*rebound)*Math.exp(-12*rebound)*down(t,.93,1);
     p.y+=envelope*(.024*(front+rear)+.006*wave(v*1.45))
   })
 }
 if(id==='l-05'||id==='l-10')for(const wheel of U.wheels||U.whl||[])turn(wheel,'Wheels','z',t=>-travel(t)/Math.max(.15,wheel.position.y));
 if(id==='a-14'){
   // Spin down before folding. Match opposing rotors at the stop.
   for(const pod of U.pods||[]){
     const {hin,hub,s}=pod.userData;
     turn(pod,'Tilting nacelles','z',t=>Math.PI*.5*down(t,.13,.50));
     turn(hub,'Proprotors','x',t=>s*TAU*10*(1-Math.max(0,1-t/.69)**1.6));
     for(const h of hin||[])turn(h,'Blade hinges','z',t=>(Math.PI/2-.06)*eased(t,.69,.90))
   }
   for(const leg of U.gear||[])track(leg,'Landing gear',(t,p,r,s)=>{
     const k=stow(t);
     if(leg.userData.side)r.x=leg.userData.side*1.54*k;else r.z=-1.54*k;
     hide(s,k)
   });
   return soar
 }
 if(id==='a-07'){
   // The original fold is oblique. Each reflected half has a local hinge.
   const axis=object.position.clone().set(1,1,1).normalize();
   for(const g of U.folds||[])swing(g,'Folding wings',axis,t=>-TAU*2/3*down(t,.06,.42))
 }
 if(id==='p-32'){
   for(const g of U.fold||[])turn(g,'Folding wings','x',t=>-g.userData.s*2.2*eased(t,.35,.82));
   turn(U.prop,'Propeller','x',t=>TAU*6*(t-spool(t,.17,.47))/.32);
   return
 }
 if(id==='a-08'){
   turn(U.rot,'Propeller','x',t=>TAU*14*t);
   for(const {piv,s} of U.elev||[])turn(piv,'Elevons','z',t=>s*.18*cycle(t));
   return
 }
 if(id==='c-01'){
   for(const {g,ax,half,s} of U.cs||[])swing(g,'Split trailing edge',ax,t=>half==='e'?.18*s*cycle(t):
     (half==='u'?1:-1)*.36*(eased(t,.42,.60)-eased(t,.70,.89)))
 }
 if(id==='c-05')for(const g of U.tips||[])turn(g,'Wingtip panels','x',t=>g.userData.s*.52*cycle(t));
 if(U.gearN){
   const fold=id==='a-07'?t=>eased(t,.56,.76):stow;
   track(U.gearN,'Landing gear',(t,p,r,s)=>{const k=fold(t);r.z=-1.5*k;hide(s,k)});
   for(const {g,s:side} of U.gearM||[])track(g,'Landing gear',(t,p,r,s)=>{
     const k=fold(t);r.z=1.4*k;r.x=side*.28*k;hide(s,k)
   })
 }
 if(id==='a-11'){
   for(const {g,nose,s:side} of U.legs||[])track(g,'Landing gear',(t,p,r,s)=>{
     const k=stow(t);if(nose)r.z=-1.55*k;else r.x=-side*1.5*k;hide(s,k)
   });
   for(const {g,s} of U.doors||[])turn(g,'Wheel doors','x',t=>s*1.45*down(t,.24,.32));
   return soar
 }
 if(id==='a-03'){
   for(const g of U.gear?.children||[])track(g,'Landing gear',(t,p,r,s)=>{const k=stow(t);r.z=k*Math.PI/2;hide(s,k)});
   return soar
 }
 for(const g of array(U.stab))turn(g,'Stabilizers','z',t=>-.16*cycle(t));
 for(const g of array(U.can2))turn(g,'Foreplanes','z',t=>.14*cycle(t));
 for(const {df,s} of array(U.cs))if(df)turn(df,'Trailing edge','x',t=>-.22*s*cycle(t));
 if(id==='r-01'){
   // These strut groups are rooted at ground level. Hinge them at the
   // top of the first cylinder, keeping the twin nose wheels together.
   for(const g of U.gear){
     const strut=g.children[0],nose=g.position.z===0;
     const top=strut.position.y+.5*strut.geometry.parameters.height;
     track(g,'Landing gear',(t,p,r,s)=>{
       const k=nose?hinge(t,.064,.238):stow(t);
       r.z=(nose?-1:1)*k*Math.PI/2;hide(s,k)
     },false,[0,top,0])
   }
   // The six leaves start vertical. Each pair folds toward its own
   // wheel centreline. Fit their span once so closed edges meet.
   for(const g of U.gdoor){
     const z=g.position.z,nose=Math.abs(z)<1;
     const span=z-(nose?0:Math.sign(z)*2.6);
     const scale=Math.abs(span)/g.children[0].geometry.parameters.height;
     track(g,'Wheel doors',(t,p,r,s)=>{
       s.y*=scale;
       r.x=Math.sign(span)*Math.PI*.5*(nose?hinge(t,.23,.332):hinge(t,.28,.386))
     })
   }
   return soar
 }
 if(Array.isArray(U.gear)){
   for(const g of U.gear)track(g,'Landing gear',(t,p,r,s)=>{
     const side=g.userData.k,k=side===0?hinge(t,.064,.248):stow(t);
     if(id==='c-01'||id==='c-05'){
       if(p.z)r.x=Math.sign(p.z)*1.54*k;else r.z=-1.54*k
     }else if(side===0)r.z=k*1.7;
     else if(side)r.x=side*k*1.55;
     else s.y*=Math.max(.01,1-k);
     hide(s,k)
   });
   for(const g of U.gdoor||[])track(g,'Wheel doors',(t,p,r,s)=>{
     const k=hinge(t,.242,.338);r.x=(g.userData.s?g.userData.s*1.4:r.x)*(1-k);hide(s,k)
   });
   for(const g of U.hatches||[])if(g.userData.side)turn(g,'Wheel doors','x',t=>-g.userData.side*1.55*(1-hinge(t,.248,.347)));
   return soar
 }
 if(U.gearN)return id==='a-07'?t=>5*eased(t,.44,.68):soar;
 if(id==='p-18'){
   track(U.cj,'Deck aircraft',(t,p,r)=>{
     const a=Math.max(0,Math.min(1.4,(t-.33)/.45)),k=a<=1?a*a:1+2*(a-1);
     p.x=70+80*k;p.z=9-3*k;p.y+=10*eased(t,.76,.96);
     r.z=.18*eased(t,.73,.87)
   });
   turn(U.jbd,'Deck panel','z',t=>-1.0*(eased(t,.12,.30)-eased(t,.60,.74)))
 }
 for(const [i,g] of array(U.radar).entries())turn(g,'Rotating array','y',t=>TAU*(2+i*.35)*t);
 for(const [i,g] of array(U.props).entries())turn(g,'Propellers','x',t=>TAU*8*(i%2?1:-1)*t);
 if(id==='s-07'){
   turn(U.rotor,'Rotor','x',t=>TAU*7*t);
   turn(U.mast,'Folding mast','z',t=>-1.52+1.64*(eased(t,.26,.47)-eased(t,.72,.90)))
 }
 if(id==='s-11'){
   turn(U.prop,'Rotor','x',t=>TAU*6*t);
   for(const [i,g] of array(U.rud).entries())turn(g,'Stern planes','z',t=>.1*wave(t+i*.25));
   for(const g of array(U.bp))turn(g,'Bow planes','z',t=>.09*cycle(t))
 }
 if(U.sp&&U.fp){
   turn(U.rot,'Rotor','x',t=>TAU*6*t);
   for(const [i,g] of array(U.sp).entries())turn(g,'Stern planes','z',t=>(i%2?1:-1)*.12*cycle(t));
   for(const g of array(U.fp))turn(g,'Forward planes','z',t=>-.10*cycle(t))
 }
 if(id==='e-02')turn(U.head,'Sensor head','y',t=>1.13*wave(t));
 if(id==='p-03')for(const [i,g] of array(U.fans).entries())if(g.parent.visible)turn(g,'Cooling fans','y',t=>TAU*(8+i)*t);
 if(id==='c-08'){
   turn(U.head,'Sensor head','y',t=>.15*cycle(t));
   // Solve the two equal links from a continuous diagonal gait. During
   // stance the foot travels at constant ground speed. Swing matches
   // that speed at both ends without a hard vertical impact.
   for(const {th,kn,ph} of U.legs||[]){
     const stride=t=>{
       const q=(t*4+ph/TAU)%1,u=Math.max(0,2*q-1);
       const reach=.1-.4*q+.4*hinge(u,0,1);
       const drop=.40-.077*Math.sin(Math.PI*u)**2;
       const bend=Math.acos(Math.min(1,Math.hypot(reach,drop)/.54));
       return [Math.atan2(reach,drop)-bend,bend*2]
     };
     turn(th,'Hip joints','z',t=>stride(t)[0]);turn(kn,'Knees','z',t=>stride(t)[1])
   }
 }
}

// The tractor and trailer batch all tyres together and all rims together.
// Each lathed profile occupies a contiguous span, including the stationary
// tractor spare at the end. Recover a pivot at the center of each wheel.
function truckWheels(T,d,pos,active,link){
 const tractor=d.n===20,part=tractor?d.node.parent.children.indexOf(d.node):d.n;
 const tire=part===(tractor?1:4),rim=part===(tractor?2:5);
 if(!tire&&!rim)return;
 const count=d.g.attributes.position.count/(tractor?9:12),segments=count/(6*(tire?11:8));
 if(!(tractor?[16,24]:[14,22]).includes(segments))return;
 const v=new T.Vector3(),box=new T.Box3();
 for(let i=0;i<(tractor?8:12);i++){
   const offset=d.start+count*i;
   box.makeEmpty();
   for(let j=offset;j<offset+count;j++)box.expandByPoint(v.fromBufferAttribute(pos,j));
   const {x,y}=box.getCenter(v),radius=(box.max.y-box.min.y)*.5/(rim ? .6464 : 1);
   if(radius<.2||radius>1)continue;
   const matrix=new T.Matrix4(),normal=new T.Matrix3(),inverse=new T.Matrix4().makeTranslation(-x,-y,0);
   const anim={matrix,normal,part:d.part,box:box.clone(),ranges:[],label:tractor?'Tractor wheels':'Trailer wheels',update(t){
     matrix.makeRotationZ(-travel(t)/radius).setPosition(x,y,0).multiply(inverse);
     normal.getNormalMatrix(matrix)
   }};
   link(anim,offset*3,count);active.push(anim)
 }
}

// Compile the small moving subtrees once. Every sampled pose comes from the
// bind frame, so reverse motion, pause, and repeated seeks cannot drift.
export function tracks(T,id,src,geo,sampling=false){
 const {list,object,transform}=src,entries=new Map(),labels=new Set();
 function track(node,label,apply,grounded=false,hinge=null){
   if(!node?.isObject3D||!node.parent)return;
   const base=transform.clone().multiply(node.parent.matrixWorld);
   const inverse=transform.clone().multiply(node.matrixWorld).invert();
   const p=node.position.clone(),r=node.rotation.clone(),s=node.scale.clone(),q=new T.Quaternion();
   // A local hinge belongs in the bind transforms. Interpolating a
   // separate position correction and rotation can let the edge drift.
   if(hinge){
     const offset=new T.Vector3(...hinge);
     inverse.premultiply(new T.Matrix4().makeTranslation(-offset.x,-offset.y,-offset.z));
     p.add(offset.multiply(s).applyEuler(r))
   }
   const rest=[p.clone(),r.clone(),s.clone()],matrix=new T.Matrix4(),normal=new T.Matrix3();
   entries.set(node,{matrix,normal,label,grounded,ranges:[],parent:null,
     local:sampling?{base,inverse,p,q,s}:null,
     update(t){
       p.copy(rest[0]);r.copy(rest[1]);s.copy(rest[2]);apply(t,p,r,s);
       matrix.compose(p,q.setFromEuler(r),s).premultiply(base).multiply(inverse);
       if(this.parent)matrix.premultiply(this.parent.matrix);
       normal.getNormalMatrix(matrix)
     }
   })
 }
 const height=rig(id,object,track,src.extent,src.interior);
 // Use a display-space matrix even for an unparented illustration. It is
 // deliberately absent from the list of independently selectable parts.
 // A static sheet can still show its constituent sections in the
 // inspection view. Do not rotate the entire exhibit as a substitute.
 if(!entries.size&&!height&&id!=='l-03'){
   const byPart=new Map();
   for(const d of list){
     if(!d.part||!d.node.parent||d.node===object)continue;
     if(!byPart.has(d.part))byPart.set(d.part,[]);
     byPart.get(d.part).push(d)
   }
   const largest=[...byPart.values()].sort((a,b)=>b.length-a.length)[0];
   if(largest){
     const axis=largest[0].box.getCenter(new T.Vector3()).normalize();
     const offset=axis.multiplyScalar(Math.max(...src.extent)*.09);
     const delta=transform.clone().multiply(largest[0].node.parent.matrixWorld).invert();
     const dir=offset.applyMatrix3(new T.Matrix3().setFromMatrix4(delta));
     for(const d of largest)track(d.node,'Section detail',(t,p)=>{p.addScaledVector(dir,hinge(t,.2,.48)-hinge(t,.77,.96))})
   }
 }
 // The track links are instanced in the source model. Sample their existing
 // closed path and carry each link to its next pose independently.
 const belts=new Map();
 for(const belt of runningGear(id,object)?.tracks||[]){
   const m=belt.m||belt;
   const points=[],base=transform.clone().multiply(m.matrixWorld);
   const local=new T.Matrix4();
   for(let i=0;i<m.count;i++){
     m.getMatrixAt(i,local);
     points.push({p:new T.Vector3().setFromMatrixPosition(local),q:new T.Quaternion().setFromRotationMatrix(local),inverse:base.clone().multiply(local).invert()})
   }
   const n=points.length,perimeter=points.reduce((sum,a,i)=>sum+a.p.distanceTo(points[(i+1)%n].p),0);
   if(perimeter<.01)continue;
   belts.set(m,points.map(({inverse},i)=>{
     const matrix=new T.Matrix4(),normal=new T.Matrix3(),q=new T.Quaternion(),v=new T.Vector3();
     return {matrix,normal,ranges:[],label:'Track links',local:sampling?{base,inverse,p:v,q}:null,update(t){
       const s=i+n*travel(t)/perimeter,j=Math.floor(s),f=s-j,a=points[j%n],b=points[(j+1)%n];
       v.copy(a.p).lerp(b.p,f);q.copy(a.q).slerp(b.q,f);
       matrix.makeRotationFromQuaternion(q).setPosition(v).premultiply(base).multiply(inverse);
       normal.getNormalMatrix(matrix)
     }}
   }))
 }
 if(!entries.size&&!height&&id!=='l-03')return null;
 const nearest=node=>{for(let o=node;o;o=o.parent)if(entries.has(o))return entries.get(o);return null};
 const pos=geo.attributes.position,norm=geo.attributes.normal,active=[];
 for(const [node,d] of entries)if(!d.grounded)d.parent=nearest(node.parent);
 function link(anim,start,count){
   const end=start+3*count;
   anim.ranges.push(sampling?{start,end}:{start,end,p:pos.array.slice(start,end),n:norm.array.slice(start,end)});
   if(anim.label)labels.add(anim.label)
 }
 for(const d of list){
   const anim=belts.get(d.node)?.[d.instance]||nearest(d.node.userData.gallery?.pivot||d.node);
   if(anim){
     anim.box??=new T.Box3();anim.part=d.part;
     if(id==='c-06'&&anim.label==='Deck elevators'){
       // buildShip merges each platform followed by its two fixed posts.
       // Only the first box of each triple travels with the lift.
       const boxVertices=36,point=new T.Vector3();
       for(const offset of [0,3*boxVertices]){
         const start=d.start+offset;
         link(anim,start*3,boxVertices);
         for(let i=start;i<start+boxVertices;i++)anim.box.expandByPoint(point.fromBufferAttribute(pos,i))
       }
     }else{
       link(anim,d.start*3,d.g.attributes.position.count);
       anim.box.union(d.box)
     }
   }
   if(id==='l-03')truckWheels(T,d,pos,active,link)
 }
 function add(d){
   if(active.includes(d))return;
   if(d.parent)add(d.parent);
   active.push(d)
 }
 for(const d of entries.values())if(d.ranges.length)add(d);
 for(const links of belts.values())for(const d of links)if(d.ranges.length)add(d);
 if(!active.length&&!height)return null;
 if(!sampling&&active.length){pos.setUsage(T.DynamicDrawUsage);norm.setUsage(T.DynamicDrawUsage)}
 // Track hub pivots, not a point on a spinning blade. Their projected
 // centers are shared with the annotation layer and the spotlight shader.
 const result={height:0,labels:[...labels],regions:[]},v=new T.Vector3(),pins=[];
 // An assembly can span several static display sections. Give each vertex
 // its own motion label so isolating one shaft or door keeps the rest hidden.
 const ids=sampling?null:new Uint8Array(pos.count);
 const attr=ids&&new T.BufferAttribute(ids,1);
 if(attr)geo.setAttribute('movingID',attr);
 if(sampling)result.bodies=active;

 const separate=presentation(id)==='Exploded view'||labels.has('Section detail')||labels.has('Glide body');
 if(separate)result.framing=[];
 // Preserve child assemblies when their parent is isolated. For instance,
 // a tilting nacelle carries both the hub and the independently spinning blades.
 let selectedLabel,selectedLinks=[];
 result.select=label=>{
   if(selectedLabel===label)return;
   selectedLabel=label;ids.fill(0);selectedLinks=[];
   const index=result.labels.indexOf(label)+1;
   for(const a of active){
     let parent=a;
     while(parent&&parent.label!==label)parent=parent.parent;
     if(!parent)continue;
     selectedLinks.push(a);
     for(const {start,end} of a.ranges)ids.fill(index,start/3,end/3)
   }
   attr.needsUpdate=true
 };
 const bounds=new T.Box3(),corner=new T.Vector3();
 result.measure=label=>{
   bounds.makeEmpty();
   result.select(label);
   for(const a of selectedLinks){
     for(const {start,end} of a.ranges){
       for(let i=start;i<end;i+=3)bounds.expandByPoint(corner.fromArray(pos.array,i))
     }
   }
   return bounds.isEmpty()?null:bounds
 };
 // Keep each label attached to one real moving subtree. Unioning both
 // wingtips or multiple wheels would put the pointer in empty space.
 for(const label of labels){
   let selected,largest=-1;
   for(const candidate of active){
     if(candidate.label!==label||!candidate.box)continue;
     const size=candidate.box.getSize(v).lengthSq();
     if(size>largest){largest=size;selected=candidate}
   }
   if(!selected)continue;
   const origin=selected.box.getCenter(new T.Vector3()),point=[];
   result.regions.push({label,part:selected.part,point});
   pins.push(()=>{
     v.copy(origin).applyMatrix4(selected.matrix);
     point[0]=v.x/src.extent[0];point[1]=v.y/src.extent[1];point[2]=v.z/src.extent[2]
   })
 }
 function pin(node){
   const pose=nearest(node);if(!pose||!active.includes(pose))return;
   const origin=new T.Vector3().setFromMatrixPosition(node.matrixWorld).applyMatrix4(transform);
   const point=[];
   pins.push(()=>{
     v.copy(origin).applyMatrix4(pose.matrix);
     point[0]=v.x/src.extent[0];point[1]=v.y/src.extent[1];point[2]=v.z/src.extent[2]
   });
   return point
 }
 if(id==='l-04'||id==='a-14'){
   const hubs=id==='l-04'?object.userData.pyl.map(p=>p.head):object.userData.pods.map(p=>p.userData.hub);
   const points=hubs.map(pin).filter(Boolean);if(points.length===2)result.anchors=points
 }
 if(id==='s-05'||id==='p-18')result.moving=pin([...entries.keys()].find(n=>entries.get(n).label==='Deck aircraft'));
 // Scrubbing a component reuses its native pivot and parent transform. A
 // one-time scan finds its active interval without changing any vertices.
 const spans=new Map();
 result.interval=label=>{
   if(!label)return [0,1];
   if(spans.has(label))return spans.get(label);
   const selected=active.filter(d=>d.label===label);
   const initial=selected.map(d=>d.matrix.clone());
   const last=initial.map(m=>m.clone());
   let lo=64,hi=0;
   for(let i=0;i<=64;i++)for(let j=0;j<selected.length;j++){
     const d=selected[j];d.update(i/64);
     if(i&&d.matrix.elements.some((n,k)=>Math.abs(n-last[j].elements[k])>1e-6)){
       lo=Math.min(lo,i-1);hi=Math.max(hi,i)
     }
     last[j].copy(d.matrix)
   }
   selected.forEach((d,j)=>{d.matrix.copy(initial[j]);d.normal.getNormalMatrix(d.matrix)});
   const span=lo<hi?[lo/64,hi/64]:[0,1];spans.set(label,span);return span
 };
 let prev,priorLabel,priorValue;
 return (t,drive)=>{
   if(prev===t&&drive?.label===priorLabel&&drive?.value===priorValue)return result;
   priorLabel=drive?.label;priorValue=drive?.value;
   prev=t;result.height=height?.(t)||0;
   if(id==='a-12'){
     const [x,y,z]=src.extent,a=transition(t),c=Math.cos(a),s=Math.sin(a);
     result.framing=[x*c+y*s,x*s+y*c,z]
   }
   if(!active.length)return result;
   for(const d of active)d.update(priorLabel&&priorLabel===d.label?priorValue:t);
   if(separate){
     for(let i=0;i<3;i++)result.framing[i]=src.extent[i];
     for(const d of active)if(d.box){
       bounds.copy(d.box).applyMatrix4(d.matrix);
       for(let i=0;i<3;i++)result.framing[i]=Math.max(result.framing[i],
         -2*bounds.min.getComponent(i),2*bounds.max.getComponent(i))
     }
   }
   if(!sampling)applyPoses(geo,active,v);
   for(const update of pins)update();
   return result
 }
}

// Both native tracks and recorded scenes start from untouched bind ranges.
export function applyPoses(geo,active,v){
 const {position:pos,normal:norm}=geo.attributes;
 pos.clearUpdateRanges?.();norm.clearUpdateRanges?.();
 for(const d of active)for(const {start,end,p,n} of d.ranges){
   for(let i=start;i<end;i+=3){
     v.fromArray(p,i-start).applyMatrix4(d.matrix).toArray(pos.array,i);
     v.fromArray(n,i-start).applyNormalMatrix(d.normal).toArray(norm.array,i)
   }
   pos.addUpdateRange?.(start,end-start);norm.addUpdateRange?.(start,end-start)
 }
 pos.needsUpdate=norm.needsUpdate=true
}
export {cinematicMotion} from './flight-effects.js?v=21';
