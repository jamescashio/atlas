import {finishes} from './finish.js?v=22';
import {smoothParts} from './curves.js?v=21';
import {presentation} from './exhibit-motion.js?v=21';
import {getModel} from './view.js?v=22';
import {project} from './project.js?v=20';
import {assembly,compact,displacement,family} from './collection.js?v=22';
import {refine} from './refine.js?v=20';
import {drawStudy,wipe} from './dynamics.js?v=20';
import {tracks,cinematicMotion} from './motion.js?v=21';
import {coat,sky,applyLayer} from './light.js?v=24';

const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),PI=Math.PI;
const deg=a=>a*PI/180;
// Preserve the underlying paint when a repeated texture cannot fit the
// standalone atlas. Sample the original UVs instead of painting the entire
// part the same stock grey. Do this once per source map during assembly.
function fallbackPaint(T,d,cache){
 const map=d.m.map,src=map?.image;
 if(!map?.isCanvasTexture||!src||!d.g.attributes.uv||d.glass||d.inside||d.mark||
    d.tiles||d.m.vertexColors||d.m.transparent||d.exteriorTint||d.m.alphaTest>0)return null;
 if(!cache.has(src)){
   try{
     const c=document.createElement('canvas');c.width=Math.min(src.width,192);c.height=Math.min(src.height,192);
     const pen=c.getContext('2d');pen.imageSmoothingQuality='high';pen.drawImage(src,0,0,c.width,c.height);
     cache.set(src,pen.getImageData(0,0,c.width,c.height))
   }catch{cache.set(src,null)}
 }
 const image=cache.get(src);if(!image)return null;
 const {width:w,height:h,data}=image,point=new T.Vector2();
 const tx=new T.Matrix3().setUvTransform(map.offset.x,map.offset.y,map.repeat.x,map.repeat.y,map.rotation,map.center.x,map.center.y);
 function unit(x,mode){
   const p=Math.floor(x);
   if(mode===T.MirroredRepeatWrapping)return p%2?1-(x-p):x-p;
   return mode===T.RepeatWrapping?x-p:clamp(x,0,1)
 }
 return (uv,i,out,albedo)=>{
   point.fromBufferAttribute(uv,i).applyMatrix3(tx);
   const u=unit(point.x,map.wrapS),v=unit(point.y,map.wrapT);
   const j=4*(Math.min(w-1,Math.floor(u*w))+w*Math.min(h-1,Math.floor((map.flipY?1-v:v)*h)));
   if(!(data[j+3]>=240))return false;
   for(let k=0;k<3;k++)out.push(albedo[k]*data[j+k]/255);
   return true
 }
}
export function prepare(T,id,list){
 smoothParts(T,list);
 const finishMaps=finishes(T,list),swatches=new Map();
 const pos=[],pigment=[],props=[],shift=[],tag=[],normal=[],index=[],inner=[],bins=new Map();
 const coord=new T.Vector3(),norm=new T.Vector3(),nm=new T.Matrix3(),tint=new T.Color();
 for(const node of list){
   node.start=pos.length/3;
   const {g,m,mt,part,color,glass,tiles,mark}=node;
   const a=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,tile=g.attributes.aT;
   let paint=null;
   if(mark&&!finishMaps?.paints.has(node)){const t=m.map.image;try{paint=t.getContext('2d').getImageData(0,0,t.width,t.height)}catch{}}
   const swatch=!finishMaps?.paints.has(node)&&fallbackPaint(T,node,swatches);
   const wind=mt.determinant()<0? -1:1,base=pos.length/3,delta=displacement(id,part);
   nm.getNormalMatrix(mt);
   const box=bins.get(part)||new T.Box3();bins.set(part,box);
   const surface=color.clone().convertLinearToSRGB();
   const albedo=surface.toArray(),colors=m.vertexColors&&g.attributes.color;
   const shine=Math.max(.04,Math.min(.96,(m.metalness||0)*.7+.33*(1-(m.roughness??.62))));
   for(let i=0;i<a.count;i++){
     coord.fromBufferAttribute(a,i).applyMatrix4(mt);box.expandByPoint(coord);
     pos.push(coord.x,coord.y,coord.z);
     if(n)norm.fromBufferAttribute(n,i).applyNormalMatrix(nm);else norm.set(0,1,0);
     normal.push(norm.x,norm.y,norm.z);
     const dark=tiles&&tile.getX(i)>.45;
     if(paint&&uv){
       const off=4*(clamp(Math.floor(uv.getX(i)*paint.width),0,paint.width-1)+paint.width*clamp(Math.floor((1-uv.getY(i))*paint.height),0,paint.height-1));
       if(paint.data[off+3]<127)pigment.push(.41,.46,.51);
       else pigment.push(paint.data[off]/255,paint.data[off+1]/255,paint.data[off+2]/255);
     }else if(dark)pigment.push(.16,.18,.2);
     else if(tiles)pigment.push(.86,.87,.88);
     else if(colors){
       tint.fromBufferAttribute(colors,i).multiply(color).convertLinearToSRGB();
       pigment.push(tint.r,tint.g,tint.b);
     }else if(swatch&&swatch(uv,i,pigment,albedo)){
       // The sampled pigment is already in the sheet's display space.
     }else if((m.map||id==='p-17')&&Math.min(...albedo)>.96&&id!=='x-04')pigment.push(.49,.55,.60);
     else pigment.push(...albedo);
     props.push(glass?1:0,shine,tiles?1:0);shift.push(...delta);tag.push(part);
     inner.push(node.inside?1:0)
   }
   const ix=g.index?.array;
   // The well is an inside-out box in the original model. The museum
   // shader is double-sided, so its top would otherwise seal the fan.
   const inlet=id==='a-10'&&m.side===T.BackSide&&g.type==='BoxGeometry'&&node.part===4;
   for(let i=0;i<(ix?ix.length:a.count)-2;i+=3){
     const x=ix?ix[i]:i,y=ix?ix[i+1]:i+1,z=ix?ix[i+2]:i+2;
     if(inlet&&n?.getY(x)>.9)continue;
     if(paint&&uv){
       const u=(uv.getX(x)+uv.getX(y)+uv.getX(z))/3-.5,v=(uv.getY(x)+uv.getY(y)+uv.getY(z))/3-.5;
       if(u*u+v*v>.226)continue;
     }
     index.push(base+x,base+(wind>0?y:z),base+(wind>0?z:y));
   }
 }
 const geo=new T.BufferGeometry();
 // Preserve deck markings from each ship's own canvas. Flight decks are
 // often a single broad triangle fan, so vertex color loses all the paint.
 if(['s-05','s-06','p-18','c-02','c-06'].includes(id)){
   const deck=list.filter(d=>d.g.attributes.uv&&d.m.map?.isCanvasTexture&&d.m.color?.getHex()===0xffffff&&d.m.map.image.width>=1024&&d.m.map.image.width>=3*d.m.map.image.height).sort((a,b)=>b.m.map.image.width-a.m.map.image.width)[0];
   if(deck){
     const tex=new T.CanvasTexture(deck.m.map.image),uv=new Float32Array(2*tag.length);
     const {flipY,offset,repeat,rotation,center}=deck.m.map;
     const matrix=new T.Matrix3().setUvTransform(offset.x,offset.y,repeat.x,repeat.y,rotation,center.x,center.y),v=new T.Vector2();
     tex.flipY=flipY;tex.anisotropy=4;
     for(const d of list)if(d.m.map===deck.m.map&&d.g.attributes.uv){
       const a=d.g.attributes.uv;
       for(let i=0;i<a.count;i++){
         const k=i+d.start;
         v.fromBufferAttribute(a,i).applyMatrix3(matrix).toArray(uv,k*2);props[k*3+2]=2
       }
     }
     geo.userData.deck=tex;
     geo.addEventListener('dispose',()=>tex.dispose());
     geo.setAttribute('uv',new T.BufferAttribute(uv,2))
   }
 }
 finishMaps?.bind(geo,props);
 for(const [k,v] of Object.entries({position:pos,normal,pigment,shift,props,groupID:tag}))geo.setAttribute(k,new T.Float32BufferAttribute(v,k==='groupID'?1:3));
 geo.setAttribute('movingID',new T.BufferAttribute(new Uint8Array(inner.length),1));
 geo.setAttribute('interior',new T.Uint8BufferAttribute(inner,1));
 geo.setIndex(index);
 return {geo,bins};
}
function quick(T,chunks){
 const g=new T.BufferGeometry(),bins=new Map(),p=chunks[0].pos,attr=new T.BufferAttribute(p,3),n=p.length/3;
 const props=new Float32Array(p.length),shift=new Float32Array(p.length),pigment=Float32Array.from(chunks[0].color,v=>v**(1/2.2)),tag=new Float32Array(n);
 const triangles=[],v=new T.Vector3();
 for(const {indices,part} of chunks){
   const box=new T.Box3(),d=displacement('',part);bins.set(part,box);
   for(const i of indices){tag[i]=part;props[i*3+1]=.23;shift.set(d,i*3);box.expandByPoint(v.fromBufferAttribute(attr,i));triangles.push(i)}
 }
 g.setAttribute('position',attr);g.setAttribute('pigment',new T.BufferAttribute(pigment,3));
 g.setAttribute('props',new T.BufferAttribute(props,3));g.setAttribute('shift',new T.BufferAttribute(shift,3));
 g.setAttribute('movingID',new T.BufferAttribute(new Uint8Array(n),1));
 g.setAttribute('interior',new T.BufferAttribute(new Uint8Array(n),1));
 g.setAttribute('groupID',new T.BufferAttribute(tag,1));g.setIndex(triangles);g.computeVertexNormals();return {geo:g,bins};
}
function compactBounds(chunk){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const i of chunk.indices)for(let a=0;a<3;a++){
   const n=chunk.pos[i*3+a];lo[a]=Math.min(lo[a],n);hi[a]=Math.max(hi[a],n)
 }
 return {center:lo.map((x,a)=>(x+hi[a])/2),width:Math.max(...lo.map((x,a)=>hi[a]-x))};
}
// Tie the label to a surface vertex once, then reuse that vertex as its
// assembly moves. Mirrored wing panels need an off-center target.
function surfacePins(id,bounds,extent,bundle,model,chunks){
 const target={};
 for(const [i,b] of Object.entries(bounds)){
   const point=[...b.center];
   if(+i===2&&['a-01','a-10','p-17','x-04'].includes(id)&&bundle?.animate)point[2]+=.31*extent[2];
   target[i]={point,best:Infinity,index:-1}
 }
 const coords=bundle?.geo.attributes.position.array||model.pos;
 function visit(i,part){
   const q=target[part];if(!q)return;
   const dx=coords[i]-q.point[0],dy=coords[i+1]-q.point[1],dz=coords[i+2]-q.point[2];
   const dist=dx*dx+dy*dy+dz*dz;
   if(dist<q.best){q.best=dist;q.index=i}
 }
 if(bundle){
   const tags=bundle.geo.attributes.groupID.array;
   for(let i=0;i<tags.length;i++)visit(3*i,tags[i])
 }else for(const c of chunks)for(const i of c.indices)visit(3*i,c.part);
 return part=>{
   const i=target[part].index;
   return extent.map((n,k)=>(i<0?bounds[part].center[k]:coords[i+k])/n)
 }
}
// The software renderer keeps only its color image. Project the small plate
// again on a tap and compare depths at that single point, using the same
// triangles as project() so empty space between parts remains selectable.
function plateHit(model,chunks,frame,x,y){
 if(!frame)return -1;
 const {sa,ca,se,ce,f,shift,size,solo,part,spread,peel,cut}=frame;
 const p=model.pos,v=new Float32Array(p.length);
 for(let i=0;i<p.length;i+=3){
   const z=sa*p[i]+ca*p[i+2];
   v[i]=ca*p[i]-sa*p[i+2];v[i+1]=se*z-ce*p[i+1];v[i+2]=ce*z+se*p[i+1]
 }
 let hit=-1,best=-Infinity;
 for(const c of chunks){
   if(solo&&part!==c.part)continue;
   const [u,w,z]=displacement('',c.part).map((n,i)=>n*size*spread-shift[i]);
   const bx=(x-frame.x)/f-ca*u+sa*z,by=(y-frame.y)/f+ce*w-se*(sa*u+ca*z);
   const dz=ce*(sa*u+ca*z)+se*w;
   const axis=frame.sliceAxis,limit=(.5-.94*cut)*model.extent[axis],skin=(.5-.87*peel)*model.extent[0];
   const ix=c.indices;
   for(let i=0;i<ix.length;i+=3){
     const a=ix[i]*3,b=ix[i+1]*3,d=ix[i+2]*3;
     const X=v[a],Y=v[a+1],U=v[b]-X,V=v[b+1]-Y,R=v[d]-X,S=v[d+1]-Y,det=U*S-R*V;
     if(Math.abs(det)<1e-14)continue;
     const B=((bx-X)*S-(by-Y)*R)/det,D=((by-Y)*U-(bx-X)*V)/det,A=1-B-D;
     if(A<0||B<0||D<0)continue;
     if(cut&&(frame.sliceReverse?-1:1)*(p[a+axis]*A+p[b+axis]*B+p[d+axis]*D)>limit+1e-6)continue;
     if(peel&&c.part!==part&&p[a]*A+p[b]*B+p[d]*D>skin+1e-6)continue;
     const depth=v[a+2]*A+v[b+2]*B+v[d+2]*D+dz;
     if(depth>best){hit=c.part;best=depth}
   }
 }
 return hit
}
function footprint(data,width=420){
 const c=document.createElement('canvas');c.width=c.height=width;
 project(c,data,width/2,width/2,width,width,width*.969/Math.max(...data.extent),0,PI/2,{tint:0x060b14});return c;
}
// A fixed copy of the spread wing casts a second, disconnected silhouette
// as the wing folds. Update the contact mask only on large posture changes.
function cast(bundle,motion,time,extent,original){
 if(!motion||!motion.labels.length&&!motion.turn)return original;
 const key=Math.round(time*18);
 if(key!==bundle.shadowFrame){
   const {attributes,index}=bundle.geo;
   bundle.shadow=footprint({pos:attributes.position.array,indices:index.array,extent},184);
   bundle.shadowFrame=key
 }
 return bundle.shadow
}
// A guide can tint an area of the compact exhibit. Work on a private copy of
// its colors so neither the detailed scene nor the comparison plate changes.
function accent(data,region){
 if(!region)return data;
 const [x,y,z,dx,dy,dz]=region,s=Math.max(...data.extent),p=data.pos,color=data.color.slice();
 for(let i=0;i<p.length;i+=3){
   const r=Math.hypot((p[i]/s-x)/dx,(p[i+1]/s-y)/dy,(Math.abs(p[i+2]/s)-z)/dz);
   const t=.79*clamp((1-r)*2.8,0,1);
   for(let j=0;j<3;j++)color[i+j]=color[i+j]*(1-.84*t)+t*[.99,.47,.095][j]
 }
 return {...data,color}
}
// Locate contact patches from the posed, metre-scale mesh. A single
// 128-pixel mask avoids casting a second full-airframe shadow at the tyres.
function grounded(g,stage,bundle,store){
 const {pitch,x,y,az,f,extent,size,groundOffset}=stage;
 if(!bundle||stage.light||stage.spread||stage.xray||stage.peel||stage.eye||stage.inspect||
    pitch<.03||stage.guide?.cut||stage.guide?.intro||groundOffset>.01*size)return;
 const p=bundle.geo.attributes.position,frame=stage.guide?.time;
 if(store.source!==p||store.version!==p.version||store.frame!==frame){
   store.source=p;store.version=p.version;store.frame=frame;
   if(!store.canvas){
     store.canvas=document.createElement('canvas');store.canvas.width=store.canvas.height=128;
     store.grid=new Uint8Array(128*128)
   }
   const ctx=store.canvas.getContext('2d'),cells=store.grid;
   ctx.clearRect(0,0,128,128);cells.fill(0);
   const a=p.array,s=120/size,base=extent[1]*.5,margin=Math.min(size*.009,extent[1]*.075);
   for(let i=0;i<a.length;i+=3){
     const rise=base+a[i+1];
     if(rise>margin||rise<-margin)continue;
     const u=Math.round(64+s*a[i]),v=Math.round(64+s*a[i+2]);
     if(u>=0&&u<128&&v>=0&&v<128)cells[u+128*v]=1
   }
   ctx.fillStyle='#00040c';ctx.filter='blur(1px)';
   for(let i=0;i<cells.length;i++)if(cells[i]){
     ctx.fillRect(i%128-1,Math.floor(i/128)-1,2.5,2.5)
   }
 }
 const d=size*f*128/120;
 g.save();g.translate(x,y+Math.cos(pitch)*f*extent[1]/2);
 g.scale(1,Math.max(.05,Math.sin(pitch)));g.rotate(az);
 g.globalAlpha=.78*(1-Math.max(0,groundOffset)/(.01*size));
 g.drawImage(store.canvas,-d/2,-d/2,d,d);g.restore()
}
export async function lens(ctx,item,canvas,options,changed){
 const contacts={};
 const {id}=ctx,raw=await getModel(id),model=accent(raw,options.region),chunks=compact(model),shadow=footprint(model);
 const guide=options.guide||options.preview, zone=guide?.zone;
 const ambient=options.preview||(guide?null:{studio:true,layer:'surface',weather:'auto'});
 const studyType=presentation(id);
 let featureVertices=[];
 const folding=studyType==='Surface study'||studyType==='Exploded view'||['a-07','a-09','a-12','a-14','a-15','l-04','l-06','p-32'].includes(id);
 function attach(p,s){
   const [a,b,c]=guide.desired||zone;
   guide.desired??=zone.slice();
   const pair=['fins','tip','wing','rotor','jet','wheel'].includes(guide.kind);
   featureVertices=[];
   guide.anchors=(pair?[-1,1]:[1]).map(side=>{
     let best=Infinity,hit=[a,b,c*side],index=-1;
     for(let i=0;i<p.length;i+=3){
       const x=p[i]/s[0],y=p[i+1]/s[1],z=p[i+2]/s[2];
       const d=(x-a)**2+(y-b)**2*.38+(z-side*c)**2;
       if(d<best){best=d;hit=[x,y,z];index=i}
     }
     featureVertices.push(index);
     return hit
   });
   const near=guide.anchors.at(-1);
   zone[0]=near[0];zone[1]=near[1];zone[2]=Math.abs(near[2])
 }
 if(guide)attach(model.pos,model.extent);
 const guided=zone?accent(model,zone.slice(0,6).map((n,i)=>n*model.extent[i%3]/Math.max(...model.extent))):model;
 const pen=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
 let budget=1,streak=0,late=0,priorFrame=0,frameCost=0;
 const defaultLight=ctx.read?.('x-daylight','studio')||'studio',defaultExposure=+ctx.read?.('x-exposure',1)||1;
 let bg,skyId,bundle,quickMesh,detail,mesh,scene,camera,T,gl,shader,frame,disposed=false,resizing,angleAt,spinFrame,lastInput=0,tween,slow=0;
 let macro,macroKey,reflected,gloss;
 let requestedMode='model',pickFrame,anchor;
 const pose={az:.57,alt:.35,zoom:1,part:-1,inspect:false,solo:false,peel:0,eye:false,blue:0,spread:0,xray:false,spin:false,panX:0,panY:0};
 const mobile=matchMedia('(pointer:coarse),(max-width:720px)').matches||navigator.deviceMemory<4;
 // Sample real interaction frames only. Warm-start the next view with a
 // median, never a persistent override of the visitor's graphics choice.
 const autoKey='atlas.auto11.'+(mobile?'touch':'large');
 let probe=[],measured=0;
 if(options.quality==='auto')try{
   const saved=+sessionStorage.getItem(autoKey);
   if(saved>=.68&&saved<=1)budget=saved
 }catch{}
 const styles={'a-01':1,'a-02':2,'a-10':3,'p-17':4,'x-04':5,
   'a-13':6,'x-01':6,'x-03':7,'l-03':9,'l-05':9,'l-10':9,'p-02':9,'l-11':9};
 const finish=styles[id]||({ac:6,dr:6,sh:7,su:8,la:9,el:10,so:10,ms:11,de:11})[item.group]||0;
 const simpleName=['a-01','a-02','a-10','p-17','x-04'].includes(id)?'':id;
 const livePose=pose;
 let size=Math.max(...model.extent),extent=model.extent,activeNames=family(simpleName,item),pending=false;
 let partBounds=Object.fromEntries(chunks.map(c=>[c.part,c.bounds=compactBounds(c)]));
 const chooseMesh=()=>{
   if(!gl)return;
   const full=detail&&options.quality!=='light';
   bundle=full?detail:quickMesh;
   mesh.geometry=bundle.geo;
   partBounds=bundle.bounds??=Object.fromEntries([...bundle.bins].map(([part,box])=>[part,{
     center:box.getCenter(new T.Vector3()).toArray(),width:Math.max(...box.getSize(new T.Vector3()).toArray())
   }]));
   extent=full?detail.extent:model.extent;size=Math.max(...extent);
   if(guide)anchor=bundle.pins??=surfacePins(id,partBounds,extent,bundle,model,chunks);
   activeNames=family(full?id:simpleName,item);
   if(guide)attach(bundle.geo.attributes.position.array,extent);
   if(!bundle.bins.has(pose.part))pose.part=-1;
 };
 function parts(){
   const keys=bundle?[...bundle.bins.keys()]:chunks.map(x=>x.part);
   return keys.sort((a,b)=>a-b).map(i=>[i,activeNames[i]||'Section '+i]);
 }
 function status(){
   changed({animated:!!bundle?.animate,presentation:bundle===detail&&detail?.animate?presentation(id):'',requestedMode,parts:parts(),partBounds,full:!!detail&&bundle===detail,web:!!gl,pending,tri:bundle?bundle.geo.index.count/3:model.indices.length/3,pose,extent});
 }
 function paper(g,w,h,f,x,y){
   const u=Math.max(1,Math.min(h/580,w/900)),step=26*u;
   g.fillStyle='#082034';g.fillRect(0,0,w,h);g.lineWidth=1;
   g.beginPath();for(let i=x%step;i<w;i+=step){g.moveTo(i,0);g.lineTo(i,h)}
   for(let i=y%step;i<h;i+=step){g.moveTo(0,i);g.lineTo(w,i)}
   g.strokeStyle='#3a6d8c55';g.stroke();
   project(g.canvas,model,x,y,w,h,f,0,PI/2,{blue:true});
   const a=f*model.extent[0]/2,b=f*model.extent[2]/2;
   g.strokeStyle='#8bd9f5';g.lineWidth=1.25*u;
   g.beginPath();g.moveTo(x-a,y+b+6*u);g.lineTo(x-a,y+b+23*u);g.lineTo(x+a,y+b+23*u);g.lineTo(x+a,y+b+6*u);g.stroke();
   const format=z=>ctx.read('metric',false)?Number(z.toFixed(2))+' m':Number((z/.3048).toFixed(2))+' ft';
   g.font='600 '+(14*u)+'px monospace';g.fillStyle='#c5ebff';g.textAlign='center';
   g.fillText(format(model.extent[0])+'   ×   '+format(model.extent[2])+'    /    MODEL',x,y+b+43*u);
 }
 function paint(g,w,h,snapshot=false,guide=options.guide||(options.preview?.enabled?options.preview:null),pose=livePose){
   // Keep the original time and configuration but reproject it when the
   // visitor changes the viewing angle. One cached frame, no second context.
   if(!snapshot&&guide?.reference&&guide.matchAngle&&guide.baseline){
     const base=guide.baseline;
     const key=[w,h,pose.az,pose.alt,pose.zoom,pose.panX,pose.panY,options.quality,bundle===detail,!!gl].join('/');
     if(key!==base.key){
       const c=guide.reference;
       if(c.width!==w||c.height!==h){c.width=w;c.height=h}
       const cameraPose={...base.pose};
       for(const name of ['az','alt','zoom','panX','panY'])cameraPose[name]=pose[name];
       paint(c.getContext('2d'),w,h,'clean',base.config,cameraPose);
       base.key=key
     }
   }
   const {kind,quality}=options;
   const {az,alt,zoom,spread,xray,part,inspect,blue,eye}=pose;
   const solo=part>=0&&pose.solo,peel=solo?0:clamp(guide?.peel??pose.peel,0,1);
   if(skyId!==kind){bg=sky(kind);skyId=kind}
   let s=extent,ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(alt),se=Math.sin(alt);
   // The same pixels per metre drive the camera, shadow and drawing.
   const at=guide?.time??options.frame??0;
   const clock=guide?.intro&&id==='a-02'?Math.max(0,(at-.27)/.73):at;
   const exterior=guide||ambient;
   if(exterior)exterior.suppressExterior=!!(xray||solo||part>=0||inspect||guide?.cut||peel||eye||blue||spread||options.lock||
     options.measure||options.interior||guide?.drive||guide?.movingLabel||bundle!==detail||!detail);
   if(bundle?.animate&&!bundle.cinematic){
     bundle.animate=cinematicMotion(T,id,bundle,guide||ambient,mesh);bundle.cinematic=true
   }
   if(mesh){mesh.position.set(0,0,0);mesh.rotation.set(0,0,0)}
   const motion=bundle?.animate?.(clock,guide?.drive);
   if(!options.guide&&options.onRegions&&options.knownRig!==bundle&&bundle){
     options.knownRig=bundle;
     // A rigid exhibit has no joint to track. Follow the authored section
     // centres in model space as the entire body turns or separates.
     const sections=motion&&!motion.regions?.length?parts().map(([part,label])=>({part,label})):null;
     options.sections=sections;
     options.onRegions(sections||motion?.regions||[],motion?.interval)
   }
   mesh?.updateMatrixWorld(true);
   const daylight=(!options.preview&&guide?.daylight)||options.daylight||defaultLight,exposure=guide?.exposure||options.exposure||defaultExposure;
   const sliceAxis=guide?.sliceAxis||0,sliceReverse=!!guide?.sliceReverse;
   if(guide){guide.interval=motion?.interval;guide.clock=clock}
   const [length,height,span]=motion?.framing||s;
   const smooth=guide?.intro&&!inspect,abs=n=>smooth?Math.hypot(n,.037):Math.abs(n);
   const viewW=abs(ca)*length+abs(sa)*span,depth=abs(sa)*length+abs(ca)*span;
   let f=Math.min(.868*w/viewW,.784*h/(abs(se)*depth+ce*height))*zoom/(1+spread*.53);
   const drawScale=Math.min(.81*w/model.extent[0],.66*h/model.extent[2]);
   f=f*(1-blue)+drawScale*blue;
   let x=w*(.5+pose.panX),y=h*(.5+pose.panY);
   if(options.preview&&kind==='hangar'&&!inspect&&!blue){y-=h*.065;f*=1.08}
   // Folded wing tips can stand higher than the entire stowed envelope.
   // Frame the posed MQ-25 vertices, including the oblique hinge arc, while
   // keeping the user's zoom and pan relative to this fitted camera.
   if(id==='a-07'&&motion&&!guide&&!inspect&&!spread&&!blue&&!eye&&!options.lock){
     const p=bundle.geo.attributes.position.array;
     let lo=Infinity,hi=-Infinity;
     for(let i=0;i<p.length;i+=3){
       const row=se*(sa*p[i]+ca*p[i+2])-ce*p[i+1];
       if(row<lo)lo=row;if(row>hi)hi=row
     }
     const fit=Math.min(f/zoom,.63*h/Math.max(.001,hi-lo));
     f=fit*zoom;
     y+=clamp(0,-.315*h-lo*fit,.315*h-hi*fit)
   }
   if(guide&&!guide.closeUp){
     const padX=Math.min(.46*w,viewW*f*.5),padY=Math.min(.43*h,(abs(se)*depth+ce*height)*f*.5);
     x=clamp(x,.035*w+padX,.965*w-padX);y=clamp(y,.055*h+padY,.955*h-padY)
   }
   const movingPick=part>=0&&guide?.movingLabel&&motion?motion.labels.indexOf(guide.movingLabel)+1:0;
   if(movingPick)motion.select(guide.movingLabel);
   const meas=inspect&&((movingPick&&motion.measure(guide.movingLabel))||bundle?.bins.get(part));
   let center=meas?meas.getCenter(new T.Vector3()):null;
   if(center&&motion?.turn)center.applyMatrix4(motion.turn);
   if(meas){
     const radius=Math.max(...meas.getSize(new T.Vector3()).toArray());
     f=Math.min(f*(movingPick?80:5),.78*Math.min(w,h)/Math.max(.001,radius))*Math.min(zoom,1.4);
     center.addScaledVector(new T.Vector3(...displacement(bundle===detail?id:'',part)),size*spread);
   }
   if(guide?.follow&&!meas&&motion?.regions?.length){
     const region=motion.regions.find(p=>p.label===(guide.drive?.label||guide.movingLabel||guide.trailLabel));
     if(region){
       const offset=displacement(bundle===detail?id:'',region.part);
       center=new T.Vector3(...region.point.map((n,i)=>n*s[i]+offset[i]*size*spread));
       x=w/2;y=h/2;f*=1.48
     }
   }
   const tracking=!guide&&!meas&&options.lock&&(options.sections||motion?.regions)?.find(r=>r.label===options.lock);
   if(tracking){
     const d=displacement(id,tracking.part);
     if(tracking.point)center=new T.Vector3(...tracking.point.map((n,i)=>n*s[i]+d[i]*size*spread));
     else{
       center=new T.Vector3(...partBounds[tracking.part].center);
       if(motion.turn)center.applyMatrix4(motion.turn);
       center.addScaledVector(new T.Vector3(...d),size*spread)
     }
     x=w/2;y=h/2;f*=1.65
   }
   if(center)center.applyMatrix4(mesh.matrixWorld);
   const selected=!gl&&inspect&&chunks.find(c=>c.part===part);
   let shift=[0,0,0];
   if(selected){
     const box=selected.bounds??=compactBounds(selected),delta=displacement('',part);
     shift=box.center.map((n,a)=>n+delta[a]*size*spread);
     f=Math.min(f*5,.78*Math.min(w,h)/Math.max(.001,box.width))*Math.min(zoom,1.4)
   }
   let pitch=alt;
   const distance=h/(f*2*Math.tan(deg(17)))+depth*.26;
   const eyeHeight=1.65-s[1]*(finish===7&&kind==='sea'?.34:.5);
   if(eye)pitch=Math.atan2(eyeHeight,Math.max(distance,.05));
   const groundOffset=motion?.height||0;
   if(guide){
     guide.articulated=motion?.labels||[];
     guide.moving=motion?.moving;
     if(studyType&&motion&&featureVertices.length){
       // Keep the feature brackets on the same exterior vertices as the
       // model turns or the parts separate. Never integrate screen offsets.
       const p=bundle.geo.attributes.position.array;
       featureVertices.forEach((i,n)=>{
         if(i<0)return;
         for(let j=0;j<3;j++)guide.anchors[n][j]=p[i+j]/s[j]
       });
       const target=guide.anchors.at(-1);
       zone[0]=target[0];zone[1]=target[1];zone[2]=Math.abs(target[2])
     }else if(motion?.anchors){
       guide.anchors=motion.anchors;
       const [x,y,z]=guide.anchors[0];zone[0]=x;zone[1]=y;zone[2]=Math.abs(z)
     }
   }
   const floor=folding&&['ground','runway','hangar'].includes(kind)?cast(bundle,motion,guide?.time??options.frame??0,s,shadow):shadow;
   const ultra=quality==='ultra',fine=quality==='fine'||ultra||quality==='auto'&&inspect&&slow<2;
   // The inline camera shares its effects object with manual orbit.
   // A surface study owns its vertex anchors even when its motion track
   // has no named joints. Retain them through every seek and mode switch.
   if(ambient){
     Object.assign(ambient,{time:clock,articulated:motion?.labels||[],moving:motion?.moving,daylight});
     if(!options.preview||motion?.anchors)ambient.anchors=motion?.anchors
   }
   const stage={ambient,finish,daylight,exposure,w,h,f,x,y,az,pitch,eye,distance,inspect:inspect||solo||!!tracking,xray,spread,shadow:floor,size,extent:s,id,guide,model,groundOffset,still:snapshot||reduce.matches,light:!fine&&(mobile||slow>1||quality==='light'),ultra,peel};
   // High and Ultra use the posed underside, viewed from below the floor.
   // Auto uses the compact underside when moving and on constrained devices.
   stage.planar=!!(gl&&kind==='hangar'&&!guide?.intro&&!guide?.cut&&!stage.inspect&&!spread&&!eye&&!xray&&!peel&&part<0&&
     pitch>.02&&pitch<.83&&groundOffset<size*.03&&
     (fine||quality==='auto'&&!pose.spin&&w*h<2400000));
   if(blue<1){
     bg.draw(g,stage);
     if(gl&&(kind==='runway'||kind==='hangar'))grounded(g,stage,bundle,contacts)
   }
   if(gl&&blue<1){
     if(gl.domElement.width!==w||gl.domElement.height!==h)gl.setSize(w,h,false);
     let dist=eye?distance:Math.max(2.4*size,2*h/f);
     const focus=center||new T.Vector3();
     const dir=new T.Vector3(sa*Math.cos(pitch),Math.sin(pitch),ca*Math.cos(pitch));
     // Eye height stays fixed across subjects, including full-scale ships.
     if(eye){
       camera=new T.PerspectiveCamera(34,w/h,Math.max(.001,size*.0003),dist+3*size);
       camera.position.set(sa*distance,eyeHeight,ca*distance);
     }else if(options.preview&&kind==='hangar'&&!blue){
       dist=h/(2*f*Math.tan(16*Math.PI/180));
       camera=new T.PerspectiveCamera(32,w/h,Math.max(.001,dist*.01),dist+size*3);
       camera.position.copy(focus).addScaledVector(dir,dist);
       camera.setViewOffset(w,h,w/2-x,h/2-y,w,h)
     }else{
       camera=new T.OrthographicCamera(-x/f,(w-x)/f,y/f,(y-h)/f,.001,dist+size*2);
       camera.position.copy(focus).addScaledVector(dir,dist);
     }
     camera.up.set(-sa*Math.sin(pitch),Math.cos(pitch),-ca*Math.sin(pitch));camera.lookAt(focus);camera.updateProjectionMatrix();
     const renderOptions={light:stage.light,daylight,exposure,sliceAxis,sliceReverse,id,kind,table:!!motion?.turn,xray,solo,peel,ultra,fine,movingPick,occlude:fine||quality==='auto'&&!mobile&&!slow,part,spread,size,style:bundle===detail||finish>=6||kind==='hangar'&&finish<=3?finish:0,inspect,guide,extent:s};
     if(inspect&&fine&&bundle===detail&&!guide?.trails){
       const key=part+':'+movingPick+':'+bundle.geo.uuid;
       if(key!==macroKey){
         macro?.geometry.dispose();macroKey=key;macro=refine(T,bundle.geo,part,movingPick)
       }else if(motion)macro?.update();
       if(macro)mesh.geometry=macro.geometry
     }else if(macroKey){
       macro?.geometry.dispose();macro=macroKey=null
     }
     if(stage.planar){
       if(!reflected||reflected.type!==camera.type)reflected=camera.clone();
       reflected.copy(camera);
       const ground=-s[1]*.5-groundOffset;
       reflected.position.y=2*ground-camera.position.y;
       reflected.up.set(sa*Math.sin(pitch),Math.cos(pitch),ca*Math.sin(pitch));
       reflected.lookAt(focus.x,2*ground-focus.y,focus.z);
       // Downsample the reflected underside for a soft, polished floor.
       // A separate small buffer avoids a full-canvas blur on every frame.
       const scale=Math.min(.72,1024/w),rw=Math.ceil(w*scale),rh=Math.ceil(h*scale);
       gloss??=document.createElement('canvas');
       if(gloss.width!==rw||gloss.height!==rh){gloss.width=rw;gloss.height=rh}
       const ink=gloss.getContext('2d');
       gl.setViewport(0,h-rh,rw,rh);
       try{
         shader.render(scene,reflected,{...renderOptions,fine:false,ultra:false,occlude:false,reflection:{width:rw,height:rh}});
         ink.clearRect(0,0,rw,rh);ink.filter='blur(1.25px)';
         ink.drawImage(gl.domElement,0,0,rw,rh,0,0,rw,rh)
       }finally{gl.setViewport(0,0,w,h)}
       // The mirrored camera looks up from below the contact plane. Undo
       // its vertical inversion about the optical centre, even when panned.
       g.save();
       g.globalAlpha=(.84-.34*Math.sin(pitch))*(1-groundOffset/(size*.03));
       g.translate(0,2*y);g.scale(1,-1);g.drawImage(gloss,0,0,w,h);g.restore();
       bg.compass(g,stage)
     }
     try{shader.render(scene,camera,renderOptions)}
     finally{mesh.geometry=bundle.geo}
     g.drawImage(gl.domElement,0,0);
     // Repose the real assembly in the same camera. Always restore the exact
     // mesh, normal buffers and projected anchors before hit-testing.
     if(guide?.trails&&motion&&bundle.animate&&!snapshot&&!guide.running){
       const label=guide.drive?.label||guide.movingLabel||guide.trailLabel;
       const pick=label&&motion.select?motion.labels.indexOf(label)+1:0;
       if(pick)motion.select(label);
       const [a,b]=pick?motion.interval(label):[0,1];
       const value=guide.drive?.value??clock;
       g.save();
       try{
         for(const u of [.06,.48,.91]){
           const sample=a+u*(b-a);if(Math.abs(sample-value)<.04*(b-a))continue;
           if(pick)bundle.animate(clock,{label,value:sample});else bundle.animate(sample);
           shader.render(scene,camera,{...renderOptions,fine:false,occlude:false,solo:!!pick,movingPick:pick,part:pick?part:-1,peel:0});
           g.globalAlpha=pick?.32:.165;g.drawImage(gl.domElement,0,0)
         }
       }finally{g.restore();bundle.animate(clock,guide.drive);if(movingPick)motion.select(guide.movingLabel)}
     }
   }else if(blue<1){
     const ratio=1-.94*(guide?.cut||0);
     const section={ratio,axis:sliceAxis,reverse:sliceReverse,daylight,exposure};
     if(!snapshot)pickFrame={sliceAxis,sliceReverse,x,y,sa,ca,se:Math.sin(pitch),ce:Math.cos(pitch),f,shift,size,solo,part,spread,peel:xray?0:peel,cut:guide?.cut||0};
     if(!xray&&!spread&&part<0&&!peel)project(g.canvas,guide?.layer==='clean'?model:applyLayer(model,guide)||guided,x,y,w,h,f,az,pitch,section);
     else for(const chunk of chunks){
       if(solo&&part!==chunk.part)continue;
       const [u,v,z]=displacement('',chunk.part).map((n,a)=>n*size*spread-shift[a]);
       const offset={...section,cx:sa*z-ca*u,cy:ce*v-se*(sa*u+ca*z)};
       if(peel&&part!==chunk.part&&!xray){
         g.save();g.globalAlpha=.14;project(g.canvas,chunk,x,y,w,h,f,az,pitch,{...offset,blue:true,ratio});g.restore();
       }
       project(g.canvas,chunk,x,y,w,h,f,az,pitch,{...offset,blue:xray,ghost:xray&&chunk.part!==part,tint:chunk.part===part?0xf6ab4c:0,skin:part===chunk.part||xray?1:1-.87*peel});
     }
   }
   if(blue<1)bg.after?.(g,stage);
   if(blue>0){
     if(blue===1)paper(g,w,h,drawScale,w/2,h/2);
     else{const d=document.createElement('canvas');d.width=w;d.height=h;paper(d.getContext('2d'),w,h,drawScale,w/2,h/2);
       g.save();g.globalAlpha=blue;g.drawImage(d,0,0);g.restore()}
   }
   if(guide&&snapshot!=='clean'){
     // Project the same animated vertices and camera as the exhibit. Subtract
     // the selection offset in software so zoomed labels stay on the model.
     const screen=({label,part,point})=>{
       const d=displacement(bundle===detail?id:'',part);
       const [a,b,c]=point.map((n,i)=>n*s[i]+d[i]*size*spread-shift[i]);
       const v=gl&&camera?new T.Vector3(a,b,c).applyMatrix4(mesh.matrixWorld).project(camera):null;
       return {part,label,point,x:v?(1+v.x)*w*.5:x+f*(ca*a-sa*c),y:v?(1-v.y)*h*.5:y+f*(se*(sa*a+ca*c)-ce*b)}
     };
     guide.regions=(motion?.regions||[]).map(screen);
     anchor??=surfacePins(id,partBounds,s,bundle,model,chunks);
     guide.hotspots=parts().map(([part,label])=>screen({part,label,point:anchor(part)}));
     guide.paint(g,{x,y,sa,ca,se,ce,f,w,h,extent:s},guide);
     if(guide.study||guide.follow)drawStudy(g,stage,item.group,screen,bundle?.geo.attributes.position.array||model.pos);
     if(!snapshot&&guide.reference)wipe(g,w,h,guide)
   }
   if(snapshot&&snapshot!=='clean'){
     const m=w/1920;g.save();g.scale(m,m);g.fillStyle='rgba(4,15,26,.83)';g.fillRect(0,1004,1920,76);
     g.fillStyle='#f5cf8d';g.font='bold 24px monospace';g.textAlign='left';g.fillText('cAshIo   /   ARMS ATLAS     '+id.toUpperCase(),38,1051);
     g.fillStyle='#e6f2ff';g.font='500 28px sans-serif';g.textAlign='right';g.fillText((item.subject||item.name)+'    ·    Illustrative model',1880,1051,1250);g.restore();
   }
 }
 function draw(now){
   frame=0;if(disposed||document.hidden||!canvas.isConnected)return;
   const start=performance.now();
   if(pose.spin&&!reduce.matches){if(angleAt)pose.az+=Math.min(80,now-angleAt)*.00017;angleAt=now}else angleAt=null;
   if(tween){
     const q=clamp((now-tween.t)/850,0,1);for(const k in tween.to)pose[k]=tween.from[k]+(tween.to[k]-tween.from[k])*q*q*(3-2*q);
     if(q>=1){tween=null;status()}
   }
   const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
   const max=options.quality==='ultra'?4096:options.quality==='fine'?3840:options.quality==='auto'&&!mobile?3024:2100;
   const scale=Math.min(qualityDpr(),max/Math.max(r.width,r.height),Math.sqrt(8850000/(r.width*r.height)));
   const w=Math.round(r.width*scale),h=Math.round(r.height*scale);
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   paint(pen,w,h);
   const elapsed=performance.now()-start;
   // Change resolution only during sustained activity. A single compilation
   // or resize must not force a lower quality for the rest of a visit.
   const gap=now-priorFrame;priorFrame=now;
   if(options.quality==='auto'&&gl&&!pending&&!document.hidden){
     // Ignore idle time between inputs and transient compile stalls. During
     // continuous motion average frame cost before changing pixel density.
     if(!gap||gap>220){frameCost=late=streak=0}
     else if(!guide?.trails||guide.running){
       const cost=Math.max(elapsed,gap);
       if(!measured&&gap>0&&gap<160&&!tween&&elapsed<160){
         probe.push(cost);
         if(probe.length===15){
           measured=Math.round(probe.sort((a,b)=>a-b)[7]);
           budget=Math.min(budget,measured>=66?.68:measured>=42?.84:1);
           try{sessionStorage.setItem(autoKey,String(Math.max(.68,budget)))}catch{}
         }
       }
       frameCost=frameCost?.84*frameCost+.16*cost:cost;
       late=frameCost>39?late+1:Math.max(0,late-1);
       streak=frameCost<25&&elapsed<19?streak+1:0;
       if(late>=9){budget=Math.max(.6,budget-(frameCost>70?.18:.1));late=streak=0}
       if(streak>=70&&budget<1){budget=Math.min(1,budget+.05);late=streak=0}
       slow=budget<.83?2:budget<1?1:0
     }
   }
   options.onFrame?.(elapsed,{now,id,redraw,budget,measured,gap,w,h,pending,quality:options.quality,web:!!gl,full:!!detail&&detail===bundle,
     paused:pose.blue>0||canvas.style.visibility==='hidden',reduced:slow>1&&options.quality==='auto'});
   if(tween||pose.spin&&!reduce.matches)redraw();
   else if(!options.guide&&!options.preview?.enabled&&!reduce.matches&&['runway','orbit','sea','underwater','sky','ground'].includes(options.kind)&&!pose.blue&&!disposed&&!slow){clearTimeout(resizing);resizing=setTimeout(redraw,125)}
 }
 function qualityDpr(){
   if(options.quality==='ultra')return gl?clamp(devicePixelRatio*1.35,2,2.65):1.5;
   return options.quality==='light'?.85:options.quality==='fine'?clamp(devicePixelRatio,1.45,2.2):Math.max(mobile?.78:.93,budget*Math.min(Math.max(devicePixelRatio,mobile?1:pose.inspect||pose.zoom>1.35?1.65:1.4),mobile?1.4:pose.inspect||pose.zoom>1.35?2:1.65))
 }
 function redraw(){if(!frame&&!disposed)frame=requestAnimationFrame(draw)}
 function set(d,animate=false){
   if(!animate&&d.blue===0&&requestedMode==='blue')requestedMode='model';
   if(tween){Object.assign(pose,tween.to);tween=null}
   if(animate&&!reduce.matches){
     const to={};
     for(const [key,v] of Object.entries(d))if(typeof v==='number'&&key!=='part')to[key]=v;else pose[key]=v;
     tween={from:{...pose},to,t:performance.now()}
   }else Object.assign(pose,d);
   redraw();status()
 }
 function mode(m){
   requestedMode=m;
   const reset={blue:0,spin:false,xray:false,eye:false,inspect:false,solo:false,peel:0,spread:0,zoom:1,part:-1,panX:0,panY:0};
   if(m==='blue')set({...reset,az:0,alt:PI/2,blue:1},true);
   else if(m==='eye')set({...reset,eye:true,az:.35,alt:0});
   else if(m==='explode'||m==='xray')set({...reset,az:.42,alt:.35,xray:m==='xray',spread:m==='explode'?.85:0},true);
   else set({...reset,az:.57,alt:.35},true)
 }
 function freeze(){
   const c=capture();
   const config={};
   for(const name of ['time','intro','movie15','focusDepth','drive','weather','kind','daylight','exposure','layer','cut','peel','sliceAxis','sliceReverse','closeUp','movingLabel','trailLabel','follow']){
     config[name]=guide[name]
   }
   config.zone=zone.slice();config.anchors=guide.anchors?.map(p=>p.slice());
   guide.baseline={config,pose:{...pose},key:null};
   guide.reference=c
 }
 function capture(){
   const c=document.createElement('canvas'),ratio=Math.min(1,2100/Math.max(canvas.width,canvas.height));
   c.width=Math.round(canvas.width*ratio);c.height=Math.round(canvas.height*ratio);
   paint(c.getContext('2d'),c.width,c.height,'clean');redraw();return c
 }
 function photo(clean=false){
   const c=document.createElement('canvas');c.width=3840;c.height=2160;
   try{paint(c.getContext('2d'),3840,2160,clean===true?'clean':true);return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Image encoder')),'image/png'))}
   finally{redraw()}
 }
 const pointers=new Map();let tap,gap;
 const abort=new AbortController();
 const listen=(target,name,fn)=>target.addEventListener(name,fn,{signal:abort.signal,passive:false});
 function distance(){const [a,b]=[...pointers.values()];return b?Math.hypot(b.x-a.x,b.y-a.y):0}
 function zoom(z){if(requestedMode==='blue')mode('model');set({spin:false,zoom:clamp(z,.42,6)})}
 listen(canvas,'pointerdown',e=>{
   if(e.button!==0)return;canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});gap=distance();tap=!gap&&{x:e.clientX,y:e.clientY};pose.spin=false;
 });
 listen(canvas,'pointermove',e=>{
   const p=pointers.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;
   p.x=e.clientX;p.y=e.clientY;
   if(tap&&Math.hypot(p.x-tap.x,p.y-tap.y)>4)tap=null;
   if(gap&&pointers.size===2){const l=distance();zoom(pose.zoom*l/gap);gap=l;return}
   if(e.shiftKey&&!pose.eye){set({panX:clamp(pose.panX+dx/canvas.clientWidth,-1,1),panY:clamp(pose.panY+dy/canvas.clientHeight,-1,1),blue:0});return}
   set({az:pose.az-dx*.008,alt:clamp(pose.alt+dy*.008,-1.49,1.49),blue:0})
 });
 listen(canvas,'pointerup',e=>{
   pointers.delete(e.pointerId);gap=0;
   if(!tap||pose.blue)return;
   const r=canvas.getBoundingClientRect();
   if(!gl){
     const hit=plateHit(model,chunks,pickFrame,(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height);
     set({part:hit,inspect:false});tap=null;options.onPick?.(hit);return
   }
   if(!camera)return;
   const ray=new T.Raycaster();
   ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
   let hit=-1,near=Infinity;
   if(pose.spread){
     for(const [i,b] of bundle.bins){
       const pt=new T.Vector3(),box=b.clone().translate(new T.Vector3(...displacement(bundle===detail?id:'',i)).multiplyScalar(size*pose.spread));
       if(ray.ray.intersectBox(box,pt)&&pt.distanceTo(ray.ray.origin)<near){hit=i;near=pt.distanceTo(ray.ray.origin)}
     }
   }else{
     if(bundle.animate)mesh.geometry.boundingSphere=null;
     const {groupID,interior,movingID}=mesh.geometry.attributes;
     const peel=guide?.peel??pose.peel,cut=guide?.cut||0;
     const axis=camera.getWorldDirection(new T.Vector3()).negate();
     axis.multiplyScalar(1/(Math.abs(axis.x)+Math.abs(axis.y)+Math.abs(axis.z)));
     // A see-through shell should not intercept clicks on an exposed part.
     // Prefer the opaque hit, falling back to the closest ghosted surface.
     for(const {face,point} of ray.intersectObject(mesh,false)){
       const index=groupID.getX(face.a);
       if(pose.solo&&pose.part>=0&&(guide?.movingLabel?!movingID.getX(face.a):pose.part!==index))continue;
       const slice=guide?.sliceAxis||0;
       if(cut>0&&(guide.sliceReverse?-1:1)*point.getComponent(slice)/extent[slice]>.5-.94*cut)continue;
       const depth=point.x*axis.x/extent[0]+point.y*axis.y/extent[1]+point.z*axis.z/extent[2];
       if(hit<0)hit=index;
       if(index===pose.part||interior.getX(face.a)>.5||(!pose.xray&&(!peel||depth<=.5-.86*peel))){hit=index;break}
     }
   }
   set({part:hit,inspect:false});tap=null;options.onPick?.(hit)
 });
 listen(canvas,'lostpointercapture',e=>{pointers.delete(e.pointerId);gap=0});
 listen(canvas,'wheel',e=>{e.preventDefault();zoom(pose.zoom*Math.exp(-e.deltaY*.0013))});
 listen(canvas,'keydown',e=>{
   const d={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];
   if(d){e.preventDefault();set({spin:false,blue:0,az:pose.az+d[0],alt:clamp(pose.alt+d[1],-1.49,1.49)})}
   else if(['+','=','-'].includes(e.key))zoom(pose.zoom*(e.key==='-'?.8:1.25));else if(e.key==='0')mode('model')
 });
 listen(document,'visibilitychange',redraw);
 const observer=new ResizeObserver(redraw);observer.observe(canvas);
 async function upgrade(){
   if(disposed||pending||options.quality==='light'||detail||!item.extract||item.extract.profile==='compact')return;
   pending=true;status();
   try{
     const source=typeof options.source==='function'?await options.source():options.source||window;
     if(!source||disposed)return;
     if(source.bytes){
       const {decode}=await import('./bundle.js?v=21');
       if(disposed)return;
       const loaded=await decode(T,source.bytes);
       if(disposed||!gl||loaded.bins.size<2){loaded.geo.dispose();return}
       detail=loaded;return
     }
     for(let i=0;i<180&&!disposed&&(!source.W104?.view||source.W103?.held);i++)await new Promise(r=>setTimeout(r,100));
     if(disposed||!gl)return;
     const src=assembly(T,id,item.extract,model.extent,source);
     if(!src)return;
     const {list,extent}=src;
     detail={...prepare(T,id,list),extent};
     if(detail.bins.size<2){detail.geo.dispose();detail=null}
     else if(guide||Number.isFinite(options.frame))detail.animate=tracks(T,id,src,detail.geo);
   }catch(e){console.warn('Detailed view unavailable',e)}
   finally{if(!disposed){pending=false;chooseMesh();status();redraw()}}
 }
 async function boot(){
   const target=document.createElement('canvas');
   const powerPreference=options.quality==='ultra'?'high-performance':'low-power';
   const context=target.getContext('webgl2',{alpha:true,antialias:true,powerPreference});
   if(!context){status();return}
   try{
     T=window.W104?.view?.THREE||await import('three');if(disposed)return;
     gl=new T.WebGLRenderer({canvas:target,context,alpha:true,antialias:true,powerPreference});
     gl.setClearColor(0,0);scene=new T.Scene();shader=coat(T,gl);
     quickMesh=quick(T,chunks);mesh=new T.Mesh(quickMesh.geo,shader.material);mesh.frustumCulled=false;scene.add(mesh);chooseMesh();
     status();redraw();upgrade()
   }catch(e){console.warn('Using software projections',e);gl?.dispose();gl=null;status();redraw()}
 }
 function change(){frameCost=late=slow=streak=0;budget=1;measured=0;probe=[];chooseMesh();status();redraw();if(gl)upgrade()}
 function destroy(){
   disposed=true;clearTimeout(resizing);cancelAnimationFrame(frame);observer.disconnect();abort.abort();
   macro?.geometry.dispose();detail?.animate?.dispose?.();quickMesh?.geo.dispose();detail?.geo.dispose();shader?.dispose();gl?.dispose();gl?.forceContextLoss()
 }
 redraw();status();boot();
 return {pose,mode,change,set,freeze,capture,photo,zoom,destroy,redraw};
}
