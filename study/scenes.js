// An exhibit's Three.js objects belong to its own sheet. Keep one remote
// sheet alive per consumer only until the model is released or superseded.
export function loadScene(id,signal){
 return new Promise(resolve=>{
   const frame=document.createElement('iframe');
   let poll,timer,ready=false;
   function stop(){clearInterval(poll);clearTimeout(timer);frame.onerror=null}
   function destroy(){
     stop();signal?.removeEventListener('abort',destroy);
     frame.remove();if(!ready)resolve({source:null,destroy})
   }
   if(signal?.aborted||!/^[a-z]{1,2}-\d\d$/.test(id)){destroy();return}
   function inspect(){
     try{
       const w=frame.contentWindow;
       if(!w?.W104?.view||w.W103?.held)return;
       if(w.location.pathname!=='/atlas/'+id+'/'){destroy();return}
       ready=true;stop();
       resolve({source:{W104:w.W104,GD:w.GD},destroy})
     }catch{destroy()}
   }
   signal?.addEventListener('abort',destroy,{once:true});
   frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
   frame.title='Atlas model source';frame.inert=true;
   frame.style.cssText='position:fixed!important;left:-1024px!important;top:0!important;width:560px!important;height:400px!important;pointer-events:none!important;visibility:hidden!important;border:0';
   frame.src='/atlas/'+id+'/?calm';frame.onerror=destroy;
   document.body.append(frame);
   poll=setInterval(inspect,75);timer=setTimeout(destroy,12000)
 })
}
