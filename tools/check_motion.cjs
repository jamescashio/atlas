// Chrome component tests for the authored pivots. No screenshots, servers
// or external resources required. Pass exhibit IDs or --all for the catalog.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {routes}=require('./inspect.cjs'),catalog=require('../study/catalog.json');
const required={
 's-06':['Hull motion'],'s-13':['Mooring sway'],'p-01':['Hull motion'],
 'e-03':['Front camera bar','Display glasses','Rear pack','Helmet shell'],
 'p-03':['Roof housings','Optical heads'],'r-08':['Wing outline','Fin outline'],'r-10':['Wing outline'],
 'p-31':['Wing outline'],'a-22':['Fin outline'],'p-22':['Fin outline'],'p-23':['Fin outline'],'p-28':['Fin outline'],
 'a-10':['Lift fan door','Lift fan','Swiveling nozzle','Driveshaft'],
 'a-02':['Elevons','Split tip surfaces'],
 'l-04':['Tilting proprotors','Rotor blades'],
 'x-04':['Landing gear','Body flap','Rolling wheels','Solar array','Solar mast','Bay doors'],
 's-05':['Deck aircraft','Deck elevator','Deck panel'],
 's-04':['Mast antenna'],'s-09':['Mast antenna'],'x-03':['Mast antenna'],
 's-08':['Glide surfaces','Pod propellers'],
 'a-21':['Folding wings'],'r-09':['Folding wings'],
 'e-04':['Rotating base','Tilting head'],'p-04':['Rotating base','Tilting head'],
 'i-01':['Folding supports'],'l-11':['Support columns','Support pads'],
 'a-07':['Folding wings'],
 'a-12':['Vertical transition'],
 'a-14':['Blade hinges'],
 'l-02':['Suspension','Track links','Road wheels'],
 'l-03':['Tractor wheels','Trailer wheels'],
 'p-09':['Road wheels','Suspension'],
 'p-32':['Folding wings'],
 's-11':['Rotor','Bow planes'],
 'c-08':['Hip joints','Knees']
};
const tables=new Set('a-16 x-02 n-01 l-01 n-02 l-07 l-08 e-01 i-02 c-04'.split(' '));
const args=process.argv.slice(2);
const ids=args.includes('--all')?Object.keys(catalog):args.length?args:Object.keys(required);

async function sample({id,item}){
 const T=window.W104.view.THREE||await import('three');
 const {tracks}=await import('/atlas/study/motion.js?v=14');
 const {assembly}=await import('/atlas/study/collection.js?v=14');
 const {prepare}=await import('/atlas/study/lens.js?v=14');
 const {getModel}=await import('/atlas/study/view.js?v=14');
 const src=assembly(T,id,item.extract,(await getModel(id)).extent);
 if(!src)throw Error('Missing full geometry');
 const {geo}=prepare(T,id,src.list);
 const {position,normal,pigment}=geo.attributes;
 const live=src.list.map(d=>d.node.matrixWorld.clone());
 const pose=tracks(T,id,src,geo);
 if(!pose)return {labels:[],frames:0};
 const frames=new Set(),pins=[];
 let first,labels;
 for(const t of [0,.161,.353,.582,.764,.913,1,0]){
   const state=pose(t);
   labels=state.labels;
   for(const {label,part,point} of state.regions){
     if(!labels.includes(label)||!Number.isInteger(part)||point.length!==3||!point.every(Number.isFinite))
       throw Error('Invalid component anchor '+label)
   }
   if(labels.some(name=>!state.regions.some(region=>region.label===name)))throw Error('Missing moving region '+id);
   if(!Number.isFinite(state.height))throw Error('Invalid elevation');
   let hash=0;
   for(let i=0;i<position.array.length;i++){
     const x=position.array[i];
     if(!Number.isFinite(x+normal.array[i]+pigment.array[i]))throw Error('Invalid vertex at '+t+' / '+i);
     hash=(31*hash+Math.round(x*10000))|0
   }
   if(!first)first=position.array.slice();
   else if(!t&&!first.every((v,i)=>v===position.array[i]))throw Error('Seeking changed the original frame');
   frames.add(hash);
   const mark=state.anchors?.flat()||state.moving;
   if(mark){
     if(!mark.every(Number.isFinite))throw Error('Non-finite annotation');
     pins.push(mark.join(','))
   }
 }
 // Drive a single subtree while the rest of the scene stays at frame zero.
 // Seeking back must restore every vertex, including children of a pivot.
 for(const label of labels){
   const range=pose(0).interval(label);
   if(!(range[0]>=0&&range[1]<=1&&range[0]<range[1]))throw Error('Invalid motion span '+label);
   let moved=false;
   for(const n of [.37,.71,.119]){
     pose(0,{label,value:range[0]+n*(range[1]-range[0])});
     if(position.array.some((x,i)=>Math.abs(x-first[i])>1e-6)){moved=true;break}
   }
   pose(0);
   if(!moved)throw Error('No independent movement for '+label);
   if(!first.every((v,i)=>v===position.array[i]))throw Error('Incomplete reset for '+label)
 }
 if(src.list.some((d,i)=>!d.node.matrixWorld.equals(live[i])))throw Error('Modified the original live scene');
 return {turn:!!pose(0).turn,labels,frames:frames.size,pins:new Set(pins).size}
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 const count=ids.length;let tested=0,moving=0;
 async function run(){
   const page=await browser.newPage({viewport:{width:1100,height:770},reducedMotion:'reduce'});
   await routes(page);
   while(ids.length){
     const id=ids.shift();
     try{
       await page.goto('http://localhost/atlas/'+id+'/?calm',{waitUntil:'domcontentloaded',timeout:70000});
       await page.waitForFunction(()=>window.W104?.view&&!window.W103?.held,null,{timeout:45000});
       const {turn,labels,frames,pins}=await page.evaluate(sample,{id,item:catalog[id]});
       for(const name of required[id]||[])assert.ok(labels.includes(name),'Missing '+name);
       assert.equal(!!turn,tables.has(id),'Unexpected presentation on '+id);
       assert.ok(frames>1,'Geometry stayed still on '+id);
       if(turn)assert.equal(labels.length,0,'Rigid body must not advertise articulated parts');
       else{assert.ok(labels.length,'Missing component motion');moving++}
       if(['l-04','a-14','s-05','p-18'].includes(id))assert.ok(pins>1,'Moving anchor stayed still');
       console.log(id,frames,labels.join(', ')||'surface study');tested++
     }catch(e){console.error(id,e.message);process.exitCode=1}
   }
 }
 try{await Promise.all([run(),run()]);console.log('Checked',tested,'of',count,'including',moving,'with assembly or wave motion and',tested-moving,'rigid surface studies')}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
