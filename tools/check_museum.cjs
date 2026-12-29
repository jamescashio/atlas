/* Exercise the new visitor paths using only local files. Optional SHOTS output. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {routes}=require('./inspect.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.env.SHOTS;
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 try{
 const p=await browser.newPage({viewport:{width:1366,height:865},acceptDownloads:true});
 const errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR_FAILED/.test(m.text()))errs.push(m.text().slice(0,300))});
 await routes(p);p.setDefaultTimeout(45000);
 const shot=async tag=>{if(out)await p.screenshot({path:path.join(out,tag+'.jpg'),quality:92})};
 async function visit(where){await p.goto('http://localhost/atlas/'+where,{waitUntil:'domcontentloaded',timeout:90000})}
 const el=s=>p.locator(s).first(),select=(s,value)=>el(s).selectOption(value),click=s=>el(s).click(),act=k=>click('#atlas-study [data-act="'+k+'"]'),wait=s=>el(s).waitFor({state:'visible'});
 const fits=async()=>assert.equal(await p.evaluate(()=>Math.max(...[document.documentElement,document.querySelector('#atlas-study')].filter(Boolean).map(n=>n.scrollWidth-n.clientWidth))<=2),true);
 await visit('p-17/?study=compare&with=a-01&view=plan&ref=car&wipe=42');
 await wait('.as-wipe');await fits();
 await el('.as-wipe').press('ArrowRight');assert.equal(await el('.as-wipe').getAttribute('aria-valuenow'),'44');
 await act('save');await shot('slider');
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('atlas.study.bookmark')));
 assert.ok(saved.includes('wipe=44')&&saved.includes('ref=car'));
 for(const g of ['person','field','car']){
   await select('.as-guide',g);await p.waitForTimeout(130);
   assert.ok(await el('.as-lane svg').evaluate(x=>x.getBoundingClientRect().width>1&&x.getBoundingClientRect().height>1));
 }
 await act('ar');await wait('.as-ar[open] .ar-file');await select('.as-ar select','1');
 assert.equal(await el('.as-ar .ar-file').evaluate(async e=>(await (await fetch(e.href)).blob()).type),'model/vnd.usdz+zip');
 await shot('room');await click('.ar-close');await act('gallery');
 await wait('.as-credit strong');await p.waitForTimeout(1350);await shot('gallery');
 await click('.as-reel [data-move="0"]');await click('.as-reel [data-move="1"]');
 await p.waitForFunction(()=>document.querySelector('.as-credit small')?.textContent.includes('P-32'));
 await click('[data-move=exit]');await wait('.as-wipe');
 await p.waitForFunction(()=>document.querySelector('.as-wipe')?.getAttribute('aria-valuenow')==='44');
 assert.equal(await el('.as-peer').inputValue(),'a-01');
 console.log('PASS physical references, divider, gallery advance/exit and AR package URL');
 await act('trace');await wait('.as-trace image');
 assert.equal(await el('.as-paper>svg').getAttribute('id'),'as-print-plan');
 await click('[data-tab=timeline]');await wait('.as-history li a');
 assert.ok(await p.locator('.as-history li').count()>=30);await shot('history');
 await el('.as-history button:text-is("Space")').click();assert.ok(await p.locator('.as-history li').count()>=4);
 await p.setViewportSize({width:390,height:844});await fits();await shot('history-mobile');
 await p.keyboard.press('Escape');await wait('.ax-bar');
 await p.waitForSelector('.ax-parts option[value="2"]',{state:'attached'});
 if(!await el('.ax-parts').isVisible())await click('.ax-bar button');
 await select('.ax-parts select','2');await wait('.ax-match');await p.waitForTimeout(1300);
 await shot('selected');assert.equal(await el('#scName').textContent(),'Canopy');
 await click('.ax-match');await wait('.as-chosen');await fits();
 await shot('drawing');await click('.as-return');await wait('#selCard:not([hidden])');
 console.log('PASS history, component to drawing and back');
 await p.setViewportSize({width:1366,height:865});
 await visit('x-04/?study=draw&drawing=ga&outline=1&part=10');await wait('.as-chosen');await wait('.as-trace image');
 assert.equal(await p.locator('.as-trace image').count(),3);await click('[data-tab=compare]');await wait('.as-caption span');
 await p.waitForTimeout(550);await shot('shuttle');
 await click('[data-tab=tour]');await wait('.as-row');
 await click('.as-row');await p.waitForFunction(()=>window.W71?.on);await p.waitForTimeout(1100);
 assert.ok(await p.evaluate(()=>W104.view.camera.zoom>1));await shot('cinema');
 await p.evaluate(()=>W71.stop(false));await p.waitForFunction(()=>W104.view.camera.zoom===1);
 await visit('a-10/?study=draw&drawing=ga&outline=1');await wait('.as-trace image');assert.equal(await p.locator('.as-trace image').count(),3);
 await click('.as-call text');await wait('.as-return');
 console.log('PASS X-37B, F-35B and chapter camera recovery');
 await visit('');await wait('.as-visits');await p.waitForTimeout(2000);await fits();await shot('register');
 assert.deepEqual(errs,[]);console.log('PASS register and browser diagnostics');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
