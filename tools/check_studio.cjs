// Exercise every transition with the actual study dialog in a local browser.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{routes}=require('./inspect.cjs');
const args=process.argv.slice(2),keys=args.length?args:['a-10','a-02','l-04','x-04','s-05'];
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 try{
   const p=await b.newPage({viewport:{width:1234,height:824},reducedMotion:'reduce'});
   await routes(p);p.setDefaultTimeout(55000);
   const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.warn(String(e))});
   p.on('console',m=>{if(/shader error|Feature player|INVALID_OPERATION/i.test(m.text()))errors.push(m.text().slice(0,180))});
   const by=t=>p.getByRole('button',{name:t,exact:true}).first(),field=t=>p.locator('[aria-label="'+t+'"]').first();
   const wait=async()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const audio=await p.addInitScript(()=>{
     window.spoken=[];Object.defineProperty(speechSynthesis,'speak',{value:u=>window.spoken.push(u)});
     Object.defineProperty(speechSynthesis,'cancel',{value:()=>{}})
   });
   for(const id of keys){
     console.log('TEST',id);
     await p.goto('http://localhost/atlas/'+id+'/?study=museum&room=engineer&at=5.2',{waitUntil:'domcontentloaded',timeout:90000});
     await p.waitForFunction(()=>document.querySelector('.fx-grade')?.textContent.includes('Detailed')&&document.querySelector('.xl-stats')?.textContent);
     await p.evaluate(()=>window.activeScene=document.querySelector('.fx-screen canvas'));
     const clock=await field('Feature timeline').inputValue();
     if(await by('Play part').isVisible()){
       await by('Play part').click();const held=await field('Assembly travel').inputValue();
       await p.waitForFunction(held=>document.querySelector('[aria-label="Assembly travel"]').value!==held,held);
       await by('Pause part').click();assert.equal(await field('Feature timeline').inputValue(),clock);
       await field('Assembly travel').fill('140')
     }
     await by('Save before view').click();
     await field('Coordinated motion').fill('781');await wait();
     const canvas=p.locator('.fx-screen canvas').first();
     const left=()=>canvas.evaluate(c=>{
       const a=c.getContext('2d').getImageData(0,0,Math.floor(c.width*.46),c.height).data;
       let h=0;for(let i=0;i<a.length;i+=132)h=h*31+a[i]|0;return h
     });
     const before=await left();await canvas.press('ArrowRight');await wait();const after=await left();
     assert.notEqual(before,after,'saved pose did not rotate');
     await by('Link angles').click();await canvas.press('ArrowLeft');await wait();
     assert.equal(after,await left(),'unlinked side moved');
     await by('Swap sides').click();await wait();assert.notEqual(after,await left());
     await by('Watch').click();await by('Engineer').click();
     assert.ok(await p.evaluate(()=>activeScene===document.querySelector('.fx-screen canvas')));
     assert.equal(await by('Swap sides').getAttribute('aria-pressed'),'true');
     await by('Clear comparison').click();await by('Watch').click();
     if(id==='a-10'){
       await by('Listen').click();await p.waitForFunction(()=>spoken.length===1);
       const expected=await p.evaluate(()=>{const u=spoken[0],index=u.text.indexOf(' ')+1;u.onboundary({name:'word',charIndex:index});return u.text.slice(index)});
       await by('Pause').click();await by('Play').click();assert.equal(await p.evaluate(()=>spoken.at(-1).text),expected);
       await by('Pause').click();await by('Voice on').click();
       await p.setViewportSize({width:390,height:844});
       await by('Cinema').click();await p.waitForSelector('.xi-cinema');
       await p.locator('.xi-transport button[aria-controls="xii-settings"]').click();
       await field('Cinema speed').selectOption('.25');await field('Cinema graphics').selectOption('fine');
       await field('Cinema camera').selectOption('profile');
       await p.locator('.xii-settings .v7-levels input').first().fill('25');
       assert.equal(await p.locator('.xii-settings .v7-channel').count(),2);
       assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.xi-transport,.xii-settings,.xii-settings label')].every(e=>e.scrollWidth<=e.clientWidth+2)));
       await p.locator('.xi-transport button[aria-controls="xii-settings"]').click();
       await field('Cinema captions').click();assert.equal(await p.locator('.xi-words').isVisible(),false);
       await by('Exit cinema').click();assert.equal(await field('Playback speed').inputValue(),'.25');
       assert.equal(await field('Graphics quality').inputValue(),'fine');
       assert.equal(await p.locator('.fx-panel .v7-levels input').first().inputValue(),'25');
       await p.setViewportSize({width:1234,height:824})
     }
     assert.deepEqual(errors,[]);console.log('PASS',id,'independent motion, linked orbit, locked frame, swap and tab continuity')
   }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
