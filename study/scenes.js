// Secondary models come from same-origin binary assets built from the sheets.
// Missing or unavailable assets leave the compact model visible.
export async function loadScene(id,signal){
 const request=new AbortController();
 const destroy=()=>request.abort();
 const fallback={source:null,destroy};
 if(signal?.aborted||!/^[a-z]{1,2}-\d\d$/.test(id))return fallback;
 signal?.addEventListener('abort',destroy,{once:true});
 const timer=setTimeout(destroy,20000);
 try{
   const response=await fetch('/atlas/scenes/'+id+'.scene?v=20',{signal:request.signal,mode:'same-origin',redirect:'error'});
   if(!response.ok)return fallback;
   const bytes=new Uint8Array(await response.arrayBuffer());
   return bytes.length&&!request.signal.aborted?{source:{bytes},destroy}:fallback
 }catch{return fallback}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',destroy)}
}
