// The orbital array uses a separate material on its sun-facing side.
// Bake the sheet's own cell texture into a denser copy of the shared panel.
export function solarPanel(T,node){
 const {width,height,depth}=node.geometry.parameters;
 const front=node.material[2].map?.image,back=node.material[0].map?.image;
 if(!front||!back)return null;
 const geo=new T.BoxGeometry(width,height,depth,48,1,30).translate(0,0,depth/2);
 const {normal,uv}=geo.attributes,colors=[],c=new T.Color();
 try{
   const pixels=[back,front].map(a=>a.getContext('2d').getImageData(0,0,a.width,a.height));
   for(let i=0;i<uv.count;i++){
     const top=normal.getY(i)>.5,{width:w,height:h,data}=pixels[+top];
     const x=Math.round((w-1)*uv.getX(i)),y=Math.round((h-1)*(1-uv.getY(i)));
     const j=4*(x+y*w);
     c.setRGB(data[j]/255,data[j+1]/255,data[j+2]/255).convertSRGBToLinear();
     colors.push(c.r,c.g,c.b)
   }
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   return geo
 }catch{return null}
}
// Lift-system section adapted from the Atlas F-35B drawing. The shaft,
// casing and collars are illustrative. None are part of the measured mesh.
export function liftSection(T,airframe){
 const root=new T.Group(),drive=new T.Group(),materials=new Map();
 root.matrixAutoUpdate=false;root.matrix.copy(airframe.matrixWorld);
 root.add(drive);drive.position.set(0,.05,0);root.userData.drive=drive;
 function add(parent,g,x,y,z,color){
   if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.42,metalness:.68}));
   const node=new T.Mesh(g,materials.get(color));node.position.set(x,y,z);
   parent.add(node);return node
 }
 const steel=0x9fadb7,dark=0x475564,warm=0xd89b46;
 const tube=(parent,x0,x1,r0,r1,color)=>add(parent,new T.CylinderGeometry(r1,r0,x1-x0,28).rotateZ(-Math.PI/2),(x0+x1)/2,parent===drive?0:.05,0,color);
 // The shared axis meets the lower hub of the two original counter-rotors.
 add(root,new T.CylinderGeometry(.13,.11,.16,20),6.5,.07,0,steel);
 // Cutaway outline of the existing fan well connects the fan to its
 // lower louvers, without hiding the two turning discs behind a solid wall.
 for(const y of [.55,-.66])add(root,new T.TorusGeometry(.667,.016,6,48).rotateX(Math.PI*.5),6.5,y,0,steel);
 for(const z of [-.46,.46]){
   for(const x of [6.02,6.98])add(root,new T.CylinderGeometry(.012,.012,1.21,8),x,-.055,z,dark);
   add(root,new T.BoxGeometry(1.26,.04,.04),6.5,-.66,z,steel)
 }
 tube(drive,6.5,8.86,.067,.067,steel);
 tube(root,6.85,7.35,.16,.16,dark);
 tube(root,7.95,8.27,.122,.122,warm);
 tube(root,8.74,9.04,.28,.455,steel);
 for(const x of [6.85,7.32,7.95,8.24])tube(root,x,x+.03,.17,.17,steel);
 for(let i=0;i<3;i++){
   const a=i*2*Math.PI/3;
   add(drive,new T.BoxGeometry(.52,.014,.018),7.65,.068*Math.sin(a),.068*Math.cos(a),warm).rotation.x=-a
 }
 // Simple casing, no simulated turbine stages or inferred internal layout.
 tube(root,9.04,12.7,.455,.49,dark);tube(root,12.7,13.8,.49,.43,steel);
 for(const x of [9.04,9.31,10.18,11.32,12.65,13.55]){
   const r=x<10?.48:x>13?.47:.51;
   tube(root,x,x+.065,r,r,x===9.31||x===12.65?warm:steel)
 }
 // Keep the fan opening clear. Narrow raised rims, recessed collars and
 // the rotating witness mark distinguish the shaft from the fixed housing.
 for(const x of [7.355,7.94]){
   add(root,new T.TorusGeometry(.1,.014,6,28).rotateY(Math.PI/2),x,.05,0,steel);
 }
 const socket=new T.CylinderGeometry(.015,.015,.012,6);
 for(let i=0;i<16;i++){
   const a=(i+.5)*Math.PI/8;
   add(root,socket,6.5+.668*Math.cos(a),.568,.668*Math.sin(a),dark)
 }
 // The forward rim has a lip and a second, narrower inner wall. Keep
 // both outside the discs, so the open fan remains readable from above.
 for(const [radius,width,y] of [[.695,.007,.549],[.688,.005,.562],[.691,.007,-.65]]){
   add(root,new T.TorusGeometry(radius,width,6,64).rotateX(Math.PI*.5),6.5,y,0,dark)
 }
 const cap=new T.CylinderGeometry(.014,.014,.012,6).rotateZ(-Math.PI/2);
 for(const [x,radius] of [[7.354,.141],[8.274,.146],[9.378,.456]]){
   for(let i=0;i<8;i++){
     const a=(i+.5)*Math.PI/4;
     add(root,cap,x,.05+radius*Math.cos(a),radius*Math.sin(a),i%2?dark:steel)
   }
 }
 for(let i=0;i<8;i++){
   const a=i*Math.PI/4,y=.05+.478*Math.cos(a),z=.478*Math.sin(a);
   const rail=add(root,new T.BoxGeometry(3.23,.017,.058),11.02,y,z,steel);
   rail.rotation.x=a
 }
 root.updateMatrixWorld(true);
 return root
}

// Museum-only illustration. Work in each sheet's native coordinates and
// keep the scene's object graph, measurement mesh and articulation intact.
// Crew spaces are representative, not documented equipment arrangements.
export function galleryDetails(T,id,craft){
 if(!['a-10','a-02','x-04','l-04','s-05'].includes(id))return null;
 const root=new T.Group(),materials=new Map(),unit=new T.BoxGeometry(1,1,1);
 root.matrixAutoUpdate=false;root.matrix.copy(craft.matrixWorld);
 const graphite=0x26313b,aluminum=0x9ba6ad,edge=0x53606b,slate=0x43505b;
 const canvas=0x53614f,tape=0xb8ad8d,gasket=0x18212b,ink=0x102534;
 function place(shape,x,y,z,color,part,inside=true,glass=false){
   const key=color+(glass?0x1000000:0);
   if(!materials.has(key)){
     const metal=[edge,aluminum,slate].includes(color);
     materials.set(key,new T.MeshStandardMaterial({color,metalness:metal?.56:.06,roughness:glass?.11:metal?.4:.7}))
   }
   const mesh=new T.Mesh(shape,materials.get(key));mesh.position.set(x,y,z);
   mesh.userData.gallery={part,inside,glass};root.add(mesh);return mesh
 }
 function box(x,y,z,l,h,w,color,part,inside){
   const mesh=place(unit,x,y,z,color,part,inside);
   mesh.scale.set(l,h,w);return mesh
 }
 function beam(A,B,d,color,part,inside=true){
   const a=new T.Vector3(...A),b=new T.Vector3(...B),mid=a.clone().lerp(b,.5),l=a.distanceTo(b);
   if(l<.0001)return;
   const mesh=box(...mid.toArray(),l,d,d,color,part,inside);
   mesh.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),b.sub(a).normalize())
 }
 const puck=new T.CylinderGeometry(1,.94,1,8);
 function collar(x,y,z,r,part){
   for(const [offset,size,color] of [[0,1,gasket],[.14,.67,aluminum]]){
     const m=place(puck,x,y+offset*r,z,color,part);
     m.scale.set(r*size,r*.211,r*size)
   }
 }
 // Native F-35B seats face local -X. B-21 coordinates are in feet, +X
 // forward. Mirror the seat via its offsets, not a negative scale.
 function chair(x,y,z,k,part){
   const s=Math.abs(k);
   const pad=(dx,dy,dz,l,h,w,c)=>box(x+k*dx,y+s*dy,z+s*dz,l*s,h*s,w*s,c,part);
   pad(0,0,0,.38,.12,.39,graphite);
   pad(-.02,.073,0,.31,.055,.34,canvas);
   pad(.15,.29,0,.085,.58,.36,graphite).rotation.z=-.12*Math.sign(k);
   pad(.10,.305,0,.043,.405,.315,canvas).rotation.z=-.12*Math.sign(k);
   pad(.193,.598,0,.13,.14,.216,slate);
   for(const side of [-1,1]){
     pad(.067,.306,side*.103,.014,.39,.035,tape).rotation.z=-.12*Math.sign(k);
     pad(.045,.20,side*.183,.28,.048,.034,edge);
     pad(.132,.484,side*.178,.083,.053,.024,aluminum)
     pad(.057,.248,side*.102,.016,.042,.049,edge);
     pad(.049,.248,side*.102,.015,.019,.023,gasket)
   }
 }
 if(id==='a-10'){
   // Fit cushions and harness to the seat already present under the canopy.
   box(4.18,.61,0,.31,.052,.34,canvas,1);
   box(4.214,.743,0,.044,.195,.32,canvas,1);
   for(const side of [-1,1]){
     box(4.183,.744,side*.104,.018,.207,.037,tape,1);
     box(3.956,.604,side*.282,.64,.059,.076,graphite,1);
     box(3.85,.637,side*.282,.33,.01,.062,edge,1);
     box(3.407,.552,side*.129,.019,.077,.228,ink,1)
     for(let j=0;j<6;j++){
       collar(3.735+j*.047,.645,side*.282,.011,1);
       box(3.419,.535+j*.008,side*.12,.005,.002,.084+j*.009,j===3?0x88d3cd:0x27718b,1)
     }
     box(4.157,.69,side*.104,.038,.036,.058,edge,1);
     box(4.138,.69,side*.104,.014,.021,.037,gasket,1)
   }
   box(4.524,.891,0,.03,.095,.186,gasket,1)
 }else if(id==='a-02'){
   // The paired hatches and the outer glazing already locate the crew
   // area. The simplified cabin stays entirely beneath the illustrated skin.
   box(16.42,9.37,0,5.35,.13,5.93,slate,1);
   for(const side of [-1,1]){
     chair(15.9,10.14,side*1.30,-3.28,1);
     box(18.28,10.56,side*1.30,.75,1.63,2.2,graphite,1);
     box(17.884,10.91,side*1.30,.05,.59,1.86,ink,1);
     for(let j=0;j<8;j++){
       box(17.848,10.79+j*.041,side*1.59,.016,.014,.15+(j%4)*.084,0x4a989b,1);
       collar(15.18+j*.237,10.539,side*2.58,.048,1)
     }
     box(17.842,10.91,side*1.21,.018,.57,.04,slate,1);
     box(16.2,10.21,side*2.58,2.7,.63,.31,edge,1)
   }
   box(17.45,10.06,0,2.5,.72,.42,graphite,1)
   for(let i=0;i<6;i++)box(16.36+i*.208,10.437,0,.114,.036,.336,i===3?aluminum:slate,1)
 }else if(id==='l-04'){
   // Cabin footprint and seat positions follow L-04. Only the original
   // seat bases remain in the source. Both rows face the center aisle.
   box(5.2,.87,0,4.22,.064,2.02,slate,0);
   for(const s of [-1,1]){
     chair(2.39,1.70,s*.39,1,6);
     box(1.74,1.707,s*.39,.30,.56,.57,graphite,6);
     box(1.9,1.87,s*.39,.02,.173,.46,ink,6);
     box(5.20,.916,s*.313,4.11,.018,.04,aluminum,0);
     for(let j=0;j<12;j++)collar(3.292+j*.328,.926,s*.313,.014,0);
     for(let i=0;i<4;i++){
       const x=4+i*.55;
       box(x,1.685,s*.765,.39,.67,.083,canvas,0);
       box(x,2.052,s*.777,.289,.142,.12,canvas,0);
       for(const a of [-1,1])box(x+.104*a,1.76,s*.712,.034,.505,.018,tape,0)
     }
   }
   // Map the side-view plate's window boundaries to the actual curved
   // shell by ray casting once. Keep the panes outside the shared livery.
   const ray=new T.Raycaster(),inv=craft.matrixWorld.clone().invert();
   const panes=[[.95,1.95,1.57,1.77,1.99,2.60],[2,2.68,1.828,1.886,2.55,2.75],
     [4.30,4.85,1.78,1.78,2.3,2.3],[5.05,5.60,1.78,1.78,2.3,2.3],[6.45,7,1.78,1.78,2.3,2.3]];
   for(const side of [-1,1])for(const [a,b,y0,y1,top0,top1] of panes){
     const part=a<3?6:0,points=[],idx=[],cols=8,rows=5;
     const frame=a>4&&a<6?craft.userData.doors?.find(d=>d.s===side)?.m:craft.userData.fuse;
     if(!frame)continue;
     const dir=new T.Vector3(0,0,-side).transformDirection(craft.matrixWorld);
     let valid=true;
     for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
       const f=i/cols,g=j/rows,x=a+f*(b-a),y=(1-g)*(y0+f*(y1-y0))+g*(top0+f*(top1-top0));
       ray.set(new T.Vector3(x,y,side*2).applyMatrix4(craft.matrixWorld),dir);
       const hit=ray.intersectObject(frame,false)[0];
       if(!hit){valid=false;continue}
       const z=hit.point.applyMatrix4(inv).z+side*.012;
       points.push(x,y,z);
       if(i&&j){
         const n=j*(cols+1)+i;
         idx.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1)
       }
     }
     if(!valid)continue;
     const shape=new T.BufferGeometry();shape.setAttribute('position',new T.Float32BufferAttribute(points,3));
     shape.setIndex(idx);shape.computeVertexNormals();
     place(shape,0,0,0,ink,part,false,true);
     const p=(i,j)=>{const n=3*(j*(cols+1)+i);return points.slice(n,n+3)};
     for(const j of [0,rows])for(let i=0;i<cols;i++)beam(p(i,j),p(i+1,j),.027,gasket,part,false);
     for(const i of [0,cols])for(let j=0;j<rows;j++)beam(p(i,j),p(i,j+1),.027,gasket,part,false)
   }
 }else if(id==='x-04'){
   // The illustrated payloads, stowed array and door sweep occupy the
   // center. Confine rail details to the inside of the two bay walls.
   for(const sign of [-1,1]){
     const z=.578*sign;
     for(const y of [.008,.364])box(4.50,y,z,2.048,.028,.029,aluminum,4);
     for(let i=0;i<7;i++){
       const x=3.54+i*.32;
       box(x,.19,z,.028,.36,.025,edge,4);
       box(x,.37,z,.053,.027,.06,gasket,4);
       box(x,.458,.708*sign,.064,.013,.085,aluminum,4)
       collar(x,.465,.708*sign,.019,4);
       box(x,.207,z,.039,.064,.038,slate,4)
     }
   }
   for(const child of craft.userData.well?.children||[]){
     if(child.geometry?.type!=='BoxGeometry')continue;
     const {width:w,height:h,depth:d}=child.geometry.parameters;
     if(h<.1)continue;
     const {x,y,z}=child.position;
     for(const side of [-1,1])box(x+side*.32*w,y+.5*h,z,.017,.009,d,tape,4)
   }
 }else if(id==='s-05'){
   // Use the exact endpoints of each island glazing band. The original
   // texture repeats at 1.4 display units, establishing mullion spacing.
   for(const i of [57,59,60]){
     const node=craft.children[i],a=node?.geometry?.attributes.position;
     if(!a||a.count%6||!node.material.map)continue;
     for(let n=0;n<a.count;n+=6){
       const at=j=>new T.Vector3().fromBufferAttribute(a,n+j).applyMatrix4(node.matrix);
       const A=at(0),B=at(1),C=at(2),D=at(5);
       const m=Math.max(1,Math.round(A.distanceTo(B)/1.4));
       for(let k=0;k<=m;k++){
         const a=A.clone().lerp(B,k/m),b=D.clone().lerp(C,k/m);
         beam(a.toArray(),b.toArray(),.095,edge,1,false);
         if(!(k%3))box(a.x,a.y,a.z,.16,.083,.16,aluminum,1,false)
       }
       beam(...[A,B].map(v=>v.toArray()),.1,aluminum,1,false)
       beam(...[D,C].map(v=>v.toArray()),.092,slate,1,false)
     }
   }
   // Recess frames behind the existing lateral elevator platforms.
   for(const i of [34,41,48]){
     const panel=craft.children[i],a=panel?.geometry?.attributes.position;
     if(!a||a.count!==4&&a.count!==6||!panel.material.map)continue;
     const corners=[];
     for(let j=0;j<a.count;j++)corners.push(new T.Vector3().fromBufferAttribute(a,j).applyMatrix4(panel.matrix));
     corners.sort((a,b)=>a.y-b.y);
     const bottom=corners.filter(v=>v.y<9).sort((a,b)=>a.x-b.x),top=corners.filter(v=>v.y>14).sort((a,b)=>a.x-b.x);
     if(bottom.length<2||top.length<2)continue;
     for(let j=1;j<10;j++){
       const lo=bottom[0].clone().lerp(bottom.at(-1),j/10),hi=top[0].clone().lerp(top.at(-1),j/10);
       const z=Math.sign(hi.z);
       box(hi.x,hi.y-.33,hi.z+z*.07,1.27,.146,.1,0xffdfa0,1);
       if(j%3===0)beam(lo.toArray(),hi.toArray(),.16,edge,1)
     }
   }
 }
 root.updateMatrixWorld(true);
 return root
}
