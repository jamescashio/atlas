// Index generated at the same time as the 114 scene files.
const {chromium}=require('playwright'),{routes}=require('./inspect.cjs'),assert=require('node:assert/strict');
const cat=require('../study/catalog.json'),index=require('../scenes/search.json');
(async()=>{
 const ids=Object.keys(cat);
 assert.deepEqual(Object.keys(index),ids);
 let specs=0,components=0,facts=0;
 for(const k of ids){
   const [labels,rows,info]=index[k];components+=labels.length;specs+=rows.length;facts+=info.length
 }
 assert.ok(components>220&&specs>500);
 console.log('Search index',ids.length,components,'moving assemblies',specs,'specifications',facts,'program entries');
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-webgl']});
 try{
   const p=await b.newPage({viewport:{width:390,height:844}});await routes(p);p.setDefaultTimeout(45000);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>localStorage.setItem('atlas.study.recent',JSON.stringify(['a-10','a-01'])));
   await p.goto('http://localhost/atlas/',{waitUntil:'domcontentloaded'});
   await p.waitForSelector('.xi-recent a');
   assert.match(await p.locator('.xi-recent').textContent(),/F-35B/);
   const shelf=p.locator('.xii-shelf'),items=p.locator('.atlas-lobby > .lobby-cards > a');
   await shelf.getByText('Inside · 17').click();assert.equal(await items.count(),4);
   await shelf.getByRole('button',{name:'Next selection'}).click();
   assert.ok((await items.first().getAttribute('href')).includes('room=inside'));
   await shelf.getByText('Moving parts').click();assert.match(await items.first().getAttribute('href'),/a-10.*track=1/);
   await shelf.getByText('For you').click();assert.equal(await items.count(),4);
   const q=p.locator('.xi-find input'),result=p.locator('.xi-hits a').first();
   await q.fill('lift fan door');await p.waitForSelector('.xi-hits a');
   assert.match(await result.getAttribute('href'),/a-10.*track=1/);
   await q.fill('a-10 '+'Wing area');
   assert.match(await result.getAttribute('href'),/#specs/);
   await q.fill('x37b');assert.match(await result.getAttribute('href'),/x-04/);
   await q.fill('');const selector=p.locator('.xi-find select');
   await selector.selectOption('Interior');assert.match(await p.locator('.xi-find small[role=status]').textContent(),/^17 /);
   await q.fill('wheelhouse');assert.match(await result.getAttribute('href'),/p-29.*inside/);
   await p.goto('http://localhost/atlas/a-10/?study=museum&room=search&q=solar%20array',{waitUntil:'domcontentloaded'});
   await p.waitForSelector('.xi-hits a');assert.match(await result.getAttribute('href'),/x-04/);
   assert.ok(await p.locator('.xi-library').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
   assert.deepEqual(errors,[]);console.log('PASS personalized museum, component, spec, name, mobile search')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
