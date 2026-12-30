/* Build standalone, data-only museum assets for the paired and chapter players.
   Dependencies are Node and stock headless Chrome. Everything runs on loopback. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const {spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..'),folder=path.join(root,'scenes');
const catalog=require('../study/catalog.json');
const chrome=process.env.CHROME_BIN||(process.platform==='win32'?path.join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe'):
 process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'google-chrome');
const list=process.argv.slice(2),all=Object.keys(catalog);
const ids=list.length?[...new Set(list)]:all;
if(!ids.length||ids.some(id=>!all.includes(id)||!/^[a-z]{1,2}-\d\d$/.test(id)))throw Error('Choose a registered exhibit');
if(!fs.existsSync(folder))fs.mkdirSync(folder);
if(fs.lstatSync(folder).isSymbolicLink())throw Error('Build output must be a directory');
const types={'.js':'text/javascript','.json':'application/json','.css':'text/css','.html':'text/html','.bin':'application/octet-stream','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.mp3':'audio/mpeg'};
// The source constructs Three.js scenes on its 3D path. The build only
// needs object transforms and materials, never a rasterized framebuffer.
// Use a no-draw surface in the local fixture to avoid depending on a GPU.
class SceneSurface{
 constructor(){
   this.domElement=document.createElement('canvas');
   this.capabilities={getMaxAnisotropy:()=>8};
   this.info={reset(){},memory:{geometries:0,textures:0},render:{calls:0,triangles:0}};
   this.shadowMap={};this.context={isContextLost:()=>false};
 }
 getContext(){return this.context}
 setPixelRatio(){} getPixelRatio(){return 1}
 setSize(w,h){this.domElement.width=w;this.domElement.height=h}
 getSize(out){return out.set(this.domElement.width,this.domElement.height)}
 setAnimationLoop(){} dispose(){} setRenderTarget(){} getRenderTarget(){return null}
 render(){} clear(){} clearDepth(){} readRenderTargetPixels(){}
 getClearColor(color){return color.set(0)} getClearAlpha(){return 1}
 setClearColor(){} setClearAlpha(){} setScissorTest(){} setScissor(){} setViewport(){}
}
async function pack(){
 const id=location.pathname.split('/')[2];
 try{
   for(let i=0;i<250&&(!window.W104?.view||window.W103?.held);i++)await new Promise(resolve=>setTimeout(resolve,90));
   if(!window.W104?.view)throw Error('Source scene unavailable');
   console.debug('Assembling',id);
   const T=window.W104.view.THREE||await import('three');
   const [{assembly},{prepare},{getModel},{encode,decode},catalog]=await Promise.all([
     import('/atlas/study/collection.js?v=18'),import('/atlas/study/lens.js?v=18'),
     import('/atlas/study/view.js?v=18'),import('/atlas/study/bundle.js?v=18'),
     fetch('/atlas/study/catalog.json').then(r=>r.json())]);
   const extent=(await getModel(id)).extent;
   if(id==='s-05')document.dispatchEvent(new Event('atlas:place-rider'));
   const src=assembly(T,id,catalog[id].extract,extent);
   if(!src?.list?.length)throw Error('No mesh');
   const model=prepare(T,id,src.list);
   const bytes=await encode(T,id,src,model);console.debug('Encoded',id,bytes.length);
   // A published model must survive a round trip before leaving this process.
   const check=await decode(T,bytes);console.debug('Decoded',id);
   if(check.bins.size!==model.bins.size||check.geo.index.count!==model.geo.index.count||
      check.geo.attributes.position.count!==model.geo.attributes.position.count)throw Error('Geometry count changed');
   if(!check.animate)throw Error('Missing exhibit animation');
   const pos=check.geo.attributes.position.array;
   let first,changed=false;
   for(const t of [0,.17,.37,.58,.89,1]){
     check.animate(t);
     if(!pos.every(Number.isFinite))throw Error('Invalid vertex');
     if(!first)first=pos.slice();
     else if(!changed)changed=pos.some((v,i)=>v!==first[i])
   }
   if(!changed)throw Error('Frozen exhibit animation');
   const labels=check.animate(0)?.labels||[];
   if(id==='s-05'&&!labels.includes('Deck elevator'))throw Error('Missing elevator motion');
   // Some older sheets insert their three-view model measurements on
   // a 500 ms timer after the table is drawn. Index those on fast builds too.
   if(document.body.hasAttribute('data-late-table')&&!document.querySelector('#accTab .mchk')){
     await new Promise(resolve=>setTimeout(resolve,550))
   }
   const rows=selector=>Array.from(document.querySelectorAll(selector+' tr'),row=>
     Array.from(row.cells,cell=>cell.textContent.trim().replace(/\s+/g,' ')).filter(Boolean).join(' · ').slice(0,230)).filter(Boolean);
   const index=await fetch('/search/'+id,{method:'POST',body:JSON.stringify([labels,rows('#specs'),rows('#accTab')])});
   if(!index.ok)throw Error('Search index failed');
   if(!pos.every((v,i)=>v===first[i]))throw Error('Scene did not return to the first pose');
   const res=await fetch('/publish/'+id,{method:'POST',body:bytes});
   if(!res.ok)throw Error('Writing public data failed');
   const next=await res.text();if(next)location.replace('/atlas/'+next+'/?calm')
 }catch(e){
   await fetch('/failure/'+id,{method:'POST',body:String(e.message)+' '+String(e.stack).slice(0,450)})
 }
}
let origin,playwright,done=false,byteCount=0,finished=0,watchdog;
const instances=[],pending=ids.slice(),active=new Set();
function end(error){
 if(done)return;done=true;
 if(error){console.error(error);process.exitCode=1}
 clearTimeout(watchdog);
 for(const proc of instances)proc.kill();
 playwright?.close().catch(()=>{});
 server.close();server.closeAllConnections();
}
function take(){
 const id=pending.shift();
 if(id)active.add(id);
 return id||''
}
const records=new Map();
const server=http.createServer(async(req,res)=>{
 try{
   if('http://'+req.headers.host!==origin){res.writeHead(403).end();return}
   const p=new URL(req.url,origin).pathname;
   if(process.env.DEBUG_SCENES&&(!p.includes('vendor')||p.endsWith('/')))console.log(req.method,p);
   const search=/^\/search\/([a-z]{1,2}-\d\d)$/.exec(p);
   if(search&&req.method==='POST'&&req.headers.origin===origin&&active.has(search[1])){
     const chunks=[];let size=0;
     for await(const part of req){size+=part.length;if(size>65536)throw Error('Oversize index');chunks.push(part)}
     const entry=JSON.parse(Buffer.concat(chunks).toString());
     if(entry.length!==3||!entry.every(a=>Array.isArray(a)&&a.every(x=>typeof x==='string')))throw Error('Invalid index');
     records.set(search[1],entry);res.end('ok');return
   }
   const dest=/^\/(publish|failure)\/([a-z]{1,2}-\d\d)$/.exec(p);
   if(dest&&req.method==='POST'&&req.headers.origin===origin&&active.has(dest[2])){
     const id=dest[2],chunks=[];let length=0;
     for await(const part of req){length+=part.length;if(length>40000000)throw Error('Scene exceeds size budget');chunks.push(part)}
     const bytes=Buffer.concat(chunks);
     if(dest[1]==='failure')throw Error(id+' '+bytes.toString('utf8',0,550));
     if(!active.delete(id)||bytes.length<100||bytes[0]!==31||bytes[1]!==139)throw Error('Invalid scene file '+id);
     const out=path.join(folder,id+'.scene');
     if(fs.existsSync(out)&&fs.lstatSync(out).isSymbolicLink())throw Error('Unexpected link');
     fs.writeFileSync(out,bytes);byteCount+=bytes.length;finished++;
     console.log('Scene',finished+'/'+ids.length,id,bytes.length);
     res.end(take());
     if(finished===ids.length){
       if(records.size!==ids.length)throw Error('Search index incomplete');
       if(ids.length===all.length){
         const out=path.join(folder,'search.json');
         if(fs.existsSync(out)&&fs.lstatSync(out).isSymbolicLink())throw Error('Unexpected link');
         fs.writeFileSync(out,JSON.stringify(Object.fromEntries(all.map(k=>[k,records.get(k)]))));
         console.log('Indexed',records.size,'exhibits')
       }
       console.log('Validated',finished,'standalone models',Math.round(byteCount/1048576)+' MB');end()}
     return
   }
   if(req.method!=='GET'||!p.startsWith('/atlas/')){res.writeHead(404).end();return}
   const rel=decodeURIComponent(p.slice(7))+(p.endsWith('/')?'index.html':'');
   const full=path.resolve(root,rel),ext=path.extname(full);
   if(!full.startsWith(root+path.sep)||!types[ext]||!fs.existsSync(full)){res.writeHead(404).end();return}
   res.setHeader('Content-Security-Policy',"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'");
   res.setHeader('Content-Type',types[ext]);
   if(ext==='.html'){
     const html=fs.readFileSync(full,'utf8')
       .replace(/if\(!\(([pt]c)\.getContext\('webgl2'\)\|\|\1\.getContext\('webgl'\)\)\)throw 0;/g,'')
       // The no-draw surface never starts the ship's live loop. Ask its own
       // elevator routine to position the rider before exporting the scene.
       .replace('shipG.add(JET.lift);',"shipG.add(JET.lift);document.addEventListener('atlas:place-rider',()=>setElev(0,0),{once:true});")
       .replace('new THREE.WebGLRenderer(',()=> 'new ('+SceneSurface.toString()+')(')
       .replaceAll('new THREE.PMREMGenerator(', 'new (class {fromScene(){return {texture:new THREE.Texture(),dispose(){}}}dispose(){}compileCubemapShader(){}})(');
     const page=html.includes('tr.mchk')?html.replace(/<body\b/i,'<body data-late-table'):html;
     res.end(page.replace(/<\/body>/i,()=>'<script type="module">('+pack.toString()+')()</script></body>'));
   }else res.end(fs.readFileSync(full))
 }catch(err){res.writeHead(500).end();end(err)}
});
server.listen(0,'127.0.0.1',async()=>{
 origin='http://127.0.0.1:'+server.address().port;
 watchdog=setTimeout(()=>end(Error('Model build timed out after '+finished+' sheets')),360000);
 const count=Math.min(ids.length,2);
 if(process.platform==='win32'||process.env.VISUAL_PLAYWRIGHT){
   try{
     const {chromium}=require('playwright');
     playwright=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling','--disable-webgl']});
     for(let i=0;i<count;i++){
       const page=await playwright.newPage({viewport:{width:1150,height:800}});
       if(process.env.DEBUG_SCENES)page.on('console',m=>console.log(m.type(),m.text().slice(0,220)));
       const errors=new Set();
       page.on('pageerror',e=>{if(!errors.has(e.message)){errors.add(e.message);console.warn(e.message.slice(0,100))}});
       await page.goto(origin+'/atlas/'+take()+'/?calm',{waitUntil:'commit'})
     }
   }catch(e){end(e)}
   return
 }
 for(let i=0;i<count;i++){
   const temp=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-scenes-'));
   const child=spawn(chrome,['--headless','--no-first-run','--no-default-browser-check','--disable-background-networking','--mute-audio',
     '--disable-background-timer-throttling','--disable-webgl','--window-size=1150,800','--user-data-dir='+temp,origin+'/atlas/'+take()+'/?calm'],
     {stdio:'ignore',windowsHide:true});
   instances.push(child);
   child.once('error',end);child.once('exit',code=>{if(!done)end(Error('Chrome exited during export ('+code+')'))});
   child.once('close',()=>{
     if(path.dirname(temp)===path.resolve(os.tmpdir())&&path.basename(temp).startsWith('atlas-scenes-')){
       fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:400},()=>{})
     }
   })
 }
});
