// Museum detail pass. The display copy already knows each part's exact
// transform. Model small turned lips on circular profiles and catch light
// on sharp joins, including mirrored or non-indexed meshes. These are
// illustrative edge treatments, never additional dimensions or internals.
const flagships=new Set(['a-10','a-02','l-04','x-04','s-05']);
export function edgeDetails(T,id,list,size){
 if(flagships.has(id))return; // The five hand-drawn assemblies have their own trim.
 const span=new T.Vector3(),candidate=[];
 for(const d of list){
   if(d.inside||d.glass||d.mark||d.node.isInstancedMesh||d.node.userData.gallery||
      d.m.transparent||d.g.attributes.position.count>5400||!d.g.attributes.normal)continue;
   d.box.getSize(span);
   const length=span.length();
   if(length<size*.12||Math.min(span.x,span.y,span.z)<size*.003)continue;
   const turned=['LatheGeometry','CylinderGeometry'].includes(d.g.type)&&
     span.x>span.y*1.65&&Math.abs(span.y-span.z)<span.y*.006;
   candidate.push({d,length,turned})
 }
 candidate.sort((a,b)=>b.length-a.length);
 let budget=3600;
 const grey=new T.Color(0x84919c),nickel=new T.Color(0xc5cfd7),shadow=new T.Color(0x202932);
 for(const {d,length,turned} of candidate.slice(0,12)){
   if(budget<64)break;
   const p=d.g.attributes.position,q=d.g.index?.array,points=[];
   const vertices=[],normals=[],colors=[],indices=[];
   for(let i=0;i<p.count;i++)points.push(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(d.mt));
   const tone=d.m.map?grey:d.color,rim=tone.clone().lerp(nickel,.29),seal=tone.clone().lerp(shadow,.62);
   function vertex(v,n,c){
     vertices.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);colors.push(c.r,c.g,c.b);
     budget--
   }
   // Only draw collars where the existing profile has concentric circular
   // stations. Follow its actual radial slope, including at a tapered nose.
   if(turned&&length>size*.18){
     const center=d.box.getCenter(new T.Vector3()),stations=new Map();
     const radius=d.box.getSize(span).z*.5;
     for(const v of points){
       const t=Math.round((v.x-d.box.min.x)/span.x*10000);
       const r=Math.hypot(v.y-center.y,v.z-center.z);
       if(r<radius*.18)continue;
       const a=stations.get(t)||{x:v.x,r,n:0,err:0};
       a.n++;a.err=Math.max(a.err,Math.abs(a.r-r));stations.set(t,a)
     }
     const rings=[...stations.values()].filter(a=>a.n>=12&&a.err<radius*.006).sort((a,b)=>a.x-b.x);
     const cuts=d.m.map?[.075,.925]:span.x>size*.56?[.082,.44,.853]:[.096,.904];
     for(const at of cuts){
       const x=d.box.min.x+at*span.x;
       const j=rings.findIndex(k=>k.x>=x);
       if(j<1)continue;
       const l=rings[j-1],h=rings[j],slope=(h.r-l.r)/(h.x-l.x);
       const r=l.r+(x-l.x)*slope;
       if(Math.abs(slope)>.31||r<radius*.6)continue;
       const w=Math.min(span.x*.016,r*.086),lift=w*.26;
       const count=48;
       if(budget<5*count)break;
       const start=vertices.length/3;
       for(let i=0;i<count;i++){
         const a=Math.PI*2*i/count,y=Math.cos(a),z=Math.sin(a);
         for(const [offset,height,n,c] of [[-1,.12,-.23,seal],[-.71,1,-.5,rim],[-.43,1,0,rim],[.68,1,0,seal],[1,.12,.49,tone]]){
           const dx=offset*w,rad=r+dx*slope+height*lift;
           vertex(new T.Vector3(x+dx,center.y+rad*y,center.z+rad*z),new T.Vector3(n-slope,y,z).normalize(),c)
         }
         const a0=start+i*5,b0=start+(i+1)%count*5;
         for(let k=0;k<4;k++)indices.push(a0+k,b0+k,a0+k+1,a0+k+1,b0+k,b0+k+1)
       }
     }
   }
   // Join adjacent hard faces by their actual shared endpoints. Ignore
   // diagonals, tiny edges, back-to-back faces and gentle curved surfaces.
   if(!turned&&budget>=4){
     const precision=100000/size,ids=new Map(),edges=new Map(),pairs=[];
     const keys=points.map(v=>{
       const key=[v.x,v.y,v.z].map(n=>Math.round(n*precision)).join('/');
       if(!ids.has(key))ids.set(key,ids.size);
       return ids.get(key)
     });
     const edgeMin=Math.max(.016*size,.033*length)**2;
     function side(i,j,k,n){
       const a=points[i],b=points[j],length2=a.distanceToSquared(b);
       if(length2<edgeMin)return;
       const key=Math.min(keys[i],keys[j])*p.count+Math.max(keys[i],keys[j]);
       const other=edges.get(key);
       if(!other){edges.set(key,{normal:n,third:points[k]});return}
       const dot=other.normal.dot(n);
       if(dot>.866||dot<-.76)return;
       pairs.push({a,b,n,c:points[k],other,length2})
     }
     for(let j=0;j<(q?.length||p.count)-2;j+=3){
       const a=q?q[j]:j,b=q?q[j+1]:j+1,c=q?q[j+2]:j+2;
       const n=new T.Triangle(points[a],points[b],points[c]).getNormal(new T.Vector3());
       if(n.lengthSq()<.5)continue;
       side(a,b,c,n);side(b,c,a,n);side(c,a,b,n)
     }
     pairs.sort((a,b)=>b.length2-a.length2);
     const sign=d.mt.determinant()<0?-1:1;
     for(const {a,b,n,c,other} of pairs.slice(0,64)){
       if(budget<8)break;
       const u=b.clone().sub(a).normalize(),smooth=n.clone().add(other.normal).normalize().multiplyScalar(sign);
       const width=Math.min(size*.00145,length*.004);
       for(const [face,tip] of [[n,c],[other.normal,other.third]]){
         const inward=face.clone().cross(u);
         const height=inward.dot(tip.clone().sub(a));
         if(Math.abs(height)<width*.7)continue;
         const step=inward.multiplyScalar(Math.sign(height)*width);
         const out=face.clone().multiplyScalar(sign),lift=out.clone().multiplyScalar(width*.13);
         const rise=smooth.clone().multiplyScalar(width*.34),start=vertices.length/3;
         for(const v of [a,b]){
           vertex(v.clone().add(rise),smooth,rim);
           vertex(v.clone().add(lift).add(step),out,tone)
         }
         if(height*sign>0)indices.push(start,start+2,start+1,start+1,start+2,start+3);
         else indices.push(start,start+1,start+2,start+1,start+3,start+2)
       }
     }
   }
   if(!indices.length)continue;
   const g=new T.BufferGeometry();
   for(const [name,values] of Object.entries({position:vertices,normal:normals,color:colors})){
     g.setAttribute(name,new T.Float32BufferAttribute(values,3))
   }
   g.setIndex(indices);
   // Preserve the exact part ID and motion parent without adding children
   // to the original drawing. Points are already in the display frame.
   list.push({n:-1,node:d.node,instance:0,name:'Edge trim',mt:new T.Matrix4(),g,
     m:{flatShading:true,vertexColors:true,metalness:.48,roughness:.36},color:new T.Color(0xffffff),
     box:new T.Box3().setFromBufferAttribute(g.attributes.position),part:d.part,inside:false})
 }
}
