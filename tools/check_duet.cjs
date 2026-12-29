// A muted, local-only test of the linked comparison. CPU=1 uses software.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {routes}=require('./inspect.cjs'),stories=require('../study/features.json');
const cpu=!!process.env.CPU,all=process.argv.includes('--all');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling',...(cpu?['--disable-webgl']:[])]});
 try{
   const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'}),errs=[],scenes=new Set();
   p.on('response',r=>{if(r.ok()&&r.url().includes('/atlas/scenes/'))scenes.add(new URL(r.url()).pathname)});
   p.setDefaultTimeout(60000);await routes(p);p.on('pageerror',e=>errs.push(e.message));
   const sides=p.locator('.dy-heading select'),first=sides.first(),second=sides.last();
   const timeline=p.locator('.dy-line input'),stage=p.locator('.dy-stage'),go=p.locator('.dy-play');
   const frame=()=>p.evaluate(async()=>{
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
     return Array.from(document.querySelectorAll('.dy-stage canvas'),c=>{
       const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
       let h=0;for(let i=0;i<data.length;i+=124)h=17*h+data[i]|0;return h
     })
   });
   const wait=async(a,b)=>{
     await p.waitForFunction(({a,b,cpu})=>{
       const nodes=[...document.querySelectorAll('.dy-info')];
       return nodes.length===2&&nodes.every(el=>el.textContent.includes(cpu?'Software':'Detailed'))&&
         [...document.querySelectorAll('.dy-heading select')].every((s,i)=>s.value===(i?b:a))
     },{a,b,cpu});
     assert.deepEqual(await p.locator('.dy-caption h2').allInnerTexts(),[stories[a].title,stories[b].title])
   };
   const linked=async(a,b)=>{
     await wait(a,b);
     await timeline.fill('170');const x=await frame();
     await timeline.fill('580');const y=await frame();
     assert.ok(x[0]!==y[0]&&x[1]!==y[1],'both frames must change at '+b);
     assert.deepEqual(await p.locator('.dy-caption p').allTextContents(),[stories[a].lines[1],stories[b].lines[1]]);
     assert.equal(+await timeline.inputValue(),580)
   };
   const select=(label,value)=>p.locator('[aria-label="'+label+'"]').selectOption(value);
   await p.goto('http://localhost/atlas/a-10/?study=museum&room=duet&with=a-02',{waitUntil:'domcontentloaded'});
   await linked('a-10','a-02');
   assert.equal(await go.innerText(),'Play');
   assert.equal(await first.locator('option').count(),114);assert.equal(await second.locator('option').count(),114);
   assert.ok(await second.locator('option[value="a-10"]').isDisabled());
   const x=await frame(),r=await stage.last().boundingBox();
   await p.mouse.move(r.x+80,r.y+85);await p.mouse.down();await p.mouse.move(r.x+140,r.y+120,{steps:4});await p.mouse.up();
   const y=await frame();assert.ok(x.every((v,i)=>v!==y[i]),'shared drag');
   assert.equal(await p.locator('[aria-label="Linked camera"]').inputValue(),'manual');
   for(const k of ['front','rear','plan','side','under','three','orbit'])await select('Linked camera',k);
   for(const k of ['xray','flow','clean','surface'])await select('Comparison overlay',k);
   await select('Comparison speed','0.25');await go.click();await p.waitForTimeout(1100);await go.click();
   const slowed=+await timeline.inputValue();assert.ok(slowed>580&&slowed<639,'quarter speed '+slowed);
   await p.locator('[aria-label="Next shared frame"]').click();
   assert.ok(Math.abs(1000/480-(+await timeline.inputValue()-slowed))<.01);
   await p.locator('[aria-label="Swap exhibits"]').click();await wait('a-02','a-10');
   await p.locator('[aria-label="Swap exhibits"]').click();await wait('a-10','a-02');
   console.log('PASS linked rotation, shared movement and captions, overlays, swap, slow motion and frame stepping');
   for(const width of [320,390,820,990,1440]){
     await p.setViewportSize({width,height:width===820?390:850});await p.waitForTimeout(250);
     const broken=await p.evaluate(()=>[...document.querySelectorAll('.dy-player,.dy-views,.dy-tools,.mx-page,.dy-heading,article .dy-caption')].filter(el=>el.scrollWidth>el.clientWidth+3).map(el=>el.className));
     assert.deepEqual(broken,[],width+' layout');
     if(width===390){await p.locator('.dy-captions').click();assert.ok(await p.locator('.dy-caption p').last().isVisible())}
     if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'-'+width+'.jpg',quality:87})
   }
   console.log('PASS stacked phones, landscape, tablet and desktop');
   if(all)await p.setViewportSize({width:1090,height:725});
   const keys=all?Object.keys(stories).filter(k=>k!=='a-10'&&k!=='a-02'):['l-04','x-04','s-05','s-08'];
   for(const k of keys){
     await second.selectOption(k);await linked('a-10',k);
     if(all)console.log('PASS',k)
   }
   await first.selectOption('a-02');await linked('a-02',keys.at(-1));
   if(cpu)assert.equal(scenes.size,0);
   else for(const k of ['a-02',...keys])assert.ok(scenes.has('/atlas/scenes/'+k+'.scene'),'missing scene '+k);
   await p.locator('.mx-pages [data-room=view]').first().click();await p.waitForSelector('.mx-modes');
   assert.equal(await p.locator('.dy-stage canvas').count(),0);assert.deepEqual(errs,[]);
   console.log('PASS',keys.length+2,'exhibits including all five flagships, two secondary models and scene cleanup')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
