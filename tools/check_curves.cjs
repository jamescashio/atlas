// Geometry regression tests. Pass --browser for the authored exhibit assemblies.
const assert=require('node:assert/strict');
(async()=>{
 const T=await import('../vendor/three@0.185.1/build/three.core.min.js');
 const {smoothParts}=await import('../study/curves.js');
 function edges(g){
   const q=g.index.array,map=new Map();
   for(let i=0;i<q.length;i+=3)for(let j=0;j<3;j++){
     const a=q[i+j],b=q[i+(j+1)%3],k=Math.min(a,b)+'/'+Math.max(a,b);
     if(a!==b)map.set(k,(map.get(k)||0)+1)
   }
   return map
 }
 const open=g=>Array.from(edges(g)).filter(([,n])=>n===1).map(([key])=>key).sort();
 const sphere=new T.SphereGeometry(2,18,12),drum=new T.CylinderGeometry(2,2,5,16);
 const mt=new T.Matrix4().makeRotationY(.28),v=new T.Vector3();
 for(const g of [sphere,drum]){
   const p=g.attributes.position,n=p.count;
   const flags=Uint8Array.from({length:n},(_,i)=>i>n*.6?1:0);
   g.setAttribute('aT',new T.BufferAttribute(flags,1));
   const box=new T.Box3();
   for(let i=0;i<n;i++)box.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(mt));
   const d={g,mt,box},before=g.index.array.slice(),list=[d],added=smoothParts(T,list);
   assert(added>0&&added<=Math.ceil(n*.24));assert.notEqual(d.g,g);
   assert.deepEqual(before,g.index.array);
   assert.equal(d.g.index.count,g.index.count+6*added);
   assert.deepEqual(open(d.g),open(g),'a seam was split or a crack introduced');
   assert.deepEqual(d.g.groups.map(t=>t.materialIndex),g.groups.map(t=>t.materialIndex));
   if(g.groups.length)assert.equal(d.g.groups.reduce((s,t)=>s+t.count,0),d.g.index.count);
   for(const [key,a] of Object.entries(g.attributes)){
     const b=d.g.attributes[key];assert.equal(b.count,n+added);
     assert.deepEqual(a.array,b.array.slice(0,a.array.length));
     assert(b.array.every(Number.isFinite))
   }
   for(let i=n;i<n+added;i++){
     assert(Math.abs(v.fromBufferAttribute(d.g.attributes.normal,i).length()-1)<1e-5);
     v.fromBufferAttribute(d.g.attributes.position,i);
     if(g===sphere)assert(Math.abs(v.length()-2)<.016);
     assert(box.distanceToPoint(v.applyMatrix4(mt))<1e-5)
   }
   assert.equal(smoothParts(T,list),0)
 }
 const deform=sphere.clone();deform.attributes.position.setUsage(T.DynamicDrawUsage);
 const skipped=[{g:deform},{g:new T.BoxGeometry()},{g:sphere,node:{isLine:true}},{g:sphere,node:{isSkinnedMesh:true}},{g:drum.toNonIndexed()}];
 assert.equal(smoothParts(T,skipped),0);
 const big=Array.from({length:400},()=>({g:sphere}));
 assert(smoothParts(T,big)<=6400);
 console.log('PASS curved edges, seam continuity, groups, source attributes, bounds and assembly limits');
 if(!process.argv.includes('--browser'))return;
 const {chromium}=require('playwright'),{routes}=require('./inspect.cjs'),catalog=require('../study/catalog.json');
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 try{
   const page=await browser.newPage({reducedMotion:'reduce'});await routes(page);
   const ids=process.argv.includes('--all')?Object.keys(catalog):['a-10','a-02','l-04','x-04','s-05','l-03'];
   for(const id of ids){
     await page.goto('http://localhost/atlas/'+id+'/?calm',{waitUntil:'domcontentloaded'});
     await page.waitForFunction(()=>window.W104?.view&&!window.W103?.held,null,{timeout:30000});
     const result=await page.evaluate(async({id,spec})=>{
       const T=W104.view.THREE||await import('three');
       const [{assembly},{getModel},{smoothParts}]=await Promise.all(['collection','view','curves'].map(k=>import('/atlas/study/'+k+'.js')));
       const src=assembly(T,id,spec,(await getModel(id)).extent);
       if(!src)throw Error('No assembly '+id);
       const old=src.list.map(d=>d.g),start=performance.now(),count=smoothParts(T,src.list),ms=Math.round(performance.now()-start);
       const v=new T.Vector3();
       let extra=0;
       src.list.forEach((d,i)=>{
         if(d.g===old[i])return;
         if(d.node.geometry===d.g)throw Error('Changed source');
         const p=d.g.attributes.position;
         for(let j=old[i].attributes.position.count;j<p.count;j++){
           const point=v.fromBufferAttribute(p,j).applyMatrix4(d.mt);
           if(!(d.box.distanceToPoint(point)<.0001))throw Error('Moved bounds');
           extra++
         }
       });
       if(count!==extra||count>6400)throw Error('Bad budget');
       return {id,count,ms}
     },{id,spec:catalog[id].extract});
     console.log(result)
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
