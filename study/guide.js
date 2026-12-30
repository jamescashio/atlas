let register;
export const catalog=()=>register??=fetch("/atlas/study/catalog.json?v=20").then(r=>r.json()).catch(e=>{register=null;throw e});
let data;
export const features=()=>data??=fetch('/atlas/study/features.json?v=22').then(r=>{if(!r.ok)throw Error('Guide unavailable');return r.json()}).catch(e=>{data=null;throw e});
export function el(tag,text,cls){
 const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x
}
export function button(text,fn,cls){const b=el('button',text,cls);b.type='button';b.onclick=fn;return b}
export function chapter(ctx,n,note){
 const tour=ctx.chapters(),btn=document.getElementById('tourBtn');
 if(!tour?.chapters?.()[n]||!btn||btn.disabled){note.textContent='The original scene is unavailable in this renderer. Try the illustrated feature.';return}
 document.getElementById('atlas-study')?.close();tour.startAt=n;btn.click();if(!tour.on)tour.startAt=0;
 requestAnimationFrame(()=>ctx.jump(document.getElementById('v3dPanel')))
}
export function featureUrl(id,t){
 return 'https://cashio.us/atlas/'+id+'/?study=museum&room=feature&at='+Number((t*16).toFixed(3))
}
export function report(ctx,get){
 const wrap=el('details',null,'fx-report'),head=el('summary','Report visual issue'),details=el('textarea'),feedback=el('p');
 details.placeholder='What did you notice?';details.ariaLabel='Issue description';details.maxLength=700;details.rows=3;
 const build=()=>{
   const info=get(),sheet=info.sheet||ctx.id;
   const url=info.view==='feature'?featureUrl(sheet,info.time):'https://cashio.us/atlas/'+sheet+'/?study=museum&mode='+info.view+'&light='+info.light;
   return {sheet,url,...info,screen:[innerWidth,innerHeight,devicePixelRatio],description:details.value.trim()}
 };
 const save=button('Save report',()=>{const a=el('a');a.download='atlas-'+ctx.id+'-review.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(build(),null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000);feedback.textContent='Report saved on this device. Nothing was sent.'});
 const copy=button('Copy',async()=>{try{await navigator.clipboard.writeText(JSON.stringify(build(),null,2));feedback.textContent='Copied with the current camera angle.'}catch{feedback.textContent='Use Save report instead.'}});
 wrap.append(head,details,save,copy,feedback);return wrap
}
export function installCue(ctx){
 const stage=document.querySelector('#v3dStage'),bar=document.querySelector('.ax-bar');if(!stage||!bar||stage.querySelector('.fx-badge'))return;
 const watch=()=>{ctx.session.tab='museum';ctx.session.room='feature';ctx.open()};
 const b=document.querySelector('.pg-switch [data-pg-mode=studio]');if(!b)return;
 features().then(data=>{
   const f=data[ctx.id];if(!f)return;
   b.title='Studio · '+f.title;
   const badge=button('',watch,'fx-badge');badge.hidden=true;
   badge.append(el('small','SIGNATURE FEATURE'),el('strong',f.title));stage.append(badge);
   let timer;
   const sync=e=>{clearTimeout(timer);badge.hidden=e.detail!==f.beat;
     if(!badge.hidden){badge.getAnimations().forEach(a=>a.cancel());if(!matchMedia('(prefers-reduced-motion:reduce)').matches)badge.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],{duration:450});timer=setTimeout(()=>badge.hidden=true,6500)}
   };
   addEventListener('atlas-chapter',sync);
 }).catch(()=>{})
}
