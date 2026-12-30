// Build-time animation capture for standalone exhibits. Only the animated
// local transforms cross the wire. Keeping the parent and bind transforms
// separate lets a blade spin about its own hub while its nacelle tilts.
import {tracks,applyPoses} from './motion.js?v=15';

const round=n=>Math.round(n*1e7)/1e7;
function ranges(body){
 const pairs=[];
 for(const {start,end} of body.ranges){
   if(pairs.length&&pairs.at(-1)===start)pairs[pairs.length-1]=end;
   else pairs.push(start,end)
 }
 return pairs
}

// Keep a key only when interpolation would change the sampled pose. Test
// every intermediate sample, including full turns whose endpoints coincide.
function simplify(T,samples,width,tolerance,rotation=false){
 const result=[],last=samples.length/width-1;
 const a=new T.Quaternion(),b=new T.Quaternion(),q=new T.Quaternion();
 function write(i){
   result.push(i);
   for(let j=0;j<width;j++){
     const x=samples[i*width+j];
     if(!Number.isFinite(x))throw Error('Non-finite pose in source scene');
     result.push(round(x))
   }
 }
 function span(lo,hi){
   if(hi<=lo+1)return;
   const left=lo*width,right=hi*width;
   let split=false;
   if(rotation){
     a.fromArray(samples,left);b.fromArray(samples,right);
     split=Math.abs(a.dot(b))<.25
   }
   for(let i=lo+1;i<hi&&!split;i++){
     const f=(i-lo)/(hi-lo),k=i*width;
     if(rotation){
       q.copy(a).slerp(b,f);
       const dot=q.x*samples[k]+q.y*samples[k+1]+q.z*samples[k+2]+q.w*samples[k+3];
       split=1-Math.abs(dot)>tolerance*tolerance/8
     }else for(let j=0;j<width;j++){
       const x=samples[left+j]+f*(samples[right+j]-samples[left+j]);
       if(Math.abs(x-samples[k+j])>tolerance){split=true;break}
     }
   }
   if(!split)return;
   const mid=(lo+hi)>>1;
   span(lo,mid);write(mid);span(mid,hi)
 }
 write(0);span(0,last);
 if(result.length>width+1||samples.slice(0,width).some((x,j)=>round(x)!==round(samples[last*width+j])))write(last);
 return result
}

export function record(T,id,src,geo){
 const sample=tracks(T,id,src,geo,true);
 if(!sample)return null;
 const first=sample(0),{bodies,labels}=first;
 const steps=id==='x-04'?480:240;
 const fields=['height','moving','anchors','framing'].filter(name=>first[name]!=null);
 const meta=Object.fromEntries(fields.map(key=>[key,[]]));
 const channels=bodies.map(()=>({p:[],q:[],s:[]}));
 const v=new T.Vector3(),rot=new T.Quaternion(),scale=new T.Vector3();
 for(let frame=0;frame<=steps;frame++){
   const pose=sample(frame/steps);
   for(const key of fields){
     if(key==='height')meta.height.push(pose.height);
     else if(key==='anchors')meta.anchors.push(...pose.anchors[0],...pose.anchors[1]);
     else meta[key].push(...pose[key])
   }
   for(let i=0;i<bodies.length;i++){
     const {local,matrix}=bodies[i],{p,q,s}=channels[i];
     if(!local)matrix.decompose(v,rot,scale);
     (local?local.p:v).toArray(p,p.length);
     (local?local.q:rot).toArray(q,q.length);
     if(!local||local.s)(local?local.s:scale).toArray(s,s.length)
   }
 }
 // Identical shaft rotations, mirrored wheel translations and repeated
 // bind transforms are common. Encode each distinct numeric array once.
 const pool=[],seen=new Map();
 function store(values){
   const key=values.join(',');
   if(!seen.has(key)){seen.set(key,pool.length);pool.push(values)}
   return seen.get(key)
 }
 const fixed=m=>store(m.elements.map(n=>Math.round(n*1e10)/1e10));
 const parts=bodies.map((body,i)=>{
   const {p,q,s}=channels[i],{local}=body;
   const epsilon=.000035*src.size/(local?.base.getMaxScaleOnAxis()||1);
   return {
     r:ranges(body),parent:body.parent?bodies.indexOf(body.parent):-1,
     b:local?fixed(local.base):null,i:local?fixed(local.inverse):null,
     p:store(simplify(T,p,3,epsilon)),q:store(simplify(T,q,4,.00045,true)),
     s:s.length?store(simplify(T,s,3,.0001)):null
   }
 });
 for(const key of fields)meta[key]=simplify(T,meta[key],key==='height'?1:key==='anchors'?6:3,.00005);
 return {steps,labels,meta,pool,parts,turn:first.turn?true:undefined}
}

// Binary search permits reverse playback, scrubbing and cut-to-cut seeks
// without ever integrating a transform from the previous frame.
function segment(keys,width,tick){
 const stride=width+1;
 let lo=0,hi=keys.length/stride;
 while(lo+1<hi){
   const mid=(lo+hi)>>1;
   if(keys[mid*stride]<=tick)lo=mid;else hi=mid
 }
 return lo*stride
}
function linear(keys,width,tick,out){
 const a=segment(keys,width,tick),b=a+width+1;
 const f=b<keys.length?(tick-keys[a])/(keys[b]-keys[a]):0;
 for(let j=1;j<=width;j++)out[j-1]=f?keys[a+j]+(keys[b+j]-keys[a+j])*f:keys[a+j];
 return out
}

export function replay(T,data,geo){
 if(!data)return null;
 const {position,normal}=geo.attributes,{steps,pool,parts,labels,meta}=data;
 const active=parts.map(({r,parent,b,i,p,q,s})=>{
   const ranges=[];
   for(let j=0;j<r.length;j+=2){
     const start=r[j],end=r[j+1];
     if(!(start>=0&&end>start&&end<=position.array.length))throw Error('Mismatched scene animation');
     ranges.push({start,end,p:position.array.slice(start,end),n:normal.array.slice(start,end)})
   }
   return {ranges,parent,matrix:new T.Matrix4(),normal:new T.Matrix3(),
     base:b==null?null:new T.Matrix4().fromArray(pool[b]),
     inverse:i==null?null:new T.Matrix4().fromArray(pool[i]),
     p:pool[p],q:pool[q],s:s==null?null:pool[s]}
 });
 if(active.length){position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage)}
 if(!geo.attributes.movingID)geo.setAttribute('movingID',new T.BufferAttribute(new Uint8Array(position.count),1));
 const result={height:0,labels,regions:[]};
 if(meta.moving)result.moving=[];
 if(meta.anchors)result.anchors=[[],[]];
 if(meta.framing)result.framing=[];
 if(data.turn)result.turn=active[0].matrix;
 const v=new T.Vector3(),q=new T.Quaternion(),next=new T.Quaternion(),s=new T.Vector3(),tmp=[];
 let prev;
 return t=>{
   const tick=Math.min(1,Math.max(0,t))*steps;
   if(tick===prev)return result;
   prev=tick;
   result.height=linear(meta.height,1,tick,tmp)[0];
   if(meta.moving)linear(meta.moving,3,tick,result.moving);
   if(meta.framing)linear(meta.framing,3,tick,result.framing);
   if(meta.anchors){
     linear(meta.anchors,6,tick,tmp);
     for(let i=0;i<6;i++)result.anchors[i<3?0:1][i%3]=tmp[i]
   }
   for(const d of active){
     v.fromArray(linear(d.p,3,tick,tmp));
     if(d.s)s.fromArray(linear(d.s,3,tick,tmp));else s.setScalar(1);
     const keys=d.q,a=segment(keys,4,tick),b=a+5;
     q.fromArray(keys,a+1).normalize();
     if(b<keys.length)q.slerp(next.fromArray(keys,b+1).normalize(),(tick-keys[a])/(keys[b]-keys[a]));
     d.matrix.compose(v,q,s);
     if(d.base)d.matrix.premultiply(d.base).multiply(d.inverse);
     if(d.parent>=0)d.matrix.premultiply(active[d.parent].matrix);
     d.normal.getNormalMatrix(d.matrix)
   }
   if(active.length)applyPoses(geo,active,v);
   return result
 }
}
