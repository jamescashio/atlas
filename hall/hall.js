/* The front hall of the Cashio Arms Atlas: six models from the sheets on one drafting floor.
   Each one is drawn first and painted second. Drag to turn. Plain geometry exported from the sheets, no outside requests. */
import * as T from '/atlas/vendor/three@0.185.1/build/three.module.min.js';
const D=document,W=window,sec=D.getElementById('hall'),$=s=>sec.querySelector(s),$$=s=>[...sec.querySelectorAll(s)];
const V=sec.dataset.v,M=JSON.parse(D.getElementById('hallData').textContent),BY=Object.fromEntries(M.map(m=>[m.k,m]));
const MQ=matchMedia('(prefers-reduced-motion: reduce)'),calm=()=>MQ.matches||/[?&]calm\b/.test(location.search);
const cv=$('.hl-cv'),lab=$('.hl-lab'),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const BG=new T.Color(0x06111d);
let R,S,C,env,key,floor,shade,cur=null,mode='one',vis=true,dirty=true,raf=0,last=0,slow=0,dpr=1;
const cache={},cam={yaw:-.62,pitch:.2,vy:0,dist:1,want:1,y:0};

/* ---------- read a model file ---------- */
async function read(k){
  const r=await fetch(`/atlas/hall/${k}.bin?v=${k==='a-01'?sec.dataset.raptor||V:V}`);if(!r.ok)throw new Error(k+' '+r.status);
  const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));return {h,b,o:4+n};
}
const HEAD=`varying float vHX;varying vec3 vHP;uniform float uCut;uniform float uS;uniform vec3 uGlow;
float hN(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float hV(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hN(i),hN(i+vec3(1,0,0)),f.x),mix(hN(i+vec3(0,1,0)),hN(i+vec3(1,1,0)),f.x),f.y),mix(mix(hN(i+vec3(0,0,1)),hN(i+vec3(1,0,1)),f.x),mix(hN(i+vec3(0,1,1)),hN(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
function paint(m,U,flat){
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader='varying float vHX;varying vec3 vHP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHX=position.x;vHP=position;');
    s.fragmentShader=HEAD+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vHX<uCut)discard;')
      .replace('#include <color_fragment>','#include <color_fragment>\n'+(flat?'':'vec3 hq=vHP*uS;float hs=max(uS,20.);diffuseColor.rgb*=.93+.14*hV(vHP*34.)*(.5+.5*hV(vHP*150.));'))
      .replace('#include <opaque_fragment>','float hg=1.-smoothstep(0.,.05,vHX-uCut);outgoingLight+=uGlow*hg*hg*step(-1.02,uCut);\n#include <opaque_fragment>');};
  m.customProgramCacheKey=()=>'hall'+(flat?1:0);return m;
}
function build(k,{h,b,o}){
  const g=new T.Group(),U={uCut:{value:1.1},uS:{value:h.s},uGlow:{value:new T.Color(.5,1.5,2.4)}},body=new T.Group(),flip=new T.Group(),geo=[],mats=[],tx={};
  const view=(A,q)=>new A(b,o+q[0],q[1]),ld=new T.TextureLoader();
  for(const p of h.parts){
    const G=new T.BufferGeometry();
    G.setAttribute('position',new T.BufferAttribute(view(Int16Array,p.v),4,true));G.setAttribute('normal',new T.BufferAttribute(view(Int8Array,p.nm),4,true));G.setAttribute('color',new T.BufferAttribute(view(Uint16Array,p.c),4,true));
    if(p.u)G.setAttribute('uv',new T.BufferAttribute(view(Float32Array,p.u),2));
    G.setIndex(new T.BufferAttribute(view(p.w===2?Uint16Array:Uint32Array,p.i),1));G.boundingSphere=new T.Sphere(new T.Vector3(0,.3,0),1.6);geo.push(G);
    let map=null;if(p.map){map=tx[p.map]||(tx[p.map]=ld.load(`/atlas/hall/${p.map}?v=${V}`,()=>{dirty=true;go();}));map.colorSpace=T.SRGBColorSpace;map.flipY=!!p.fy;map.wrapS=p.wr[0];map.wrapT=p.wr[1];map.anisotropy=8;}
    const glass=p.t&&!p.map;
    const m=paint(new T.MeshStandardMaterial({vertexColors:true,roughness:clamp(p.r,.16,1),metalness:p.m*.8,map,side:T.DoubleSide,emissive:new T.Color(...p.e).multiplyScalar(.6),transparent:!!p.t,opacity:glass?Math.max(p.o,.62):1,depthWrite:!p.map||!p.t,polygonOffset:true,polygonOffsetFactor:p.map&&p.t?-1:1,polygonOffsetUnits:p.map&&p.t?-2:1,envMapIntensity:1}),U,!!p.map);
    mats.push(m);const e=new T.Mesh(G,m);e.castShadow=!p.t;e.receiveShadow=!p.t;e.renderOrder=p.t?2:0;body.add(e);
    if(!p.t){const f=new T.Mesh(G,m);f.renderOrder=-3;flip.add(f);}
  }
  const E=new T.BufferGeometry();E.setAttribute('position',new T.BufferAttribute(view(Int16Array,h.ed),4,true));E.boundingSphere=new T.Sphere(new T.Vector3(),2);geo.push(E);
  const L={uCut:U.uCut,uPen:{value:1.1},uRest:{value:.105}};
  const lm=new T.LineBasicMaterial({color:0x8fd2ff,transparent:true,depthWrite:false});
  lm.onBeforeCompile=s=>{Object.assign(s.uniforms,L);s.vertexShader='varying float vHX;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHX=position.x;');
    s.fragmentShader='varying float vHX;uniform float uCut,uPen,uRest;\n'+s.fragmentShader.replace('#include <opaque_fragment>','if(vHX<uPen)discard;float hp=1.-smoothstep(0.,.06,vHX-uPen);diffuseColor.a*=vHX<uCut?.82:uRest;outgoingLight+=vec3(.6,.7,.8)*hp*step(-1.02,uPen);\n#include <opaque_fragment>');};
  mats.push(lm);const ln=new T.LineSegments(E,lm);ln.renderOrder=3;body.add(ln);
  body.scale.setScalar(h.s);flip.scale.set(h.s,-h.s,h.s);g.add(body,flip);
  return {k,g,h,U,L,ln,flip,geo,mats,size:h.size,R:Math.max(h.size[0],h.size[2])/2};
}
const load=k=>cache[k]||(cache[k]=read(k).then(x=>build(k,x)).catch(e=>{delete cache[k];throw e;}));

/* ---------- room ---------- */
function room(){
  R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;R.shadowMap.enabled=innerWidth>=700;R.shadowMap.type=T.PCFShadowMap;
  // Geometry and the key light stay still during an orbit. Only a change
  // to the objects on the floor needs another shadow pass.
  R.shadowMap.autoUpdate=false;
  S=new T.Scene();S.background=BG;C=new T.PerspectiveCamera(26,1,1,9000);
  const s=new T.Scene(),box=(w,h,x,y,z,c,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);};
  s.background=new T.Color(0x0b1a2a);box(9,5,0,8,1,0xffffff,5.5);box(3,9,-9,3.5,4,0xcfe6ff,2.6);box(3,9,9,3.5,-4,0x9cc8ff,2.2);box(12,1.2,0,2.6,-10,0xbfe0ff,3);box(12,1.2,0,2,10,0xfff0dc,2.4);box(30,30,0,-6,0,0x0c2136,1);
  const pm=new T.PMREMGenerator(R);env=pm.fromScene(s,.03).texture;pm.dispose();S.environment=env;S.environmentIntensity=.92;
  key=new T.DirectionalLight(0xfff4e4,2.3);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=5;key.shadow.bias=-.0006;S.add(key,key.target);
  const rim=new T.DirectionalLight(0x6fb4ff,1.1);rim.position.set(-4,2.4,-6);S.add(rim);
  floor=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uR:{value:1},uG:{value:10},uB:{value:BG},uA:{value:1}},
    vertexShader:'varying vec2 p;uniform float uR;void main(){p=position.xy*uR*16.;vec4 w=modelMatrix*vec4(position.xy*uR*16.,0.,1.);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec2 p;uniform float uR,uG;uniform vec3 uB;
float gl(vec2 q,float s,float w){vec2 a=abs(fract(q/s-.5)-.5)*s,f=fwidth(q)*w;vec2 l=1.-smoothstep(f*.5,f*1.5,a);vec2 k=clamp(s/(fwidth(q)*9.),0.,1.);return max(l.x*k.x,l.y*k.y);}
void main(){float r=length(p)/uR;float pool=exp(-r*r*.34);float far=exp(-r*r*.05);
 vec3 c=uB+vec3(.016,.05,.088)*pool;c+=vec3(.14,.34,.5)*(gl(p,uG,1.)*.17+gl(p,uG*5.,1.4)*.32)*far;
 gl_FragColor=vec4(c,mix(1.,.8,exp(-r*r*.5)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));floor.rotation.x=-Math.PI/2;floor.renderOrder=-2;floor.frustumCulled=false;S.add(floor);
  floor.material.toneMapped=false;
  shade=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShadowMaterial({opacity:.62,color:0x01060c,depthWrite:false}));shade.rotation.x=-Math.PI/2;shade.receiveShadow=true;shade.renderOrder=-1;S.add(shade);
  // An early resize can draw the floor before the first exhibit has loaded.
  // Allocate a depth texture before the floor samples the key light.
  shade.visible=R.shadowMap.enabled;
  R.shadowMap.needsUpdate=R.shadowMap.enabled;
}
function light(r,h){key.position.set(r*.7,r*1.5+h,r*.95);key.target.position.set(0,0,0);const c=key.shadow.camera,q=r*1.35;c.left=-q;c.right=q;c.top=q;c.bottom=-q;c.near=r*.1;c.far=r*5+h;c.updateProjectionMatrix();key.shadow.normalBias=r*.013;key.shadow.needsUpdate=true;R.shadowMap.needsUpdate=true;
  floor.material.uniforms.uR.value=r;shade.scale.setScalar(r*3);shade.position.y=r*.0006;}
const step=r=>r>300?100:r>120?20:r>40?10:r>24?5:2;

/* ---------- size lines, drawn on the floor beside the model ---------- */
let dims=null,tags=[];
const labelSizes=new ResizeObserver(entries=>{
  for(const entry of entries){
    const t=tags.find(t=>t.e===entry.target);
    if(t)t.half=entry.target.offsetWidth/2;
  }
  dirty=true;go();
});
function measure(m,d){
  if(dims){S.remove(dims);dims.geometry.dispose();dims.material.dispose();}labelSizes.disconnect();tags.forEach(t=>t.e.remove());tags=[];dims=null;if(!d.len)return;
  const [L,H,B]=m.size,p=[],q=Math.max(L,B),g=q*.07,t=q*.018,y=q*.001,x0=-L/2,x1=L/2,z=B/2+g,xs=x0-g,seg=(a,b)=>p.push(...a,...b);
  seg([x0,y,z],[x1,y,z]);for(const x of[x0,x1]){seg([x,y,z-t*2.4],[x,y,z+t]);seg([x-t*.6,y,z+t*.6],[x+t*.6,y,z-t*.6]);}
  if(d.span){seg([xs,y,-B/2],[xs,y,B/2]);for(const w of[-B/2,B/2]){seg([xs-t,y,w],[xs+t*2.4,y,w]);seg([xs-t*.6,y,w+t*.6],[xs+t*.6,y,w-t*.6]);}}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));
  dims=new T.LineSegments(G,new T.LineBasicMaterial({color:d.est?0xe8c26a:0xa9d8f2,transparent:true,opacity:0}));dims.renderOrder=4;S.add(dims);
  tag(d.len,[0,y,z+t*1.2],d.est);if(d.span)tag(d.span,[xs-t*1.4,y,0],d.est);
}
function tag(txt,p,est,cls){const e=D.createElement('span');e.className='hl-tag'+(est?' est':'')+(cls?' '+cls:'');e.innerHTML=txt;lab.append(e);const item={e,p:new T.Vector3(...p)};tags.push(item);labelSizes.observe(e);return e;}
let person=null;
async function figure(m){
  const id=busy;try{person=person||await load('person');}catch(e){return;}if(id!==busy)return;
  person.U.uCut.value=person.L.uPen.value=calm()||!tl?-1.1:1.1;put(person.g);R.shadowMap.needsUpdate=true;dirty=true;go();const q=Math.max(m.size[0],m.size[2]);
  person.g.position.set(m.size[0]*.36,0,m.size[2]*.5+Math.min(q*.05,6)-(m.k==='a-01'||m.k==='a-02'||m.k==='a-23'?m.size[2]*.26:0));person.g.rotation.y=-.6;
}

/* ---------- show one ---------- */
let tl=null,busy=0;
async function show(k,o={}){
  const id=++busy,d=BY[k];mode='one';sec.dataset.mode='one';words(d);$$('.hl-pick button[data-k]').forEach(b=>b.dataset.k===k?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));$('.hl-all')?.setAttribute('aria-pressed','false');
  sec.classList.add('wait');let m;
  try{m=await load(k);}catch(e){sec.classList.remove('wait');fail();return;}
  if(id!==busy)return;sec.classList.remove('wait');
  clear();cur=m;put(m.g);m.g.position.set(0,d.lift||0,0);m.g.rotation.set(0,0,0);m.flip.position.y=-2*(d.lift||0);m.flip.visible=true;floor.material.uniforms.uG.value=step(m.R);light(m.R,m.size[1]);measure(m,d);
  cam.yaw=o.yaw??d.yaw??-.62;cam.pitch=d.pitch??.2;cam.vy=0;cam.y=(d.lift||0)+m.size[1]*.42;view();cam.dist=calm()||o.first?cam.want:cam.want*1.14;
  sec.classList.add('live');
  if(calm()){m.U.uCut.value=m.L.uPen.value=-1.1;dims&&(dims.material.opacity=.95);shade.material.opacity=.62;sec.classList.add('done');tl=null;}
  else{m.U.uCut.value=m.L.uPen.value=1.1;sec.classList.remove('done');tl={m,t:0};}
  figure(m);dirty=true;go();next(k);
}
const on=new Set(),put=g=>{on.add(g);S.add(g);};
function clear(){on.forEach(g=>S.remove(g));on.clear();labelSizes.disconnect();tags.forEach(t=>t.e.remove());tags=[];if(dims){S.remove(dims);dims.geometry.dispose();dims.material.dispose();dims=null;}}
function next(k){const i=M.findIndex(m=>m.k===k),n=M[(i+1)%M.length];if(innerWidth<900)return;(W.requestIdleCallback||setTimeout)(()=>load(n.k).catch(()=>{}),{timeout:4000});}
function words(d){$('.hl-code').textContent=`Sheet ${d.k.toUpperCase()} · ${d.where}`;$('.hl-name').textContent=d.name;$('.hl-line').textContent=d.line;$('.hl-demo').href=`/atlas/${d.k}/#demo`;$('.hl-demo span').textContent='Run the guided demo';$('.hl-open').href=`/atlas/${d.k}/`;$('.hl-open b').textContent=d.k.toUpperCase();
  $('.hl-figs').innerHTML=d.figs.map(f=>`<span${f[2]?' class="est"':''}><small>${f[0]}</small><b>${f[1]}</b></span>`).join('');$('.hl-say').textContent=`${d.name}, sheet ${d.k.toUpperCase()}`;}
function fail(){const i=$('.hl-still');if(!i.getAttribute('src'))i.src=i.dataset.src;sec.classList.add('still');}

/* ---------- all of them at one scale ---------- */
// Separate neighbouring labels without changing a model's scale.
const rowOrder=['l-02','x-04','a-01','a-23','a-02'];
function lineup(){
  for(const t of tags){
    const m=t.model,d=BY[m.k],i=rowOrder.indexOf(m.k);
    const x=i<0?30:wide()?-144+i*124:(i-2)*170,z=i<0?-280:248;
    m.g.position.set(x,d.lift||0,z);
    if(i<0)t.p.set(x,m.size[1],z);else t.p.set(x,0,340);
    const name=w>=1450?d.name:d.short;
    if(t.e.textContent!==name)t.e.textContent=name;
    t.offset=i<0?-15:17;
  }
}
async function all(){
  const id=++busy;mode='all';sec.dataset.mode='all';$$('.hl-pick button[data-k]').forEach(b=>b.removeAttribute('aria-current'));$('.hl-all').setAttribute('aria-pressed','true');
  sec.classList.add('wait');$('.hl-code').textContent='Six sheets · one scale';$('.hl-name').textContent='Tank to carrier';$('.hl-line').textContent='All six stand on one floor at one scale. Each big square is 100 ft on a side.';$('.hl-figs').innerHTML='';$('.hl-demo').href='#ladH';$('.hl-demo span').textContent='See the size ladder';$('.hl-say').textContent='All six models at one scale';
  let L;try{L=await Promise.all(M.map(m=>load(m.k)));}catch(e){sec.classList.remove('wait');fail();return;}
  if(id!==busy)return;sec.classList.remove('wait');clear();cur=null;tl=null;
  L.forEach(m=>{
    put(m.g);m.g.rotation.set(0,0,0);m.flip.position.y=-2*(BY[m.k].lift||0);
    m.U.uCut.value=m.L.uPen.value=calm()?-1.1:1.1;
    tag(BY[m.k].short,[0,0,0],0,'nm');tags.at(-1).model=m;
  });
  lineup();
  floor.material.uniforms.uG.value=20;light(470,250);floor.material.uniforms.uR.value=420;
  cam.yaw=-.16;cam.pitch=.205;cam.vy=0;cam.y=55;view();cam.dist=calm()?cam.want:cam.want*1.05;tl=calm()?null:{list:L,t:0};sec.classList.add('live');sec.classList.toggle('done',calm());dirty=true;go();
}

/* ---------- camera and frames ---------- */
let w=0,h=0;
function size(){const r=cv.parentElement.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);dpr=Math.min(devicePixelRatio||1,w*h>2.6e6?1.25:w<700?1.5:1.75,2)*(slow?.7:1);R.setPixelRatio(dpr);R.setSize(w,h,false);C.aspect=w/h;const q=$('.hl-cap').getBoundingClientRect(),z=cv.getBoundingClientRect();edge=wide()?q.right-z.left+26:24;if(!cur&&mode==='all'&&tags.length)lineup();view();dirty=true;}
const wide=()=>w>=900;
const room0=()=>wide()?w-edge-20:w;
function view(){const ox=wide()?(mode==='all'?-w*.115:-(edge-30)/2):0,oy=wide()?(mode==='all'?-h*.098:-h*.015):-h*.03;C.setViewOffset(w,h,ox,oy,w,h);C.updateProjectionMatrix();if(cur)fit(cur);else if(mode==='all')fit({all:1});if(calm())cam.dist=cam.want;}
function fit(m){const f=Math.tan(C.fov*Math.PI/360);if(m.all){// The flight deck is 1,106 feet long. Keep both ends in the frame.
    cam.want=Math.max(675/(f*C.aspect*(wide()?.735:.925))+100,352/f);return;}
  const r=Math.hypot(m.size[0],m.size[2])/2,free=wide()?clamp(room0()/w*1.02,.45,.72):.98,flat=r*(m.size[0]>m.size[2]*2.4?.94:.95);cam.want=Math.max(flat/(f*C.aspect*free),(m.size[1]*.5+r*.3)/(f*(wide()?.98:.8)))+r*(wide()?.3:.5);}
const P=new T.Vector3();
let edge=40;
function draw(dt){
  if(tl){tl.t+=dt;if(tl.m){const t=tl.t,m=tl.m,a=ease(clamp(t/1.25,0,1)),b=ease(clamp((t-1.05)/1.9,0,1));m.L.uPen.value=1.1-2.2*a;m.U.uCut.value=1.1-2.2*b;shade.material.opacity=.62*b;if(person&&person.g.parent){person.L.uPen.value=1.1-2.2*a;person.U.uCut.value=1.1-2.2*b;}
      if(dims)dims.material.opacity=.95*clamp((t-2)/.8,0,1);if(t>2.2)sec.classList.add('done');if(t>3.1){m.L.uPen.value=m.U.uCut.value=-1.1;tl=null;}}
    else{let on=false;tl.list.forEach((m,i)=>{const t=tl.t-i*.28,a=ease(clamp(t/1.1,0,1)),b=ease(clamp((t-.7)/1.5,0,1));m.L.uPen.value=1.1-2.2*a;m.U.uCut.value=1.1-2.2*b;if(t<2.3)on=true;});shade.material.opacity=.62*ease(clamp((tl.t-1)/2,0,1));if(tl.t>2.2)sec.classList.add('done');if(!on)tl=null;}}
  const k=1-Math.exp(-dt*(mode==='all'?.9:2.6));cam.dist+=(cam.want-cam.dist)*k;
  if(!drag){cam.yaw+=cam.vy*dt;cam.vy*=Math.exp(-dt*2.2);if(!calm())cam.yaw+=mode==='all'?Math.sin(performance.now()/9000)*.009*dt:.075*dt*(tl?.6:1);}
  const cp=Math.cos(cam.pitch);C.position.set(Math.sin(cam.yaw)*cp*cam.dist,cam.y+Math.sin(cam.pitch)*cam.dist,Math.cos(cam.yaw)*cp*cam.dist);C.near=cam.dist*.08;C.far=cam.dist*30;C.lookAt(0,cam.y,0);C.updateProjectionMatrix();
  // Mirror the rulers to the near sides of the floor as the camera passes
  // the nose or tail. Use the same transform for their captions.
  if(dims){
    const sx=C.position.x/cam.dist, sz=C.position.z/cam.dist;
    if(Math.abs(sx)>.02)dims.scale.x=sx>0?-1:1;
    if(Math.abs(sz)>.02)dims.scale.z=sz>0?1:-1;
  }
  R.render(S,C);
  const placed=[];
  for(const t of tags){
    P.copy(t.p);if(dims)P.multiply(dims.scale);P.project(C);
    const x=(P.x+1)*w/2,half=t.half||46;let y=(1-P.y)*h/2;
    const lo=wide()?edge:8, hi=w-(wide()?18:8), ymax=h-(wide()?96:45);
    if(!dims)y+=t.offset||0;
    let ok=P.z<1&&P.z>-1&&x-half>lo&&x+half<hi&&y>(wide()?105:20)&&y<ymax;
    if(ok){
      // Separate neighbouring names on compact displays.
      for(let j=0;j<3&&placed.some(b=>Math.abs(b.x-x)<b.half+half+5&&Math.abs(b.y-y)<(wide()?31:27));j++)y+=36;
      ok=y<ymax&&!placed.some(b=>Math.abs(b.x-x)<b.half+half+5&&Math.abs(b.y-y)<(wide()?31:27));
      if(ok)placed.push({x,y,half});
    }
    t.e.style.transform=`translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    t.e.style.opacity=ok?'':0;
  }
}
let fr=0,sum=0;
function tick(n){raf=0;if(!vis||D.hidden)return;const dt=Math.min(.05,(n-last)/1000||.016);const real=n-last;last=n;draw(dt);
  if(!calm()&&real<400){sum+=real;if(++fr===90){if(sum/fr>30&&!slow){slow=1;size();}fr=0;sum=0;}}
  if(!calm()||tl||drag||Math.abs(cam.vy)>.01||Math.abs(cam.want-cam.dist)>.02||dirty){dirty=false;raf=requestAnimationFrame(tick);}}
const go=()=>{if(!raf&&vis&&!D.hidden){last=performance.now();raf=requestAnimationFrame(tick);}};

/* ---------- hands ---------- */
let drag=null;
function hands(){
  cv.addEventListener('pointerdown',e=>{if(e.button)return;drag={x:e.clientX,y:e.clientY,t:e.timeStamp,touch:e.pointerType!=='mouse'};cv.setPointerCapture(e.pointerId);sec.classList.add('held');cam.vy=0;go();});
  cv.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y,dt=Math.max(8,e.timeStamp-drag.t)/1000,k=drag.touch?.0075:.0052;cam.yaw-=dx*k;cam.vy=clamp(-dx*k/dt*.5,-3,3);if(!drag.touch)cam.pitch=clamp(cam.pitch+dy*.003,.03,1.2);drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;dirty=true;go();});
  const up=()=>{drag=null;sec.classList.remove('held');go();};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('keydown',e=>{const k=e.key;if(k==='ArrowLeft')cam.yaw-=.14;else if(k==='ArrowRight')cam.yaw+=.14;else if(k==='ArrowUp')cam.pitch=clamp(cam.pitch+.06,.03,1.2);else if(k==='ArrowDown')cam.pitch=clamp(cam.pitch-.06,.03,1.2);else return;e.preventDefault();e.stopPropagation();dirty=true;go();});
  sec.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k)show(b.dataset.k);else if(b.classList.contains('hl-all'))mode==='all'?show(M[0].k):all();});
}
export async function start(){
  if(!('DecompressionStream' in W)){fail();return;}
  try{room();}catch(e){fail();return;}
  hands();size();new ResizeObserver(()=>{size();go();}).observe(cv.parentElement);
  new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis)go();},{threshold:.02}).observe(sec);
  D.addEventListener('visibilitychange',go);MQ.addEventListener?.('change',()=>{dirty=true;go();});
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();sec.classList.remove('live');fail();});
  await show(M[0].k,{first:1});
}
sec.__hall={show,all,cam,get R(){return R;},get S(){return S;},freeze(y,p){if(y!=null)cam.yaw=y;if(p!=null)cam.pitch=p;cam.dist=cam.want;tl=null;for(const k in cache)cache[k].then(m=>{m.U.uCut.value=m.L.uPen.value=-1.1;});shade.material.opacity=.62;dims&&(dims.material.opacity=.95);sec.classList.add('done');draw(0);}};
start();
