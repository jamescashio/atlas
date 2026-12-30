// Local validation of secondary motion against both native and recorded
// geometry. No live sheet transforms or model measurements are changed.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{routes}=require('./inspect.cjs');
const catalog=require('../study/catalog.json'),features=require('../study/features.json');
const ids=['a-10','a-02','l-04','x-04','s-05'];
async function sample({id,item,remote}){
 const T=window.W104.view.THREE||await import('three');
 const {tracks,cinematicMotion}=await import('/atlas/study/motion.js');
 const {decode}=await import('/atlas/study/bundle.js');
 let bundle,src;
 if(remote)bundle=await decode(T,new Uint8Array(await (await fetch('/atlas/scenes/'+id+'.scene')).arrayBuffer()));
 else{
   const {assembly}=await import('/atlas/study/collection.js');
   const {prepare}=await import('/atlas/study/lens.js');
   const {getModel}=await import('/atlas/study/view.js');
   src=assembly(T,id,item.extract,(await getModel(id)).extent);
   bundle={...prepare(T,id,src.list),extent:src.extent};bundle.animate=tracks(T,id,src,bundle.geo)
 }
 const {geo,extent,animate}=bundle,mesh=new T.Mesh(geo),guide={intro:true,layer:'surface'};
 const t={'a-10':.95,'a-02':.655,'l-04':.169,'x-04':.31,'s-05':.42}[id];
 const pose=cinematicMotion(T,id,bundle,guide,mesh);
 const {position:P,normal:N}=geo.attributes;
 // In the recorded mesh, test for actual rotor travel over one sample
 // before conversion starts. At t=.169 the rotor spins at 13 turns/s,
 // so a blade beyond the .63 m hub travels at least .20 m per sample.
 let prior;
 if(id==='l-04'&&remote){animate(t-1/240);prior=P.array.slice()}
 const state=animate(t),before=P.array.slice();
 // Test membership in the authored rig. A fixed vertex ceiling breaks when
 // the blade contours and tip bands gain detail.
 if(id==='l-04'&&!remote)state.select('Rotor blades');
 pose(t);
 mesh.updateMatrix();const first=P.array.slice(),normals=N.array.slice(),v=new T.Vector3();
 let moved=0,minimum=Infinity,flat=0;
 for(let i=0;i<first.length;i+=3){
   if(!Number.isFinite(first[i]+first[i+1]+first[i+2]+normals[i]+normals[i+1]+normals[i+2]))throw Error(id+' non-finite vertex');
   if(Math.abs(first[i]-before[i])+Math.abs(first[i+1]-before[i+1])+Math.abs(first[i+2]-before[i+2])>.0001){
     moved++;
     if(id==='l-04'){
       const onRotor=remote?Math.hypot(before[i]-prior[i],before[i+1]-prior[i+1],before[i+2]-prior[i+2])>.18:geo.attributes.movingID.getX(i/3)>0;
       if(!onRotor)throw Error('Flex outside rotor blades at vertex '+i/3);
       const flex=Math.hypot(first[i]-before[i],first[i+1]-before[i+1],first[i+2]-before[i+2]);
       if(flex>.29)throw Error('Excessive blade displacement '+flex)
     }
   }
   if(id==='a-10'){
     const q=v.fromArray(first,i).applyMatrix4(mesh.matrix).y+extent[1]*.5;
     minimum=Math.min(minimum,q);if(Math.abs(q)<.0001)flat++
   }
 }
 const info={moved,minimum,flat,tips:guide.rotorTips?.length,rotation:mesh.rotation.x,y:mesh.position.y,extras:mesh.children.length};
 if(id==='x-04'){
   pose(.552);if(mesh.rotation.x>-.15)throw Error('No bank reversal');
   pose(.73);if(mesh.rotation.x!==0)throw Error('Wings not level on final approach')
 }
 if(id==='a-10'){
   pose(.615);if(Math.abs(mesh.position.y)<.006||Math.abs(mesh.rotation.x)>.018)throw Error('Invalid hover');
   pose(.89);if(mesh.rotation.x!==0)throw Error('Uneven tire contact')
 }
 for(const v of [t,.812,.199,0,t])pose(v);
 if(!first.every((x,i)=>x===P.array[i])||!normals.every((x,i)=>x===N.array[i]))throw Error(id+' scrub drift');
 guide.drive={label:'test',value:0};pose(t);
 if(mesh.rotation.x||mesh.position.y||!before.every((x,i)=>x===P.array[i]))throw Error(id+' manual override failed');
 geo.dispose();mesh.material.dispose();if(mesh.children.length)throw Error(id+' auxiliary geometry leak');
 return info
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 try{
   const page=await b.newPage({viewport:{width:1050,height:720},reducedMotion:'reduce'});await routes(page);
   page.setDefaultTimeout(90000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
   for(const id of ids){
     await page.goto('http://localhost/atlas/'+id+'/?calm',{waitUntil:'domcontentloaded'});
     await page.waitForFunction(()=>window.W104?.view&&!window.W103?.held);
     for(const remote of [false,true]){
       const result=await page.evaluate(sample,{id,item:catalog[id],remote});
       console.log(id,remote?'recorded':'live',JSON.stringify(result));
       if(id==='a-10')assert.ok(result.y<-.1&&result.minimum>=-.0005&&result.flat>100);
       if(id==='a-02')assert.ok(result.moved>1000&&Math.abs(result.rotation)>.1);
       if(id==='x-04')assert.ok(result.rotation>.2&&result.rotation<.25);
       if(id==='l-04')assert.ok(result.moved>600&&result.tips===6);
       if(id==='s-05')assert.ok(result.moved>300&&result.extras===1&&Math.abs(result.rotation)>.003)
     }
   }
   const broad=await page.evaluate(async({catalog,features})=>{
     const {direction,environment,openingPose,openingShots}=await import('/atlas/study/cinema.js');
     const {zoneFor}=await import('/atlas/study/feature.js');
     const {displayTurn}=await import('/atlas/study/exhibit-motion.js');
     const {sky}=await import('/atlas/study/environment.js');
     const T=window.W104.view.THREE||await import('three');
     const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
     c.width=288;c.height=184;
     let rigid=0,total=0;
     for(const [id,item] of Object.entries(catalog)){
       const f=features[id],kind=environment(id,item),air=sky(kind),guide={intro:true,weather:'auto',layer:'surface'};
       const director=direction(id,f,kind,zoneFor(id,f)),shots=openingShots(id,director.shots);
       if(shots.length<4||shots[0][0]!==0||shots.at(-1)[0]!==1)throw Error(id+' camera marks');
       const turn=displayTurn(T,id),hashes=new Set();
       if(turn)rigid++;
       let last;
       for(let frame=0;frame<=240;frame++){
         const t=frame/240,pose=openingPose(id,t,director.at(t,true),shots);
         if(!(pose.zoom>=.6&&pose.zoom<1.085&&Math.abs(pose.alt)<1.56&&Math.abs(pose.panX)<.175&&Math.abs(pose.panY)<.15))throw Error(id+' unsafe camera crop at '+t);
         if(last&&Math.max(Math.abs(last.az-pose.az),Math.abs(last.alt-pose.alt))>.073)throw Error(id+' cut at '+t);
         last=pose
       }
       for(const t of [0,.22,.47,.79,1]){
         guide.time=t;
         const pose=openingPose(id,t,director.at(t,true),shots);
         if(![pose.az,pose.alt,pose.panX,pose.panY,pose.zoom].every(Number.isFinite))throw Error(id+' camera pose');
         if(turn){
           turn.update(t);
           if(Math.abs(turn.matrix.determinant()-1)>1e-6||turn.label)throw Error(id+' rigid silhouette')
         }
         const stage={id,guide,az:pose.az,pitch:pose.alt,w:288,h:184,f:20*pose.zoom,x:144,y:92,extent:[10,2,3],size:10,groundOffset:0,finish:kind==='sea'?7:0,light:t===.22||t===.79};
         air.draw(g,stage);air.after(g,stage);
         const pixels=g.getImageData(0,0,288,184).data;
         let hash=0;for(let i=0;i<pixels.length;i+=572)hash=hash*17+pixels[i]|0;
         hashes.add(hash)
       }
       if(hashes.size<2)throw Error(id+' unchanging backdrop');
       total++
     }
     return {rigid,total}
   },{catalog,features});
   assert.deepEqual(broad,{rigid:10,total:114});console.log('PASS 114 camera paths and backgrounds, 10 rigid silhouettes');
   assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
