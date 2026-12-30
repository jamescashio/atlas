// Isolate surface lighting from the sky and controls. By default use the
// five detailed flagship meshes. Pass --all to cover the other plates too.
const {chromium}=require('playwright'),{routes}=require('./inspect.cjs');
const catalog=require('../study/catalog.json'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const flags=['a-10','a-02','l-04','x-04','s-05'];
const out=process.env.SHOTS;
async function check({ids,items,full,snapshot}){
 const [{assembly},{getModel},{prepare},{coat}]=await Promise.all(['collection','view','lens','light'].map(f=>import('/atlas/study/'+f+'.js')));
 const T=W104.view.THREE,renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 const shader=coat(T,renderer),scene=new T.Scene(),camera=new T.OrthographicCamera(-.66,.66,.396,-.396,.01,5);
 const width=full?440:170,height=width*.6;
 renderer.setSize(width,height,false);renderer.setClearColor(0,0);
 const sheet=document.createElement('canvas'),g=sheet.getContext('2d',{willReadFrequently:true});
 sheet.width=width*3;sheet.height=height*4;
 const results=[];
 for(const id of ids){
   const model=await getModel(id),item=items[id];
   let src;
   if(full)src=assembly(T,id,item.extract,model.extent);
   else{
     const geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.BufferAttribute(model.pos,3));
     geo.setAttribute('color',new T.BufferAttribute(model.color,3));
     geo.setIndex(new T.BufferAttribute(model.indices,1));geo.computeVertexNormals();
     src={extent:model.extent,list:[{g:geo,m:{vertexColors:true,metalness:.23},mt:new T.Matrix4(),color:new T.Color(0xffffff),part:0}]};
   }
   if(!src)throw Error('Source missing '+id);
   const {extent}=src,size=Math.max(...extent),{geo}=prepare(T,id,src.list),mesh=new T.Mesh(geo,shader.material);
   mesh.frustumCulled=false;scene.add(mesh);
   const style=({'a-10':3,'a-02':2,'x-04':5})[id]||({ac:6,dr:6,sh:7,su:8,la:9,el:10,so:10,ms:11,de:11})[item.group];
   camera.near=.05*size;camera.far=4*size;
   camera.zoom=(id==='l-04'?.85:1)/size;camera.updateProjectionMatrix();
   camera.position.set(.45,.54,.88).setLength(size*2);camera.lookAt(0,0,0);
   const opts={id,style,kind:'hangar',size,extent,ultra:true,fine:true,inspect:true,part:-1,spread:0};
   let count=0;
   function frame(fields){
     shader.render(scene,camera,{...opts,...fields});
     const x=count%3*width,y=Math.floor(count/3)*height;count++;
     g.clearRect(x,y,width,height);g.drawImage(renderer.domElement,x,y);
     const p=g.getImageData(x,y,width,height).data;
     let area=0,lum=0,hash=0;
     for(let i=0;i<p.length;i+=4){
       if(p[i+3]){area++;lum+=p[i]+p[i+1]+p[i+2]}
       hash=Math.imul(hash,31)+p[i]+p[i+1]*3+p[i+2]*7+p[i+3]*17|0;
     }
     if(!area||area===width*height||!lum)throw Error('Empty render or lost alpha '+id+' '+JSON.stringify(fields));
     return {hash,area,lum}
   }
   const lighting=['studio','day','sunset','night'].map(daylight=>frame({daylight}));
   if(new Set(lighting.map(f=>f.hash)).size!==4)throw Error(id+' lighting unchanged');
   const under=frame({exposure:.5}),over=frame({exposure:1.5});
   if(!(under.lum<lighting[0].lum&&lighting[0].lum<over.lum))throw Error(id+' exposure');
   const sections=[];
   for(const sliceAxis of [0,1,2])for(const sliceReverse of [false,true]){
     const f=frame({sliceAxis,sliceReverse,guide:{cut:.5}});
     // A shallow cut can uncover back faces without changing a flying
     // wing's projected outline. Compare color as well as coverage.
     if(f.hash===lighting[0].hash)throw Error(id+' uncut axis '+sliceAxis);
     sections.push(f.hash)
   }
   if(new Set(sections).size!==6)throw Error(id+' duplicate section');
   if(snapshot){
     g.globalCompositeOperation='destination-over';g.fillStyle='#112538';g.fillRect(0,0,sheet.width,sheet.height);
     g.globalCompositeOperation='source-over';
   }
   scene.remove(mesh);geo.dispose();results.push(id)
 }
 shader.dispose();renderer.dispose();renderer.forceContextLoss();
 return {results,shot:snapshot?sheet.toDataURL('image/jpeg',.91).split(',')[1]:null}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 try{
   if(out)fs.mkdirSync(out,{recursive:true});
   const errors=[];
   const groups=flags.map(k=>[k]);
   if(process.argv.includes('--all'))groups.push(Object.keys(catalog).filter(k=>!flags.includes(k)));
   for(const ids of groups){
     const p=await b.newPage({viewport:{width:1024,height:660},reducedMotion:'reduce'}),full=ids.length===1;
     p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/Shader Error|INVALID_OPERATION|ERROR: 0:/i.test(m.text()))errors.push(m.text().slice(0,800))});
     try{
       await routes(p);p.setDefaultTimeout(85000);
       await p.goto('http://localhost/atlas/'+(full?ids[0]:'a-10')+'/',{waitUntil:'domcontentloaded'});
       await p.waitForFunction(()=>window.W104?.view&&!window.W103?.held);
       const result=await p.evaluate(check,{ids,items:catalog,full,snapshot:!!out&&full});
       assert.deepEqual(errors,[]);assert.deepEqual(result.results,ids);
       if(result.shot)fs.writeFileSync(path.join(out,ids[0]+'-light.jpg'),Buffer.from(result.shot,'base64'));
       console.log('PASS',full?ids[0]:ids.length+' plates','· lighting, exposure, section axes')
     }finally{await p.close()}
   }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
