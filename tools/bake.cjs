/* From the repository root, node tools/bake.cjs [p-17 ...] with Playwright and Chrome available.
   The part paths select the subject in each sheet's default scene, without runway or crew.
   Check the plates after a model hierarchy changes. These meshes are for display only. */
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const catalog=require('./subjects.json'), root=path.resolve(__dirname,'..');
const dir=path.join(root,'plates');fs.mkdirSync(dir,{recursive:true});
const keys=process.argv.slice(2);if(!keys.length)keys.push(...Object.keys(catalog));
async function routes(page){
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(!u.pathname.startsWith('/atlas/'))return r.abort();
    if(u.pathname.endsWith('/study.js'))return r.fulfill({contentType:'application/javascript',body:''});
    const f=path.resolve(root,decodeURIComponent(u.pathname.slice(7))+(u.pathname.endsWith('/')?'index.html':''));
    if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.fulfill({status:404});
    return r.fulfill({path:f});
  });
}
function pack({key,path,unit=1,omit,flip,scene:index=0,level,upright,profile,landing,carrier}){
 const {THREE:T}=W104.view,scene=[W104.scenes].flat().filter(Boolean)[index];
 if(window.__as?.stop)window.__as.stop();
 scene.updateMatrixWorld(true);
 const pick=p=>String(p).split('.').reduce((a,n)=>a?.children[Number(n)],scene);
 // The global coverage scene uses enlarged map symbols. Use the separately
 // dimensioned sheet illustration for a schematic comparison, never a map symbol.
 function drawing(){
   const item=window.GD?.interceptors?.find(z=>z.key===profile);
   if(!item?.shape)throw Error('missing illustration '+key);
   const group=new T.Group();let x=0;
   item.shape.forEach(({t,l,d},i)=>{
     const radius=d/2;
     const g=new T.CylinderGeometry(t==='cone'?radius*.32:radius,radius,l,32);
     g.rotateZ(-Math.PI/2);
     const m=new T.Mesh(g,new T.MeshStandardMaterial({color:t==='cone'?0x555d65:i%2?0x82919e:0x98a6b2}));
     m.position.x=x+l/2;x+=l;group.add(m);
   });
   if(Math.abs(x-item.len)>.001)throw Error('inconsistent illustration '+key);
   group.updateMatrixWorld(true);return group;
 }
 // L-05 temporarily reparents the carrier for its silhouette check. The
 // carrier and resupply truck can swap indices while the sheet loads.
 const root=carrier?pick(path)?.children.find(o=>o.userData.cage&&o.userData.turn):
   landing?W104.landingView():profile?drawing():pick(path);
 if(!root)throw Error('missing '+key);
 if(carrier){
   // Follow the same exclusions as the sheet's own silhouettes().
   root.traverse(o=>{if(o.userData.noBox||o.userData.decal)o.visible=false});
 }
 // Only pose the disposable comparison copy. Keep all dimensions and
 // the live animations intact. The X-76 CAD blade axes are about 73,
 // 193 and 313 degrees, mirrored on the opposite wing.
 if(key==='a-14'){
   for(const pod of root.userData.pods){
     const {hub,s}=pod.userData;
     hub.rotation.x=s*73*Math.PI/180
   }
   root.updateMatrixWorld(true)
 }
 if(key==='l-11'){
   root.userData.tt.rotation.y=0;
   root.updateMatrixWorld(true)
 }
 // Level the launch pose so the comparison shows the same axes for each subject.
 if(['a-08','p-31','r-10'].includes(key)){root.rotation.z=0;root.updateMatrixWorld(true)}
 for(const p of omit||[]){const o=pick(p);if(o)o.visible=false}
 const v=new T.Vector3(),box=new T.Box3(),mt=new T.Matrix4(),tmp=new T.Matrix4();
 const rev=new T.Matrix4().makeRotationY(flip?Math.PI:0);
 // Align to the subject's axes, independently of its carrier, camera or initial pose.
 if(upright)rev.multiply(new T.Matrix4().makeRotationZ(-Math.PI/2));
 if(level||upright)rev.multiply(new T.Matrix4().makeRotationFromQuaternion(root.getWorldQuaternion(new T.Quaternion()).invert()));
 // Keep slender landing gear, wheels and attachment points on the most affected subjects.
 const detail='a-01 a-02 a-06 a-08 a-10 a-17 a-19 a-20 a-23 p-17 p-14 p-15 p-16 p-07 p-11 p-31 r-10 p-09 p-10 x-04'.split(' ').includes(key);
 const meshes=[];
 // The compact format stores colors without alpha or UV maps. On these three
 // sheets the old export made a square from each curved roundel. Sample the
 // three source rings and map their arcs onto the same draped grid as the sheet.
 function roundel(m,mat){
   const g=m.geometry,a=g.attributes.position,n=g.parameters.widthSegments;
   const tex=mat.map.image,ctx=tex.getContext('2d',{willReadFrequently:true});
   if(n!==10||a.count!==121||tex.width!==256||tex.height!==256)throw Error('Roundel source changed: '+key);
   const steps=20,center=new T.Vector3(),tmp=new T.Vector3();
   mt.multiplyMatrices(rev,m.matrixWorld);
   for(let ring=0;ring<3;ring++){
     const radius=(3-ring)*124/3,inside=ring===2?0:radius-124/3;
     const [red,green,blue,alpha]=ctx.getImageData(Math.round(128+(radius+inside)/2),128,1,1).data;
     if(alpha<240)throw Error('Missing paint: '+key);
     const col=new T.Color((red<<16)|(green<<8)|blue).multiply(mat.color).getHex();
     const rgb=((col>>>8)&63488)|((col>>>5)&2016)|((col>>>3)&31);
     const px=[],faces=[];
     function sample(rad,angle){
       const x=n*(.5+Math.cos(angle)*rad/256),y=n*(.5+Math.sin(angle)*rad/256);
       const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,k=j*(n+1)+i;
       center.set(0,0,0);
       for(const [idx,weight] of [[k,(1-u)*(1-v)],[k+1,u*(1-v)],[k+n+1,(1-u)*v],[k+n+2,u*v]])
         center.addScaledVector(tmp.fromBufferAttribute(a,idx),weight);
       center.applyMatrix4(mt).multiplyScalar(unit);px.push(center.x,center.y,center.z);
     }
     for(let i=0;i<steps;i++)sample(radius,i*2*Math.PI/steps);
     for(let i=0;i<(inside?steps:1);i++)sample(inside,i*2*Math.PI/steps);
     for(let i=0;i<steps;i++){
       const j=(i+1)%steps;
       if(inside)faces.push(i,i+steps,j,j,i+steps,j+steps);
       else faces.push(i,steps,j);
     }
     meshes.push({px,idx:new T.Uint16BufferAttribute(faces,1),rgb,mark:true,flip:mt.determinant()<0});
   }
 }
 root.traverseVisible(m=>{
  if(!m.isMesh||!m.geometry?.attributes?.position||m.userData.noMeasure&&m.userData.noShadow||m.userData.w44)return;
  const mat=Array.isArray(m.material)?m.material[0]:m.material;
  if(!mat||mat.visible===false||mat.isShadowMaterial||mat.opacity<.21||mat.blending===T.AdditiveBlending||mat.wireframe||mat.isShaderMaterial)return;
  if(['p-16','p-17','p-32'].includes(key)&&m.userData.noMeasure&&mat.map?.isCanvasTexture&&mat.alphaTest>0&&m.geometry.type==='PlaneGeometry'){
   roundel(m,mat);return;
  }
  // The closed X-37B doors use the same triangles twice. The inside
  // paint has back-face culling and a depth offset in the live scene,
  // both lost on a compact two-sided plate.
  if(landing&&mat.side===T.BackSide&&mat.polygonOffset)return;
  // A neutral paint swatch stands in for texture maps. Glass is a tint in this format.
  const col=mat.transparent&&mat.isMeshPhysicalMaterial&&mat.opacity<.65?0x49748a:mat.color?.getHex()??0x8c9ead;
  const rgb=((col>>>8)&63488)|((col>>>5)&2016)|((col>>>3)&31);
  for(let j=0;j<(m.isInstancedMesh?m.count:1);j++){
   mt.multiplyMatrices(rev,m.matrixWorld);
   if(m.isInstancedMesh){m.getMatrixAt(j,tmp);mt.multiply(tmp)}
   const {geometry:g}=m,a=g.attributes.position,idx=g.index,px=new Float32Array(3*a.count);
   for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).applyMatrix4(mt).multiplyScalar(unit);box.expandByPoint(v);v.toArray(px,i*3)
   }
   let small=0;
   if(detail){
     const dim=new T.Box3().setFromArray(px).getSize(new T.Vector3()).toArray().sort((a,b)=>a-b);
     if((g.type==='CylinderGeometry'||g.type==='BoxGeometry')&&dim[2]>dim[1]*1.7&&dim[1]>.005)small=dim[1];
     else if(col<0x252525&&dim[1]>.25&&dim[1]<1.8&&dim[2]<dim[1]*1.6&&dim[0]<dim[1]*.75)small=dim[1]/3;
   }
   // X-37B's live shader mixes protective tiles and blankets from the
   // source vertex channel. Retain that boundary in all compact renderers.
   const tile=key==='x-04'&&mat.userData.U?.uTile?g.attributes.aT:null;
   meshes.push({px,idx,rgb,tile,small,flip:mt.determinant()<0});
  }
 });
 const cen=box.getCenter(v).toArray(),ext=box.getSize(v).toArray(),side=Math.max(...ext);
 if(!(side>0&&side<3000))throw Error('bad extents '+ext);
 let pts,ind;
 for(const cells of [1700,960,600,460,380,300,260,230,198,176,160,142,124,104,90,76,64,56,48,40]){
  const grids=new Map();pts=[];ind=[];
  for(const {px,idx,rgb:base,tile,small,flip,mark} of meshes){
   const grid=mark?1700:small&&cells>64?Math.max(cells,Math.min(980,Math.ceil(3*side/small))):cells;
   if(!grids.has(grid))grids.set(grid,new Map());
   const seen=grids.get(grid);
   const map=new Uint32Array(px.length/3);
   for(let j=0;j<px.length;j+=3){
    const x=(px[j]-cen[0])/side+.5,y=(px[j+1]-cen[1])/side+.5,z=(px[j+2]-cen[2])/side+.5;
    const t=tile?.getX(j/3);
    const rgb=t==null?base:t>=.70?0x2125:t>.33?0x738d:0xdedb;
    const b=1702,h=(((Math.round(x*grid)*b+Math.round(y*grid))*b+Math.round(z*grid))*65536+rgb);
    if(!seen.has(h)){seen.set(h,pts.length/4);pts.push(Math.round(x*65534),Math.round(y*65534),Math.round(z*65534),rgb)}
    map[j/3]=seen.get(h);
   }
   const n=idx?idx.count:map.length;
   for(let i=0;i+2<n;i+=3){
    const a=map[idx?idx.getX(i):i],b=map[idx?idx.getX(i+1):i+1],c=map[idx?idx.getX(i+2):i+2];
    if(a!==b&&a!==c&&b!==c)ind.push(a,flip?c:b,flip?b:c)
   }
  }
  if(pts.length/4>65534 || ind.length*2>190000)continue;
  // Grid collapse can leave unattached vertices and identical or reversed faces.
  // Double-sided rendering needs one triangle per face. Retain hard color seams.
  const remap=new Map(),unique=new Set(),packed=[],faces=[];
  for(let j=0;j<ind.length;j+=3){
    const a=ind[j],b=ind[j+1],c=ind[j+2];
    const lo=Math.min(a,b,c),hi=Math.max(a,b,c),key=(lo*65536+a+b+c-lo-hi)*65536+hi;
    if(unique.has(key))continue;
    unique.add(key);
    for(const x of [a,b,c]){
      if(!remap.has(x)){remap.set(x,packed.length/4);packed.push(...pts.slice(4*x,4*x+4))}
      faces.push(remap.get(x));
    }
  }
  pts=packed;ind=faces;
  if(32+2*(pts.length+ind.length)<=160000)break;
 }
 if(32+2*(pts.length+ind.length)>160000||pts.length/4>65534||!ind.length)throw Error('index range');
 const bytes=new Uint8Array(32+2*(pts.length+ind.length));
 new Uint32Array(bytes.buffer,0,4).set([0x314c5441,pts.length/4,ind.length,0]);
 new Float32Array(bytes.buffer,16,4).set([side,...ext]);new Uint16Array(bytes.buffer,32).set(pts);
 new Uint16Array(bytes.buffer,32+pts.length*2).set(ind);
 let b64='';for(let i=0;i<bytes.length;i+=8192)b64+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return {key,data:btoa(b64),ext,tri:ind.length/3,bytes:bytes.length}
}
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-background-timer-throttling']});
try{async function worker(){while(keys.length){
 const k=keys.shift(),p=await b.newPage({viewport:{width:1040,height:740}});
 try{await routes(p);
 await p.goto('http://localhost/atlas/'+k+'/?calm',{waitUntil:'domcontentloaded',timeout:90000});
 await p.evaluate(()=>document.getElementById('v3dStage').scrollIntoView({block:'center',behavior:'instant'}));
 await p.waitForFunction(()=>window.W104?.view&&!window.W103?.held,null,{timeout:35000});
 await p.evaluate(async()=>{for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)});
 const spec=catalog[k];
 const opts=Array.isArray(spec)?{path:spec[0],unit:spec[1],flip:spec[2],omit:spec[3]}:spec;
 if(!opts)throw Error('unknown subject '+k);
 const d=await p.evaluate(pack,{key:k,...opts});
 fs.writeFileSync(path.join(dir,k+'.bin'),Buffer.from(d.data,'base64'));
 console.log(k,d.tri,d.ext.map(v=>+v.toFixed(3)),d.bytes)
 }catch(e){process.exitCode=1;console.error('FAIL',k,e.message.slice(0,240))}finally{await p.close()}
}}await Promise.all(Array.from({length:Number(process.env.PAR)||2},worker));}finally{await b.close()}})()
