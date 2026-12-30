// Offline Playwright exercise for each gallery in the actual museum shell.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {routes}=require('./inspect.cjs');
const galleries=['a-10','a-02','l-04','x-04','s-05','a-23','a-13','s-12','s-15','p-30','e-03','a-01','a-04','a-06','s-01','c-06','p-29'];
const ids=process.argv.length>2?process.argv.slice(2):galleries;
const shots=process.env.SHOTS;if(shots)fs.mkdirSync(shots,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling']});
 async function test(){
   while(ids.length){
     const id=ids.shift(),errors=[];
     const p=await b.newPage({viewport:{width:1160,height:810},reducedMotion:'reduce'});
     try{
       await routes(p);p.setDefaultTimeout(70000);
       p.on('pageerror',e=>errors.push(e.message));
       p.on('console',m=>{if(/shader error|invalid_operation|gallery unavailable/i.test(m.text()))errors.push(m.text().slice(0,250))});
       await p.addInitScript(()=>document.addEventListener('atlas:inside-ready',e=>window.readyRoom=e.detail));
       await p.goto('http://localhost/atlas/'+id+'/?study=museum&room=inside',{waitUntil:'domcontentloaded'});
       await p.waitForSelector('.ix-stops button');
       assert.deepEqual(await p.evaluate(()=>window.readyRoom),{id,interior:true},errors.join(' '));
       const fits=()=>p.evaluate(()=>[...document.querySelectorAll('.mx-page,.ix-field,.ix-room')].every(x=>x.scrollWidth<=x.clientWidth+2));
       assert.ok(await fits());
       const shot=async key=>{
         const pic=await p.locator('.ix-mount').screenshot({type:'jpeg',quality:84});
         if(shots)fs.writeFileSync(shots+'/'+id+'-'+key+'.jpg',pic);
         assert.ok(pic.length>3800,'empty '+id+' '+key);return pic
       };
       const views=new Set();
       for(let i=0;i<3;i++){
         await p.locator('.ix-stops button').nth(i).click();
         views.add((await shot(i)).length)
       }
       assert.equal(views.size,3);
       await p.locator('.ix-stops button').first().click();
       const range=p.locator('.ix-field input');
       await range.fill('2');const a=await shot('closed');await range.fill('97');const c=await shot('open');
       assert.ok(!a.equals(c),'unchanged slider');
       if(['a-10','a-02','l-04','a-23','e-03','a-01','a-04','a-06','c-06','p-29'].includes(id)){
         await p.locator('.ix-stops button').nth(1).click();
         const before=await shot('before');await p.getByText('Play displays',{exact:true}).click();
         await p.waitForTimeout(850);await p.getByText('Pause displays',{exact:true}).click();
         assert.ok(!before.equals(await shot('after')),'stationary displays')
       }
       const run=p.getByText('Play movement',{exact:true});
       if(await run.isVisible()){
         await p.locator('.ix-stops button').nth(2).click();
         await range.fill('51');await run.click();
         await p.waitForFunction(()=>Math.abs(+document.querySelector('.ix-field input').value-51)>5);
         await p.getByText('Pause movement',{exact:true}).click();
         const value=await range.inputValue();await p.waitForTimeout(175);
         assert.equal(await range.inputValue(),value,'pause drift');
         await range.fill('95');await shot('movement')
       }
       await p.setViewportSize({width:390,height:844});await p.locator('.ix-stops button').first().click();
       assert.ok(await fits(),'mobile overflow');await shot('phone');
       await p.locator('.ix-actions button').first().click();await p.waitForSelector('.ix-chip:text("MODEL SECTION")');
       assert.deepEqual(errors,[]);console.log('PASS',id,'· views, slider, mobile, section')
     }catch(e){console.error('FAIL',id,e.message.slice(0,320),errors);process.exitCode=1}
     finally{await p.close()}
   }
 }
 try{await Promise.all(Array.from({length:Math.max(1,Number(process.env.PAR)||2)},test))}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
