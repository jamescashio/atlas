/* Exercise the actual service worker, offline navigation, tour sequencing
   and export in an isolated Chrome profile using only the current checkout. */
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const home=path.resolve(__dirname,'..');
const types={'.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.html':'text/html','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.bin':'application/octet-stream','.mp3':'audio/mpeg'};
const policy="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; object-src 'none'";
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'),s=url.pathname;
 if(!s.startsWith('/atlas/')||s.includes('..'))return res.writeHead(404).end();
 const file=path.join(home,s.slice(7),s.endsWith('/')?'index.html':''),type=types[path.extname(file)];
 if(!type||!file.startsWith(home+path.sep)||!fs.existsSync(file))return res.writeHead(404).end();
 res.writeHead(200,{'content-type':type+'; charset=utf-8','content-security-policy':policy,'cache-control':'no-cache'});
 fs.createReadStream(file).pipe(res)
});
const out=process.env.SHOTS;if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/atlas/',b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 try{
 const c=await b.newContext({acceptDownloads:true,viewport:{width:1440,height:900}}),p=await c.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(65000);
 const shot=async name=>{if(out)await p.screenshot({path:out+'/'+name+'.jpg',quality:91})};
 // Simulate voice completion under deterministic control. Native speech is muted.
 await p.addInitScript(()=>{window.spoken=[];window.cancelled=0;Object.defineProperty(window.speechSynthesis,'speak',{value:u=>window.spoken.push(u)});Object.defineProperty(window.speechSynthesis,'cancel',{value:()=>window.cancelled++})});
 const click=s=>p.locator(s).first().click(),act=s=>click('[data-v="'+s+'"]'),room=s=>click('button[data-room="'+s+'"]');
 const go=url=>p.goto(base+url,{waitUntil:'domcontentloaded',timeout:90000});
 const text=t=>p.getByRole('button',{name:t,exact:true}).first().click();
 const wait=s=>p.waitForSelector(s,{state:'visible'});
 await go('a-01/?study=museum');
 await p.waitForFunction(()=>document.querySelector('.mx-cap small')?.textContent.includes('Detailed'));
 const client=await c.newCDPSession(p);await client.send('Page.enable');
 const mf=await client.send('Page.getAppManifest');assert.ok(mf.data&&JSON.parse(mf.data).icons.length===2,'manifest');console.log('PASS manifest with two icon sizes',mf.errors.length);
 for(const env of ['day','night','orbit','hangar']){await p.selectOption('.mx-light',env);await p.waitForTimeout(340);await shot(env)}
 await p.selectOption('.mx-quality','fine');await p.selectOption('.mx-layers','1');await act('zoom');await p.waitForTimeout(470);await shot('magnify');await act('reset');await p.waitForTimeout(1200);
 await click('#atlas-study [data-mode=blue]');await p.waitForTimeout(950);await p.locator('.mx-art canvas').press('ArrowRight');
 assert.equal(await p.locator('#atlas-study [data-mode=model]').getAttribute('aria-pressed'),'true');await act('reset');await p.waitForTimeout(980);
 const pending=p.waitForEvent('download');await act('photo');const d=await pending;const raw=fs.readFileSync(await d.path());
 assert.equal(raw.readUInt32BE(16),3840);assert.equal(raw.readUInt32BE(20),2160);assert.ok(raw.length>150000);
 console.log('PASS lighting, magnification and 4K export',raw.length);
 await act('kiosk');await wait('#atlas-study.mx-kiosk');await act('hold');await act('next');
 await p.waitForFunction(()=>document.querySelector('.mx-cap b')?.textContent.includes('A-02'));
 await act('exit');await p.waitForFunction(()=>document.querySelector('.mx-cap b')?.textContent.includes('A-01'));
 console.log('PASS fullscreen kiosk and original exhibit recovery');
 await room('map');await p.selectOption('.mx-page select[aria-label="Country or joint program"]','tr');await shot('map');
 await p.selectOption('.mx-page select[aria-label="Events through year"]','2024');assert.ok(await p.locator('.mx-entry[href*="p-17"]').count());
 await room('sources');await click('.mx-overlap summary');await wait('.mx-overlap canvas');
 assert.match(await p.locator('.mx-overlap p').innerText(),/9\d\.\d% overlap/);await shot('sources');assert.ok(await p.locator('.mx-kv a[href*="af.mil"]').count());
 await room('tours');await shot('tours');await p.locator('.mx-tours button').first().click();await p.waitForFunction(()=>window.spoken.length>0);
 await p.waitForTimeout(1200);await shot('route');
 await p.evaluate(()=>window.spoken.at(-1).onend());await p.waitForFunction(()=>window.spoken.length===2);
 await text('Pause');await text('Continue');await p.waitForFunction(()=>window.spoken.length===3);await text('Next');
 await p.waitForFunction(()=>window.spoken.length===4);await text('All tours');
 assert.equal(await p.locator('.mx-tours button:text-is("Resume")').count(),1);console.log('PASS map, direct source link, voice completion, pause, resume and multi-exhibit visits');
 let total=0;
 const tours=await p.locator('.mx-tours article').count();assert.equal(tours,4);
 for(let n=0;n<tours;n++){
   const card=p.locator('.mx-tours article').nth(n);
   await card.locator('button').last().click();
   await wait('.mx-route button');
   const steps=await p.locator('.mx-route button').count();
   for(let j=0;j<steps;j++){
     await p.waitForFunction(()=>typeof window.spoken.at(-1)?.onend==='function'&&window.spoken.at(-1).text===document.querySelector('.mx-speech')?.textContent);
     assert.equal(await p.locator('.mx-route button').nth(j).getAttribute('aria-pressed'),'true');
     assert.match(await p.locator('.mx-tour .mx-cap small').innerText(),/Gold/i);
     total++;
     if(j<steps-1)await text('Next');
     else await p.evaluate(()=>window.spoken.at(-1).onend())
   }
   await wait('.mx-tour button:text-is("Replay")');await text('All tours');
 }
 assert.equal(total,16);console.log('PASS all',total,'stops and completions on',tours,'tours');
 await room('shelf');await p.fill('.mx-page input','Test visit');await text('Create with A-01');
 assert.ok(await p.locator('.mx-entry').count());
 await text('Save A-01');await p.waitForFunction(()=>/Saved 1|Check storage|Reconnect|Could not|Offline storage|failed/i.test(document.querySelector('.mx-note')?.textContent));
 const note=await p.locator('.mx-note').innerText();assert.match(note,/Saved 1/);await shot('shelf');
 await p.evaluate(()=>localStorage.setItem('atlas.fav',JSON.stringify(['A-01','X-04'])));
 await text('Save favorites');await p.waitForFunction(()=>document.querySelector('.mx-note')?.textContent.includes('Saved 2'));
 await p.waitForFunction(()=>navigator.serviceWorker.controller);await c.setOffline(true);
 await go('x-04/?study=museum&mode=xray');await wait('#atlas-study [data-mode=xray][aria-pressed=true]');await p.waitForFunction(()=>document.querySelector('.mx-cap small')?.textContent.includes('Detailed'));
 await go('');
 await wait('a[href*="a-01"]');await p.locator('main a[href*="a-01"]').first().click();await wait('.mx-art canvas');
 await p.waitForFunction(()=>document.querySelector('.mx-cap small')?.textContent.includes('Detailed'));
 await act('drawing');await wait('.as-trace image');await p.locator('.as-close').click();await wait('.ax-museum');
 console.log('PASS offline launch, saved full detail and original drawings');assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
