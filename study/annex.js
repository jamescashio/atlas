// Each scene follows the public-facing feature already drawn on its Atlas
// sheet. These are museum sections, with no operational layouts or scales.
export function annex(id,{T,group,box,line,lamp,obj,glass,values,views,display,light,props,rib}){
 const {slate,pale,ink,panel,steel,gold,teal}=values,{contact,ellipsoid,crew,tug}=props;
 const moving=()=>{
   const root=new T.Group();root.userData.mobile=true;group.add(root);return root
 };
 function pallet(x,z,base=0){
   contact(x,z,2.89,2.43,base+.017);
   box(x,base+.098,z,1.9,.17,1.59,steel);
   for(const i of [-1,1])for(const j of [-1,1]){
     box(x+i*.434,base+.537,z+j*.354,.845,.71,.69,0x867663);
     box(x+i*.434,base+.918,z+j*.354,.86,.049,.709,0xab9679);
     box(x+i*.433,base+.528,z+j*.717,.219,.117,.013,pale)
   }
   for(const s of [-1,1]){
     box(x+s*.594,base+.955,z,.043,.021,1.468,gold);
     for(const k of [-1,1])box(x+s*.594,base+.56,z+k*.734,.043,.805,.022,gold)
   }
 }
 if(id==='a-13'||id==='s-12'){
   // The C-130J opens aft. The landing ship's drive-through deck runs
   // toward the bow. The camera looks in through the opening in both.
   const plane=id==='a-13',w=plane?2.32:4.73,r=plane?1.88:3.24,span=plane?3.42:4.05;
   box(0,-.137,-.52,2*w,.27,11,panel);
   box(0,1.24,-6,2*w,2.48,.133,slate);
   for(const s of [-1,1]){
     box(s*(w-.025),plane?1.15:.79,-.52,.081,plane?2.3:1.59,11,slate);
     box(s*r,.022,-.52,.061,.022,10.96,gold);
     for(let j=-5;j<=4;j++){
       const z=j+.25;
       box(s*(w-.13),plane?1.18:1,z,.15,plane?2.36:2,.122,steel);
       if(plane){
         if(s===1)rib(z,w-.126,1.22,2.312,steel);
         if(j%2===0)lamp(s*.906,3.344,z,.069,.034,.88);
         box(s*(w-.127),1.37,z+.33,.08,.509,.31,ink);
         box(s*(w-.166),1.37,z+.33,.04,.425,.255,glass)
       }else{
         for(const y of [1.7,1.934])box(s*(w-.133),y,z,.05,.05,1.023,pale);
         if(j%3===0)lamp(s*(w-.22),1.34,z,.092,.13,.15,gold)
       }
     }
     const guide=plane?.764:2.36;
     box(s*guide,.024,-.52,plane?.18:.08,.045,10.97,plane?ink:pale);
     if(plane)for(let j=0;j<32;j++){
       const z=-5.67+j*.334;
       line([s*guide-.076,.055,z],[s*guide+.076,.055,z],.043,steel)
     }
     for(let j=0;j<9;j++){
       const z=-5.23+j*1.167;
       box(s*(r-.22),.022,z,.115,.029,.12,ink);
       line([s*(r-.22),.035,z-.031],[s*(r-.22),.035,z+.033],.019,pale)
     }
     box(s*r,1.61,4.941,.094,3.22,.162,steel);
     for(let j=0;j<6;j++)lamp(s*r,.293+j*.49,5.033,.078,.074,.041,j%2?gold:teal)
   }
   if(plane){
     pallet(0,-3.359,.099);pallet(0,-1.47,.099);
     crew(1.419,.69,-.97,0xe9a73c);
     box(0,3.506,-.48,.641,.087,10.57,panel);
     views.push([[4.22,4.86,13.929],[0,.913,2.796]],[[.21,.787,2.996],[.163,.726,-1.39]],[[.201,1.62,1.126],[0,-.033,5.83]])
   }else{
     box(-3.26,1.558,-3.968,2.7,3.16,3.98,panel);
     box(-3.26,3.15,-3.968,2.88,.095,4.08,pale);
     for(let i=0;i<4;i++)box(-4.235+i*.633,2.318,-1.965,.518,.529,.052,0x2f6377);
     tug(1.299,-.961,-Math.PI/2);crew(-1.32,.18,.5,0xa0bd67);
     // A simple shoreline gives the hinged bow ramp a visible destination.
     box(0,-1.181,10,18,.32,4.67,0xb5a280);
     box(0,-1.492,4,18,.16,8.1,0x245971);
     for(const s of [-1,1])for(let j=0;j<9;j++)box(s*(5+j*.404),-1.401,7.351+.208*Math.sin(j),.351,.022,.084,0x83b4c5);
     views.push([[7.44,8.17,13.63],[0,.504,1.92]],[[1.29,1.618,-1.46],[.802,.08,4.97]],[[6.93,1.61,9.51],[1.37,-.037,6.58]])
   }
   const ramp=moving();ramp.position.set(0,-.035,4.98);
   box(0,-.072,span*.5,2*r-.157,.131,span,slate,0,0,0,ramp);
   for(const s of [-1,1]){
     box(s*(r-.152),.022,span*.5,.071,.05,span,gold,0,0,0,ramp);
     for(let i=0;i<17;i++)box(.503*s*r,.018,.123+i*(span-.23)/16,r*.78,.034,.068,steel,0,0,0,ramp);
     line([s*(r-.347),.025,0],[s*(r-.106),.025,0],.082,ink,ramp)
   }
   return v=>{ramp.rotation.x=-(plane?1.324:1.47)*(1-v)+.24*v}
 }
 if(id==='s-15'||id==='p-30'){
   const shared=id==='p-30',w=shared?5.43:4.18,offset=shared?-1.86:0;
   box(0,-.11,1.88,2*w,.218,15.76,slate);
   box(0,1.988,-5.917,2*w,4.04,.15,panel);
   box(0,4.02,-2.868,2*w,.16,6.13,slate);
   for(let j=0;j<8;j++)box(0,.274+j*.462,-5.835,2*w,.039,.057,steel);
   for(let i=0;i<7;i++){
     const x=offset-3.02+i*1.008;
     box(x,3.834,.201,1.004,.273,.143,slate);
     lamp(x,3.721,.28,.097,.044,.057,i%2?teal:gold)
   }
   for(const s of [-1,1]){
     box(s*w,2,-2.865,.17,4,6.156,panel);
     box(offset+2.52*s,.008,1.56,.053,.026,12.55,gold);
     box(offset+3.23*s,1.993,.133,.31,4,.28,steel);
     for(let i=0;i<5;i++){
       box(s*(w-.166),2,-5.59+i*1.33,.19,4,.147,steel);
       lamp(offset+s*1.916,3.907,-5.28+i*1.12,.067,.073,.682);
       lamp(s*(w-.211),.06,1.32+i*1.86,.107,.062,.261,s===1?0x6eeab6:0xff886f)
     }
   }
   for(let j=0;j<29;j++){
     const point=i=>[offset+2.23*Math.sin(i*Math.PI*2/29),.023,5.63+2.23*Math.cos(i*Math.PI*2/29)];
     line(point(j),point(j+1),.029,pale)
   }
   box(offset,.022,5.63,1.64,.021,.081,pale);
   for(const s of [-1,1])box(offset+s*.804,.022,5.63,.087,.021,2.38,pale);
   const craft=moving();
   contact(0,0,4,6.21,.046,craft);
   ellipsoid(0,1.078,.13,1.704,1.41,3.261,0x7b919f,craft);
   ellipsoid(0,1.291,.884,1.577,1.038,1.94,0x194258,craft);
   line([0,1.701,1.109],[0,1.197,1.796],.041,pale,craft);
   line([0,1.197,1.796],[0,.921,1.542],.035,steel,craft);
   for(const s of [-1,1]){
     line([0,1.197,1.796],[s*.663,1.122,1.308],.037,pale,craft);
     line([s*.663,1.122,1.308],[s*.79,1.188,.423],.038,steel,craft);
     line([s*.663,1.122,1.308],[s*.445,1.66,1.091],.036,slate,craft);
     box(s*.821,1.058,-.281,.119,.847,.907,steel,0,0,0,craft);
     box(s*.886,1.271,-.303,.017,.31,.631,0x17374a,0,0,0,craft);
     box(s*.903,.983,-.432,.054,.037,.168,pale,0,0,0,craft);
     line([s*.226,1.627,.334],[s*.226,1.632,-.876],.19,steel,craft);
     line([s*.226,1.632,-.888],[s*.226,1.637,-.998],.119,ink,craft);
   }
   line([0,2.041,0],[0,2.199,0],.212,steel,craft);
   line([0,2.202,0],[0,2.25,0],.132,pale,craft);
   line([0,1.59,-3.022],[0,2.194,-3.118],.057,gold,craft);
   line([0,1.17,-.906],[0,1.608,-3.29],.22,steel,craft);
   box(0,1.858,-3.273,.134,1.13,.417,panel,-.16,0,0,craft);
   box(0,1.604,-2.71,1.39,.08,.35,slate,0,0,0,craft);
   line([0,1.48,0],[0,2.12,0],.087,steel,craft);
   for(const s of [-1,1]){
     line([s*.562,.86,.228],[s*.78,.292,.458],.052,steel,craft);
     line([s*.683,.271,.458],[s*.845,.271,.458],.239,ink,craft);
     box(s*.132,2.147,-1.318,.192,.062,3.26,ink,0,s*.08,0,craft);
     box(s*.367,2.079,-1.317,.165,.051,3.09,slate,0,s*.129,0,craft);
     lamp(s*.783,1.25,.025,.09,.083,.077,s===1?0xff8372:0x72f2bf,craft)
   }
   line([0,.977,-1.268],[0,.278,-1.624],.053,pale,craft);
   line([-.105,.245,-1.624],[.105,.245,-1.624],.21,ink,craft);
   if(shared){
     box(1.345,1.983,-2.813,.179,3.972,5.81,panel);
     pallet(3.389,-3.94);pallet(3.389,-2.061);
     crew(2.479,.871,-.73,0xd3a536);tug(4.136,.683,1.29);
     views.push([[1.1,3.03,12.46],[0,1.43,-.16]],[[3.822,2.12,4.527],[3.538,1.261,-1.926]],[[.07,2.072,5.51],[-.05,1.06,-1.58]])
     return v=>{craft.position.set(offset,0,2.99-v*4.48)}
   }
   crew(-2.91,1.02,.66,0xd2aa46);
   views.push([[3.43,3.09,11.117],[0,1.159,1.01]],[[5.16,1.85,5.341],[0,1.15,1.68]],[[.266,2.079,-5.176],[0,1.33,3.161]])
   return v=>{craft.position.set(offset,0,5.63-v*7.248)}
 }
 if(id==='e-03'){
   // Optical cutaway. The moving landscape and faint frame are a museum
   // demonstration, not a copy of a manufacturer's visual interface.
   const hood=new T.SphereGeometry(1,light?20:36,light?9:18,0,2*Math.PI,0,1.481);
   hood.scale(1.588,1.073,1.509);
   obj(hood,new T.MeshStandardMaterial({side:T.DoubleSide,color:0x525d4c,roughness:.74}),0,1.08,.669);
   const trim=new T.TorusGeometry(1,.037,7,48).rotateX(Math.PI/2).scale(1.582,1,1.506);
   obj(trim,new T.MeshStandardMaterial({color:ink}),0,1.18,.669);
   for(const s of [-1,1]){
     line([s*1.39,1.23,.089],[s*1.48,1.049,1.216],.066,panel);
     line([s*1.038,.882,-.237],[s*1.36,1.231,.549],.05,slate);
     line([s*.827,1.181,-.844],[s*.998,.96,-.247],.046,panel);
     box(.581*s,.664,-.222,1.011,.61,.051,glass);
     for(const j of [-1,1]){
       box(.581*s,.664+j*.315,-.222,1.069,.046,.1,ink);
       box(.581*s+j*.517,.664,-.222,.048,.65,.1,ink)
     }
     box(s*1.33,1.061,.412,.23,.425,.508,panel);
     for(let j=0;j<4;j++)box(s*1.453,1.014,.238+j*.11,.052,.216,.044,steel)
   }
   box(0,1.198,-.872,1.792,.269,.376,ink);
   box(0,.872,-.232,.26,.103,.119,slate);
   for(const x of [-.62,0,.62]){
     line([x,1.199,-1.06],[x,1.199,-1.133],.106,steel);
     line([x,1.199,-1.131],[x,1.199,-1.154],.076,0x132535)
   }
   const screen=display('visor');screen.transparent=true;screen.depthWrite=false;
   for(const s of [-1,1])obj(new T.PlaneGeometry(1.01,.602),screen,.581*s,.664,-.173);
   views.push([[1.782,.781,4.179],[0,1.134,.524]],[[.63,.708,.864],[.581,.663,-.253]],[[1.352,1.496,-2.623],[0,1.144,-.675]])
   return v=>{screen.opacity=.015+.985*v}
 }
 throw Error('Unknown interior '+id)
}
