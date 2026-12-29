import {lens} from './lens.js?v=7';
import {button,el,chapter,features,featureUrl,report} from './guide.js?v=7';
// Each area is a fraction of the displayed model envelope, symmetric across z.
// Camera, lighting and highlight share the same clock and projection.
const zones={
 jet:[-.37,0,.08,.23,.41,.2,-.96,.23],wing:[-.02,0,.28,.51,.56,.28,.05,1.37],
 lift:[.07,.16,0,.11,.38,.13,.29,.68],fins:[-.37,.29,.17,.18,.32,.19,-1.38,.19],
 return:[0,-.25,0,.49,.32,.49,.38,-.84],air:[.09,.02,0,.45,.47,.48,.75,.61],
 nose:[.34,.04,0,.21,.4,.38,.54,.34],top:[.06,.28,0,.27,.29,.25,.6,.6],
 tail:[-.39,.01,0,.18,.5,.5,-1.16,.35],tip:[-.09,0,.425,.32,.52,.11,.32,1.02],
 lower:[.06,-.28,0,.42,.3,.42,.35,-.67],back:[-.3,0,0,.26,.43,.38,-.84,.46],
 body:[.02,.01,0,.32,.49,.47,.52,.38],hull:[0,-.21,0,.49,.33,.53,.32,.17],
 wheel:[0,-.29,.38,.5,.25,.22,.31,.07],rotor:[-.02,.17,.32,.34,.48,.25,.85,.6],
 deck:[0,.09,0,.47,.24,.48,.67,1.03],mast:[0,.31,0,.31,.32,.43,.43,.39],
 sail:[.17,.27,0,.31,.36,.33,.42,.26],bay:[0,.05,0,.21,.48,.42,.48,.89],
 bow:[.36,0,0,.18,.5,.49,.64,.31],stern:[-.405,0,0,.145,.48,.49,-1.23,.3],
 glass:[.26,.21,0,.18,.27,.21,.52,.42],front:[.32,0,0,.215,.42,.46,.89,.27]
};
export const regionKeys=Object.keys(zones);
const clamp=n=>Math.max(0,Math.min(1,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
function overlay(g,{x,y,sa,ca,se,ce,f,w,h,extent:s},guide){
 const [u,v,z,dx,dy,dz]=guide.zone,t=guide.time,kind=guide.kind;
 const point=(a,b,c)=>[x+f*(ca*a*s[0]-sa*c*s[2]),y+f*(se*(sa*a*s[0]+ca*c*s[2])-ce*b*s[1])];
 const size=Math.min(w,h),px=Math.max(1,size/540),color='#ffd18a';
 g.save();g.lineCap='round';g.lineJoin='round';
 g.lineWidth=1.65*px;g.strokeStyle=color;
 function flow(a,b,offset=0,c='#c7efff'){
   const q=(t*5+offset)%1;const between=m=>a.map((n,i)=>n+(b[i]-n)*m);
   g.globalAlpha=Math.sin(q*Math.PI)*.95;g.strokeStyle=c;g.beginPath();g.moveTo(...between(q*.74));g.lineTo(...between(q*.74+.26));g.stroke()
 }
 if(kind==='jet')for(let j=-3;j<=3;j++)flow(point(.54,.18*j,.31),point(-.64,.18*j,.31),.87*(j+3));
 if(kind==='lift'){
   for(const i of [-1,0,1]){
     flow(point(.07+i*.019,-.12,0),point(.07+i*.04,-1.14,0),.34*(i+1));
     const a=smooth((t-.24)*2.4);
     flow(point(-.405+i*.02,-.02,0),point(-.74+.27*a+i*.02,-1.03*a,0),.39*(i+1),color);
   }
 }
 if(kind==='return'||kind==='hull')for(let j=0;j<5;j++)flow(point(.5,-.17,j*.046),point(-.52,-.19,j*.085),.22*j,kind==='return'?'#ffb363':'#a6e4ff');

 const targets=guide.anchors||[[u,v,z]];g.strokeStyle=color;
 for(const [a,up,b] of targets){
   const pos=point(a,up,b);const r=size*(.033+.022*Math.sin(t*8)**2);
   g.globalAlpha=.9;g.beginPath();g.arc(...pos,r,0,Math.PI*2);g.stroke();g.globalAlpha=.4;g.beginPath();g.arc(...pos,r*1.3,0,Math.PI*2);g.stroke();
   if(kind==='fins'){g.globalAlpha=.75;g.beginPath();g.moveTo(...point(u,0,b*.66));g.lineTo(...point(u,.48,b*1.24));g.stroke()}
 }
 g.restore()
}
export function film(ctx,host,catalog,open){
 const id=ctx.id,item=catalog[id],art=el('div',null,'mx-art fx-screen'),side=el('aside',null,'fx-panel');
 const canvas=el('canvas');canvas.tabIndex=0;canvas.ariaLabel='Animated exhibit with highlighted surfaces';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),tag=el('div',id.toUpperCase()+'   /   '+(item.subject||item.name),'fx-chip');
 const eyebrow=el('small','SIGNATURE FEATURE'),title=el('h2','Loading exhibit…'),words=el('p','', 'fx-words');
 const timeline=el('input'),row=el('div',null,'fx-controls'),readout=el('output'),stat=el('p','','fx-status');
 timeline.type='range';timeline.min=0;timeline.max=1000;timeline.step=1;timeline.ariaLabel='Feature timeline';
 const main=button('Pause',()=>playing?pause():play()),reset=button('Replay',()=>{pause();seek(0);play()}),say=button('Listen',()=>{if(talking){stopVoice();return}pause();seek(0);play(true)});
 const detail=button('Inspect in 3D',()=>open('view')),source=button('Original animation',()=>chapter(ctx,entry.beat,stat)),evidence=button('Evidence',()=>open('sources'));
 const links=el('div',null,'fx-controls fx-links');
 const share=button('Copy moment',async()=>{
   pause();const url=featureUrl(id,t);
   try{await navigator.clipboard.writeText(url);stat.textContent='Link copied. It opens paused at this moment.'}
   catch{const link=el('a','Link to this moment');link.href=url;stat.replaceChildren(link);link.focus()}
 });
 stat.setAttribute('role','status');links.append(evidence,share);
 const still=el('span',null,'fx-grade');words.setAttribute('aria-live','polite');
 main.className='fx-go';row.append(main,reset,say);art.append(canvas,tag);side.append(eyebrow,title,still,words,timeline,readout,row,source,detail,links,stat);host.append(art,side);
 let engine,entry,guide,frame=0,t=0,prev=0,playing=false,closed=false,reader,talking=false,phase=-1;
 const duration=16000;
 function stopVoice(){
   if(reader){reader.onend=reader.onerror=null;reader=null;window.speechSynthesis?.cancel()}
   talking=false;say.textContent='Listen';if(playing&&!frame)frame=requestAnimationFrame(tick)
 }
 function speak(n){
   if(!talking||reader||n>1)return;
   const u=reader=new SpeechSynthesisUtterance(entry.lines[n]);u.rate=.95;u.lang='en-GB';
   const voices=window.speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.startsWith('en'));const v=voices.find(q=>q.lang==='en-GB')||voices[0];if(v)u.voice=v;
   u.onend=()=>{if(reader!==u)return;reader=null;if(playing&&!frame)frame=requestAnimationFrame(tick)};
   u.onerror=()=>{if(reader!==u)return;reader=null;stopVoice();stat.textContent='Voice unavailable. Continuing with captions.';if(playing&&!frame)frame=requestAnimationFrame(tick)};
   speechSynthesis.speak(u)
 }
 function seek(fraction){
   if(!engine||!guide)return;
   t=clamp(fraction);const n=t<.5?0:1;
   if(n!==phase){phase=n;words.textContent=entry.lines[n];if(talking)speak(n)}
   timeline.value=Math.round(t*1000);readout.textContent=(n===0?'01   /   What to watch':'02   /   Why it matters')+'  ·  '+Math.round(t*16)+' s';
   const [u,v,z,dx,dy,dz,az,alt]=guide.zone;
   const e=smooth(t/.52),d=smooth((t-.58)/.42),p=e-.7*d;
   guide.time=reduced.matches?.55:t;
   const start=entry.kind==='return'?-.5:entry.kind==='fins'?-.41:.48;
   const a=reduced.matches?az:start+(az-start)*e+.19*d,b=reduced.matches?alt:.26+(alt-.26)*p+.55*(alt-.26)*d;
   const zoom=1.025;
   engine.set({az:a,alt:b,panX:-Math.cos(a)*u*.61*p,panY:entry.kind==='lift'?-.08*p:Math.cos(b)*v*.15*p,zoom:1+(zoom-1)*p,spin:false});
 }
 function pause(){
   playing=false;main.textContent=t>=.999?'Replay':'Play';cancelAnimationFrame(frame);frame=0;prev=0;stopVoice()
 }
 function tick(now){
   frame=0;if(!playing||closed)return;
   const next=Math.min(1,t+Math.min(100,prev?now-prev:0)/duration);prev=now;
   if(reader&&((phase===0&&next>=.5)||next>=1)){prev=0;return}
   seek(next);
   if(t>=1){pause();ctx.save('seen.'+id,true);return}
   frame=requestAnimationFrame(tick)
 }
 function play(voice=false){
   if(!engine)return;
   if(t>=.999)seek(0);playing=true;main.textContent='Pause';prev=0;
   if(voice&&window.speechSynthesis){talking=true;say.textContent='Stop voice';speak(phase)}
   if(!frame)frame=requestAnimationFrame(tick)
 }
 timeline.oninput=()=>{pause();seek(+timeline.value/1000);main.textContent=t>=.999?'Replay':'Play'};
 for(const e of ['pointerdown','wheel','keydown'])canvas.addEventListener(e,pause,{passive:true});
 const visibility=()=>{if(document.hidden)pause()};document.addEventListener('visibilitychange',visibility);
 const opts={quality:ctx.read('museum-quality','auto'),kind:id==='x-04'?'orbit':item.group==='sh'||id==='x-03'?'sea':item.group==='ac'?'runway':'hangar'};
 for(const b of [main,reset,say,share,source,timeline])b.disabled=true;
 (async()=>{
   entry=(await features())[id];if(closed)return;
   const zone=zones[entry.kind]?.slice();if(!zone)throw Error('Unknown focus');
   const specific={
     'a-02':[0,0,.27,.49,.57,.32,-1.51,1.26],
     'a-04':[-.02,-.09,.3,.34,.47,.28,.47,-.41],
     'a-20':[-.21,0,.25,.32,.46,.3,.37,1.04],
     'a-23':[.025,.12,0,.12,.21,.12,-.07,.22],
     's-05':[.15,.05,.18,.38,.21,.23,.38,1.19],
     's-09':[.02,.2,0,.26,.24,.26,.41,.51],
     's-15':[-.27,.05,0,.26,.36,.37,-.3,.75],
     's-13':[0,.04,0,.43,.4,.46,.38,.34],
     'c-02':[-.03,.21,.29,.36,.35,.27,.18,.79],
     'l-01':[.12,0,0,.47,.51,.52,.1,.33],
     'l-02':[-.14,-.19,.35,.33,.41,.51,.25,-.22],
     'p-12':[-.05,-.28,.405,.51,.38,.31,.31,-.16],
     'x-02':[.02,.08,.44,.34,.82,.8,.31,.18],
     'n-02':[.01,.1,.45,.34,.72,.76,.33,.19],
     'x-03':[.21,.035,.15,.21,.23,.38,.47,.28],
     'e-02':[.015,.47,.05,.23,.11,.28,.31,.24],
     'c-04':[.33,.09,.24,.22,.53,.66,.32,.37],
     'p-01':[-.18,-.08,.1,.28,.22,.46,.47,.81],
     'p-23':[.02,-.29,.09,.27,.34,.48,.37,-.56],
     'p-32':[-.03,.08,.39,.21,.4,.18,.29,1],
     'e-03':[.35,.09,0,.21,.32,.45,.88,.33],
     'c-08':[0,-.25,.42,.49,.37,.28,.49,.08],
     'p-11':[.39,0,0,.15,.25,.17,.52,.17]
   }[id];if(specific)zone.splice(0,8,...specific);
   title.textContent=entry.title;source.textContent='Play original scene  ↗';
   still.textContent=(item.estimate?'Estimated outline   ·   ':'')+'Illustrative highlight';
   guide=opts.guide={zone,kind:entry.kind,time:0,paint:overlay};
   const e=await lens(ctx,item,canvas,opts,()=>{});
   if(closed){e.destroy();return}
   engine=e;for(const b of [main,reset,share,source,timeline])b.disabled=false;say.disabled=!window.speechSynthesis;
   const at=ctx.session.query.get('at');
   const linked=at!==null&&Number.isFinite(+at)&&+at>=0&&+at<=16;
   seek(linked?+at/16:0);
   if(linked||reduced.matches||document.hidden){pause();stat.textContent='Use Play or the slider to advance.'}else play();
   const issue=report(ctx,()=>({view:'feature',time:t,pose:engine.pose,light:opts.kind}));
   issue.ontoggle=()=>{if(issue.open)pause()};side.append(issue)
 })().catch(()=>{if(!closed){stat.textContent='Reconnect to load this feature or open the saved model.';title.textContent=item.name}});
 return ()=>{closed=true;pause();engine?.destroy();document.removeEventListener('visibilitychange',visibility)}
}
