// Additional display geometry in the original sheet coordinate frames.
// Trim, cabins and local structure are illustrations. No measured envelope,
// source mesh, authoring pivot or live-scene hierarchy is modified.
export function detailCraft(T,id,craft){
 if(!['a-10','a-02','l-04','x-04','s-05'].includes(id))return;
 const out=new T.Group(),U=craft.userData,c=craft.children,inv=craft.matrixWorld.clone().invert();
 out.matrixAutoUpdate=false;out.matrix.copy(craft.matrixWorld);
 const colors=new Map(),cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,16,1,true);
 const black=0x17212a,rubber=0x30383e,steel=0x939da5,alloy=0xb7c0c7,shadow=0x454f58,seal=0x66717c;
 const spot=0xffc375,brass=0xb39368,teal=0x63c6c1,screen=0x112d38;
 const sides=[-1,1],pi=Math.PI;
 const frame=node=>inv.clone().multiply(node.matrixWorld);
 // Keep an independent parent matrix for each moving element, including
 // the moving child of an already articulated parent (propeller pitch).
 const frames=new Map([[craft,out]]);
 function group(node){
   if(!frames.has(node)){
     const g=new T.Group();g.matrixAutoUpdate=false;g.matrix.copy(frame(node));
     frames.set(node,g);out.add(g)
   }
   return frames.get(node)
 }
 function add(shape,col,part,pivot=craft,inside=false){
   if(!colors.has(col)){
     const metal=[steel,alloy,brass].includes(col);
     colors.set(col,new T.MeshStandardMaterial({color:col,roughness:metal?.33:.62,metalness:metal?.65:.12}))
   }
   const m=new T.Mesh(shape,colors.get(col));m.userData.gallery={part,pivot,inside,glass:false};
   group(pivot).add(m);return m
 }
 function box(x,y,z,w,h,d,col,part,pivot,inside){
   const m=add(cube,col,part,pivot,inside);m.position.set(x,y,z);m.scale.set(w,h,d);return m
 }
 function sleeve(y,r,h,col,part,pivot){
   const m=add(tube,col,part,pivot);m.position.y=y;m.scale.set(r,h,r);return m
 }
 function strut(a,b,width,col,part,pivot,inside){
   const A=new T.Vector3(...a),B=new T.Vector3(...b);
   const m=box(...A.clone().lerp(B,.5).toArray(),A.distanceTo(B),width,width,col,part,pivot,inside);
   m.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),B.sub(A).normalize())
 }
 // Drape two edges separately over the actual loft. Bucket triangles by
 // station before tracing so close-up projection work scales with a slice
 // of the hull. This runs once at assembly, never in the animation loop.
 function surface(node,part,axis=1,pivot=craft){
   const normal=Math.abs(axis),side=Math.sign(axis),ray=new T.Ray(),hit=new T.Vector3();
   const matrix=pivot.matrixWorld.clone().invert().multiply(node.matrixWorld);
   const g=node.geometry,p=g.attributes.position,idx=g.index?.array,bounds=new T.Box3();
   const vertices=Array.from({length:p.count},(_,i)=>{
     const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(matrix);
     bounds.expandByPoint(v);return v
   });
   const bins=Array.from({length:64},()=>[]);
   const bin=x=>Math.min(63,Math.max(0,Math.floor(64*(x-bounds.min.x)/(bounds.max.x-bounds.min.x||1))));
   for(let i=0;i+2<(idx?.length||p.count);i+=3){
     const a=vertices[idx?.[i]??i],b=vertices[idx?.[i+1]??i+1],d=vertices[idx?.[i+2]??i+2];
     const end=bin(Math.max(a.x,b.x,d.x));
     for(let k=bin(Math.min(a.x,b.x,d.x));k<=end;k++)bins[k].push(a,b,d)
   }
   ray.direction.set(0,normal===1?-side:0,normal===2?-side:0);
   const point=(x,z,lift)=>{
     ray.origin.set(x,normal===1?100*side:z,normal===2?100*side:z);
     const triangles=bins[bin(x)];let best=-Infinity;
     for(let i=0;i<triangles.length;i+=3){
       if(ray.intersectTriangle(triangles[i],triangles[i+1],triangles[i+2],false,hit)){
         best=Math.max(best,hit.getComponent(normal)*side)
       }
     }
     if(Number.isFinite(best))return ray.origin.clone().setComponent(normal,(best+lift)*side)
   };
   return function line(path,width,col,lift=width*.18,step=.24,inside=false){
     const pos=[],ix=[];
     for(let i=1;i<path.length;i++){
       const [x,z]=path[i-1],u=path[i][0]-x,v=path[i][1]-z,L=Math.hypot(u,v);
       if(!L)continue;
       const n=Math.ceil(L/step),w=width/(2*L);
       let previous=false;
       for(let j=0;j<=n;j++){
         const a=x+u*j/n,b=z+v*j/n,l=point(a-v*w,b+u*w,lift),r=point(a+v*w,b-u*w,lift);
         if(!l||!r){previous=false;continue}
         const k=pos.length/3;
         pos.push(...l.toArray(),...r.toArray());
         if(previous)ix.push(k-2,k-1,k,k,k-1,k+1);
         previous=true
       }
     }
     if(!ix.length)return;
     const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ix);
     geo.computeVertexNormals();add(geo,col,part,pivot,inside)
   }
 }
 // Lamp strips sit behind the face of each existing display.
 function display(x,y,z,s,part){
   const k=Math.abs(s),put=(a,b,w,h,color)=>box(x,y+a*k,z+b*k,.003*k,h*k,w*k,color,part,craft,true);
   put(.054,0,.333,.005,teal);
   for(let i=0;i<4;i++){
     put(.025-.018*i,-.112,.046+.009*i,.006,i===1?spot:teal);
     put(.025-.018*i,.117,.058,.005,teal)
   }
   put(.004,0,.068,.004,alloy);put(.004,0,.004,.031,alloy);
   for(let i=0;i<5;i++)put(-.056,(i-2)*.065,.052,.008,i===1?teal:seal)
 }
 if(id==='a-10'){
   const wing=surface(c[15],2),skin=surface(c[0],0);
   // Split the broad instrument glass with a slender central divider.
   // Both sets of traces face the same way as the original seat.
   box(3.405,.574,0,.047,.152,.559,black,1,craft,true);
   box(3.472,.66,0,.18,.016,.573,rubber,1,craft,true).rotation.z=-.06;
   for(const s of sides){
     box(3.431,.574,s*.136,.007,.132,.26,screen,1,craft,true);
     display(3.437,.574,s*.136,.741,1);
     strut([3.456,.652,s*.279],[3.747,.638,s*.309],.024,rubber,1,craft,true);
     strut([3.747,.638,s*.309],[4.448,.681,s*.308],.017,seal,1,craft,true);
     box(4.191,.824,s*.104,.026,.032,.045,brass,1,craft,true);
     strut([4.173,.815,s*.104],[4.178,.85,s*.072],.027,steel,1,craft,true)
   }
   for(const s of sides){
     const wp=(a,b)=>[6.30+.675*b+a*(6.37-.888*b),s*b];
     for(const [a,w,col] of [[.056,.095,steel],[.225,.025,shadow],[.739,.042,seal]]){
       wing([wp(a,1.84),wp(a,5.27)],w,col,.007)
     }
     for(const z of [2.14,3.54,4.77]){
       wing([wp(.081,z),wp(.2,z),wp(.232,z+.092),wp(.74,z+.092),wp(.799,z),wp(.965,z)],.018,rubber,.006)
     }
     for(const z of [2.63,3.96]){
       wing([wp(.36,z),wp(.36,z+.29),wp(.475,z+.29),wp(.475,z),wp(.36,z)],.023,shadow,.009)
     }
     const z=x=>s*x;
     skin([[5.67,z(.68)],[6.12,z(.88)],[6.90,z(.88)],[7.31,z(.67)],[8.37,z(.67)],[8.84,z(.99)],[10.89,z(.99)]],.036,steel,.009);
     skin([[8.55,z(.34)],[10.92,z(.34)],[11.29,z(.56)],[12.82,z(.56)],[13.15,z(.38)],[13.66,z(.38)]],.028,shadow,.008);
     for(const x of [9.20,10.97,12.46,13.44]){
       skin([[x,0],[x,z(.18)],[x+.13,z(.28)],[x,z(.39)],[x,z(.58)]],.025,rubber,.012,.10)
     }
     const intake=surface(c[s>0?1:4],0,s*2);
     intake([[4.45,.19],[5.04,.05],[5.45,.05],[5.62,-.064],[5.91,.05],[6.87,.05]],.052,steel,.006,.12);
     for(let i=0;i<6;i++){
       const x=5.22+i*.071;
       intake([[x,-.05],[x+.08,-.21]],.035,rubber,.009,.06)
     }
     const fin=U.fins.find(f=>Math.sign(f.position.z)===s);
     for(const face of sides){
       const stripe=surface(fin.children[0],3,2*face,fin);
       stripe([[12.58,1.9],[13.54,1.9]],.118,0x333b43,.005,.09);
       stripe([[12.57,1.81],[13.49,1.81]],.033,steel,.006,.09);
       stripe([[11.84,.84],[12.52,.84],[12.74,1.04],[13.25,1.04]],.033,seal,.009,.1);
       stripe([[12.01,1.01],[12.45,1.01]],.080,0xb9b695,.007,.085)
     }
     // Upright grip and flared hand rest alongside the illustrated seat.
     box(4.014,.7,z(.287),.033,.131,.038,rubber,1,craft,true).rotation.z=-.24;
     box(4.039,.757,z(.287),.051,.041,.046,black,1,craft,true);
     box(4.049,.779,z(.287),.018,.012,.018,spot,1,craft,true);
     box(3.72,.639,z(.282),.09,.015,.061,black,1,craft,true)
   }
   skin([[2.09,-.38],[1.92,0],[2.09,.38]],.033,shadow,.009,.07);
   const door=U.fanDoor;
   if(door){
     const lining=surface(door.children[2],4,-1,door),lid=surface(door.children[0],4,1,door);
     for(const s of sides){
       lining([[-1.86,s*.51],[-.13,s*.51]],.062,alloy,.011,.085);
       lid([[-1.7,s*.53],[-.22,s*.53]],.031,seal,.007,.12);
       for(let i=0;i<4;i++){
         const x=-1.70+i*.44;
         lining([[x,s*.47],[x+.28,0]],.048,steel,.012,.08)
       }
     }
     for(const x of [-1.84,-1.34,-.90,-.46,-.12])lining([[x,-.54],[x,.54]],.05,steel,.016,.08);
     lining([[-1.84,0],[-.12,0]],.063,rubber,.017,.10)
   }
   for(const [j,p] of U.tsm.entries()){
     // Overlapping titanium-coloured petals follow each moving bearing.
     for(let i=0;i<16;i++){
       const a=i*pi/8,metal=i%2?0x636470:j===2?0x948675:0x7a7773;
       const m=box(.229,.626*Math.cos(a),.626*Math.sin(a),.36,.022,.231,metal,4,p,true);
       m.rotation.x=a;m.rotateZ(-.023)
     }
   }
 }else if(id==='a-02'){
   // The Raider sheet is authored in feet. Reference the sheet's leading
   // edge and each moving surface separately so seals stay on the hinges.
   for(const s of sides){
     const part=s>0?3:2,wing=surface(c[s>0?0:1],part);
     const p=(z,a)=>[30.5-.7*z-a,s*z];
     for(const [d,w,col] of [[.86,.97,0x9aa1a5],[1.73,.23,shadow]]){
       wing([p(13,d),p(74,d)],w,col,.045,1.15)
     }
     for(const z of [14.5,23.5,29,36,45,53,60.5,67.5]){
       const l=30.5-.7*z-(z<28?-30.5+16.5*z/28:-14-12.7*(z-28)/48)-6;
       wing([p(z,1.87),p(z,3.3),p(z+.60,3.83),p(z+.60,l)],.153,shadow,.055,.9);
       wing([p(z+1.25,2.4),p(z+2.25,2.4),p(z+2.25,3.45),p(z+1.25,3.45),p(z+1.25,2.4)],.121,shadow,.054,.4)
     }
     wing([[14,s*13.2],[9,s*15.6],[-7,s*15.6],[-13.8,s*12.4]],.22,shadow,.052,.66);
     wing([[14.4,s*3.55],[10.84,s*3.55],[8.33,s*2.16],[-12.3,s*2.16],[-15.1,s*3.95]],.122,seal,.056,.84);
     const trough=surface(c[s>0?13:20],1);
     for(let j=0;j<7;j++){
       const z=s*(5.25+.9*j);
       trough([[-16.75,z],[-22.71,z]],j%3===0?.16:.08,j%3===0?0xa19a90:shadow,.053,.48)
     }
     const lid=c[s>0?11:18],lip=surface(lid.children[0],1,1,lid);
     lip([[.15,-.49],[2.10,-.49],[2.10,.49],[.15,.49],[.15,-.49]],.067,shadow,.046,.32);
     // Recessed instrument brow, seat pedals, controls, readout and
     // coaming frames, all within the illustrated glazed crew volume.
     const z=s*1.30;
     // Contoured side console with a raised frame and recessed, lit keys.
     box(16.20,10.558,s*2.58,2.68,.083,.452,rubber,1,craft,true);
     for(const d of sides)box(16.20,10.627,s*2.58+d*.211,2.68,.09,.031,steel,1,craft,true);
     for(let i=0;i<8;i++){
       box(15.18+i*.237,10.639,s*2.50,.138,.043,.095,i%3===0?teal:seal,1,craft,true);
       box(15.18+i*.237,10.639,s*2.65,.139,.04,.084,i===1?spot:black,1,craft,true)
     }
     box(14.33,12.78,z,1.43,.096,1.83,rubber,1,craft,true);
     box(14.42,12.719,z,.984,.031,.113,teal,1,craft,true);
     box(17.77,11.28,z,.48,.11,2.22,black,1,craft,true);
     box(17.844,10.92,z-.44*s,.047,.50,.78,screen,1,craft,true);
     display(17.815,10.92,z-.44*s,2.22,1);
     for(const d of sides){
       box(17.66,9.71,z+d*.34,.43,.14,.42,rubber,1,craft,true).rotation.z=.64;
       strut([17.98,9.49,z+d*.34],[17.61,9.79,z+d*.34],.08,steel,1,craft,true);
       strut([14.17,9.4,z+d*.95],[14.17,12.91,z+d*.95],.13,shadow,1,craft,true)
     }
     strut([14.17,12.91,z-.95],[14.17,12.91,z+.95],.13,shadow,1,craft,true);
     box(16.48,10.83,s*2.58,.129,.58,.144,rubber,1,craft,true).rotation.z=-.20;
     box(16.54,11.09,s*2.58,.19,.13,.178,black,1,craft,true)
   }
 }else if(id==='l-04'){
   // High cabin arches are open down the centre. Ceiling rails carry
   // small reading lamps over the illustrated rows of folding seats.
   for(const s of sides){
     for(const x of [3.58,4.26,4.94,5.62,6.30,6.98]){
       strut([x,2.31,s*.823],[x,2.565,s*.513],.054,seal,0,craft,true);
       strut([x,2.565,s*.513],[x,2.641,0],.052,steel,0,craft,true)
     }
     box(5.28,2.527,s*.429,3.49,.067,.117,rubber,0,craft,true);
     for(let j=0;j<5;j++){
       const x=3.92+j*.68;
       box(x,2.482,s*.429,.446,.024,.075,teal,0,craft,true);
       box(x,.91,s*.18,.441,.025,.024,seal,0,craft,true)
     }
   }
   const wing=surface(U.wing,1);
   for(const {g,head,s} of U.pyl){
     const part=s>0?2:3,green=0x666e55;
     const body=surface(U.fuse,0,s*2);
     const side=surface(U.doors.find(d=>d.s===s).m,0,s*2);
     // Sliding runners and jambs on the cabin opening.
     body([[3.62,2.69],[6.98,2.69]],.065,rubber,.016,.095);
     body([[3.62,2.697],[6.96,2.697]],.023,steel,.022,.095);
     body([[6.19,1.04],[6.19,2.44],[7.2,2.44],[7.2,1.57],[7.01,1.4],[6.19,1.4]],.038,black,.014,.13);
     body([[7.55,1.66],[8.2,1.66],[8.55,1.90],[10.83,1.90],[11.68,2.2],[13.43,2.2]],.054,green,.015,.18);
     for(const x of [7.59,9.34,11.16,12.56]){
       body([[x,1.87],[x,2.63]],.029,rubber,.014,.10)
     }
     for(let i=0;i<7;i++){
       const x=8.06+.094*i;
       body([[x,2.49],[x+.15,2.21]],.061,black,.017,.082)
     }
     side([[4.1,.93],[4.1,2.56],[5.84,2.56],[5.84,.93],[4.1,.93]],.046,black,.014,.13);
     side([[4.24,1.42],[5.68,1.42]],.043,green,.011,.15);
     for(let i=0;i<4;i++){
       box(4+.55*i,1.55,s*.699,.36,.037,.043,brass,0,craft,true);
       box(4+.55*i,1.55,s*.674,.066,.067,.022,steel,0,craft,true);
       strut([4+.55*i,2.55,s*.896],[4+.55*i,2.365,s*.786],.032,steel,0,craft,true)
     }
     box(4.83,2.37,s*.79,1.74,.042,.043,alloy,0,craft,true);
     display(1.917,1.87,s*.39,1.20,6);
     for(const z of [1.54,2.74,3.92,5.1,6.18])wing([[5.18,s*z],[7.11,s*z]],.032,rubber,.012,.13);
     for(const [x,w,col] of [[5.22,.13,green],[5.37,.044,rubber],[6.59,.056,green]]){
       wing([[x,s*1.17],[x,s*6.54]],w,col,.013)
     }
     for(const [y,r,h,col] of [[.52,.485,.092,rubber],[1.74,.559,.096,green],[2.27,.587,.063,black],[2.74,.568,.1,steel],[2.97,.52,.057,black]]){
       sleeve(y,r,h,col,part,g)
     }
     // Root fairings and chordwise tip bands follow each individual
     // blade's pitch, coning, rotation and gearbox conversion.
     for(const pivot of head.userData.pitch){
       const fair=box(.611,0,s*.027,.232,.108,.243,seal,part,pivot);
       fair.rotation.x=s*.5;
       for(const face of sides){
         const skin=surface(pivot.children[0],part,face,pivot);
         for(const [x,w,col] of [[.92,.067,steel],[4.93,.115,0xcaad69],[5.13,.036,alloy]]){
           skin([[x,-.085*s],[x,.293*s]],w,col,.004,.05)
         }
         skin([[1.02,-.103*s],[4.87,-.068*s]],.034,0x79848a,.004,.15)
       }
     }
   }
 }else if(id==='x-04'){
   const belly=surface(c[0],0),wing=surface(c[1],2);
   for(const s of sides){
     const shell=surface(c[0],0,s*2);
     shell([[.91,.06],[1.58,.06],[1.8,.225],[2.97,.225],[3.25,.33],[5.81,.33],[6.14,.185],[7.09,.185]],.021,0x787e84,.007,.077);
     for(const x of [1.49,2.64,3.27,5.73,6.48]){
       shell([[x,-.016],[x,.36]],.012,seal,.006,.046)
     }
     // A ceramic-coloured edge band follows the rounded wing sweep.
     wing([[3.84,s*.89],[4.35,s*1.19],[4.7,s*1.45],[5.09,s*1.8],[5.39,s*2.19]],.053,shadow,.007,.066);
     wing([[4.53,s*.91],[4.77,s*1.15],[5.34,s*1.15],[5.34,s*.91]],.017,seal,.007,.082);
     belly([[2.29,0],[2.29,s*.34],[2.87,s*.34],[3.21,s*.59]],.019,seal,.005,.064);
     const fin=c[s>0?6:7];
     for(const face of sides){
       const skin=surface(fin.children[0],3,face*2,fin);
       skin([[8.02,.14],[8.72,1.6]],.022,shadow,.006,.08);
       skin([[8.11,1.47],[8.62,1.47]],.063,0x4f565c,.006,.08)
     }
   }
   for(const {g,s} of U.doors){
     const lining=surface(g.children[0],1,-1,g),outer=surface(g.children[0],1,1,g);
     for(const x of [3.39,3.94,4.5,5.06,5.61]){
       lining([[x,-s*.044],[x,-s*.781]],.031,steel,.012,.045,true);
       outer([[x,-s*.04],[x,-s*.798]],.012,0x7b858c,.005,.043)
     }
     for(const z of [.116,.722]){
       lining([[3.35,-s*z],[5.65,-s*z]],.034,alloy,.016,.092,true)
     }
     outer([[3.38,-s*.759],[5.62,-s*.759]],.024,rubber,.006,.09)
   }
   // Pick the four raised boxes in the sheet's cargo well. Fit the
   // edging separately to each outer cover so the moving array stays clear.
   for(const b of U.well.children){
     const {width:w,height:h,depth:d}=b.geometry?.parameters||{};
     if(!d||h<.2||w>.6)continue;
     const {x,y,z}=b.position,top=y+.5*h;
     box(x,top+.006,z,w-.02,.012,d-.02,0xae8c5e,4,craft,true);
     for(const s of sides){
       box(x+s*(w*.5-.014),top+.015,z,.018,.016,d-.016,alloy,4,craft,true);
       box(x,top+.015,z+s*(d*.5-.014),w-.025,.017,.019,steel,4,craft,true);
       box(x+s*w*.217,top+.017,z,.014,.016,d-.042,brass,4,craft,true);
       box(x+s*w*.217,y,z+Math.sign(z)*d*.5,.013,h,.009,brass,4,craft,true)
     }
     box(x,top+.016,z,.084,.012,.047,black,4,craft,true);
     box(x,top+.025,z,.05,.007,.014,spot,4,craft,true)
   }
   for(const panel of U.arr.P){
     const {width:w,depth:d}=panel.children[0].geometry.parameters;
     for(const s of sides){
       box(s*(w/2-.008),0,d/2,.013,.023,d-.02,alloy,4,panel,true);
       box(s*w*.34,.011,.019,.09,.006,.031,brass,4,panel,true)
     }
     box(0,0,d-.006,w,.023,.012,steel,4,panel,true)
   }
   // Use the existing wheel barrels rather than a second rotation clock.
   // The bearings, rim rings and hub recesses follow every wheel during
   // the touchdown roll, including the twin nose wheels.
   const bearing=new T.CylinderGeometry(1,1,1,12);
   for(const {leg,main} of U.legs){
     const length=leg.children[0].geometry.parameters.height;
     for(const s of sides){
       strut([0,-length*.19,s*.032],[.105,-length*.53,s*.032],.035,seal,5,leg,true);
       strut([.105,-length*.53,s*.032],[0,-length*.77,s*.032],.03,alloy,5,leg,true)
     }
     for(const wheel of leg.children.filter(m=>m.geometry?.parameters?.height===.11)){
       const r=wheel.geometry.parameters.radiusTop;
       for(const s of sides){
         if(!main&&Math.sign(wheel.position.z)!==s)continue;
         for(const [radius,y,col] of [[.49,.061,alloy],[.395,.064,black],[.215,.068,seal],[.109,.071,steel]]){
           const disc=add(bearing,col,5,wheel,true);
           disc.position.y=s*y;disc.scale.set(radius*r,.006,radius*r)
         }
         for(let j=0;j<6;j++){
           const a=j*pi/3;
           box(.31*r*Math.cos(a),s*.068,.31*r*Math.sin(a),.185*r,.007,.046*r,steel,5,wheel,true).rotation.y=-a
         }
       }
     }
   }
 }else if(id==='s-05'){
   // Preserve the waterline and side plating of the original hull paint
   // when the flight deck occupies the standalone model's texture slot.
   for(const s of sides){
     const hull=surface(c[0],0,2*s);
     hull([[11,-.65],[334,-.65]],3.1,0x272b30,.052,1.25);
     for(const y of [3.6,6.2,8.8,11.4])hull([[15,y],[330,y]],.13,0x78848d,.057,1.7);
     for(let i=0;i<26;i++){
       const x=24+i*11.8;
       hull([[x,5.97],[x,3.8]],.105,0x727d84,.044,.65);
       hull([[x+4,8.63],[x+4,6.47]],.12,0x727d84,.044,.65)
     }
   }
   // Use the actual lift wells. Rails, diagonal braces and lower chords
   // accompany their individual platform through its complete travel.
   for(const [i,x,z] of [[33,112.5,-37.6],[40,146.5,-38.2],[47,270.5,37.6]]){
     const platform=c[i],s=Math.sign(z),part=s>0?2:3;
     const front=z+s*.044;
     for(const y of [18.19,18.90])box(x,y,front,24.64,.113,.151,alloy,part,platform,true);
     for(let j=0;j<16;j++){
       const a=x-12.26+j*1.53,q=j%2?18.24:18.85;
       strut([a,q,front],[a+1.53,37.09-q,front],.127,shadow,part,platform,true);
       if(j%2===0)box(a+.54,19.011,z-.22*s,1.09,.024,.33,spot,part,platform,true)
     }
     for(const k of sides){
       box(x+k*10,20.068,z-s*.4,.28,.105,.27,0xf3be6c,part,platform,true);
       box(x+k*11.91,18.98,z-7*s,.16,.054,13.66,steel,part,platform,true)
     }
   }
   // Separate decks within the island, with observation consoles facing
   // the long glazed strip, visible on a section or interior peel.
   for(const y of [25.6,32.14,40.65]){
     const top=y>40;
     box(top?222.4:218,y,-33.6,top?6:20,.151,7.8,shadow,1,craft,true);
     for(let i=0;i<(top?3:10);i++){
       const x=(top?220.5:209)+i*1.90;
       box(x,y+.45,-30.86,1.6,.88,.65,black,1,craft,true);
       box(x,y+.96,-30.86,1.27,.376,.16,screen,1,craft,true).rotation.x=-.23;
       box(x,y+.99,-30.965,.92,.06,.036,i%3?teal:spot,1,craft,true);
       box(x,y+.30,-31.87,.72,.6,.57,seal,1,craft,true);
       box(x,y+.733,-32.113,.672,.68,.117,rubber,1,craft,true).rotation.x=-.16;
       box(x,y+.744,-31.263,1.245,.061,.332,seal,1,craft,true);
       box(x-.39,y+.783,-31.29,.281,.027,.102,i%2?teal:spot,1,craft,true);
       box(x+.218,y+.782,-31.29,.584,.032,.106,rubber,1,craft,true);
       if(i%2===0)box(x,y+.034,-32.82,1.27,.034,.057,spot,1,craft,true)
     }
   }
   for(const s of sides){
     const z=-33.6+s*5.047;
     for(const x of [209.7,217.3,222.05]){
       box(x,23.56,z,.099,8.29,.139,steel,1);
       for(let j=0;j<4;j++)box(x,20.4+1.89*j,z,.24,.15,.147,shadow,1)
     }
     // Louvered vent banks and light bars below the lower bridge.
     for(let i=0;i<5;i++){
       box(213,23.1+.228*i,z+s*.066,2.13,.092,.188,alloy,1);
       box(225,23.1+.228*i,z+s*.066,2.13,.092,.188,alloy,1)
     }
   }
   for(const x of [208,213,218,223,227]){
     box(x,27.78,-28.28,1.35,.15,.16,0xf2d9aa,1);
     strut([x,26.97,-28.59],[x,27.78,-27.83],.115,steel,1)
   }
 }
 out.updateMatrixWorld(true);return out
}
