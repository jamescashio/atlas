// Local subdivision for rounded surfaces during inspection. The original
// buffers remain the reference for authored pivots, picking and dimensions.
// Keep a single bounded refinement per viewer, updating only its posed data.
export function refine(T,source,part,selection){
 const input=source.attributes,base=input.position.count;
 if(base>160000||part<0||!input.normal||!source.index)return;
 const tags=selection?input.movingID:input.groupID,key=selection||part;
 const normals=input.normal,ix=source.index.array,edges=new Map(),pairs=[],faces=[];
 function dot(a,b){
   return normals.getX(a)*normals.getX(b)+normals.getY(a)*normals.getY(b)+normals.getZ(a)*normals.getZ(b)
 }
 function curved(a,b){
   const n=dot(a,b);return n>.72&&n<.99998
 }
 function edge(a,b){
   const id=Math.min(a,b)*base+Math.max(a,b);
   let slot=edges.get(id);
   if(slot===undefined){
     slot=base+pairs.length/2;edges.set(id,slot);pairs.push(a,b)
   }
   return slot
 }
 for(let i=0;i<ix.length;i+=3){
   const a=ix[i],b=ix[i+1],c=ix[i+2];
   if(tags.getX(a)!==key||tags.getX(b)!==key||tags.getX(c)!==key||!(curved(a,b)||curved(b,c)||curved(c,a))){
     faces.push(a,b,c);continue
   }
   const ab=edge(a,b),bc=edge(b,c),ca=edge(c,a);
   if(pairs.length>96000)return;
   faces.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca)
 }
 if(!pairs.length)return;
 const geometry=new T.BufferGeometry(),count=base+pairs.length/2;
 geometry.userData.deck=source.userData.deck;geometry.setIndex(faces);
 for(const [name,attr] of Object.entries(input)){
   if(name==='finishPosition')continue;
   const n=attr.itemSize,array=new attr.array.constructor(count*n);
   array.set(attr.array);
   for(let i=0;i<pairs.length;i+=2){
     const a=pairs[i],b=pairs[i+1];
     for(let j=0;j<n;j++)array[(base+i/2)*n+j]=(attr.array[a*n+j]+attr.array[b*n+j])*.5
   }
   const next=new T.BufferAttribute(array,n,attr.normalized);next.setUsage(attr.usage);
   geometry.setAttribute(name,next)
 }
 const a=new T.Vector3(),b=a.clone(),u=a.clone(),v=a.clone(),d=a.clone(),mid=a.clone();
 const {position,normal}=geometry.attributes;
 function update(){
   position.array.set(input.position.array);normal.array.set(normals.array);
   for(let i=0;i<pairs.length;i+=2){
     const j=pairs[i],k=pairs[i+1],slot=base+i/2;
     a.fromBufferAttribute(input.position,j);b.fromBufferAttribute(input.position,k);
     u.fromBufferAttribute(normals,j);v.fromBufferAttribute(normals,k);
     const n=u.dot(v);
     mid.copy(a).lerp(b,.5);d.subVectors(b,a);
     if(n>.72&&n<.99998&&d.dot(u)*d.dot(v)<0){
       // A cubic Hermite midpoint with tangents projected onto both
       // tangent planes. Straight joins and creases stay at their midpoint.
       mid.addScaledVector(u,-d.dot(u)/8).addScaledVector(v,d.dot(v)/8)
     }
     mid.toArray(position.array,slot*3);u.add(v).normalize().toArray(normal.array,slot*3)
   }
   position.needsUpdate=normal.needsUpdate=true
 }
 update();return {geometry,update}
}
