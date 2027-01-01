/* Scope and cache keys are deliberately restricted to public Atlas files. */
const root='/atlas/',shared='atlas-shared-v1',prefix='atlas-museum-v1-';
const known=k=>/^[a-z]{1,2}-\d\d$/.test(k);
const resources=['offline.html','atlas.webmanifest','atlas-192.png','atlas-512.png','study.js','sheet.js','rollout.js','scenes/search.json',
 ...['folio.js','quesst.js','focus.js','folio.css','playback.js','movie.js','finish.js','panels.js','companion.js','companion.css','studio.js','studio.css','hangar.js','hangar.css','craft.js','curves.js','pegasus.css','pegasus-sheet.css','pegasus-museum.css','pegasus.js','pegasus-home.css','pegasus-wordmark.svg','figtree-latin.woff2','phase12.css','galleries.js','evidence.css','cabins.js','annex.js','dynamics.js','finder.css','finder.js','fixtures.js','flight-effects.js','globe.css','globe.js','phase11.css','quiz.css','quiz.js','theater.js','refine.js','workshop.js','phase10.css','generations.js','passport.js','passport.css','floor.js','floor.css','inside.js','roomcut.js','linked.js','museum9.css','moment.js','director.js','director.css','duet.js','duet.css','documentary.js','documentary.css','scenes.js','recording.js','bundle.js','exhibit-motion.js','calibrate.js','calibrate.css','interiors.js','nav.css','parts.js','environment.js','cockpit.js','motion.js','soundstage.js','cinema.js','catalog.json','main.js','history.js','exhibit.js','exhibit.css','project.js','plate.js','display.js','ar.js','study.css','view.js','collection.js','museum.js','light.js','visit.js','access.js','lens.js','guide.js','hall.js','research.js','roomtone.js','milestones.json','feature.js','features.json','reference.js','land.svg'].map(f=>'study/'+f)];
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const allowed=p=>p.startsWith(root)&&!p.includes('..');
async function files(cache,names){
 const queue=[...new Set(names)];
 async function run(){
   while(queue.length){
     const u=queue.shift(),r=await fetch(u,{cache:'reload',credentials:'omit'});
     if(!r.ok||r.redirected||r.type!=='basic')throw Error('Could not save '+u.split('/').pop());
     await cache.put(u,r)
   }
 }
 await Promise.all([run(),run(),run(),run()])
}
let refresh;
async function save(id){
 const json=await fetch(root+'study/cache-files.json',{cache:'reload',credentials:'omit'});
 if(!json.ok)throw Error('Reconnect to save offline exhibits.');
 const {vendor,posters}=await json.json();
 if(!Object.hasOwn(posters,id))throw Error('Unknown exhibit');
 const common=await caches.open(shared);
 if(!refresh)refresh=files(common,[...resources,...vendor].map(n=>root+n).filter(allowed)).catch(e=>{refresh=null;throw e});
 await refresh;
 const personal=await caches.open(prefix+id);
 try{
   const more=['plates/'+id+'.bin','og/'+id+'.jpg',posters[id]].filter(Boolean).map(n=>root+n).filter(allowed);
   await files(personal,more);
   await files(personal,[root+id+'/'])
 }catch(e){if(!await personal.match(root+id+'/'))await caches.delete(prefix+id);throw e}
}
self.addEventListener('message',e=>{
 if(!e.source?.url?.startsWith(self.location.origin+root)||!e.ports[0]||e.data?.kind!=='save'||!known(e.data.id))return;
 e.waitUntil(save(e.data.id).then(()=>e.ports[0].postMessage({ok:true}),err=>e.ports[0].postMessage({ok:false,message:err.message})))
});
async function fallback(req,p){
 const id=p.match(/^\/atlas\/(?:og\/|plates\/)?([a-z]{1,2}-\d\d)(?:\/|\.bin|\.jpg)$/)?.[1];
 const r=await caches.match(req,{ignoreSearch:true,...(id?{cacheName:prefix+id}:{})});
 if(r)return r;
 if(req.mode==='navigate'){
   const shell=await caches.match(root+'offline.html',{cacheName:shared});
   if(shell)return shell
 }
 return Response.error()
}
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),p=u.pathname;
 if(e.request.method!=='GET'||u.origin!==location.origin||!allowed(p)||e.request.headers.has('range'))return;
 if(e.request.mode!=='navigate'&&!/^\/atlas\/(?:(?:vendor|study|img|plates|og)\/|(?:study|sheet)\.js$|atlas[-.])/.test(p))return;
 e.respondWith(fetch(e.request).catch(()=>fallback(e.request,p)))
})
