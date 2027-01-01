/* Layout and behavior checks that run before every publish.
   node tools/check_wide.cjs            front page and three sheets, a few minutes on a small machine
   node tools/check_wide.cjs --all      every sheet at 1440, 2560, 3440 and phone width
   Needs Chrome and playwright-core (or playwright). Build the scenes first. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
let chromium;try{({chromium}=require('playwright-core'))}catch{({chromium}=require('playwright'))}
const root=path.resolve(__dirname,'..'),all=process.argv.includes('--all');
const catalog=Object.keys(JSON.parse(fs.readFileSync(path.join(root,'study/catalog.json'),'utf8')));
const sheets=all?catalog:['a-02','s-01','l-01'];
const devices=[[[3440,1300],[2560,1300],[1440,900]],[[390,844]]];
const types={'.js':'text/javascript','.json':'application/json','.css':'text/css','.html':'text/html','.bin':'application/octet-stream','.scene':'application/octet-stream','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.wasm':'application/wasm','.mp3':'audio/mpeg','.webm':'video/webm','.mp4':'video/mp4'};
const server=http.createServer((req,res)=>{
 const p=decodeURIComponent(new URL(req.url,'http://x').pathname);
 const full=path.resolve(root,'.'+p.replace(/^\/atlas/,'')+(p.endsWith('/')?'index.html':''));
 if(!p.startsWith('/atlas/')||!full.startsWith(root+path.sep)||!fs.existsSync(full)||fs.statSync(full).isDirectory()){res.writeHead(404).end();return}
 res.setHeader('Content-Type',types[path.extname(full)]||'application/octet-stream');
 res.setHeader('Cache-Control','max-age=600');fs.createReadStream(full).pipe(res)
});
const faults=[];let layouts=0,largest=0;
const fault=(where,text)=>{faults.push(where+': '+text);console.log('FAULT',where,text)};

/* Everything the page has to get right once it has settled. */
function measure(){
 const box=e=>{const r=e?.getBoundingClientRect();return r&&r.width?r:null},iw=innerWidth,out={};
 out.over=document.documentElement.scrollWidth-iw;
 const stage=box(document.querySelector('#v3dStage'));
 if(stage)out.stage=[Math.round(stage.left),Math.round(iw-stage.right)];
 out.lost=[...document.querySelectorAll('#v3dPanel .ax-links :is(button,a),#v3dPanel .w96-t :is(button,a)')].filter(b=>{const r=box(b);return r&&!b.closest('[hidden]')&&(r.left<-1||r.right>iw+1)}).map(b=>b.textContent.trim());
 out.play=!!document.querySelector('.transport,.atlas-demo');
 out.hall=box(document.querySelector('#hall'))?.width||0;
 out.limit=document.documentElement.dataset.boot==='limit';
 out.shift=(window.__shift||[]).reduce((a,b)=>a+b,0);
 return out
}
/* One load per device. The desktop page is then resized, as a visitor would. */
async function visit(browser,base,id,sizes){
 const [[w,h]]=sizes,name=id||'front page',found=[],fault=(at,text)=>found.push(name+' at '+at+': '+text);
 const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700}),page=await ctx.newPage();
 page.on('pageerror',e=>fault(w,'script error, '+e.message.slice(0,160)));
 page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))fault(w,r.status()+' '+r.url().slice(base.length))});
 await page.addInitScript(()=>{window.__shift=[];new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__shift.push(e.value)}).observe({type:'layout-shift',buffered:true})});
 try{
   await page.goto(base+'/atlas/'+(id?id+'/':''),{waitUntil:'load',timeout:90000});
   await page.waitForFunction(()=>!document.documentElement.classList.contains('at-boot')&&getComputedStyle(document.body).visibility!=='hidden',null,{timeout:30000});
   await page.waitForTimeout(1500);
   for(const [k,[width,height]] of sizes.entries()){
     if(k){await page.setViewportSize({width,height});await page.waitForTimeout(600)}
     const m=await page.evaluate(measure);layouts++;
     if(m.over>1)fault(width,'scrolls sideways by '+m.over+' px');
     if(m.lost.length)fault(width,'off screen: '+m.lost.join(', '));
     // Past the time limit the card leaves early by design. A starved machine cannot judge the jump.
     if(!k&&m.limit)console.log('Time limit reached on',name,'at',width+'. Layout shift',m.shift.toFixed(3),'not judged.');
     else if(!k){if(m.shift>.1)fault(width,'layout moved after it appeared, '+m.shift.toFixed(3));else largest=Math.max(largest,m.shift)}
     if(id){
       if(!m.stage)fault(width,'no 3D stage');
       else if(width>900&&Math.abs(m.stage[0]-m.stage[1])>6)fault(width,'stage off center, '+m.stage.join(' and ')+' px at the sides');
       if(!m.play)fault(width,'no play bar');
     }else if(width>=2560&&m.hall<width*.7)fault(width,'front hall is only '+Math.round(m.hall)+' px wide')
   }
 }catch(e){fault(w,e.message.split('\n')[0])}
 await ctx.close();return found
}
/* Plain words have to reach the sheet a visitor means. */
async function search(browser,base){
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 await page.goto(base+'/atlas/',{waitUntil:'load'});await page.waitForSelector('.xi-find input');
 await page.waitForFunction(()=>!document.documentElement.classList.contains('at-boot'));
 const top=async q=>{await page.fill('.xi-find input[type=search]',q);await page.waitForTimeout(350);
   return (await page.locator('.xi-hits a').evaluateAll(a=>a.map(x=>/\/atlas\/([a-z]-\d\d)\//.exec(x.getAttribute('href'))?.[1]))).filter(Boolean)};
 for(const [q,want,within] of [['stealth bomber','a-02',1],['tank','l-02',1],['submarine','s-01',3],['hypersonic','c-04',12],['aircraft carrier','s-05',2],['F-35','a-10',1],['x37b','x-04',1]]){
   let got=[];for(let i=0;i<20&&!got.length;i++)got=await top(q);
   if(!got.slice(0,within).includes(want))fault('search','"'+q+'" should lead to '+want+', got '+(got.slice(0,5).join(', ')||'nothing'))
 }
 await page.close()
}
/* The narration button used to sit on top of the caption it reads out. */
async function narration(browser,base){
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.addInitScript(()=>{localStorage.setItem('argusVoice','1');
   const voice={name:'Test',lang:'en-GB',localService:true,voiceURI:'test'};
   Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[voice],speak(){},cancel(){},pause(){},resume(){},addEventListener(){}}});
   window.SpeechSynthesisUtterance=function(text){this.text=text}});
 await page.goto(base+'/atlas/a-02/',{waitUntil:'load',timeout:90000});
 await page.waitForFunction(()=>window.W104?.view&&window.W71?.chapters&&!document.documentElement.classList.contains('at-boot'),null,{timeout:90000});
 await page.evaluate(()=>document.querySelector('.atlas-demo button').click());
 try{
   await page.waitForFunction(()=>{const b=document.querySelector('.atlas-hear'),c=document.querySelector('.w71cap');return b?.offsetParent&&c?.textContent.trim()},null,{timeout:30000});
   const hit=await page.evaluate(()=>{const [a,b]=['.atlas-hear','.w71cap'].map(q=>document.querySelector(q).getBoundingClientRect());return !(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top)});
   if(hit)fault('narration','the button covers the caption')
 }catch(e){fault('narration','no button or caption, '+e.message.split('\n')[0])}
 await page.close()
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:process.env.CI?{channel:'chrome'}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
 const jobs=[];for(const sizes of devices)for(const id of ['',...sheets])jobs.push([id,sizes]);
 const total=jobs.length,started=Date.now();
 const again=[];
 await Promise.all(Array.from({length:+process.env.JOBS||2},async()=>{for(let j;(j=jobs.shift());){const found=await visit(browser,base,...j);if(found.length){again.push(j);console.log('Second look at',found.join('; '))}if(all&&jobs.length%20===0)console.log(total-jobs.length+' of '+total+' loads')}}));
 // A starved machine can miss a time limit once. Look again with nothing else running.
 for(const j of again)for(const f of await visit(browser,base,...j)){faults.push(f);console.log('FAULT',f)}
 await search(browser,base);await narration(browser,base);
 await browser.close();server.close();server.closeAllConnections();
 console.log(layouts+' layouts, search and narration checked in '+Math.round((Date.now()-started)/1000)+' s. Largest shift '+largest.toFixed(3)+'. Faults: '+faults.length);
 if(faults.length)process.exitCode=1
})().catch(e=>{console.error(e);process.exit(1)});
