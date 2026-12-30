// X-59 exterior, in the sheet's own metre frame (nose along +X).
// Keep the four-view stations and gear hinges. Small seals, fillets and
// painted details are illustrative. No changes to the source hierarchy.
export function quesst(T,root,skip,joinsOnly=false){
 const c=root.children,U=root.userData,body=new T.Group();
 if(!U.wing2||!c[23]||!c[19])return;
 body.matrixAutoUpdate=false;body.matrix.copy(root.matrixWorld);
 // Replace the short engine tube, separate inlet disks and two square
 // belly blocks. These all lie inside the measured silhouette.
 for(const i of [23,24,25,27,28])skip.add(c[i]);
 const white=0xe2e8ee,navy=0x163971,ink=0x112335,blue=0x214b86,
   alloy=0x99a9b8,graphite=0x343a45,scarlet=0xc72f36,black=0x08131c;
 const palette=new Map(),PI=Math.PI;
 function mesh(geo,color,part=4,pivot=root,glass=false){
   if(!palette.has(color))palette.set(color,new T.MeshStandardMaterial({
     color,metalness:color===alloy?.63:.14,roughness:color===alloy?.27:.48
   }));
   const m=new T.Mesh(geo,palette.get(color));
   m.userData.gallery={part,pivot,inside:false,glass};body.add(m);return m
 }
 // Cross sections use independent vertical and lateral radii. The collar
 // overlaps the first exhaust ring instead of ending ahead of the nozzle.
 function loft(rows,col,part=4){
   const n=40,a=[],ix=[];
   for(const [x,y,w,h] of rows){
     const first=a.length/3;
     for(let i=0;i<n;i++){
       const angle=i*2*PI/n;
       a.push(x,y+h*Math.cos(angle),w*Math.sin(angle));
       const j=first+i,k=first+(i+1)%n;
       if(first)ix.push(j-n,j,k,k,k-n,j-n)
     }
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(ix);
   g.computeVertexNormals();return mesh(g,col,part)
 }
 function strip(points,r,col,part=4,pivot=root){
   const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
   return mesh(new T.TubeGeometry(curve,Math.max(points.length*2,8),r,6,false),col,part,pivot)
 }
 function fillet(){
   loft([[-9.62,2.54,.017,.01],[-10.2,2.543,.145,.118],[-10.86,2.53,.19,.182],
         [-12.56,2.5,.161,.21],[-13.55,2.49,.119,.203],[-14.08,2.485,.073,.154],
         [-14.17,2.495,.014,.04]],white)
 }
 if(joinsOnly){
   body.matrix.identity();body.userData.sheetFairing=true;
   loft([[-13.49,2.1,.444,.355],[-13.6,2.1,.445,.36],[-13.92,2.115,.421,.402],
         [-14.11,2.125,.399,.387]],white);
   fillet();return body
 }
 loft([[-7.91,2.18,.426,.355],[-8.13,2.15,.46,.403],[-8.68,2.106,.49,.457],
       [-10.5,2.097,.49,.475],[-12.85,2.101,.471,.449],[-13.63,2.11,.442,.415],
       [-14.12,2.125,.407,.391],[-14.22,2.125,.386,.38]],white);
 loft([[-7.975,2.176,.429,.36],[-7.895,2.18,.427,.355],[-7.863,2.18,.41,.34],
       [-7.873,2.18,.38,.307],[-7.935,2.18,.373,.3]],alloy);
 loft([[-7.934,2.18,.375,.303],[-8.055,2.18,.36,.29],[-8.28,2.15,.31,.23],[-8.35,2.14,.001,.001]],black);
 loft([[-13.89,2.116,.43,.407],[-13.94,2.118,.43,.407],[-14.19,2.125,.406,.397]],graphite);
 for(const x of [-13.918,-14.08,-14.175])loft([[x,2.12,.428,.407],[x-.017,2.12,.428,.407]],alloy);
 // Curved fillet ties the foot of the fin into the full length of the nacelle.
 fillet();
 loft([[-1.12,.94,.018,.01],[-1.41,.843,.195,.106],[-1.83,.81,.29,.172],
       [-2.72,.813,.3,.175],[-3.28,.91,.235,.14],[-3.82,1.03,.024,.02]],navy,5);
 loft([[-4.85,1.2,.02,.015],[-5.55,1.18,.42,.16],[-6.34,1.21,.57,.235],
       [-7.63,1.26,.588,.233],[-8.5,1.3,.39,.163],[-9.25,1.42,.012,.01]],navy,5);
 // Glazed side panels, a solid forward brow and the forward camera housing.
 loft([[.883,2.26,.026,.005],[.68,2.297,.247,.092],[.3,2.307,.34,.148],
       [-.12,2.31,.363,.16],[-.62,2.296,.302,.132],[-1.11,2.246,.155,.062],
       [-1.26,2.22,.02,.018]],ink,1).userData.gallery.glass=true;
 loft([[1.47,2.236,.025,.014],[1.28,2.26,.118,.061],[1.02,2.284,.132,.076],
       [.845,2.292,.08,.031],[.73,2.284,.01,.01]],graphite,1);
 const lens=mesh(new T.CircleGeometry(.048,20),0x477d9e,1,root,true);
 lens.rotation.y=PI/2;lens.position.set(1.282,2.295,0);
 for(const s of [-1,1]){
   strip([[.81,2.296,.167*s],[.48,2.323,.328*s],[.05,2.317,.373*s],[-.52,2.306,.34*s],[-1.05,2.253,.18*s]],.022,white,1);
   strip([[.53,2.313,.316*s],[.5,2.398,.209*s],[.48,2.427,0]],.019,graphite,1);
   strip([[-12.52,2.647,.093*s],[-13.41,4.18,.033*s]],.009,alloy);
   strip([[-12.7,4.085,.032*s],[-14.25,4.085,.026*s]],.025,scarlet);
   // Registration on both faces follows the fin taper. Use exterior
   // strokes so the characters remain readable in the standalone player.
   const letters=[[[0,1],[0,0],[1,1],[1,0]],[[0,1],[.46,0],[.54,0],[1,1]],[[1,0],[0,0],[0,.5],[1,.5],[1,1],[0,1]],[[0,1],[.46,0],[.54,0],[1,1]]];
   function coord(i,a,b){
     const x=-13.07+s*((i+a)*.206-.404),y=3.613-b*.237;
     return [x,y,s*(.063+(3.6-y)*.048)]
   }
   letters.forEach((pts,i)=>{
     for(let j=1;j<pts.length;j++)strip([coord(i,...pts[j-1]),coord(i,...pts[j])],.022,navy);
     if(i%2)strip([coord(i,.2,.61),coord(i,.8,.61)],.016,navy)
   });
   // Refit the navigation lamps to the corrected cranked-arrow tips.
   const tip=mesh(new T.SphereGeometry(1,12,8),s===1?0x158a72:scarlet,s===1?3:2);
   tip.scale.set(.123,.024,.036);tip.position.set(-11.196,1.56,4.492*s)
 }
 // Use the source pinstripes, which were formerly filtered out as shadows.
 // Their points are already projected onto the local upper wing surface.
 for(const i of [29,30,31,32]){
   const mark=c[i];if(!mark?.userData.noMeasure||!mark.userData.noShadow)continue;
   const s=i%2?1:-1;
   const pivot=i<31?root:c[s===1?18:17].children[0];
   const m=mesh(mark.geometry,scarlet,i<31?(s>0?3:2):4,pivot||root);
   m.position.y=.003
 }
 body.updateMatrixWorld(true);return body
}

// Paint the two sides of the wing independently. The original is a
// non-indexed multi-material mesh, with separate vertices along its edge.
export function quesstPaint(T,d){
 if(d.n<0)return;
 if(d.n===21||d.n===0||[15,16,17,18,19,22].includes(d.n)){
   const g=d.g.clone(),a=g.attributes.position,n=g.attributes.normal;
   const c=new Float32Array(a.count*3),v=new T.Vector3(),t=new T.Color();
   const edge=g.groups?.[1]?.start??Infinity;
   for(let i=0;i<a.count;i++){
     v.fromBufferAttribute(a,i);
     const dark=d.n===21?i>=edge:d.n===0?v.y<1.035+.63*Math.min(1,Math.max(0,(14-v.x)/9)):d.n!==19&&n?.getY(i)<-.1;
     const band=d.n===0&&v.x>14.39;
     t.setHex(band?0x7c8b98:dark?0x19396e:0xe6ebee);t.toArray(c,3*i)
   }
   g.setAttribute('color',new T.BufferAttribute(c,3));
   d.g=g;d.m={...d.m,vertexColors:true,map:null};d.color.setHex(0xffffff)
 }
 if(d.n===1||d.n===2){d.glass=d.n===1;d.color.setHex(d.n===1?0x182d43:0x354353)}
}
