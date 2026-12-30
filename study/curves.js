// Single-pass crease-aware refinement for the detailed display mesh. A split
// belongs to an indexed edge, never to a single face. UV seams, cap rims and
// open boundaries are left alone so adjacent independently drawn pieces meet.
const refined=new WeakSet(),prepared=new WeakSet();
function eligible(T,d){
 const {g,node}=d,p=g?.attributes?.position,n=g?.attributes?.normal;
 if(!g?.index||!n||!p||p.itemSize!==3||n.itemSize!==3||refined.has(g)||d.mark||
    !(p.array instanceof Float32Array)||!(n.array instanceof Float32Array)||
    node?.isLine||node?.isPoints||node?.isSkinnedMesh||node?.isBatchedMesh||
    d.m?.flatShading||g.attributes.skinIndex||g.attributes.skinWeight||
    Object.keys(g.morphAttributes||{}).length||g.drawRange.start||g.drawRange.count<g.index.count||
    g.index.count%3||g.index.count<12||g.index.count>48000||p.count>15000||
    ['BoxGeometry','PlaneGeometry','ShapeGeometry','CircleGeometry','RingGeometry'].includes(g.type))return false;
 return Object.values(g.attributes).every(a=>a.count===p.count&&a.isBufferAttribute&&
   !a.isInterleavedBufferAttribute&&!a.isInstancedBufferAttribute&&!a.isFloat16BufferAttribute&&
   a.usage===T.StaticDrawUsage&&a.itemSize>=1&&a.itemSize<=4)
}

function rounded(T,{g,mt,box,inside,node},limit){
 // Spend a limited refinement budget on the most visible silhouette error.
 // Keep the previous order for interior and separately authored geometry.
 const prioritize=inside===false&&mt&&!node?.userData?.gallery;
 const linear=prioritize?new T.Matrix3().setFromMatrix4(mt):null;
 const {position:p,normal:n,aT:tile}=g.attributes,q=g.index.array,base=p.count;
 const lo=new T.Box3().setFromBufferAttribute(p),edges=new Map(),normals=new Float32Array(q.length);
 const a=new T.Vector3(),b=a.clone(),c=a.clone(),edge=a.clone(),u=a.clone(),v=a.clone(),normal=a.clone();
 const key=(i,j)=>Math.min(i,j)*base+Math.max(i,j);
 // Reject non-manifold joins, opposite windings and sharp dihedral angles.
 function visit(i,j,f,area){
   const code=key(i,j),prior=edges.get(code);
   if(!prior)edges.set(code,{i,j,f,area,other:-1,slot:-1});
   else if(prior.other!==-1||prior.i!==j||prior.j!==i)prior.other=-2;
   else {prior.other=f;prior.area=Math.min(prior.area,area)}
 }
 for(let f=0;f<q.length;f+=3){
   const i=q[f],j=q[f+1],k=q[f+2];
   a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,j);c.fromBufferAttribute(p,k);
   normal.crossVectors(b.sub(a),c.sub(a));
   const area=normal.length();normal.normalize().toArray(normals,f);
   visit(i,j,f,area);visit(j,k,f,area);visit(k,i,f,area)
 }
 const pairs=[],world=a.clone(),m=a.clone(),delta=a.clone();
 for(const e of edges.values()){
   const {i,j,f,other,area}=e;
   if(other<0||!area||tile&&tile.getX(i)!==tile.getX(j))continue;
   if(u.fromArray(normals,f).dot(v.fromArray(normals,other))<.78)continue;
   u.fromBufferAttribute(n,i);v.fromBufferAttribute(n,j);
   const cos=u.dot(v);
   if(!(cos>.74&&cos<.9998))continue;
   a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,j);edge.subVectors(b,a);
   const da=edge.dot(u),db=edge.dot(v),length=edge.length();
   if(da*db>=0||Math.max(Math.abs(da),Math.abs(db))>length*.48)continue;
   // Project both Hermite tangents onto the local tangent planes. Limit the
   // sagitta against the two triangle heights to keep skinny faces upright.
   delta.copy(v).multiplyScalar(db/8).addScaledVector(u,-da/8);
   const max=Math.min(.095*length,.16*area/length);
   if(delta.lengthSq()>max*max)delta.setLength(max);
   if(!(delta.lengthSq()>length*length*1e-7))continue;
   m.copy(a).lerp(b,.5).add(delta);
   if(!lo.containsPoint(m)||mt&&box&&!box.containsPoint(world.copy(m).applyMatrix4(mt)))continue;
   // A transformed sagitta is measured in display metres. A long, gently
   // curved edge on a scaled hull can deserve a split before a tiny fitting.
   const error=prioritize?world.copy(delta).applyMatrix3(linear).lengthSq():0;
   pairs.push({e,i,j,mid:m.toArray(),normal:u.add(v).normalize().toArray(),error});
   if(!prioritize&&pairs.length>=limit)break
 }
 if(!pairs.length)return;
 if(pairs.length>limit){
   pairs.sort((a,b)=>b.error-a.error);
   pairs.length=limit
 }
 pairs.forEach(({e},i)=>e.slot=base+i);
 const out=new T.BufferGeometry(),faces=[],offset=new Uint32Array(q.length/3+1);
 // Rotate each triangle so the split(s) occupy AB, or AB and BC.
 // All cases maintain winding and share exactly the same midpoint index.
 function one(i,j,k,s){faces.push(i,s,k,s,j,k)}
 function two(i,j,k,s,t){faces.push(s,j,t,i,s,t,i,t,k)}
 for(let f=0;f<q.length;f+=3){
   offset[f/3]=faces.length;
   const i=q[f],j=q[f+1],k=q[f+2];
   const s=edges.get(key(i,j)).slot,t=edges.get(key(j,k)).slot,r=edges.get(key(k,i)).slot;
   if(s>=0&&t>=0&&r>=0)faces.push(i,s,r,s,j,t,r,t,k,s,t,r);
   else if(s>=0&&t>=0)two(i,j,k,s,t);
   else if(t>=0&&r>=0)two(j,k,i,t,r);
   else if(r>=0&&s>=0)two(k,i,j,r,s);
   else if(s>=0)one(i,j,k,s);
   else if(t>=0)one(j,k,i,t);
   else if(r>=0)one(k,i,j,r);
   else faces.push(i,j,k)
 }
 offset[q.length/3]=faces.length;
 out.setIndex(faces);
 for(const {start,count,materialIndex} of g.groups){
   if(start%3||count%3||start+count>q.length)return;
   out.addGroup(offset[start/3],offset[(start+count)/3]-offset[start/3],materialIndex)
 }
 for(const [name,attr] of Object.entries(g.attributes)){
   const {array,itemSize:n}=attr,values=new array.constructor((base+pairs.length)*n);
   values.set(array);
   pairs.forEach(({i,j,mid,normal},k)=>{
     const at=(base+k)*n;
     if(name==='position'||name==='normal')values.set(name==='position'?mid:normal,at);
     else for(let t=0;t<n;t++)values[at+t]=(array[i*n+t]+array[j*n+t])/2
   });
   const next=new T.BufferAttribute(values,n,attr.normalized);next.name=attr.name;next.gpuType=attr.gpuType;
   out.setAttribute(name,next)
 }
 out.name=g.name;refined.add(out);return out
}

export function smoothParts(T,list){
 if(prepared.has(list))return 0;
 prepared.add(list);
 const total=list.reduce((n,d)=>n+(d.g?.attributes?.position?.count||0),0);
 let room=Math.min(6400,Math.ceil(total*.24),Math.max(0,158000-total)),indices=150000;
 const initial=room;
 if(room<=0)return 0;
 // Prefer large subjects over fittings. The display list keeps its original
 // ordering and object references for picking and motion bookkeeping.
 const size=new T.Vector3(),candidates=[];
 for(const d of list)if(eligible(T,d)){
   const score=d.box?d.box.getSize(size).lengthSq():d.g.index.count;
   candidates.push({d,score})
 }
 candidates.sort((a,b)=>b.score-a.score);
 for(const {d} of candidates){
   if(room<=0||indices<12)break;
   if(d.g.index.count>indices)continue;
   indices-=d.g.index.count;
   const next=rounded(T,d,room);
   if(!next)continue;
   room-=next.attributes.position.count-d.g.attributes.position.count;
   d.g=next
 }
 return initial-room
}
