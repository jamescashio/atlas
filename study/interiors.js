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
 root.updateMatrixWorld(true);
 return root
}
