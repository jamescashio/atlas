/* node tools/check_exhibits.cjs [sheet codes]. Serve the checkout through
   Playwright. Exercise the native model, then reflow it to a phone width. */
const {chromium}=require('playwright');
const {routes}=require('./inspect.cjs');
const list=process.argv.slice(2);
if(!list.length)list.push(...Object.keys(require('../study/catalog.json')));
function layout(){
 const el=s=>document.querySelector(s),rect=s=>el(s).getBoundingClientRect();
 const t=rect('.w96-t'),c=rect('#v3dStage'),d=rect('#v3dDock'),q=rect('.ax-bar'),s=rect('.ax-studio');
 const issues=[],check=(ok,msg)=>{if(!ok)issues.push(msg)};
 check(t.bottom<=c.top+1,'title over viewer');
 check(c.height>200&&c.width>230&&el('#v3dCanvas canvas')?.width>0,'missing canvas');
 check(innerWidth>900?Math.abs(c.top-d.top)<2&&d.left>=c.right-1:d.top>=c.bottom-1,'control placement');
 check(s.left>=t.left&&s.right<=t.right+1,'studio button');
 check(q.left>=c.left&&q.right<=c.right&&q.y>=c.top,'toolbar');
 check(document.documentElement.scrollWidth<=innerWidth+1,'page overflow');
 check(!document.body.innerText.includes('3D diagnostic:'),'viewer error');
 check(!!el('.ax-compare'),'sheet comparison');
 const fs=el('.kit-fs')?.getBoundingClientRect();
 if(fs?.width)check(q.right<=fs.left||q.bottom<=fs.top||fs.bottom<=q.top,'fullscreen overlap');
 check(el('.ax-camera select').options.length>1,'camera choices');
 return issues;
}
async function controls(){
 const el=s=>document.querySelector(s),frame=()=>new Promise(requestAnimationFrame);
 const [parts,data]=document.querySelectorAll('.ax-bar button');
 const issues=[];
 for(const [button,key] of [[parts,'parts'],[data,'data']]){
   if(!button){issues.push(key+' missing');continue}
   for(const expected of [true,false]){
     button.click();await frame();await frame();
     if(button.getAttribute('aria-pressed')!==String(expected))issues.push(key+' button '+expected);
     if(key==='data'){
       const hud=getComputedStyle(el('#v3dStage>.hud'));
       if((hud.visibility!=='hidden'&&hud.display!=='none'&&hud.opacity!=='0')!==expected)issues.push('telemetry '+expected);
     }else{
       const hidden=el('#lblSeg [data-lbl="0"],#v3dDock [data-lab="off"]');
       if(hidden?.getAttribute('aria-pressed')===String(expected))issues.push('native labels '+expected);
     }
   }
 }
 return issues;
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 try{
  async function worker(){
   while(list.length){
    const id=list.shift(),errors=[];
    const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
    page.on('pageerror',e=>errors.push(e.message.slice(0,120)));
    try{
     await routes(page);
     await page.goto('http://localhost/atlas/'+id+'/?calm',{waitUntil:'domcontentloaded',timeout:90000});
     await page.waitForFunction(()=>window.W104?.view&&!window.W103?.held&&document.querySelector('.ax-bar'),null,{timeout:45000});
     await page.waitForTimeout(300);
     await page.waitForSelector('.ax-parts select option:nth-child(2)',{state:'attached',timeout:8000});
     const wide=await page.evaluate(layout),actions=await page.evaluate(controls);
     await page.setViewportSize({width:390,height:844});
     await page.waitForTimeout(350);
     const narrow=await page.evaluate(layout);
     const count=await page.evaluate(async()=>{
       const el=s=>document.querySelector(s),part=el('.ax-parts select'),label=el('.ax-bar button');
       label.click();await new Promise(requestAnimationFrame);
       part.selectedIndex=1;part.dispatchEvent(new Event('change'));
       await new Promise(requestAnimationFrame);
       const card=el('#selCard'),title=el('#scName');
       if(card.hidden||!title.textContent.trim()||part.value!==el('#scNum').textContent.trim())throw Error('Component selection');
       for(const node of [card,part,el('.ax-parts')]){
         const r=node.getBoundingClientRect();if(r.width<10||r.left<0||r.right>innerWidth+1)throw Error('Component placement');
       }
       if(el('.w36-gh')?.offsetWidth)throw Error('Instructions covering selection');
       return part.options.length-1;
     });
     if(wide.length||actions.length||narrow.length||errors.length)process.exitCode=1;
     console.log(JSON.stringify({id,wide,actions,narrow,errors,count}));
    }catch(e){process.exitCode=1;console.log(JSON.stringify({id,errors,failure:e.message.slice(0,180)}))}
    finally{await page.close()}
   }
  }
  await Promise.all(Array.from({length:Number(process.env.PAR)||2},worker));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
