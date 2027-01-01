/* Offline pre-publish checks. Runs stock headless Chrome in a new temporary
   profile. Only the local copies of the public Atlas files are served. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os');
const {spawn}=require('node:child_process');
const {readLabels}=require('./check_drawings.cjs');
const root=path.resolve(__dirname,'..'),file=path.join(__dirname,'projections.json');
const catalog=require('../study/catalog.json');
const update=process.argv.includes('--record');
if(update&&process.env.CI)throw Error('Review reference images locally.');
const chrome=process.env.CHROME_BIN||(process.platform==='win32'?path.join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe'):
 process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'google-chrome');

async function visual(){
 const {getModel}=await import('/atlas/study/view.js'),{project}=await import('/atlas/study/project.js');
 const catalog=await (await fetch('/atlas/study/catalog.json')).json();
 const canvas=document.createElement('canvas');canvas.width=192;canvas.height=128;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const results={},angles=[[0,0],[0,Math.PI/2],[Math.PI/2,0],[.93,.48]];
 for(const id of Object.keys(catalog)){
   const data=await getModel(id),[length,height,width]=data.extent;
   results[id]=[];
   for(const [az,alt] of angles){
     const dx=length*Math.abs(Math.cos(az))+width*Math.abs(Math.sin(az));
     const dy=height*Math.abs(Math.cos(alt))+Math.abs(Math.sin(alt))*(width*Math.abs(Math.cos(az))+length*Math.abs(Math.sin(az)));
     ctx.clearRect(0,0,192,128);
     project(canvas,data,96,64,192,128,Math.min(182/dx,118/dy),az,alt);
     const {data:p}=ctx.getImageData(0,0,192,128);
     const blocks=new Uint32Array(96),rgb=[0,0,0];let count=0;
     for(let i=0;i<p.length;i+=4){
       if(!p[i+3])continue;
       const x=i/4%192,y=Math.floor(i/768);count++;
       if(!x||!y||x===191||y===127)throw Error(id+' touches the frame');
       blocks[(y>>4)*12+(x>>4)]++;
       for(let k=0;k<3;k++)rgb[k]+=p[i+k];
     }
     if(count<18)throw Error(id+' blank projection');
     results[id].push(btoa(String.fromCharCode(...blocks.map(n=>Math.min(255,n)),...rgb.map(v=>Math.round(v/count)))));
   }
 }
 return results;
}
async function page(){
 const send=async data=>fetch('/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 try{
   const models=await visual();
   await send({models});
   const keys=Object.keys(models);
   const summary={count:0,labels:0,compared:0,overlays:0,sheets:0,flagged:[]};
   const {trace,drawingScale}=await import('/atlas/study/view.js?v=22');
   const {compareDrawing,rankOutlines,assessOutline,dimensionCheck}=await import('/atlas/study/reference.js?v=22');
   const scores={};
   const catalog=await (await fetch('/atlas/study/catalog.json')).json();
   const f=document.createElement('iframe');f.width=1280;f.height=840;
   document.body.append(f);
   for(const [i,k] of keys.entries()){
     if(!(i%20))await send({progress:i});
     const wait=new Promise(r=>f.onload=r);
     f.src='/atlas/'+k+'/?calm';await wait;
     const win=f.contentWindow;
     for(let n=0;n<80&&!(win.__setUnits&&win.document.querySelector('.panel .scroller svg text'));n++)await new Promise(r=>setTimeout(r,50));
     if(!win.__setUnits)throw Error(k+' did not load');
     // The Pages build covers a page with a title card while the sheet is put
     // together. Labels under it are hidden, so measure what a visitor first sees.
     for(let n=0;n<140&&win.document.documentElement.classList.contains('at-boot');n++)await new Promise(r=>setTimeout(r,50));
     win.__setUnits('imp',true);
     const r=await win.checkLabels();
     const invalid=win.document.querySelector('.panel .scroller svg :is([d*="NaN"],[x="NaN"],[y="NaN"],[points*="NaN"],[transform*="NaN"],[cx="NaN"],[cy="NaN"])');
     if(invalid)throw Error(k+' invalid drawing coordinate in '+invalid.closest('svg').id+' / '+invalid.tagName);
     const entry=catalog[k];
     if(entry.reg){
       const ids=entry.reg==='ft'?['plan','side']:entry.reg==='elev'?['ga','plan']:[entry.drawing||'ga'];
       const output=document.createElement('div');
       for(const name of ids){
         const svg=win.document.getElementById(name);
         if(!svg||!(drawingScale(svg,entry)>0))throw Error(k+' lacks drawing scale for '+name);
         try{
           const clear=await trace({id:k,registration:entry},svg,output,()=>true);
           if(!output.querySelector('.as-trace image[href^="data:image/png"]'))throw Error('empty outline');
           clear();
           summary.overlays++;
         }catch(e){throw Error(k+' / '+name+' could not draw the model outline. '+e.message)}
       }
       summary.sheets++
     }
     if(!entry.referenceOverlap){
       const guide=entry.outlineGuide;
       const check=await dimensionCheck(k);
       if(['x-03','e-02'].includes(k)&&!(check?.model>0&&check.reference>0&&check.source))
         throw Error(k+' missing published dimension check');
       if(!guide?.note||!guide.title||!win.document.getElementById(guide.drawing)?.matches('.panel .scroller svg'))
         throw Error(k+' missing comparison guidance or alternative drawing')
     }
     if(catalog[k].referenceOverlap){
       const fit=await compareDrawing(win.document,k,catalog[k]);
       if(!fit||!Number.isFinite(fit.score+fit.modelOnly+fit.drawingOnly)||Math.abs(fit.score+fit.modelOnly+fit.drawingOnly-1)>1e-6)
         throw Error(k+' missing or inconsistent silhouette areas');
       if(fit.area&&!(fit.share>0&&fit.share<=1))throw Error(k+' invalid difference region');
       if(['a-14','a-16','c-04','l-11'].includes(k)&&!(fit.dimension?.reference>0&&fit.dimension.model>0))
         throw Error(k+' missing projected dimension comparison');
       if(['a-16','c-04','l-11'].includes(k)&&!(fit.photoGuide?.href.startsWith('https://')&&fit.photoGuide.label&&fit.photoGuide.note))
         throw Error(k+' missing photo guidance');
       if(k==='l-05'&&(!fit.dimension?.source||Math.abs(fit.dimension.model-fit.dimension.reference)>.02))
         throw Error('Carrier length does not match the published check. Verify the selected truck.');
       if(entry.referenceOverlap<.90){
         for(const layer of ['model','drawing','both']){
           fit.paint(layer,layer==='both');
           const {canvas}=fit;
           if(!canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.some(value=>value))
             throw Error(k+' empty review layer '+layer)
         }
       }
       if(entry.sideOverlap){
         const side=await compareDrawing(win.document,k,entry,1);
         const result=assessOutline({referenceOverlap:entry.sideOverlap},side?.score??null);
         if(['missing','regression'].includes(result.status))throw Error(k+' secondary side view '+result.status)
       }
       scores[k]=fit.score;
       summary.compared++
     }
     if(!r.total||!r.n||r.mode!=='met')throw Error(k+' missing labels');
     summary.count+=r.total;summary.labels+=r.n;
     for(const mode of ['imp','met'])for(const m of r[mode]){
       // Allow small platform-dependent font differences. The stricter local
       // drawing test remains available for fine overlaps on the design host.
       for(const [a,b] of m.pairs){
         const dx=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
         if(dx>Math.max(6,.45*Math.min(a.w,b.w)))summary.flagged.push([k,m.id,mode,a.t,b.t]);
       }
       for(const a of m.clip)summary.flagged.push([k,m.id,mode,'edge',a.t]);
     }
   }
   summary.audit=rankOutlines(catalog,scores);
   await send({summary});
 }catch(e){await send({error:String(e).slice(0,400)})}
}
function compare(models){
 const names=Object.keys(catalog);
 if(!names.every(k=>models[k]?.length===4))throw Error('Incomplete projections');
 if(update){fs.writeFileSync(file,JSON.stringify(models,null,1)+'\n');return}
 const previous=JSON.parse(fs.readFileSync(file));
 const changes=[];
 for(const k of names)models[k].forEach((s,i)=>{
   const a=Buffer.from(s,'base64'),b=Buffer.from(previous[k]?.[i]||'','base64');
   if(b.length!==99||a.length!==99)throw Error('Missing reference '+k);
   const delta=Array.from(a,(v,j)=>Math.abs(v-b[j]));
   const area=delta.slice(0,96).reduce((x,y)=>x+y,0);
   if(area>8||Math.max(...delta)>3)changes.push(k+' '+['side','plan','front','angled'][i]+' ('+area+' pixels)');
 });
 if(changes.length)throw Error('Changed projections. Inspect before recording a new baseline. '+changes.join(', '));
 console.log(names.length*4+' projection checks passed');
}
const fixture='<!doctype html><body><script type="module">'+visual.toString()+'\n('+page.toString()+')()</script>';
const types={'.js':'text/javascript','.json':'application/json','.css':'text/css','.html':'text/html','.bin':'application/octet-stream'};
let browser,playwright,timeout,origin,done=false,seen=false;
function end(err){
 if(done)return;done=true;
 if(err){console.error(err);process.exitCode=1}
 clearTimeout(timeout);browser?.kill();playwright?.close();server.close();server.closeAllConnections();
}
const server=http.createServer(async(req,res)=>{
 try{
   if('http://'+req.headers.host!==origin){res.writeHead(403).end();return}
   const url=new URL(req.url,origin),p=url.pathname;
   if(p==='/report'&&req.method==='POST'&&req.headers.origin===origin){
     let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>200000)throw Error('Oversize report')}
     const data=JSON.parse(raw);res.end('ok');
     if(data.error)throw Error(data.error);
     if(data.progress!=null){console.log('Inspecting drawing set',data.progress+1);return}
     if(data.models){compare(data.models);seen=true;return}
     const s=data.summary;
     if(s.overlays!==142||s.sheets!==111)throw Error('Expected 142 overlays on 111 sheets, got '+s.overlays+' on '+s.sheets);
     console.log(s.overlays+' drawing overlays on '+s.sheets+' sheets');
     if(s.compared!==109)throw Error('Expected 109 model and drawing comparisons, got '+s.compared);
     const projected=Object.values(catalog).filter(a=>a.referenceSource==='cad').length;
     const profiles=Object.values(catalog).filter(a=>a.referenceSource==='profile').length;
     if(projected!==11||profiles!==1)throw Error('Check same-source comparison labels');
     for(const k of ['a-14','l-05'])if(!catalog[k]?.sideOverlap)throw Error('Missing side comparison for '+k);
     console.log((s.compared-projected-profiles)+' drawing comparisons, '+projected+' CAD projections and '+profiles+' shared profile check');
     const rows=s.audit||[],flags=rows.filter(r=>r.status==='review'||r.status==='regression');
     const unsupported=rows.filter(r=>r.status==='unavailable').length;
     if(rows.length!==Object.keys(catalog).length||unsupported+s.compared!==rows.length||rows.some(r=>r.status==='missing'))
       throw Error('Incomplete silhouette audit');
     console.log(unsupported+' sheets without a matched outline. '+flags.length+' suggested for review, largest discrepancy first.');
     for(const {id,score,drop,status} of flags)console.log(id,status,(100*score).toFixed(1)+'% overlap, change '+(-100*drop).toFixed(1)+' pp');
     if(rows.some(r=>r.status==='regression'))throw Error('Silhouette overlap below baseline by more than 3 percentage points');
     if(!seen||s.count!==606||s.flagged.length){
       for(const item of s.flagged.slice(0,100))console.error('Drawing label',JSON.stringify(item));
       throw Error('Drawing review counted '+s.count+' drawings and '+s.flagged.length+' label problems');
     }
     console.log(s.count+' drawings and '+s.labels+' horizontal labels checked in both units');end();return;
   }
   res.setHeader('Content-Security-Policy',"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'");
   if(p==='/'){res.setHeader('Content-Type','text/html;charset=utf-8');res.end(fixture);return}
   if(!/^\/atlas\/(?:[a-z]{1,2}-\d\d\/|(?:study|sheet)\.js|(?:study|vendor|plates)\/[\w@./-]+)$/.test(p)||p.includes('..')){res.writeHead(404).end();return}
   const full=path.join(root,p.slice(7),p.endsWith('/')?'index.html':'');
   const ext=path.extname(full);
   if(!types[ext]||!fs.existsSync(full)){res.writeHead(404).end();return}
   res.setHeader('Content-Type',types[ext]+';charset=utf-8');
   if(ext==='.html'){
     const source=fs.readFileSync(full,'utf8');
     res.end(source.replace('</head>','<script>window.checkLabels='+readLabels.toString()+'</script></head>'));
   }else res.end(fs.readFileSync(full));
 }catch(e){res.end();end(e)}
});
server.listen(0,'127.0.0.1',async()=>{
 origin='http://127.0.0.1:'+server.address().port;
 timeout=setTimeout(()=>end(Error('Visual check timed out')),600000);
 if(process.platform==='win32'||process.env.VISUAL_PLAYWRIGHT){
   try{
     const {chromium}=require('playwright');
     playwright=await chromium.launch({channel:'chrome',args:['--disable-webgl','--mute-audio','--disable-background-timer-throttling']});
     const p=await playwright.newPage({viewport:{width:1320,height:980}});
     p.on('pageerror',e=>{if(process.env.DEBUG_VISUAL)console.warn(e.message.slice(0,90))});
     await p.goto(origin+'/');
   }catch(e){end(e)}
   return;
 }
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-render-'));
 browser=spawn(chrome,['--headless','--disable-webgl','--disable-background-networking','--disable-background-timer-throttling','--no-first-run','--no-default-browser-check','--mute-audio','--window-size=1320,980','--user-data-dir='+tmp,origin+'/'],{stdio:['ignore','ignore',process.env.DEBUG_VISUAL?'inherit':'ignore'],windowsHide:true});
 browser.once('error',end);browser.once('exit',code=>{if(!done)end(Error('Chrome quit before checks completed ('+code+')'))});
 browser.once('close',()=>{
   if(path.dirname(tmp)===path.resolve(os.tmpdir())&&path.basename(tmp).startsWith('atlas-render-')){
     fs.rm(tmp,{recursive:true,force:true,maxRetries:4,retryDelay:400},()=>{});
   }
 });
});
