// Check geometry, continuity under motion and the dense-mesh fallback.
const assert=require('node:assert/strict');
(async()=>{
 const T=await import('../vendor/three@0.185.1/build/three.core.min.js');
 const {refine}=await import('../study/refine.js');
 const sphere=new T.SphereGeometry(1,18,14),n=sphere.attributes.position.count;
 sphere.setAttribute('groupID',new T.Uint8BufferAttribute(new Uint8Array(n).fill(1),1));
 const original=sphere.attributes.position.array.slice(),macro=refine(T,sphere,1,0);
 assert.ok(macro.geometry.index.count>sphere.index.count);
 const p=macro.geometry.attributes.position,v=new T.Vector3();
 for(let i=n;i<p.count;i++)assert.ok(Math.abs(v.fromBufferAttribute(p,i).length()-1)<.01);
 assert.deepEqual(sphere.attributes.position.array,original);
 const a=p.array.slice();sphere.translate(2,0,0);macro.update();
 for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getX(i)-a[i*3]-2)<1e-5);
 assert.equal(refine(T,sphere,0,0),undefined);
 assert.equal(refine(T,{attributes:{position:{count:180000}}},0,0),undefined);
 console.log('PASS curved edges, unchanged source, pose updates and inspection budget',n,p.count)
})().catch(e=>{console.error(e);process.exitCode=1})
