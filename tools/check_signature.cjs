// Check the authored scene link and actual moving pictures at desktop and touch widths.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {routes}=require('./inspect.cjs'),catalog=require('../study/catalog.json'),features=require('../study/features.json');
const keys=process.argv.slice(2);if(!keys.length)keys.push(...Object.keys(catalog));
const out=process.env.SHOTS;if(out)fs.mkdirSync(out,{recursive:true});
const cpu=!!process.env.CPU;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling',...(cpu?['--disable-webgl']:[])]});
 async function run(){
   while(keys.length){
     const id=keys.shift(),f=features[id],errors=[],p=await browser.newPage({viewport:{width:1220,height:785}});
     try{
       await routes(p);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/WebGL|Failed to load resource|net::ERR/i.test(m.text()))errors.push(m.text().slice(0,90))});
       p.setDefaultTimeout(35000);
       await p.goto('http://localhost/atlas/'+id+'/?study=museum&room=feature',{waitUntil:'domcontentloaded',timeout:70000});
       await p.waitForSelector('.fx-controls button:enabled');
       const film=p.locator('.fx-panel'),canvas=p.locator('.fx-screen canvas:not(.v7-pilot)');
       assert.equal(await film.locator('h2').innerText(),f.title);
       if(!cpu){
         await p.waitForFunction(()=>!!(window.W71||window.AtlasSubTour)?.chapters?.().length);
         const cue=await p.evaluate(n=>(window.W71||window.AtlasSubTour).chapters()[n]?.title,f.beat);
         if(cue)assert.equal(cue,f.cue,'wrong scene '+cue+' vs '+f.cue);
       }
       const seek=async n=>{
         await film.locator('input[aria-label="Feature timeline"]').evaluate((s,v)=>{s.value=v;s.dispatchEvent(new Event('input'))},n);
         return canvas.evaluate(async c=>{
           await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
           const g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height).data;
           let h=0,gold=0;for(let i=0;i<d.length;i+=92){h=(h*17+d[i])|0;if(d[i]>188&&d[i]>d[i+2]*1.38)gold++}return [h,gold]
         })
       };
       const a=await seek(70),b=await seek(570);assert.notEqual(a[0],b[0],'no animation change');assert.ok(b[1]>0,'missing light');
       assert.equal(await film.locator('.fx-words').innerText(),f.lines[1]);
       if(out)await canvas.screenshot({path:path.join(out,id+'.jpg'),quality:82});
       await p.setViewportSize({width:390,height:844});
       await seek(850);
       const size=await p.evaluate(()=>{const q=document.querySelector('.mx-page');return q.scrollWidth-q.clientWidth});
       assert.ok(size<=2,'mobile overflow '+size);
       await film.locator('button.fx-go').click();await film.locator('button.fx-go').click();
       await p.locator('.mx-pages [data-room="view"]').click();await p.waitForSelector('.mx-modes');
       assert.deepEqual(errors,[]);console.log('PASS',id,f.kind,b[1])
     }catch(e){console.log('FAIL',id,e.message.slice(0,150),errors.slice(0,2));process.exitCode=1}
     finally{await p.close()}
   }
 }
 try{await Promise.all(Array.from({length:Number(process.env.PAR||2)},run))}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
