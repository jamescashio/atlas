// Decode the actual standalone files. No GPU or live data required.
// Run node tools/check_finish.cjs [a-10 ...] after building the scenes.
const {chromium}=require('playwright'),{routes}=require('./inspect.cjs');
const ids=process.argv.slice(2);
if(!ids.length)ids.push(...Object.keys(require('../study/catalog.json')));
async function inspect(id){
 const T=await import('/atlas/vendor/three@0.185.1/build/three.module.min.js');
 const {decode}=await import('/atlas/study/bundle.js');
 const response=await fetch('/atlas/scenes/'+id+'.scene');
 if(!response.ok)throw Error('Missing model');
 const {geo,animate}=await decode(T,new Uint8Array(await response.arrayBuffer()));
 try{
   const {position:p,uv,props,groupID:group}=geo.attributes;
   let paint=0,deck=0;
   for(let i=0;i<p.count;i++){
     const kind=props.getZ(i);
     if(kind<2)continue;
     if(kind===2)deck++;else paint++;
     if(!uv||!Number.isFinite(uv.getX(i)+uv.getY(i)))throw Error('Missing or invalid texture coordinate');
     if(kind===3&&(uv.getX(i)<0||uv.getX(i)>1||uv.getY(i)<0||uv.getY(i)>1))throw Error('Paint outside image');
   }
   if(paint||deck){
     const image=geo.userData.deck?.image;
     const limit=deck?4096:1024;
     if(!image||!image.width||!image.height||Math.max(image.width,image.height)>limit)throw Error('Missing or oversized paint map')
   }
   if(['a-10','a-02','x-04','s-05','l-04'].includes(id)&&!paint)throw Error('Flagship paint missing');
   if(['s-05','s-06','p-18','c-02','c-06'].includes(id)&&!deck)throw Error('Deck paint missing');
   if(id==='x-04'){
     // The tiled tail below the body is the rectangular flap. Its forward
     // edge must stay on the hinge while the rear edge deflects freely.
     const edges=[[],[]];
     animate(0);
     for(let i=0;i<p.count;i++)if(props.getZ(i)===1&&group.getX(i)===3&&p.getY(i)<0){
       if(Math.abs(p.getX(i)+3.82)<.001)edges[0].push(i);
       if(Math.abs(p.getX(i)+4.46)<.001)edges[1].push(i)
     }
     if(edges.some(e=>!e.length))throw Error('Flap not found');
     const midpoint=e=>e.reduce((v,i)=>v.add(new T.Vector3().fromBufferAttribute(p,i)),new T.Vector3()).divideScalar(e.length);
     const initial=edges.map(midpoint);
     let travel=0;
     for(let i=0;i<=100;i++){
       animate(i/100);
       if(midpoint(edges[0]).distanceTo(initial[0])>.0005)throw Error('Detached body flap');
       travel=Math.max(travel,midpoint(edges[1]).distanceTo(initial[1]))
     }
     if(!(travel>.08&&travel<.11))throw Error('Incorrect flap deflection')
   }
   for(const t of [0,.33,.81,1,.27,0]){
     animate?.(t);
     if(!p.array.every(Number.isFinite))throw Error('Non-finite mesh after seek')
   }
   return {paint,deck}
 }finally{geo.dispose()}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--disable-webgl','--mute-audio']});
 try{
   const page=await b.newPage();await routes(page);
   const host='http://localhost/atlas/check-finish/';
   await page.route(host,r=>r.fulfill({body:'<!doctype html>',contentType:'text/html'}));await page.goto(host);
   let painted=0,decks=0;
   for(const id of ids){
     try{
       const {paint,deck}=await page.evaluate(inspect,id);
       if(paint)painted++;if(deck)decks++
     }catch(e){throw Error(id+' '+e.message)}
   }
   console.log({checked:ids.length,painted,decks})
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
