// Museum detail pass. The display copy already knows each part's exact
// transform. Model small turned lips on circular profiles and catch light
// on sharp joins, including mirrored or non-indexed meshes. These are
// illustrative edge treatments, never additional dimensions or internals.
const flagships=new Set(['a-10','a-02','l-04','x-04','s-05']);

// Locate the principal airfoils by the original sheet's root child. Split
// wings and folding tips get their own traces so that nothing spans a hinge.
const wings={
 'a-01':[50],'a-03':[1],'a-04':[28],'a-05':[5],'a-06':[0],
 'a-07':[0],'a-08':[4,5],'a-11':[6],'a-12':[0],'a-13':[6],
 'a-14':[2,7],'a-15':[0],'a-17':[5],'a-18':[5],'a-19':[5],
 'a-20':[11],'a-23':[17,18],'x-01':[35],
 'c-01':[0],'c-03':[3],'c-05':[0],'c-07':[0],'c-09':[0],'c-11':[0],
 'p-05':[2],'p-06':[19],'p-07':[4],'p-08':[5],'p-11':[25],
 'p-14':[9],'p-15':[9],'p-16':[9],'p-17':[9],'p-32':[4,8],
 'r-01':[0],'r-05':[0],'r-07':[0],'r-10':[0]
};
const ships=new Set('s-04 s-06 s-09 s-10 s-12 s-15 c-02 c-06 p-01 p-18 p-29 p-30 x-03'.split(' '));
const subs=new Set('s-01 s-02 s-03 s-07 s-08 s-11 s-13 s-14 p-13 p-19 p-20 p-21 p-24 p-25 p-26 p-27 c-10 c-12'.split(' '));
const chassis={
 'l-02':0,'l-03':0,'l-05':1,'l-09':1,'l-10':16,'l-11':0,'l-12':0,
 'p-02':0,'p-03':7,'p-04':2,'p-09':0,'p-10':0,'p-12':0,'r-06':0,
 'ir-01':1,'c-08':0,'e-04':0,'l-06':0,'e-03':0,'e-02':25,'a-21':0
};

// Slice the transformed triangles at an actual wing or hull station. Follow
// the upper skin at a given chord fraction, or the outside of the hull at a
// given height. A missing intersection leaves a gap instead of bridging air.
function section(T,d,wing){
 const {position:p}=d.g.attributes,q=d.g.index?.array;
 const A=wing?'z':'x',B=wing?'x':'y',C=wing?'y':'z';
 const vs=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(d.mt));
 const min=d.box.min[A],width=d.box.max[A]-min,rows=Array.from({length:48},()=>[]);
 const bin=t=>Math.min(47,Math.max(0,Math.floor((t-min)*48/width)));
 for(let i=0;i+2<(q?.length||vs.length);i+=3){
   const a=vs[q?q[i]:i],b=vs[q?q[i+1]:i+1],c=vs[q?q[i+2]:i+2];
   const end=bin(Math.max(a[A],b[A],c[A]));
   for(let j=bin(Math.min(a[A],b[A],c[A]));j<=end;j++)rows[j].push(a,b,c)
 }
 const cache=new Map();
 return (u,v,sign)=>{
   const x=min+u*width;
   let cut=cache.get(u);
   if(!cut){
     const row=rows[bin(x)],segments=[];
     let low=Infinity,high=-Infinity;
     function cross(a,b){
       if((a[A]>x)===(b[A]>x))return;
       const t=(x-a[A])/(b[A]-a[A]),y=a[B]+(b[B]-a[B])*t;
       low=Math.min(low,y);high=Math.max(high,y);
       segments.push(y,a[C]+(b[C]-a[C])*t)
     }
     for(let i=0;i<row.length;i+=3){
       const a=row[i],b=row[i+1],c=row[i+2];
       cross(a,b);cross(b,c);cross(c,a)
     }
     cut={low,high,segments};cache.set(u,cut)
   }
   const {low,high,segments:s}=cut,y=low+(high-low)*v;
   let best=-Infinity;
   for(let i=0;i<s.length;i+=4){
     const t=(y-s[i])/(s[i+2]-s[i]);
     if(t>=0&&t<=1)best=Math.max(best,sign*(s[i+1]+t*(s[i+3]-s[i+1])))
   }
   if(!Number.isFinite(best))return;
   return wing?new T.Vector3(y,best*sign,x):new T.Vector3(x,y,best*sign)
 }
}

function skinDetails(T,id,list,size){
 const wing=wings[id],ship=ships.has(id),sub=subs.has(id),frame=chassis[id];
 if(!wing&&!ship&&!sub&&frame===undefined)return;
 const eligible=[];
 for(const d of list){
   if(d.inside||d.glass||d.mark||d.node.isInstancedMesh||d.node.userData.gallery||d.m.transparent)continue;
   const {x,y,z}=d.box.getSize(new T.Vector3());
   if(d.g.attributes.position.count>40000||Math.min(x,y,z)<size*.0005)continue;
   if(wing){
     if(!wing.includes(d.n)||z<size*.12||y>z*.30||x<size*.065||d.g.attributes.position.count<30)continue
   }else if(ship){
     if(d.n!==(id==='s-10'?3:0)||x<size*.75||y<x*.035||z<x*.05)continue
   }else if(sub){
     if(x<size*.14||z<size*.038||y<z*.43||y>z*1.44||x<y*1.24)continue
   }else if(d.n!==frame||x<size*(id==='e-02'?.15:.22)||y>x*.59||z<x*.065)continue;
   eligible.push({d,x,y,z,area:wing?x*z:x*y})
 }
 eligible.sort((a,b)=>b.area-a.area);
 if(!eligible.length)return;
 const main=eligible[0];
 const split=wing&&Math.abs(main.d.box.min.z+main.d.box.max.z)>main.z*.78;
 const parts=(split||id==='e-02')?eligible.filter(o=>o.area>main.area*.88).slice(0,2):sub?eligible.slice(0,3):[main];
 for(const {d,x,y,z} of parts){
   const hit=section(T,d,!!wing),positions=[],normals=[],colors=[],indices=[];
   const paint=d.m.map?new T.Color(sub?0x3a444d:ship?0x7f8d9a:wing?0x88919a:0x686c5d):d.color;
   const groove=paint.clone().lerp(new T.Color(0x111a23),.77);
   const glint=paint.clone().lerp(new T.Color(sub?0x75808b:0xb5c0ca),.34);
   // A shallow asymmetric bevel gives each join a recessed edge, a narrow
   // land catching grazing light, and a clean return to the parent surface.
   function trace(sign,u,v,du,dv,n,width,accent=false){
     const normal=wing?new T.Vector3(0,1,0):new T.Vector3(0,0,sign);
     const samples=[];
     for(let i=0;i<=n;i++)samples.push(hit(u+du*i/n,v+dv*i/n,wing?1:sign));
     let last;
     const max=Math.max(width*9,Math.hypot(du*(wing?z:x),dv*(wing?x:y))*2.3/n);
     for(let i=0;i<=n;i++){
       const pt=samples[i],left=samples[i-1],right=samples[i+1];
       if(!pt){last=null;continue}
       const start=positions.length/3;
       const prev=left&&left.distanceTo(pt)<max,next=right&&right.distanceTo(pt)<max;
       if(!prev&&!next){last=null;continue}
       const tangent=(next?right:pt).clone().sub(prev?left:pt).normalize();
       const side=new T.Vector3().crossVectors(normal,tangent).normalize();
       const top=new T.Vector3().crossVectors(tangent,side).normalize();
       if(top.dot(normal)<.5){last=null;continue}
       for(const [a,b,k,tint] of [[-.5,.12,-.39,groove],[.14,.23,0,accent?glint:groove],[.25,.33,.12,glint],[.5,.12,.54,paint]]){
         positions.push(...pt.clone().addScaledVector(side,width*a).addScaledVector(normal,width*b).toArray());
         normals.push(...top.clone().addScaledVector(side,k).normalize().toArray());
         colors.push(tint.r,tint.g,tint.b)
       }
       if(prev&&last!=null)for(let j=0;j<3;j++)indices.push(last+j,start+j,last+j+1,last+j+1,start+j,start+j+1);
       last=start
     }
   }
   if(wing){
     const wide=x/z>.8;
     const w=Math.min(size*.0025,x*.009);
     const halves=split?[Math.sign(d.box.max.z+d.box.min.z)]:[-1,1];
     for(const s of halves){
       const at=t=>split?(s>0?t:1-t):.5+s*t*.5;
       const root=split?.075:wide?.34:.21;
       const line=(a,b,c,n,width,bright=false)=>trace(1,at(a),c,at(b)-at(a),0,n,width,bright);
       // Narrow leading-edge cap and a trailing seal fitted to the changing
       // chord. Transport wings have fewer chordwise breaks than swept ones.
       line(root,.964,.927,36,w*1.32,true);
       line(root,.955,.224,36,w);
       for(const a of wide?[.41,.63,.825]:[.46,.76]){
         trace(1,at(a),.23,0,.69,18,w*.74)
       }
       const hatch=wide?.524:.61,end=hatch+.068;
       for(const atV of [.53,.685])line(hatch,end,atV,5,w*.65);
       for(const u of [hatch,end])trace(1,at(u),.53,0,.155,6,w*.65)
     }
   }else if(ship||sub){
     for(const side of [-1,1]){
       const w=Math.min(x*.0032,y*.03);
       if(ship){
         trace(side,.027,.88,.941,0,94,w,true);
         trace(side,.054,.51,.881,0,82,w*.68)
       }else{
         trace(side,.05,.69,.90,0,59,w*.6);
         for(const a of [.32,.73])trace(side,a,.32,0,.46,22,w*.67)
       }
     }
   }else if(id==='a-21'){
     // Follow the upper casing between the sheet's existing end bands.
     for(const side of [-1,1])trace(side,.072,.69,.854,0,46,y*.018)
   }else{
     const w=Math.min(x*.004,y*.059);
     for(const side of [-1,1]){
       trace(side,.046,.79,.908,0,44,w,true);
       trace(side,.089,.23,.822,0,42,w*.74);
       for(const a of [.18,.48,.78])trace(side,a,.23,0,.56,9,w*.79)
     }
   }
   if(!indices.length)continue;
   const g=new T.BufferGeometry();
   for(const [key,values] of [['position',positions],['normal',normals],['color',colors]])g.setAttribute(key,new T.Float32BufferAttribute(values,3));
   g.setIndex(indices);
   list.push({n:-1,node:d.node,instance:d.instance,name:wing?'Wing joints':ship||sub?'Hull seams':'Casing trim',
     mt:new T.Matrix4(),g,m:{flatShading:true,vertexColors:true,metalness:.26,roughness:.49},
     color:new T.Color(0xffffff),box:new T.Box3().setFromBufferAttribute(g.attributes.position),part:d.part,inside:false})
 }
}

export function edgeDetails(T,id,list,size){
 if(flagships.has(id))return; // The five hand-drawn assemblies have their own trim.
 // Submarine shells often share a single large dark tile map. Some exceed
 // the display atlas's UV budget. Keep their authored base coat in reserve
 // so an omitted sheet never turns a black pressure hull silver.
 if(subs.has(id)){
   const swatches=new Map();
   for(const d of list){
     const tex=d.m.map,canvas=tex?.image;
     if(!tex?.isCanvasTexture||!canvas||d.inside||d.mark||d.glass||d.m.transparent||
        d.node.userData.gallery||d.m.vertexColors||d.color.getHex()!==0xffffff)continue;
     if(!swatches.has(canvas)){
       let tint;
       try{
         const sample=document.createElement('canvas');sample.width=sample.height=8;
         const ctx=sample.getContext('2d');ctx.imageSmoothingQuality='high';
         ctx.drawImage(canvas,0,0,8,8);
         const rgba=ctx.getImageData(0,0,8,8).data;
         let r=0,g=0,b=0,n=0;
         for(let i=0;i<rgba.length;i+=4)if(rgba[i+3]>242){r+=rgba[i];g+=rgba[i+1];b+=rgba[i+2];n++}
         if(n>52&&Math.max(r,g,b)<n*109){
           // Keep raised details legible against the unlit display floor.
           tint=new T.Color().setRGB(Math.max(25,r/n)/255,Math.max(30,g/n)/255,Math.max(36,b/n)/255,T.SRGBColorSpace)
         }
       }catch{/* An unreadable swatch keeps the existing palette. */}
       swatches.set(canvas,tint)
     }
     d.exteriorTint=swatches.get(canvas)
   }
 }
 skinDetails(T,id,list,size);
 const span=new T.Vector3(),candidate=[];
 for(const d of list){
   if(d.n===-1||d.inside||d.glass||d.mark||d.node.isInstancedMesh||d.node.userData.gallery||
      d.m.transparent||d.g.attributes.position.count>5400||!d.g.attributes.normal)continue;
   d.box.getSize(span);
   const length=span.length();
   if(length<size*.12||Math.min(span.x,span.y,span.z)<size*.003)continue;
   const turned=(['LatheGeometry','CylinderGeometry'].includes(d.g.type)||['a-21','r-09','s-07'].includes(id))&&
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
   const tone=d.exteriorTint||(d.m.map?grey:d.color),rim=tone.clone().lerp(nickel,d.exteriorTint?.043:.29),seal=tone.clone().lerp(shadow,.62);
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
       // Rounded shoulder, shadow reveal and a fine return on the existing turned profile.
       const count=56;
       const cross=[[-1,.06,-.15,tone],[-.84,.78,-.52,seal],[-.62,1,-.14,rim],[-.27,1,0,rim],[.49,.84,.12,tone],[.74,.35,.61,seal],[1,.07,.1,tone]];
       const stride=cross.length;
       if(budget<stride*count)break;
       const start=vertices.length/3;
       for(let i=0;i<count;i++){
         const a=Math.PI*2*i/count,y=Math.cos(a),z=Math.sin(a);
         for(const [offset,height,n,c] of cross){
           const dx=offset*w,rad=r+dx*slope+height*lift;
           vertex(new T.Vector3(x+dx,center.y+rad*y,center.z+rad*z),new T.Vector3(n-slope,y,z).normalize(),c)
         }
         const a0=start+i*stride,b0=start+(i+1)%count*stride;
         for(let k=0;k<stride-1;k++)indices.push(a0+k,b0+k,a0+k+1,a0+k+1,b0+k,b0+k+1)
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
       if(budget<12)break;
       const u=b.clone().sub(a).normalize(),smooth=n.clone().add(other.normal).normalize().multiplyScalar(sign);
       const width=Math.min(size*.00145,length*.004);
       for(const [face,tip] of [[n,c],[other.normal,other.third]]){
         const inward=face.clone().cross(u);
         const height=inward.dot(tip.clone().sub(a));
         if(Math.abs(height)<width*.7)continue;
         const step=inward.multiplyScalar(Math.sign(height)*width);
         const out=face.clone().multiplyScalar(sign),lift=out.clone().multiplyScalar(width*.13);
         const rise=smooth.clone().multiplyScalar(width*.34),start=vertices.length/3;
         // A convex edge rolls over a narrow shoulder. At a concave
         // junction the shared line is a shaded corner, not a chrome rim.
         const convex=smooth.dot(step)<0;
         const shoulder=smooth.clone().lerp(out,.58).normalize();
         for(const v of [a,b]){
           vertex(v.clone().add(rise),smooth,convex?rim:seal);
           vertex(v.clone().addScaledVector(lift,1.72).addScaledVector(step,.38),shoulder,convex?rim:tone);
           vertex(v.clone().add(lift).add(step),out,tone)
         }
         for(const i of [start,start+1]){
           if(height*sign>0)indices.push(i,i+3,i+1,i+1,i+3,i+4);
           else indices.push(i,i+1,i+3,i+1,i+4,i+3)
         }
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
