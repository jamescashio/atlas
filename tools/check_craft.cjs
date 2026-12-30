// Exercise the five extra assemblies against their live constructors.
// Requires Playwright and Chrome. The fixtures never navigate off loopback.
const {chromium}=require('playwright'),{routes}=require('./inspect.cjs');
const ids=process.argv.slice(2);
if(!ids.length)ids.push('a-10','a-02','l-04','x-04','s-05');
async function check(key){
 const T=W104.view.THREE||await import('three'),catalog=await fetch('/atlas/study/catalog.json').then(r=>r.json());
 const a=catalog[key].extract,root=a.landing?W104.landingView():[W104.scenes].flat()[0].children[a[0]];
 root.updateWorldMatrix(true,true);
 const {detailCraft}=await import('/atlas/study/craft.js');
 const snapshot=()=>{const keys=[];root.traverse(o=>keys.push(o.uuid));return keys.join(',')};
 const before=snapshot(),start=performance.now(),details=detailCraft(T,key,root);
 const ms=Math.round(performance.now()-start);
 if(!details||snapshot()!==before)throw Error('Source hierarchy changed or empty result');
 let parts=new Set(),moving=0,vertices=0,meshes=0,interior=0;
 const inverse=root.matrixWorld.clone().invert(),v=new T.Vector3(),bounds=new T.Box3();
 details.traverse(o=>{
   if(!o.isMesh)return;
   const {part,pivot,inside}=o.userData.gallery;
   if(!pivot?.isObject3D||!Number.isInteger(part)||part<0||part>6)throw Error('Bad attachment');
   if(inside)interior++;
   if(pivot!==root)moving++;
   parts.add(part);meshes++;
   const mat=inverse.clone().multiply(o.matrixWorld),p=o.geometry.attributes.position;
   vertices+=p.count;
   for(let i=0;i<p.count;i++)bounds.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(mat))
 });
 const dims=[...bounds.min.toArray(),...bounds.max.toArray()].map(v=>+v.toFixed(3));
 const limits={'a-10':[0,-1,-5.35,15.6,2.5,5.35],'a-02':[-30.5,0,-76,30.5,15,76],
   'l-04':[-1,-3,-14,16,12,14],'x-04':[0,root.userData.groundY,-2.28,8.92,1.65,2.28],'s-05':[0,-12,-43,337,64,43]}[key];
 if(dims.some((v,i)=>!Number.isFinite(v)||(i<3?v<limits[i]:v>limits[i])))throw Error('Out of bounds '+dims);
 if(vertices<300||vertices>30000||!moving||!interior||parts.size<2)throw Error('Unexpected assembly size '+JSON.stringify({vertices,moving,interior,parts:[...parts]}));
 // Test the integration too. Any added moving surface should have the
 // same animation ID as its original pivot and survive arbitrary seeks.
 const [{assembly},{getModel},{prepare},{tracks}]=await Promise.all([
   import('/atlas/study/collection.js'),import('/atlas/study/view.js'),
   import('/atlas/study/lens.js'),import('/atlas/study/motion.js')
 ]);
 const src=assembly(T,key,a,(await getModel(key)).extent),{geo}=prepare(T,key,src.list);
 const motion=tracks(T,key,src,geo),added=src.list.filter(d=>d.node.userData.gallery?.pivot);
 if(added.length!==meshes||!motion)throw Error('Gallery integration missing');
 const ids=geo.attributes.movingID,xyz=geo.attributes.position;
 const pose=motion(0),links=new Set();
 for(const label of pose.labels){
   pose.select(label);
   for(const d of added)if(ids.getX(d.start))links.add(d)
 }
 const movingSheets=Array.from(links);
 if(!movingSheets.length)throw Error('No animated details');
 const initial=xyz.array.slice();
 let traveled=false;
 for(const t of [.68,.91,.23,.35,1,0]){
   motion(t);
   for(const d of movingSheets){
     for(let i=d.start*3;i<(d.start+d.g.attributes.position.count)*3;i++){
       const delta=Math.abs(xyz.array[i]-initial[i]);
       if(!Number.isFinite(delta)||(!t&&delta>.00001))throw Error('Detail detached on seek');
       if(delta>.00001)traveled=true
     }
   }
 }
 if(!traveled)throw Error('Frozen assembly');
 geo.dispose();
 return {key,meshes,vertices,interior,attached:moving,animated:movingSheets.length,ms,dims}
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 try{
   const page=await browser.newPage({viewport:{width:1200,height:800},reducedMotion:'reduce'});await routes(page);
   for(const key of ids){
     await page.goto('http://localhost/atlas/'+key+'/?calm',{waitUntil:'domcontentloaded'});
     await page.waitForFunction(()=>window.W104?.view&&!window.W103?.held,null,{timeout:40000});
     console.log(await page.evaluate(check,key))
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
