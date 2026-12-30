import {el,button,features,report} from './guide.js?v=14';
import {surface,graphics,getModel} from './view.js?v=14';
import {ambientMusic} from './soundstage.js?v=14';
import {roomtone} from './roomtone.js?v=14';
const clip=(x,a,b)=>Math.max(a,Math.min(b,x));
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const order=['ac','dr','de','sh','su','la','el','so','ms'];
const names=['Flight','Uncrewed flight','Space & defense','Ships','Undersea','Robotics & vehicles','Electronic systems','Equipment','Flight systems'];
function banner(T,k,name){
 const c=document.createElement('canvas');c.width=1024;c.height=180;
 const g=c.getContext('2d');g.textAlign='center';
 g.fillStyle='#efc477';g.font='600 33px monospace';g.fillText(k.toUpperCase().split('').join(' '),512,49);
 g.fillStyle='#e7f1f9';g.font='bold 67px system-ui';g.fillText(name,512,135,998);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
function gallery(T,renderer,keys,catalog){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.035,96);
 scene.background=new T.Color(0x102438);scene.fog=new T.FogExp2(0x16314a,.027);
 scene.add(new T.HemisphereLight(0xe0f4ff,0x84909e,2.1));
 for(const [x,y,z,c,i] of [[-5,8,4,0xfff5da,2.55],[5,4,-7,0x93cdff,3.3],[0,1,6,0xd2e8ff,.48]]){
   const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)
 }
 const base=new T.Group(),stand=new T.Group();scene.add(base,stand);
 const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),materials=new Map();
 function box(parent,x,y,z,w,h,d,c,glow=false){
   const key=c+'-'+glow;let m=materials.get(key);
   if(!m){m=glow?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,metalness:.33,roughness:.71});materials.set(key,m)}
   const mesh=new T.Mesh(cube,m);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);parent.add(mesh);return mesh
 }
 const long=keys.length*12+56,mid=keys.length*6-6;
 box(base,mid,-.1,2,long,.2,36,0x213547);
 box(base,mid,9,3,long,.24,32,0x192a3e);
 box(base,mid,4,-6.3,long,9,.2,0x102439);
 for(const z of [-5.5,3.8,4.1,7,10,13]){
   box(base,mid,.008,z,long,.008,.022,z===4.1?0xffc876:0x46627b,true);
   if(z!==4.1)box(base,mid,8.62,z,long,.06,.12,0xe4f3ff,true)
 }
 const shadow=document.createElement('canvas');shadow.width=shadow.height=128;
 const pen=shadow.getContext('2d'),r=pen.createRadialGradient(64,64,8,64,64,64);r.addColorStop(0,'#020b16ef');r.addColorStop(1,'#02091700');pen.fillStyle=r;pen.fillRect(0,0,128,128);
 const tex=new T.CanvasTexture(shadow),shadowM=new T.MeshBasicMaterial({map:tex,depthWrite:false,transparent:true});
 function shade(group,size,y){
   const o=new T.Mesh(plane,shadowM);o.scale.set(size,size*.71,1);o.rotation.x=-Math.PI/2;o.position.y=y;group.add(o)
 }
 const deck=new Map();
 function remove(n){
   const slot=deck.get(n);if(!slot)return;
   slot.model?.dispose();slot.sign.material.map.dispose();slot.sign.material.dispose();base.remove(slot.node);deck.delete(n)
 }
 function bay(n){
   if(deck.has(n))return deck.get(n);
   const node=new T.Group();node.position.x=n*12;base.add(node);
   box(node,0,3.9,-6.15,11.6,8.9,.16,0x0e2237);
   box(node,-6,4.45,-1,.24,8.9,10,0x273b4e);
   box(node,-5.85,4.45,3.99,.052,8.83,.025,0xffd08b,true);
   box(node,-6,8.4,7,.38,.42,27,0x263950);
   box(node,-6,.012,9,.025,.01,17,0x536e7f,true);
   box(node,0,6.9,-6,10,.028,.04,0x65a5d1,true);
   box(node,0,4.91,-6,6,.012,.03,0x49637c,true);
   for(let i=-4;i<=4;i++)box(node,i*1.24,3,-5.98,.022,3.6,.024,0x2b4358);
   for(const s of [-1,1]){
     box(node,s*3.85,7.94,0,2.6,.1,3.7,0x52677a);
     box(node,s*3.85,7.85,0,2.43,.09,3.55,0xb8d7eb,true);
     box(node,s*4.8,2.6,-5.85,.075,4.2,.075,0x85cbf1,true);
   }
   box(node,0,.15,0,9.6,.3,6.8,0x122331);
   box(node,0,.22,0,9.62,.052,6.82,0xeebc70,true);
   box(node,0,.33,0,9.53,.075,6.74,0x496276);
   shade(node,9,.383);
   const id=keys[n],info=catalog[id],map=banner(T,id+'   /   '+names[order.indexOf(info.group)],info.subject||info.name);
   const sign=new T.Mesh(plane,new T.MeshBasicMaterial({map,transparent:true}));sign.scale.set(9.28,1.63,1);sign.position.set(0,5.94,-5.89);node.add(sign);
   const slot={node,sign};deck.set(n,slot);return slot
 }
 // All dimensions in metres, including the figure's shoes and cap. The
 // facade sits beyond the exhibit bounds and never scales with the camera.
 const oval=new T.SphereGeometry(.5,12,9);
 function landmarks([L,H,W],span){
   const root=new T.Group(),person=new T.Group(),facade=new T.Group();
   root.add(person,facade);
   person.position.set(L*.5+.62,0,0);
   function round(x,y,z,w,h,d,c){
     const m=box(person,x,y,z,w,h,d,c);m.geometry=oval;return m
   }
   const gold=0xd9872c,navy=0x192d3e,skin=0xad7356;
   shade(person,1.14,.008);
   round(0,.89,0,.344,.24,.232,navy);
   for(const s of [-1,1]){
     round(s*.115,.067,.046+s*.071,.127,.134,.26,0x101d28);
     round(s*.113,.29,s*.064,.123,.504,.14,navy).rotation.x=-s*.119;
     round(s*.092,.674,s*.028,.16,.573,.18,navy).rotation.x=-s*.038;
     round(s*.216,1.265,0,.135,.389,.16,gold).rotation.z=s*.14;
     round(s*.239,.992,.037,.102,.312,.114,gold).rotation.x=-.274;
     round(s*.242,.822,.091,.082,.169,.102,skin)
   }
   round(0,1.18,0,.41,.647,.251,gold);
   round(0,1.356,0,.489,.224,.237,gold);
   round(0,1.15,0,.414,.069,.257,0xf1e3aa);
   round(0,1.47,0,.127,.164,.122,skin);
   round(0,1.624,.01,.169,.23,.194,skin);
   round(0,1.716,-.003,.192,.168,.216,navy);
   round(0,1.692,.094,.18,.027,.141,navy);
   const floors=clip(Math.ceil(span/11),1,16),width=clip(floors*1.78+1.75,3.5,14),depth=width*.65;
   facade.position.set(-L*.5-width*.5-.65,0,Math.min(W*.18,depth*.5));
   box(facade,0,floors*1.5,0,width,floors*3,depth,0x344b63);
   box(facade,0,.12,0,width+.08,.24,depth+.08,0x213649);
   box(facade,0,floors*3-.21,0,width+.05,.035,depth+.05,0xffcd84,true);
   for(let i=0;i<floors;i++){
     const y=i*3;
     box(facade,0,y+2.91,0,width+.11,.18,depth+.11,0x859eb0);
     for(const side of [-1,1]){
       box(facade,side*width*.5,y+1.68,0,.06,1.47,depth-.56,0x102537);
       box(facade,side*(width*.5+.04),y+1.68,0,.044,1.47,.104,0x697e8f)
     }
     const cols=Math.floor(width/1.6),pitch=width/cols;
     for(let j=0;j<cols;j++){
       const x=(j+.5)*pitch-width*.5,door=!i&&j===cols-1;
       if(door){
         box(facade,x,1.05,depth*.5+.04,.95,2.1,.08,0xb98a51);
         box(facade,x,1.54,depth*.5+.09,.72,.89,.04,0x152b3b);
         box(facade,x+.34,.92,depth*.5+.14,.043,.27,.07,0xffdbab,true);
         box(facade,x,2.24,depth*.5+.33,1.33,.08,.72,0x8b9caa);
         box(facade,x,2.18,depth*.5+.54,1.08,.03,.04,0xffddbb,true)
       }else{
         box(facade,x,y+1.68,depth*.5,pitch-.31,1.47,.05,(i+j)%4===0?0x7ea2ba:0x112c44);
         box(facade,x,y+2,depth*.5+.04,pitch-.31,.04,.04,0x667e8f)
       }
     }
   }
   stand.add(root);
   return {root,facade,person,horizontal:(L*.5+width+1.2)*1.72,vertical:Math.max(1.8,floors*3-H*.48)*1.87}
 }
 let specimen,ground,prior,marks;
 function build(n,data){
   const slot=bay(n);if(slot.model)return;
   const m=surface(T,data),s=data.extent;
   const turn=.32,bank=s[2]>s[0]*1.3?.33:0;
   const height=s[1]*Math.cos(bank)+s[2]*Math.sin(bank);
   const depth=s[2]*Math.cos(bank)+s[1]*Math.sin(bank);
   const factor=Math.min(8/(s[0]*Math.cos(turn)+depth*Math.sin(turn)),3.9/height,6.35/(depth*Math.cos(turn)+s[0]*Math.sin(turn)));
   m.group.rotation.set(bank,-turn,0,'YXZ');
   m.group.scale.setScalar(factor);m.group.position.y=.49+height*factor*.5;
   slot.model=m;slot.node.add(m.group)
 }
 function render(n,view,w,h,life){
   base.visible=!life;stand.visible=life;
   const data=deck.get(n)?.model?.data;
   if(specimen&&(!life||prior!==n)){stand.remove(specimen.group,ground,marks.root);specimen.dispose();ground.geometry.dispose();ground.material.dispose();specimen=null}
   const span=data?Math.max(...data.extent):5;
   if(life&&data&&!specimen){
     prior=n;specimen=surface(T,data);specimen.group.position.y=data.extent[1]*.5+.015;stand.add(specimen.group);
     marks=landmarks(data.extent,span);
     const div=Math.min(500,Math.max(80,Math.round(span*6)));ground=new T.GridHelper(div,div,0xcc9963,0x355675);stand.add(ground)
   }
   camera.aspect=w/h;camera.fov=life?61:clip(2*Math.atan(.53*h/w)*180/Math.PI,58,91);
   camera.near=life?.018:.05;camera.far=life?Math.max(300,span*7):98;camera.updateProjectionMatrix();
   scene.fog.density=life?.35/Math.max(35,span):.025;
   if(life&&data){
     const [L,H,W]=data.extent,a=view.angle;
     const safe=Math.hypot(Math.sin(a)*L,Math.cos(a)*W)/2+.42;
     marks.root.visible=view.guides;
     marks.facade.visible=Math.sin(a)>-.55&&Math.cos(a)>-.42;
     marks.person.rotation.y=a-.35;
     const framed=span*.76/Math.min(1,w/h);
     const range=view.guides?Math.max(framed,marks.horizontal*h/w,marks.vertical):framed;
     const dist=safe+Math.max(.1,range*view.distance);
     camera.position.set(Math.sin(a)*dist,1.65,Math.cos(a)*dist);camera.lookAt(0,H*.48+view.pitch*H,0)
   }else{
     camera.position.set(view.x,1.65,view.z);
     camera.rotation.order='YXZ';camera.rotation.y=view.yaw;camera.rotation.x=view.pitch
   }
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,1920/Math.max(w,h)));
   renderer.setSize(w,h,false);renderer.render(scene,camera)
 }
 return {build,render,remove,close(){
   for(const n of [...deck.keys()])remove(n);
   specimen?.dispose();ground?.geometry.dispose();ground?.material.dispose();
   cube.dispose();oval.dispose();plane.dispose();tex.dispose();shadowM.dispose();for(const m of materials.values())m.dispose();renderer.dispose();renderer.forceContextLoss()
 }}
}
export function hall(ctx,host,catalog,open){
 const keys=Object.keys(catalog).sort((a,b)=>order.indexOf(catalog[a].group)-order.indexOf(catalog[b].group));
 const title=el('b'),note=el('span'),stage=el('div',null,'walk-stage'),root=el('section',null,'walk'),bar=el('div',null,'walk-bar'),line=el('div',null,'walk-line'),pick=el('select'),status=el('span','Entering the museum…'),pad=el('div',null,'walk-pad');
 const limit=keys.length-1;let i=Math.max(0,keys.indexOf(ctx.session.station||ctx.id));
 let life=ctx.session.life||ctx.session.query.get('walk')==='1',closed=false,canvas,room,soft,frame,last,drag,journey,info,voice;
 const model=new Map(),pending=new Set(),held=new Set(),missing=new Set();
 const view={x:i*12,z:10.6,yaw:0,pitch:.092,angle:.58,distance:1,guides:true};
 const sound=button('Sound off'),quiet=roomtone(sound,()=>mix?.effectsLevel??.4);
 const next=button('Next ›',()=>move(1)),back=button('‹ Previous',()=>move(-1)),full=button('Walk around',toggle),focus=button('Open exhibit',()=>visit('view'),'fx-go'),play=button('Feature',()=>visit('feature')),listen=button('Listen',speak);
 const reset=button('Center',()=>go(i,true));
 const guides=button('Scale cues',()=>{view.guides=!view.guides;view.distance=1;wall();redraw()});
 const cleanVoice=()=>{if(voice){voice.onend=voice.onerror=null;voice=null;speechSynthesis.cancel()}mix?.duck(false);listen.textContent='Listen'};
 function speak(){
   if(voice){cleanVoice();return}
   if(!info||!window.speechSynthesis)return;
   const k=keys[i],u=voice=new SpeechSynthesisUtterance(title.textContent+'. '+info[k].lines.join(' '));
   const local=speechSynthesis.getVoices().filter(x=>x.lang.startsWith('en')&&x.localService);if(local.length)u.voice=local.find(x=>x.lang==='en-GB')||local[0];
   u.lang='en-GB';u.rate=.95;u.volume=mix?.volume??1;u.onend=()=>{voice=null;mix?.duck(false);listen.textContent='Listen'};u.onerror=()=>{voice=null;mix?.duck(false);listen.textContent='Listen';status.textContent='Voice unavailable. Open Feature for captions.'};
   mix?.duck(true);listen.textContent='Stop voice';speechSynthesis.speak(u)
 }
 listen.disabled=true;features().then(res=>{info=res;listen.disabled=!window.speechSynthesis}).catch(()=>{});
 function visit(tab){if(keys[i]===ctx.id)open(tab);else ctx.goDirect('/atlas/'+keys[i]+'/?study=museum&room='+tab)}
 pick.ariaLabel='Choose a museum exhibit';
 keys.forEach((k,n)=>pick.add(new Option(k.toUpperCase()+'   '+(catalog[k].subject||catalog[k].name),n)));
 pick.onchange=()=>go(+pick.value,true);
 const card=el('div',null,'walk-label');card.append(title,note);
 const modes=el('div',null,'walk-tools');modes.append(full,reset,listen,sound,guides);const mix=ambientMusic(modes);
 bar.append(back,pick,next);line.append(status,play,focus);stage.append(card,pad);root.append(bar,stage,modes,line);host.append(root);
 function wall(){
   const k=keys[i],data=catalog[k];
   ctx.session.station=k;pick.value=i;title.textContent=data.subject||data.name;
   note.textContent=(i+1)+' / '+keys.length+'    ·    '+names[order.indexOf(data.group)]+'   ·   '+(life?'1∶1 model   /   Eye 1.65 m':'Display scale')+(data.estimate?'   ·   Estimated':'');
   guides.hidden=!life;guides.ariaPressed=String(view.guides);
   if(life&&view.guides)note.textContent+='   ·   Person 1.80 m   /   3 m per floor';
   back.disabled=i===0;next.disabled=i===limit;
   full.textContent=life?'Return to hall':'Walk around';full.ariaPressed=String(life);
   full.disabled=!!soft;
   status.textContent=missing.has(i)?'Not saved here. Choose a saved exhibit or reconnect.':soft?'Software gallery · Drag to turn':life?'Drag to circle the model. Use ↑ and ↓ for distance.':'Drag to look. Walk with arrows or WASD.';
   for(const [n,item] of model)if(Math.abs(n-i)>2){room?.remove(n);model.delete(n)}
   for(const n of [i,i-1,i+1,i-2,i+2])if(n>=0&&n<=limit&&!model.has(n)&&!pending.has(n)&&!missing.has(n)&&(!soft||n===i)){
     pending.add(n);getModel(keys[n]).then(d=>{
       if(closed||Math.abs(n-i)>2)return;
       model.set(n,d);room?.build(n,d);redraw()
     }).catch(()=>{missing.add(n);if(n===i)status.textContent='Reconnect to load this exhibit.'}).finally(()=>pending.delete(n))
   }
 }
 function center(){
   Object.assign(view,{z:10.6,yaw:0,pitch:life?0:.092,angle:.58,distance:1})
 }
 function toggle(){life=!life;ctx.session.life=life;go(i,true)}
 function go(n,instant=false){
   n=clip(n,0,limit);cleanVoice();held.clear();journey=null;
   const x=n*12;
   if(!instant&&!life&&!soft&&!reduced.matches&&Math.abs(view.x-x)<19)journey={start:performance.now(),from:view.x,to:x};
   else view.x=x;
   i=n;center();wall();redraw()
 }
 function move(d){go(i+d)}
 function walk(horizontal,front){
   journey=null;
   if(life||soft){
     view.angle+=horizontal*.29;view.distance=clip(view.distance-front*.21,.01,3)
   }else{
     const c=Math.cos(view.yaw),s=Math.sin(view.yaw);
     view.x=clip(view.x+horizontal*c-front*s,-3,12*limit+3);view.z=clip(view.z-front*c-horizontal*s,4.52,14.3);
     const n=clip(Math.round(view.x/12),0,limit);
     if(n!==i){cleanVoice();i=n;wall()}
   }
   redraw()
 }
 const dirs={ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
 const codes={KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'ArrowLeft',KeyD:'ArrowRight'};
 for(const [code,name] of Object.entries({ArrowLeft:'←',ArrowUp:'↑',ArrowDown:'↓',ArrowRight:'→'})){
   const v=button(name,()=>{});v.ariaLabel=({ArrowLeft:'Left',ArrowUp:'Forward',ArrowDown:'Back',ArrowRight:'Right'})[code];
   v.onpointerdown=e=>{v.setPointerCapture(e.pointerId);held.add(code);walk(...dirs[code])};
   v.onlostpointercapture=()=>held.delete(code);v.onclick=e=>{if(!e.detail)walk(...dirs[code])};pad.append(v)
 }
 function render(time){
   frame=0;if(closed||document.hidden||!canvas)return;
   const elapsed=clip((time-(last||time))*.0055,0,.32);last=time;
   if(journey){
     const f=clip((time-journey.start)/960,0,1);
     view.x=journey.from+(journey.to-journey.from)*f*f*(3-2*f);
     if(f>=1)journey=null
   }
   for(const key of held)walk(...dirs[key].map(n=>n*elapsed));
   const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
   if(room)room.render(i,view,w,h,life);
   else if(soft){
     canvas.width=w;canvas.height=h;const d=model.get(i);
     if(d)soft(canvas,d,w*.5,h*.48,w,h,Math.min(w*.81,h*.73)/Math.max(...d.extent)/view.distance,view.angle,.34)
   }
   if(held.size||journey)redraw()
 }
 function redraw(){if(!closed&&!frame)frame=requestAnimationFrame(render)}
 function clear(){held.clear();drag=null;if(document.hidden)cleanVoice();redraw()}
 const observer=new ResizeObserver(redraw);observer.observe(stage);
 document.addEventListener('visibilitychange',clear);window.addEventListener('blur',clear);
 graphics().then(({T,renderer,canvas:c,project})=>{
   if(closed){renderer?.dispose();renderer?.forceContextLoss();return}
   canvas=c;canvas.tabIndex=0;canvas.ariaLabel='Museum floor. Arrow keys move, drag to look, Enter opens the exhibit.';stage.prepend(canvas);
   if(T)room=gallery(T,renderer,keys,catalog);else{soft=project;life=false}
   if(life)center();
   canvas.onkeydown=e=>{
     const d=codes[e.code]||e.key;if(dirs[d]){held.add(d);redraw();e.preventDefault();e.stopPropagation()}
     if(e.key==='Enter')visit('view')
   };
   canvas.onkeyup=e=>held.delete(codes[e.code]||e.key);canvas.onblur=clear;
   canvas.onpointerdown=e=>{canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
   canvas.onpointermove=e=>{
     if(!drag)return;
     const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY];
     if(life||soft)view.angle-=dx*.008;else view.yaw=clip(view.yaw+dx*.004,-1.42,1.42);
     view.pitch=clip(view.pitch+dy*.003,-.46,.49);redraw()
   };
   canvas.onlostpointercapture=()=>drag=null;canvas.ondblclick=()=>visit('view');
   canvas.onwheel=e=>{e.preventDefault();walk(0,clip(-e.deltaY/125,-2,2))};wall();redraw()
 }).catch(()=>status.textContent='Gallery unavailable. Open the exhibit or choose a different model.');
 return ()=>{closed=true;mix?.destroy();quiet();cleanVoice();observer.disconnect();document.removeEventListener('visibilitychange',clear);window.removeEventListener('blur',clear);cancelAnimationFrame(frame);room?.close();model.clear()}
}
