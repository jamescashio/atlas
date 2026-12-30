// The worker only caches exhibits on an explicit save, never private pages.
let prompt,reg;
const base='/atlas/',scope='atlas-museum-v1-';
export function installed(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone}
export function prepare(){
 if(!('serviceWorker' in navigator)||window.top!==window)return;
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e});
 window.addEventListener('appinstalled',()=>{prompt=null});
 if(navigator.serviceWorker.controller||installed())connect()
}
function connect(){
 if('serviceWorker' in navigator&&!reg)reg=navigator.serviceWorker.register(base+'atlas-worker.js?v=16',{scope:base,updateViaCache:'none'}).catch(()=>null);
 return reg
}
export async function install(){
 connect();
 if(installed())return 'Atlas is installed on this device.';
 if(prompt){const p=prompt;prompt=null;await p.prompt();return (await p.userChoice).outcome==='accepted'?'Installation requested.':'Installation dismissed.'}
 return /iPad|iPhone|Macintosh/.test(navigator.userAgent)?'Open the Share menu and choose Add to Home Screen or Add to Dock where available.':'Use your browser’s Install Atlas or Add to Home Screen command if offered.'
}
export async function offline(k){
 if(!/^[a-z]{1,2}-\d\d$/.test(k)||!await connect())throw Error('Offline storage needs a secure browser with service workers enabled.');
 const worker=await navigator.serviceWorker.ready;
 if(!worker.active||!worker.scope.endsWith(base))throw Error('Offline service not ready. Reload and retry.');
 const ch=new MessageChannel();
 return new Promise((ok,no)=>{
   const timer=setTimeout(()=>{ch.port1.close();no(Error('Offline save timed out. Check the connection.'))},150000);
   ch.port1.onmessage=e=>{clearTimeout(timer);ch.port1.close();if(e.data.ok)ok();else no(Error(e.data.message||'Check storage and retry.'))};
   worker.active.postMessage({kind:'save',id:k},[ch.port2])
 })
}
export async function unpin(k){if('caches' in window)await caches.delete(scope+k)}
export async function available(){return (await caches.keys()).filter(k=>k.startsWith(scope)).map(k=>k.slice(scope.length))}
