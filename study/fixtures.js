// Reusable, illustrative museum props. Displays show a repeating animation,
// never navigation data or real aircraft indications.
export function fixtures({T,group,box,line,lamp,obj,mat,light,textures}){
 const sphere=new T.SphereGeometry(.5,light?8:14,light?6:10);
 const ellipsoid=(x,y,z,w,h,d,color,p=group)=>{
   const node=obj(sphere,mat(color),x,y,z,p);node.scale.set(w,h,d);return node
 };
 const c=document.createElement('canvas');c.width=c.height=128;
 const g=c.getContext('2d'),gradient=g.createRadialGradient(64,64,6,64,64,64);
 gradient.addColorStop(0,'#01101cdd');gradient.addColorStop(.53,'#01081080');gradient.addColorStop(1,'#01081000');
 g.fillStyle=gradient;g.fillRect(0,0,128,128);
 const shade=new T.CanvasTexture(c);textures.push(shade);
 const plane=new T.PlaneGeometry(),shadowMat=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false});
 function contact(x,z,w,d,y=.007,p=group){
   const node=obj(plane,shadowMat,x,y,z,p);node.rotation.x=-Math.PI/2;node.scale.set(w,d,1)
 }
 function crew(x,z,yaw,shirt,p=group,base=0){
   const q=new T.Group();q.position.set(x,base,z);q.rotation.y=yaw;p.add(q);
   const round=(x,y,z,w,h,d,color)=>ellipsoid(x,y,z,w,h,d,color,q);
   const dark=0x182536,pants=0x37465a;
   contact(0,0,1,.75,.009,q);
   round(0,.89,0,.36,.24,.23,pants);round(0,1.17,0,.412,.64,.26,shirt);
   round(0,1.33,0,.485,.23,.23,shirt);
   round(0,1.15,0,.42,.06,.27,0xd8e0d2);
   round(0,1.48,0,.142,.17,.14,0x965f44);round(0,1.614,.01,.178,.24,.214,0xb38464);
   round(0,1.699,-.01,.21,.185,.239,shirt);round(0,1.659,.078,.18,.078,.091,dark);
   for(const s of [-1,1]){
     const v=.073*s;
     round(.118*s,.065,.046+v,.128,.13,.26,dark);
     round(.114*s,.299,.91*v,.134,.52,.155,pants).rotation.x=-s*.13;
     round(.098*s,.702,.4*v,.169,.57,.192,pants).rotation.x=-s*.06;
     round(.225*s,1.25,0,.134,.377,.149,shirt).rotation.z=s*.18;
     const angle=s===1?-.26:-.9,z=s===1?.036:.113;
     round(.252*s,1.073-.15*Math.cos(angle),z,.106,.336,.119,shirt).rotation.x=angle;
     round(.252*s,1.07-.32*Math.cos(angle),2.2*z,.09,.153,.114,dark).rotation.x=angle;
     round(.096*s,1.626,-.017,.062,.142,.11,dark)
   }
 }
 function tug(x,z,yaw,p=group,base=0){
   const q=new T.Group();q.position.set(x,base,z);q.rotation.y=yaw;p.add(q);
   const paint=0xe8a642,rubber=0x14202a,trim=0x86929b;
   contact(0,0,3.5,2,.011,q);
   const slab=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,0,0,0,q);
   slab(0,.31,0,2.19,.24,1.03,rubber);slab(0,.54,0,2.32,.33,1.16,paint);
   slab(.627,.829,0,.96,.27,1.13,paint);slab(.632,.974,0,.94,.027,1.1,0xf4be62);
   slab(-.695,.771,0,.42,.14,.55,rubber);slab(-.889,.976,0,.106,.45,.55,rubber);
   line([.05,.7,0],[-.151,1.012,0],.044,trim,q);
   line([-.16,1.028,-.22],[-.16,1.028,.22],.035,rubber,q);
   for(const s of [-1,1]){
     slab(1.162,.54,s*.385,.035,.14,.16,rubber);lamp(1.184,.54,s*.385,.027,.082,.118,0xfff0c7,q);
     slab(.653,.842,s*.572,.75,.16,.02,rubber);
     for(let i=0;i<7;i++)slab(.36+.1*i,.842,s*.587,.029,.134,.02,trim);
     for(const k of [-1,1]){
       line([k*.709,.249,s*.403],[k*.709,.249,s*.65],.247,rubber,q);
       line([k*.709,.249,s*.646],[k*.709,.249,s*.66],.148,trim,q);
       line([k*.709,.249,s*.658],[k*.709,.249,s*.681],.061,rubber,q)
     }
   }
   line([-1,.7,-.457],[-1,1.391,-.457],.018,trim,q);
   lamp(-1,1.411,-.457,.079,.074,.079,0xff9c36,q)
 }
 return {ellipsoid,contact,crew,tug}
}

export function panelTexture(T,mode){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=372;
 const g=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
 const material=new T.MeshBasicMaterial({map});
 function draw(time){
   const t=time*.00043,tilt=.19*Math.sin(t),rise=16*Math.sin(t*1.45);
   g.fillStyle='#031820';g.fillRect(0,0,768,372);
   g.lineWidth=1;g.font='bold 19px monospace';
   if(mode==='sea'){
     const sky=g.createLinearGradient(0,0,0,370);
     for(const [p,c] of [[0,'#356188'],[.51,'#c4ddd9'],[.565,'#f8d297'],[.57,'#77999e'],[1,'#214864']])sky.addColorStop(p,c);
     g.fillStyle=sky;g.fillRect(0,0,768,372);
     for(let j=0;j<39;j++){
       const y=214+Math.pow(j/38,1.8)*159;
       g.strokeStyle=j%6?'#ceedfa66':'#14385088';g.lineWidth=.54+j*.036;
       g.beginPath();
       for(let i=0;i<=768;i+=3)g.lineTo(i,y+(j*.031+.43)*(Math.sin(i*.09+j*.85+t*3.3)+.53*Math.sin(i*.21+t*7.3+j)));
       g.stroke()
     }
     g.fillStyle='#fff3d7da';
     for(let i=0;i<10;i++)g.fillRect((i*121+43*Math.sin(t*.1))%800,83+24*Math.cos(i*1.74),53+13*Math.cos(i),1.2);
     g.fillStyle='#e8bb7e38';g.fillRect(0,198,768,14)
   }else if(mode==='vision'||mode==='visor'||mode==='horizon'){
     g.save();g.translate(384,186);g.rotate(tilt*.38);g.translate(-384,-186+rise);
     const sky=g.createLinearGradient(0,-40,0,206);sky.addColorStop(0,'#285875');sky.addColorStop(1,'#c8e7e3');
     g.fillStyle=sky;g.fillRect(-96,-80,960,315);
     for(let j=0;j<3;j++){
       g.fillStyle=['#8aa29b','#558076','#304f54'][j];g.beginPath();g.moveTo(-96,450);
       for(let i=-96;i<=864;i+=5){
         const a=i*.012-8*j+t*(.4+j*.34);
         g.lineTo(i,185+j*57+27*Math.sin(a)+14*Math.sin(a*2.7)+9*Math.cos(a*4))
       }
       g.lineTo(864,450);g.fill()
     }
     g.restore();
     if(mode==='horizon'){map.needsUpdate=true;return}
     g.fillStyle='#e6fff3';
     for(const s of [-1,1])for(let j=-2;j<=2;j++)g.fillRect(384+s*36,186+j*27,s*(j?43:88),3);
     g.fillStyle='#00181edb';g.fillRect(0,0,768,35);g.fillStyle='#baf8ee';
     g.fillText((mode==='vision'?'EXTERNAL VISION':'OPTICAL OVERLAY')+'    /    ILLUSTRATION',19,24)
   }else for(let i=0;i<3;i++){
     const x=i*256;
     g.strokeStyle='#47717a';g.strokeRect(x+4,4,248,364);
     g.fillStyle='#91d4d7';g.fillText(['ENERGY','ATTITUDE','SYSTEMS'][i],x+16,32);
     g.strokeStyle='#265159';
     for(let j=1;j<10;j++){g.beginPath();g.moveTo(x+16,40+32*j);g.lineTo(x+240,40+32*j);g.stroke()}
     if(i===1){
       g.save();g.translate(x+128,194);g.beginPath();g.arc(0,0,102,0,Math.PI*2);g.clip();
       g.rotate(-tilt);g.translate(0,rise);g.fillStyle='#20576d';g.fillRect(-125,-125,250,125);
       g.fillStyle='#624d37';g.fillRect(-125,0,250,125);
       for(let j=-6;j<=6;j++){const w=j?(j%2?17:34):125;g.fillStyle='#d4f3eb';g.fillRect(-w,18*j,w*2,2)}
       g.restore();
       for(const s of [-1,1]){g.fillStyle='#ffcc69';g.fillRect(x+128+s*24,191,s*58,7)}
       for(let j=-7;j<=7;j++){g.fillStyle=j?'#96c8d8':'#ffd788';g.fillRect(x+127+j*13,314,j?2:4,j%3?8:17)}
       g.fillStyle='#f6b66e';g.fillRect(x+124+66*Math.sin(t*.68),342,8,9)
     }else for(let j=0;j<6;j++){
       const y=73+j*44;g.fillStyle='#113e4d';g.fillRect(x+20,y,213,15);
       g.fillStyle=j===1?'#ffcc78':'#72e6dc';g.fillRect(x+20,y,117+(.81+.19*i)*61*Math.sin(j*.98+t*1.31+i),15)
     }
   }
   map.needsUpdate=true
 }
 draw(0);return {map,material,draw}
}
