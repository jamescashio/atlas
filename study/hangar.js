// Each compact mesh is in metres. Keep its authored bounds and put its lowest
// point on the floor. Only the camera moves when visiting another bay.
import {getModel,graphics,surface} from './view.js?v=19';
import {project} from './project.js?v=19';

const sets={
 'Flagships':['a-10','a-02','l-04','x-04','s-05'],
 'Flight line':['a-10','a-01','a-06','a-23','a-04'],
 'At sea':['s-05','s-06','s-01','s-07','s-02'],
 'On land':['l-02','l-09','p-10','l-12','c-08']
};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const no=i=>String(i+1).padStart(2,'0');
function layout(rows){
 // Put very large subjects behind the smaller ones, outside their sightlines.
 const sizes=rows.map(m=>m.size).sort((a,b)=>a-b),unit=sizes[2];
 let rear=0,width=0;
 for(const tier of [false,true]){
   const members=[2,0,3,1,4].map(i=>rows[i]).filter(m=>(m.size>unit*3)===tier);
   if(!members.length)continue;
   const gap=Math.max(2.5,unit*.24);
   const total=members.reduce((s,m)=>s+m.x+gap,-gap);
   let left=-total/2;
   if(tier)rear+=Math.max(...members.map(m=>m.size))*.32;
   for(const m of members){
     m.cx=left+m.x/2;m.cz=-rear-m.z/2;
     left+=m.x+gap
   }
   rear+=Math.max(...members.map(m=>m.z))+gap;
   width=Math.max(width,total)
 }
 return {width,depth:rear,span:Math.max(width,rear,...rows.map(m=>m.y)),unit}
}

function createHall({renderer,T},models,{width,depth,span,unit}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.035,span*12);
 scene.fog=new T.FogExp2(0x18283f,.25/span);
 scene.add(new T.HemisphereLight(0xe0edff,0x667484,1.25));
 function sun(color,power,x,y,z){
   const source=new T.DirectionalLight(color,power);source.position.set(x,y,z);scene.add(source)
 }
 sun(0xfff6e6,2.13,4,7,4);sun(0x9bc8ff,2.5,-2,3,-5);sun(0xb7daff,.8,-5,3,2);
 function object(shape,material,x,y,z){
   const mesh=new T.Mesh(shape,material);mesh.position.set(x,y,z);scene.add(mesh);return mesh
 }
 const floor=new T.ShaderMaterial({
   uniforms:{stepSize:{value:unit<5?1:unit>75?10:5},span:{value:span}},
   vertexShader:`varying vec3 world;
   void main(){world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
   fragmentShader:`varying vec3 world;uniform float stepSize,span;
   float grid(vec2 p){
     vec2 dd=max(fwidth(p),vec2(.00001));
     vec2 lines=abs(fract(p-.5)-.5)/dd;
     return (1.-min(1.,min(lines.x,lines.y)))*(1.-smoothstep(.17,.65,max(dd.x,dd.y)));
   }
   void main(){
     vec2 p=world.xz/stepSize;
     float distanceToEye=length(cameraPosition-world);
     float facing=max(0.,1.-cameraPosition.y/distanceToEye);
     float glow=.55+.45*cos(p.x*.79);
     vec3 base=vec3(.009,.017,.031)+vec3(.019,.034,.062)*pow(facing,3.)*(1.+glow);
     base+=vec3(.024,.04,.066)*(grid(p)+.27*grid(p*5.));
     base+=vec3(.024,.055,.095)*pow(glow,7.)*pow(facing,2.);
     gl_FragColor=vec4(mix(base,vec3(.013,.023,.044),smoothstep(.52,2.3,distanceToEye/span)),1.);
     #include <colorspace_fragment>
   }`
 });
 const ground=object(new T.PlaneGeometry(span*12,span*12),floor,0,0,0);
 ground.rotation.x=-Math.PI/2;
 // One draw call for the lit clerestory around the exhibition floor.
 const strip=document.createElement('canvas');strip.width=512;strip.height=512;
 const g=strip.getContext('2d'),gradient=g.createLinearGradient(0,0,0,512);
 for(const [y,c] of [[0,'#0b1424'],[.54,'#183254'],[.85,'#101b2d'],[1,'#1b3046']])gradient.addColorStop(y,c);
 g.fillStyle=gradient;g.fillRect(0,0,512,512);
 for(let i=0;i<512;i+=32){g.fillStyle='#09111d80';g.fillRect(i,0,2,512)}
 g.fillStyle='#0c192a';g.fillRect(0,280,512,120);
 for(let i=0;i<512;i+=64){
   const sheen=g.createLinearGradient(0,286,0,394);
   sheen.addColorStop(0,'#79afd6');sheen.addColorStop(.75,'#36587a');sheen.addColorStop(1,'#203857');
   g.fillStyle=sheen;g.fillRect(i+2,286,60,108);
   g.fillStyle='#172a40';g.fillRect(i+31,286,2,108)
 }
 g.fillStyle='#08121f';g.fillRect(0,0,13,512);g.fillRect(490,0,22,512);
 g.shadowBlur=12;g.shadowColor='#68baff';g.fillStyle='#c6f2ff';
 for(const y of [274,405,501])g.fillRect(17,y,469,3);
 const band=new T.CanvasTexture(strip);band.colorSpace=T.SRGBColorSpace;band.wrapS=T.RepeatWrapping;
 const high=Math.max(14,...models.map(m=>m.y*1.6),span*.24);
 band.repeat.x=Math.round(2*Math.PI*span*1.05/high);
 object(new T.CylinderGeometry(span*1.05,span*1.05,high,80,1,true),
   new T.MeshBasicMaterial({map:band,side:T.BackSide}),0,high/2,-depth/2);
 const bright=new T.LineBasicMaterial({color:0x89c1ff}),dim=new T.LineBasicMaterial({color:0x536a88});
 for(const m of models){
   const item=surface(T,m.data);
   scene.add(item.group);item.group.position.set(m.cx,m.y/2,m.cz);
   m.body=item.group.children[0];
   const shade=document.createElement('canvas');shade.width=shade.height=256;
   const s=shade.getContext('2d');s.filter='blur(9px)';s.drawImage(m.thumb,13,13,230,230);
   const tex=new T.CanvasTexture(shade);
   const shadow=object(new T.PlaneGeometry(m.size*1.28,m.size*1.28),
     new T.MeshBasicMaterial({map:tex,color:0x010409,opacity:.87,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),
     m.cx,.002,m.cz);
   shadow.rotation.x=-Math.PI/2;
   const v=[],l=Math.min(.12*m.size,unit*.16);
   for(const a of [-1,1])for(const b of [-1,1]){
     const x=m.cx+a*(m.x*.52+.05),z=m.cz+b*(m.z*.52+.05);
     v.push(x-a*l,.005,z, x,.005,z, x,.005,z, x,.005,z-b*l)
   }
   const marks=new T.BufferGeometry();marks.setAttribute('position',new T.Float32BufferAttribute(v,3));
   m.marks=new T.LineSegments(marks,dim);scene.add(m.marks)
 }
 const ray=new T.Raycaster();
 return {
   resize(w,h,ratio){renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()},
   draw(index,x,y,z,az,alt){
     camera.position.set(x,y,z);camera.rotation.set(-alt,az,0,'YXZ');
     models.forEach((m,i)=>m.marks.material=i===index?bright:dim);
     renderer.render(scene,camera)
   },
   hit(u,v){
     ray.setFromCamera({x:2*u-1,y:1-2*v},camera);
     const mesh=ray.intersectObjects(models.map(m=>m.body),false)[0]?.object;
     return models.findIndex(m=>m.body===mesh)
   },
   dispose(){
     scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
     bright.dispose();dim.dispose()
   }
 }
}

// A plan with a single scale gives an undistorted comparison even on devices
// without WebGL. Pack the same subjects more tightly than in the walkable room.
function plan(canvas,models,index,w,h,format){
 const g=canvas.getContext('2d'),dpr=canvas.width/w;
 g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
 const gap=Math.min(18,w*.024,h*.025),maxW=w-4*gap;
 const bar=h<325?76:100;
 const ratio=Math.min(maxW/Math.max(...models.map(m=>m.x)),Math.max(1,h-bar-Math.min(90,(h-bar)*.55))/models.reduce((s,m)=>s+m.z,0));
 const spare=(h-bar-models.reduce((s,m)=>s+m.z*ratio,0))/models.length;
 let top=(h<325?14:28);
 const length=10**Math.floor(Math.log10(w*.22/ratio)),tick=length*ratio;
 for(let x=w/2%tick;x<w;x+=tick){
   g.fillStyle='#75a9ea17';g.fillRect(x,0,1,h)
 }
 models.forEach((m,i)=>{
   const height=m.z*ratio+spare,center=top+height/2;
   g.fillStyle=i===index?'#749fff25':'#ceebff08';g.fillRect(gap,top,w-gap*2,height-1);
   const wide=m.x*ratio,tall=m.z*ratio;
   project(canvas,m.data,m.x*ratio*.5+gap*2,center,Math.ceil(wide+2),Math.ceil(tall+2),ratio,0,Math.PI/2,{exposure:1.32});
   g.font='600 12px Figtree, system-ui';g.fillStyle=i===index?'#c2daff':'#afbed2';
   // The original sheets translate canvas measurements automatically. Keep
   // these local units separate so the hangar's own toggle always applies.
   const [value,unit]=format(m.x).split(' '),suffix=g.measureText(unit).width+4;
   const line=no(i)+'    '+m.key.toUpperCase()+'   '+value;
   g.textAlign='right';
   if(height>13&&maxW-wide>g.measureText(line).width+suffix+8){
     g.fillText(line,w-gap*2-suffix,center+4);g.fillText(unit,w-gap*2,center+4)
   }
   m.top=top;m.bottom=top+=height
 });
 g.textAlign='left';g.fillStyle='#a7c6ee';g.font='600 12px Figtree, system-ui';
 const [value,unit]=format(length).split(' ');
 g.fillRect(gap,top+10,tick,2);g.fillText(value,gap+tick+8,top+15);
 g.fillText(unit,gap+tick+12+g.measureText(value).width,top+15)
}

export async function enter(ctx){
 if(document.querySelector('#pg-hangar[open]'))return;
 const dialog=document.createElement('dialog');dialog.id='pg-hangar';dialog.ariaLabel='Atlas hangar';
 dialog.setAttribute('data-metric','');
 dialog.innerHTML=`<header><i></i><strong>Hangar</strong>
   <select aria-label="Hangar collection"></select>
   <button class="hg-units" aria-label="Change units"></button>
   <button class="hg-exit" aria-label="Close hangar">×</button></header>
   <section class="hg-detail">
     <div><small></small><h2></h2><span></span></div>
     <label>Change model <b>⌄</b><select aria-label="Change selected model"></select></label>
   </section>
   <div class="hg-stage">
     <canvas class="hg-plan" tabindex="0" aria-label="Same-scale overhead view"></canvas>
     <p role="status">Opening hangar…</p>
     <div class="hg-pad" hidden>
       <button data-key="a" aria-label="Move left">←</button>
       <button data-key="w" aria-label="Walk forward">↑</button>
       <button data-key="s" aria-label="Step back">↓</button>
       <button data-key="d" aria-label="Move right">→</button>
     </div>
     <nav aria-label="Hangar camera"><button data-mode="orbit">Orbit</button><button data-mode="walk">Walk</button><button data-mode="plan">True scale</button></nav>
   </div>
   <footer><div class="hg-bays" role="group" aria-label="Choose a bay"></div><div class="hg-tip"></div></footer>`;
 const q=s=>dialog.querySelector(s);
 const set=q('header select'),change=q('label select'),bays=q('.hg-bays'),tip=q('.hg-tip'),stage=q('.hg-stage');
 const map=q('.hg-plan'),message=q('p'),pad=q('.hg-pad'),units=q('.hg-units'),buttons=[...dialog.querySelectorAll('nav button')];
 const flags=sets.Flagships,initial=flags.includes(ctx.id)?flags:[ctx.id,...flags.slice(0,4)];
 if(initial!==flags)set.add(new Option('This exhibit','current'));
 for(const key of Object.keys(sets))set.add(new Option(key,key));
 set.add(new Option('Custom','custom'));set.lastChild.disabled=true;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let metric=window.__unitsMode?window.__unitsMode()==='met':!!ctx.read?.('metric',false);
 let mode='orbit',index=Math.max(0,initial.indexOf(ctx.id)),models=[],serial=0,closed=false,raf=0,prior=0;
 let driver,hall,room,catalog,w,h,az,alt,zoom,eye,target,transition;
 const held=new Set(),pointers=new Map(),observer=new ResizeObserver(resize);
 const name=key=>catalog[key].subject||catalog[key].name;
 const format=n=>+(metric?n:n/.3048).toFixed(n<1?2:1)+(metric?' m':' ft');
 function cleanup(){
   if(closed)return;closed=true;
   cancelAnimationFrame(raf);observer.disconnect();
   window.removeEventListener('blur',release);window.removeEventListener('pagehide',cleanup);
   document.removeEventListener('visibilitychange',release);
   hall?.dispose();driver?.renderer?.dispose();driver?.renderer?.forceContextLoss();
   dialog.remove()
 }
 q('.hg-exit').onclick=()=>dialog.close();
 for(const type of ['keydown','keyup','wheel','touchstart','touchmove','pointerdown','click'])dialog.addEventListener(type,e=>e.stopPropagation());
 dialog.onclose=cleanup;
 document.body.append(dialog);dialog.showModal();
 window.addEventListener('pagehide',cleanup);
 function wait(text){
   message.textContent=text;message.hidden=!text;
   dialog.setAttribute('aria-busy',String(!!text));
   for(const b of dialog.querySelectorAll('button:not(.hg-exit),select'))b.disabled=!!text
 }
 function release(){held.clear();pointers.clear();prior=0}
 function fail(){
   if(closed)return;
   wait('Could not load this hangar. Check your connection and try another collection.');
   set.disabled=false
 }
 function resize(){
   w=stage.clientWidth;h=stage.clientHeight;
   if(!w||!h||!driver)return;
   const ratio=Math.min(ctx.read?.('museum-quality')==='light'?1:1.65,devicePixelRatio||1,1600/Math.max(w,h));
   map.width=Math.round(w*ratio);map.height=Math.round(h*ratio);
   hall?.resize(w,h,ratio);request()
 }
 function details(){
   const m=models[index];
   units.textContent=metric?'m':'ft';
   q('small').textContent='Bay '+no(index)+'  /  '+m.key.toUpperCase()+(catalog[m.key].estimate?'  ·  Estimated':'');
   q('h2').textContent=name(m.key);
   q('.hg-detail span').textContent=[m.x,m.z,m.y].map(format).join(' × ')+'   ·   Model bounds';
   for(const opt of change.options)opt.disabled=opt.value!==m.key&&models.some(row=>row.key===opt.value);
   change.value=m.key;
   models.forEach((row,i)=>{row.button.ariaPressed=String(i===index);row.button.title=name(row.key)});
   tip.textContent=mode==='plan'?(buttons[0].hidden?'WebGL is unavailable. Showing all bays at one scale.':'Overhead views at one scale. Select a bay to compare its model bounds.'):
     mode==='walk'?'Eye height '+format(1.68)+'   ·   Drag to look around. Move with the on-screen arrows or WASD.':
       'Drag to orbit   ·   Scroll or pinch to zoom   ·   Select a model to visit its bay';
   for(const b of buttons)b.ariaPressed=String(b.dataset.mode===mode);
   map.hidden=mode!=='plan';pad.hidden=mode!=='walk';driver.canvas.hidden=mode==='plan'
 }
 function orbit(){
   const r=models[index],p=r.data.pos,ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(alt),se=Math.sin(alt);
   // Fit the actual silhouette inside the perspective frustum. Leave space
   // below it for the floating camera controls, especially on short screens.
   const fx=.36*w/h,fy=Math.max(.21,.37-36/h);
   let distance=Math.max(r.x,r.y,r.z)*.83;
   for(let i=0;i<p.length;i+=3){
     const u=ca*p[i]-sa*p[i+2],v=sa*p[i]+ca*p[i+2];
     const up=ce*p[i+1]-se*v,near=se*p[i+1]+ce*v;
     distance=Math.max(distance,near+Math.max(Math.abs(u)/fx,Math.abs(up)/fy))
   }
   const d=distance*zoom;
   return [target[0]+d*Math.sin(az)*Math.cos(alt),target[1]+d*Math.sin(alt),target[2]+d*Math.cos(az),az,alt]
 }
 function select(i,next=mode,animate=true){
   if(!models[i])return;
   const prev=mode==='orbit'&&target?orbit():null;
   index=i;mode=next;release();transition=null;
   const m=models[i];
   target=[m.cx,m.y*.5,m.cz];zoom=1;
   az=.49;alt=.36;
   if(mode==='walk'){
     const d=Math.max(1.85,m.x*.48,m.y*.94);
     eye=[m.cx+m.x*.27,1.68,m.cz+m.z*.5+d];
     az=Math.atan2(eye[0]-m.cx,eye[2]-m.cz);
     alt=clamp(Math.atan2(1.68-m.y*.47,d+m.z*.5),-.6,.74)
   }else if(mode==='orbit'&&prev&&animate&&!reduced.matches){
     transition={start:performance.now(),prev}
   }
   details();request()
 }
 async function load(keys,active){
   const epoch=++serial;wait('Opening hangar…');release();
   const rows=await Promise.all(keys.map(async key=>{
     const cached=models.find(m=>m.key===key);
     if(cached)return cached;
     const data=await getModel(key),[x,y,z]=data.extent;
     const size=Math.max(x,z),thumb=document.createElement('canvas');
     thumb.width=thumb.height=184;
     project(thumb,data,92,92,184,184,164/size,0,Math.PI/2,{exposure:1.38});
     return {key,data,x,y,z,size,thumb}
   }));
   if(closed||epoch!==serial)return;
   hall?.dispose();hall=null;models=rows;room=layout(rows);
   if(driver.renderer)hall=createHall(driver,models,room);
   bays.replaceChildren();
   models.forEach((m,i)=>{
     const b=m.button=document.createElement('button');
     b.innerHTML='<span><em></em></span><strong></strong>';b.prepend(m.thumb);b.ariaLabel='Bay '+no(i)+', '+name(m.key);
     b.querySelector('em').textContent='Bay '+no(i)+'  ·  ';
     b.querySelector('span').append(m.key.toUpperCase());
     b.querySelector('strong').textContent=name(m.key).split(' · ')[0];
     b.onclick=()=>select(i);
     bays.append(b)
   });
   resize();select(active,mode,false);wait('')
 }

 function request(){if(!closed&&!raf)raf=requestAnimationFrame(draw)}
 function draw(now){
   raf=0;
   if(closed||!models.length||!w||!h)return;
   if(mode==='plan'){plan(map,models,index,w,h,format);return}
   if(!hall)return;
   if(mode==='walk'&&held.size){
     const stride=clamp(models[index].size*.2,1.65,18)*Math.min(.08,prior?(now-prior)*.001:.025);prior=now;
     const f=(+held.has('w')-held.has('s'))*stride,r=(+held.has('d')-held.has('a'))*stride;
     const x=eye[0]+Math.cos(az)*r-Math.sin(az)*f,z=eye[2]-Math.sin(az)*r-Math.cos(az)*f;
     if(Math.hypot(x,z+room.depth/2)<room.span*.95){
       const clear=(x,z)=>!models.some(m=>Math.abs(x-m.cx)<m.x*.5+.08&&Math.abs(z-m.cz)<m.z*.5+.08);
       if(clear(x,eye[2]))eye[0]=x;
       if(clear(eye[0],z))eye[2]=z
     }
     request()
   }
   const pose=mode==='walk'?[...eye,az,alt]:orbit();
   if(transition){
     const t=clamp((now-transition.start)/540,0,1),u=t*t*(3-2*t);
     for(let i=0;i<5;i++)pose[i]=transition.prev[i]*(1-u)+pose[i]*u;
     if(t===1)transition=null;else request()
   }
   hall.draw(index,...pose)
 }
 function turn(dx,dy){
   transition=null;
   az+=dx*(mode==='walk'?-1:1);alt=clamp(alt+dy,mode==='walk'?-1.31:.025,1.47);
   request()
 }
 function scale(factor){if(mode==='orbit'){zoom=clamp(zoom*factor,.36,3.4);transition=null;request()}}
 function gap(){
   const [a,b]=pointers.values();
   return b?Math.hypot(a.x-b.x,a.y-b.y):0
 }
 function controls(canvas){
   canvas.onpointerdown=e=>{
     if(e.button!==0)return;
     canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
     pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,dist:0});
     if(pointers.size>1)for(const p of pointers.values())p.dist=10
   };
   canvas.onpointermove=e=>{
     const p=pointers.get(e.pointerId);if(!p||mode==='plan')return;
     const dx=e.clientX-p.x,dy=e.clientY-p.y,before=gap();p.x+=dx;p.y+=dy;p.dist+=Math.abs(dx)+Math.abs(dy);
     if(before)scale(before/Math.max(1,gap()));else turn(-dx*.007,dy*.007)
   };
   canvas.onpointerup=e=>{
     const p=pointers.get(e.pointerId);pointers.delete(e.pointerId);
     if(!p||p.dist>6||!models.length)return;
     const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
     const i=mode==='plan'?models.findIndex(m=>y>=m.top&&y<m.bottom):hall?.hit(x/w,y/h);
     if(i>=0)select(i)
   };
   canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
   canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(e.deltaY*.001))};
   canvas.onblur=release
 }
 dialog.onkeydown=e=>{
   if(e.target.matches('select,input')||e.ctrlKey||e.altKey||e.metaKey||!models.length)return;
   const key=e.key.toLowerCase();
   if(mode==='walk'&&['w','a','s','d'].includes(key)){held.add(key);request()}
   else if(mode!=='plan'&&key.startsWith('arrow')){
     turn(key==='arrowright'?.1:key==='arrowleft'?-.1:0,key==='arrowup'?-.1:key==='arrowdown'?.1:0)
   }else if(/^[1-5]$/.test(key))select(+key-1);
   else if(key==='0')select(index);
   else if(['+','=','-'].includes(key))scale(key==='-'?1.15:.87);
   else return;
   e.preventDefault()
 };
 dialog.onkeyup=e=>{held.delete(e.key.toLowerCase());if(!held.size)prior=0};
 for(const b of pad.children){
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.add(b.dataset.key);request()};
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{held.delete(b.dataset.key);prior=0};
   b.onclick=e=>{if(!e.detail){held.add(b.dataset.key);draw(performance.now());held.delete(b.dataset.key)}}
 }
 try{
   wait('Opening hangar…');
   catalog=await fetch('/atlas/study/catalog.json?v=19').then(r=>r.json());
   if(closed)return;
   driver=await graphics();
   if(closed){driver.renderer?.dispose();driver.renderer?.forceContextLoss();return}
   for(const k of Object.keys(catalog).sort())change.add(new Option(k.toUpperCase()+'   '+name(k),k));
   set.onchange=()=>load(sets[set.value]||initial,0).catch(fail);
   change.onchange=()=>{
     set.value='custom';load(models.map((m,i)=>i===index?change.value:m.key),index).catch(fail)
   };
   for(const b of buttons)b.onclick=()=>select(index,b.dataset.mode);
   units.onclick=()=>{metric=!metric;details();request()};
   controls(map);
   function planOnly(){
     mode='plan';for(const b of buttons)b.hidden=b.dataset.mode!=='plan';
     if(models.length){select(index);tip.textContent='WebGL is unavailable. Showing all bays at one scale.'}
   }
   if(driver.renderer){
     const view=driver.canvas;stage.prepend(view);view.tabIndex=0;
     view.ariaLabel='Hangar. Arrow keys rotate, plus and minus zoom, 1 to 5 visit bays. In Walk mode use WASD to move.';
     controls(view);view.addEventListener('webglcontextlost',()=>{if(!closed)planOnly()})
   }else planOnly();
   window.addEventListener('blur',release);document.addEventListener('visibilitychange',release);
   observer.observe(stage);
   await load(initial,index)
 }catch{fail()}
}
