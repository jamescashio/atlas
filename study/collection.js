// Display geometry only. Work in metres in a separate scene and leave the
// live exhibit's object hierarchy, motion, textures and materials untouched.
import {partNames} from './parts.js?v=20';
import {liftSection,solarPanel,galleryDetails} from './interiors.js?v=20';
import {detailCraft,fitLiftRim} from './craft.js?v=21';
import {quesst,quesstPaint} from './quesst.js?v=22';
import {edgeDetails} from './panels.js?v=21';
const flight=['ac','dr'];
const names={
 'a-01':['Airframe','Canopy and cockpit','Wing panels','Tail surfaces','Aft group','Lower fittings'],
 'a-02':['Center fittings','Upper panels','Port shell','Starboard shell','Trailing edge','Lower fittings'],
 'a-10':['Airframe','Flight deck','Wing group','Tail group','Lift fan area','Lower fittings'],
 'p-17':['Airframe','Cockpit','Wing group','Tail surfaces','Aft fairings','Lower fittings'],
 'x-04':['Orbiter body','Upper doors','Wing group','Tail group','Bay illustration','Landing gear']
};
const groupOf=(k,n,o,u,v,w,l,h,b)=>{
 switch(k){
 case 'a-01':return [1,2,3].includes(n)?1:n>=5&&n<=10||[46,47].includes(n)?2:n>=11&&n<=14?3:n>=15&&n<=17?4:n>=18&&n<=43?5:0;
 case 'a-02':return n===0?3:n===1?2:n>=29&&n<=41?4:n===54||/pane|hatch|panel|aperture/i.test(o)||v>.07?1:v<-.015?5:0;
 case 'a-10':return n>=7&&n<=12?1:n>=15&&n<=19?2:n>=20&&n<=22?3:n===23||n>=40&&n<=69?4:v<-.062?5:0;
 case 'p-17':return n>=1&&n<=3?1:n===9?2:n>=10&&n<=13?3:n===14||n===15?4:n>=16&&n<=26?5:0;
 case 'x-04':return [18,19].includes(n)?1:n>=1&&n<=5?2:[6,7,8].includes(n)?3:[17,20,21].includes(n)?4:n===23?5:0;
 }
 if(Math.max(l,h,b)>.63)return 0;
 if(v>.115||v>.037&&Math.abs(w)<.08)return 1;
 if(v<-.065)return 5;
 if(Math.abs(w)>.1)return w>0?3:2;
 return u<-.14?4:u>.14?6:0;
};
export function family(key,item){
 return names[key]||partNames(key)||(['su','sh'].includes(item.group)?['Hull','Upper outline','Port features','Starboard features','Aft details','Lower outline','Forward details']:
 flight.includes(item.group)?['Main body','Upper details','Port side','Starboard side','Aft details','Lower fittings','Forward details']:
 ['Main body','Upper layer','Far side','Near side','Left end','Lower layer','Right end']);
}
// Split only explicit material ranges, preserving original triangle order
// and every texture coordinate. Using material zero for all six faces
// erased the artwork on the four-sided arrays and instrument housings.
function paintedFaces(T,g,materials){
 const regions=[];
 for(const {start,count,materialIndex} of g.groups){
   const m=materials[materialIndex];if(!m||!m.visible||!count)continue;
   const face=new T.BufferGeometry(),indices=g.index?.array;
   for(const [name,src] of Object.entries(g.attributes)){
     const width=src.itemSize,data=new Float32Array(count*width);
     for(let j=0;j<count;j++)for(let i=0;i<width;i++){
       const v=indices?indices[start+j]:start+j;
       data[j*width+i]=src.getComponent(v,i)
     }
     face.setAttribute(name,new T.BufferAttribute(data,width))
   }
   regions.push([face,m])
 }
 return regions
}
export function assembly(T,k,spec,expected,source=window){
 const w=source.W104;
 if(!w?.view||!spec||spec.profile==='compact')return null;
 function illustration(){
   const line=source.GD?.interceptors?.find(d=>d.key===spec.profile);if(!line?.shape)return null;
   // In the overview exhibit the scene contains map symbols. Revolve the
   // existing sheet profile for display instead of enlarging a map icon.
   const group=new T.Group();let offset=0;
   line.shape.forEach(({t,l,d},i)=>{
     const g=new T.CylinderGeometry(t==='cone'?.16*d:d/2,d/2,l,96).rotateZ(-Math.PI/2);
     const m=new T.MeshStandardMaterial({color:t==='cone'?0x555d65:i%2?0x82919e:0x98a6b2});
     const part=new T.Mesh(g,m);part.position.x=offset+l/2;offset+=l;group.add(part)
   });return group
 }
 const {path,unit=1,flip,omit=[],scene=0,level,upright,landing}=Array.isArray(spec)?{path:spec[0],unit:spec[1],flip:spec[2],omit:spec[3]}:spec;
 const base=[w.scenes].flat().filter(Boolean)[scene];
 const walk=p=>String(p).split('.').reduce((o,i)=>o?.children[Number(i)],base);
 // Select the L-05 carrier even after the silhouette pass reorders its siblings.
 const obj=spec.carrier?walk(path)?.children.find(o=>o.userData.cage&&o.userData.turn):landing?w.landingView():spec.profile?illustration():walk(path);if(!obj)return null;
 obj.updateWorldMatrix(true,true);
 const change=new T.Matrix4().makeScale(unit,unit,unit).multiply(new T.Matrix4().makeRotationY(flip?Math.PI:0));
 if(upright)change.multiply(new T.Matrix4().makeRotationZ(-Math.PI/2));
 if(level||upright||['a-08','p-31','r-10'].includes(k))change.multiply(new T.Matrix4().makeRotationFromQuaternion(obj.getWorldQuaternion(new T.Quaternion()).invert()));
 const rotors=k==='l-04'?obj.userData.pyl||[]:[];
 const motionParts=new Set(rotors.flatMap(({head})=>head.userData.blades||[]));
 if(k==='x-04'&&obj.userData.arr){
   // landingView supplies the folded array and mast but hides them.
   // Copy these meshes without revealing them on the source sheet.
   motionParts.add(obj.userData.arr.G0);motionParts.add(obj.userData.arr.mg)
 }
 if(k==='l-04')motionParts.add(obj.userData.shaft);
 if(k==='s-05')for(const strut of obj.children[135]?.children[0]?.userData.st||[])motionParts.add(strut);
 if(k==='a-04')for(const o of obj.children)if(o.userData.slide)motionParts.add(o.userData.slide);
 if(k==='l-06')for(const arm of obj.userData.arms||[])for(const b of arm.bl||[])motionParts.add(b);
 const skip=new Set(omit.map(walk)),list=[],box=new T.Box3(),v=new T.Vector3(),instance=new T.Matrix4(),full=new T.Box3();
 // The straight strips on the original bay doors sit below the arched
 // exterior and float when open. The model detail pass fits curved seals.
 if(k==='a-02'&&obj.userData.atlasRig){
   const {bayIn,internals,launcher}=obj.userData.atlasRig;
   motionParts.add(bayIn);motionParts.add(internals);motionParts.add(launcher)
 }
 if(k==='a-01')for(const side of obj.userData.atlasRig?.bays.side||[])motionParts.add(side.lining);
 if(k==='a-20')for(const stream of obj.userData.jets||[])motionParts.add(stream);
 if(k==='x-04')for(const {g} of obj.userData.doors||[]){
   const edge=g.children[2];
   if(edge?.geometry?.type==='BoxGeometry'&&Math.abs(edge.position.y-.03)<.0001)skip.add(edge)
 }
 const shell=k==='a-23'?quesst(T,obj,skip):null;
 function visit(o,n){
   if(spec.carrier&&(o.userData.noBox||o.userData.decal))return;
   if(o.userData.sheetFairing||skip.has(o)||(!o.visible&&o!==obj&&!motionParts.has(o)))return;
   const m=Array.isArray(o.material)?o.material[0]:o.material;
   if(o.isMesh&&m&&o.geometry.attributes.position&&m.visible&&m.opacity>=.21&&!m.wireframe&&!m.isShaderMaterial&&!m.isShadowMaterial
     &&(m.blending!==T.AdditiveBlending||(k==='a-20'&&motionParts.has(o)))&&!(o.userData.noMeasure&&o.userData.noShadow)&&!o.userData.w44&&!(landing&&m.side===T.BackSide&&m.polygonOffset)){
     const g=o.geometry;
     for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
       const mt=change.clone();
       // Parked aircraft have their local origin near the nose. Bring
       // their wheels inboard of the tapered bow edge on both sides.
       // The launch lane, elevator and live source transforms are untouched.
       if(k==='s-05'&&n>=165&&n<=169&&obj.children[n]?.userData.nozzles){
         const offset=n<168?[2.5,0,5.8]:[8.5,0,-7.5];
         mt.multiply(obj.matrixWorld).multiply(new T.Matrix4().makeTranslation(...offset)).multiply(obj.matrixWorld.clone().invert())
       }
       mt.multiply(o.matrixWorld);
       if(o.isInstancedMesh){o.getMatrixAt(j,instance);mt.multiply(instance)}
       const p=g.attributes.position;box.makeEmpty();
       for(let i=0;i<p.count;i++)box.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(mt));
       if(box.isEmpty()||!isFinite(box.min.x))continue;
       // Gallery details may sit just proud of the skin. Keep their
       // dimensions out of the sheet's framing and scale measurement.
       if(!o.userData.gallery)full.union(box);
       const color=m.color?.clone()||new T.Color(0x798798);
       if(o.instanceColor){o.getColorAt(j,vColor);color.multiply(vColor)}
       const part={n,node:o,instance:j,name:o.name,mt,g,m,color,box:box.clone()};
       if(Array.isArray(o.material)&&g.groups.length>1&&['BoxGeometry','RoundedBoxGeometry'].includes(g.type)){
         for(const [face,mat] of paintedFaces(T,g,o.material)){
           list.push({...part,g:face,m:mat,color:mat.color?.clone()||color.clone(),mt:mt.clone(),box:box.clone()})
         }
       }else list.push(part);
     }
   }
   o.children.forEach((ch,i)=>visit(ch,o===obj?i:n));
 }
 const vColor=new T.Color();
 visit(obj,0);
 if(shell)visit(shell,-1);
 const interior=k==='a-10'?liftSection(T,obj):null;
 if(interior)visit(interior,42);
 const gallery=galleryDetails(T,k,obj);
 if(gallery)visit(gallery,-1);
 const details=detailCraft(T,k,obj);
 if(details)visit(details,-1);
 // A three-bladed rotor changes the instantaneous span as it turns.
 // Frame the full swept discs instead of whichever azimuth was sampled
 // from the live page when the private scene happened to load.
 for(const {head} of rotors){
   const blade=head.userData.blades?.[0];if(!blade)continue;
   const attr=blade.geometry.attributes.position;
   let r=0;for(let i=0;i<attr.count;i++)r=Math.max(r,attr.getX(i));
   const hub=v.setFromMatrixPosition(head.matrixWorld).applyMatrix4(change);
   full.min.z=Math.min(full.min.z,hub.z-r*unit);full.max.z=Math.max(full.max.z,hub.z+r*unit)
 }
 const center=full.getCenter(v),extent=full.getSize(new T.Vector3()).toArray(),size=Math.max(...extent);
 if(!list.length||!Number.isFinite(size)||size<=0||Math.abs(size/Math.max(...expected)-1)>(rotors.length ? .27 : .18))return null;
 // Avoid moving the active camera if an exhibit is being inspected mid-animation.
 const shift=new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z);
 let cells;
 for(const d of list){
   d.mt.premultiply(shift);d.box.translate(center.clone().negate());
   if(k==='a-10'&&(d.n===40||d.n===41))fitLiftRim(T,obj,d);
   const a=d.box.getCenter(new T.Vector3()).divideScalar(size),b=d.box.getSize(new T.Vector3()).divideScalar(size);
   const accent=d.node.userData.gallery;
   d.part=accent?.part??groupOf(k,d.n,d.name,...a.toArray(),...b.toArray());
   d.inside=accent?.inside??interiorPart(k,d.n,d.node,obj);
   if(k==='x-04'&&d.n===21&&Array.isArray(d.node.material)&&d.node.material[2]?.map){
     cells??=solarPanel(T,d.node);
     if(cells){d.g=cells;d.m={...d.m,vertexColors:true}}
     else d.color.setHex(0x263f70)
   }
   // Word boundaries matter. The B-21's serrated panel is opaque, while
   // its forward pane and side windows share the sheet's glass marker.
   const pane=!!d.node.userData.glass||/\bpane\b/i.test(d.name);
   d.glass=accent?.glass??((k==='a-01'?d.n===1:k==='a-02'?pane:k==='a-10'?d.n===7:k==='p-17'?d.n===2:d.m.isMeshPhysicalMaterial)&&
        (d.m.transparent||pane));
   if(k==='s-05'&&[57,59,60].includes(d.n)&&d.m.map){
     d.glass=true;d.color.setHex(0x27435a);d.part=1
   }
   if(k==='s-05'&&[34,41,48].includes(d.n)&&d.m.map)d.color.setHex(0x24303c);
   if(shell)quesstPaint(T,d);
   if(k==='a-20'&&d.node.userData.e)d.color.setHex(0x70d4ec);
   d.tiles=k==='x-04'&&!!d.g.attributes.aT;
   // Tractor and trailer tyres are white materials carrying a dark
   // procedural tread texture, separate from the matching metal rims.
   if(k==='l-03'&&d.m.map&&(d.n===4||d.n===20&&d.node.parent.children[1]===d.node))d.color.setHex(0x272926);
   d.mark=d.m.map?.isCanvasTexture&&d.m.alphaTest>0&&d.g.type==='PlaneGeometry';
 }
 edgeDetails(T,k,list,size);
 return {list,size,extent,object:obj,interior,transform:shift.multiply(change)};
}
// Preserve the illustrated mechanisms during an X-ray pass. Outer panels
// stay translucent. IDs below are indices in the source scene hierarchy.
function interiorPart(k,i,o,root){
 switch(k){
 case 'a-01':return i===20||i===21||i===23;
 case 'a-10':return i>=10&&i<=12||i===23||i>=42&&i<=45||i>=54&&i<=59;
 case 'a-02':return o.parent===root.userData.atlasRig?.internals||o===root.userData.atlasRig?.bayIn||i>=29&&i<=41||[46,49,51,59].includes(i);
 case 'l-04':return i>=2&&i<=9||o===root.userData.shaft||i>=43&&i<=45||i===60||i===61;
 case 'x-04':return i===17||i===20||i===21||i===23;
 case 's-05':return i>=33&&i<=53||i===135||i===141||i===175||i===177;
 case 's-08':return !!o.parent?.isGroup&&o.parent.position.x>7&&Math.abs(o.parent.position.z)>1;
 case 'l-11':return i>=11&&i<=14;
 case 'e-04':return i===31;
 case 'p-04':return i===3;
 case 'i-01':return !!o.parent?.userData.s;
 case 'a-21':case 'r-09':return !!root.userData.wings?.some(w=>w.m===o);
 case 's-04':case 's-09':case 'x-03':{
   const hull=root.children[0]?.children;
   const antenna=k==='s-04'?hull?.[61]?.children[9]:k==='s-09'?hull?.[23]:hull?.[5]?.children[0];
   return o.parent===antenna
 }
 default:return false
 }
}
// Partition the compact mesh by shared surfaces. Keep connected triangles
// together, including on browsers where the original WebGL scene cannot run.
export function compact(data){
 const {indices:q,pos:p,color,extent}=data,size=Math.max(...extent),ids=new Int32Array(p.length/3);
 for(let i=0;i<ids.length;i++)ids[i]=i;
 const find=i=>{while(ids[i]!==i){ids[i]=ids[ids[i]];i=ids[i]}return i};
 for(let i=0;i<q.length;i+=3){const a=find(q[i]);ids[find(q[i+1])]=a;ids[find(q[i+2])]=a}
 const comps=new Map();
 for(let i=0;i<ids.length;i++){
   const r=find(i);if(!comps.has(r))comps.set(r,[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]);
   const box=comps.get(r);for(let j=0;j<3;j++){const v=p[i*3+j];box[j]=Math.min(box[j],v);box[j+3]=Math.max(box[j+3],v)}
 }
 const clusters=new Map();
 for(const [r,b] of comps){
   const a=[0,1,2].map(i=>(b[i]+b[i+3])/(2*size)),d=[0,1,2].map(i=>(b[i+3]-b[i])/size);
   clusters.set(r,groupOf('',0,'',...a,...d));
 }
 const map=new Map();
 for(let i=0;i<q.length;i+=3){
   const key=clusters.get(find(q[i]));
   if(!map.has(key))map.set(key,[]);map.get(key).push(q[i],q[i+1],q[i+2]);
 }
 return [...map].map(([part,ii])=>({part,indices:new Uint16Array(ii),pos:p,color,extent,size}));
}
export function displacement(k,i){
 const a=[[0,0,0],[0,.20,0],[0,0,-.19],[0,0,.19],[-.21,.035,0],[0,-.17,0],[.2,0,0]];
 if(names[k]&&k!=='a-02'){
   a[2]=[0,-.035,.225];a[3]=[-.15,.145,0];a[4]=k==='a-10'||k==='x-04'?[.02,.095,-.12]:[-.21,-.03,-.03];
 }else if(k==='a-02'){a[4]=[-.145,-.06,0]}
 return a[i]||a[0];
}
