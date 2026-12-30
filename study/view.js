/* Compact, dimensioned meshes for orthographic studies. Metres throughout. */
import {plateMarker} from './linked.js?v=17';
import {reference,divider,gallery} from './display.js?v=5';
const models=new Map();
export async function getModel(key){
 if(models.has(key))return models.get(key);
 const res=await fetch('/atlas/plates/'+key+'.bin?v='+(key==='x-04'?5:['p-16','p-17','p-32','a-14','l-05','l-11'].includes(key)?4:3));
 if(!res.ok)throw Error('Mesh unavailable');
 const raw=await res.arrayBuffer(),[magic,n,m]=new Uint32Array(raw,0,3);
 if(magic!==0x314c5441||32+n*8+m*2!==raw.byteLength||m%3)throw Error('Bad plate');
 const [size,...extent]=new Float32Array(raw,16,4),arr=new Uint16Array(raw,32,n*4);
 const pos=new Float32Array(n*3),color=new Float32Array(n*3),glazing=new Float32Array(n);
 // Existing glass colors in the compact palette. Avoid inferring glass from
 // brightness on the rest of the collection.
 const canopy={'a-01':0x4bb1,'a-10':0x4bb1,'a-02':0x10a2,'p-17':0x5aa6}[key];
 for(let i=0;i<n;i++){
   for(let j=0;j<3;j++)pos[i*3+j]=(arr[4*i+j]/65534-.5)*size;
   const rawColor=arr[4*i+3];
   // Untextured white in a baked mesh is the missing paint map. Use a satin finish.
   const c=rawColor===65535?0x8493:rawColor;
   if(rawColor===canopy)glazing[i]=1;
   color[3*i]=((c>>11)/31)**2.2;
   color[3*i+1]=(((c>>5)&63)/63)**2.2;
   color[3*i+2]=((c&31)/31)**2.2;
 }
 const data={extent,pos,color,glazing,indices:new Uint16Array(raw,32+n*8,m)};
 if(models.size>=4)models.delete(models.keys().next().value);
 models.set(key,data);return data;
}

// Only trace drawings with an authored scale. Never stretch a mesh to fit the ink.
// Plans are drawn around a designer's datum. The mesh is centered on its
// exterior bounds, which also include the aft fairings or deck elevators.
// These plate offsets are in metres and never move the elevation.
export function planCenter(registration,scale){
 const [x,y]=registration?.planOffset||[0,0];
 return [660+x*scale,300+y*scale]
}
// CHAMP's drawChamp() uses k=88 SVG units per metre but omits data-mpu.
// Keep that authored scale local to this plate, never infer it from a model.
export function drawingScale(svg,registration){
 const mpu=Number(svg?.dataset.mpu);
 if(mpu>0)return (registration?.viewScale||1)/mpu;
 return svg?.id===registration?.drawing?registration?.sheetScale:undefined
}
export async function trace({id,registration,session},svg,paper,active){
 const {pos,indices,extent}=await getModel(id);
 if(!active())return;
 // Some multi-view sheets specify a local scale for the plan only.
 const k=drawingScale(svg,registration),box=svg.viewBox.baseVal;
 const ns='http://www.w3.org/2000/svg';
 const layer=document.createElementNS(ns,'svg');layer.classList.add('as-trace');
 layer.setAttribute('viewBox',[box.x,box.y,box.width,box.height].join(' '));
 layer.setAttribute('aria-hidden','true');
 const plan=svg.id==='plan',up=id==='a-02'&&plan;
 const [length,height,span]=extent;
 // Registration points are in the original SVG coordinate system. All plates use
 // metres per SVG unit, including the legacy drawings laid out in feet.
 let views=[plan?[...planCenter(registration,k),true]:[660,320,false]];
 if(registration?.views){
   if(registration.drawingScale&&Math.abs(k-registration.drawingScale)>.02)throw Error('Drawing variant has a different scale');
   views=registration.views.map(([x,y,mode='plan'])=>[x,y,!['side','side-left','front'].includes(mode),mode==='front',mode==='up',mode==='left'||mode==='side-left']);
 }else if(id==='a-01'||id==='a-02'){
   const u=.3048*k;
   const plateWidth=box.width+2*box.x,plateHeight=box.height+2*box.y;
   views=[[plateWidth/2-u*2.5,plateHeight/2-u*(up?1:plan?3:2),plan]];
 }else if(id==='c-01')views=[[360,420,true],[360,965-k*height/2,false]];
 else if(id==='p-07')views=[[470+.69*k,530,true],[470+.69*k,190+k*(1.2-height/2),false]];
 else if(id==='x-04')views=[
   [96+k*length/2,244,true],[96+k*length/2,672-k*height/2,false],[880,394-k*height/2,false,true]
 ];
 if(!Number.isFinite(k)||!box.width)throw Error('Unscaled sheet');
 let drawn=0;
 for(const [cx,cy,top,front,vertical=up,left=id==='x-04'] of views){
   const width=(vertical||front?span:length)*k,height=(vertical?length:extent[top?2:1])*k;
   if(cx-width/2<box.x-10||cx+width/2>box.x+box.width+10||cy-height/2<box.y||cy+height/2>box.y+box.height||!height)continue;
   const f=Math.min(1.7,1850/Math.max(width,height));
   const mask=document.createElement('canvas'),out=document.createElement('canvas');
   mask.width=out.width=Math.ceil(width*f)+10;mask.height=out.height=Math.ceil(height*f)+10;
   const ctx=mask.getContext('2d');ctx.fillStyle='#ffbb32';ctx.beginPath();
   for(let i=0;i<indices.length;i+=3){
     for(let j=0;j<3;j++){
       const a=indices[i+j]*3;
       const x=mask.width/2+(vertical||front?pos[a+2]:left?-pos[a]:pos[a])*k*f;
       const y=mask.height/2+(vertical?-pos[a]:top?pos[a+2]:-pos[a+1])*k*f;
       if(j)ctx.lineTo(x,y);else ctx.moveTo(x,y);
     }
     ctx.closePath();
     // Combine triangles of opposite winding without cancelling their projected area.
     ctx.fill();ctx.beginPath();
   }
   const g=out.getContext('2d');for(const [x,y] of [[-3,0],[3,0],[0,-3],[0,3]])g.drawImage(mask,x,y);
   g.globalCompositeOperation='destination-out';g.globalAlpha=.82;g.drawImage(mask,0,0);
   const im=document.createElementNS(ns,'image');
   for(const [a,b] of Object.entries({x:cx-out.width/2/f,y:cy-out.height/2/f,width:out.width/f,height:out.height/f,href:out.toDataURL()}))im.setAttribute(a,b);
   layer.append(im);drawn++;
   const mark=session?.ixMark;
   if(mark?.id===id&&mark.key===svg.id)plateMarker(layer,mark,cx,cy,k,extent,top,front,vertical,left);
 }
 if(!drawn)throw Error('No registered view');
 paper.append(layer);return ()=>layer.remove();
}

export function surface(T,data){
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(data.pos,3));
 geo.setAttribute('color',new T.BufferAttribute(data.color,3));
 geo.setIndex(new T.BufferAttribute(data.indices,1));geo.computeVertexNormals();geo.computeBoundingSphere();
 // Preserve hard edges and smooth only facets that share a shallow crease.
 // Each corner normal uses area-weighted neighbors at the same indexed vertex.
 const mat=new T.MeshStandardMaterial({flatShading:false,vertexColors:true,side:T.DoubleSide,metalness:.21,roughness:.53});
 // View-dependent softbox reflections. Use model coordinates for the fine
 // grain so it stays attached to the surface. No downloaded texture maps.
 const finish={value:1};
 mat.onBeforeCompile=shader=>{
   shader.uniforms.studioFinish=finish;
   shader.uniforms.unitSize={value:Math.max(...data.extent)};
   shader.vertexShader='attribute float glazing; varying float glassMask; varying vec3 localPos; uniform float unitSize;\n'+
    shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nglassMask=glazing;localPos=position/unitSize;');
   shader.fragmentShader='varying float glassMask; varying vec3 localPos; uniform float studioFinish;\n'+
    shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,0.19,glassMask*studioFinish);
    `).replace('#include <opaque_fragment>',`
      if(studioFinish>0.5){
        vec3 eye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
        vec3 r=reflect(-eye,normal);
        float rim=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
        float soft=smoothstep(.08,.36,r.y)*(1.-smoothstep(.52,.83,r.y));
        float strip=1.-smoothstep(.015,.078,abs(r.y-.62+.28*r.x));
        vec3 grain=fract(localPos*vec3(387.,1837.,425.));
        float f=fract(dot(grain,grain.yzx+vec3(19.13,29.5,15.93)))-.5;
        outgoingLight*=1.+f*.032;
        outgoingLight+=vec3(.68,.85,1.)*(.028*soft+.014*strip+rim*.085);
        outgoingLight+=glassMask*(vec3(.47,.74,1.)*(.18*soft+rim*.42)+vec3(.97,.90,.75)*.54*strip);
      }
      #include <opaque_fragment>
    `);
 };
 const p=data.pos,ix=data.indices,norm=geo.attributes.normal;
 const u=new T.Vector3(),v=new T.Vector3(),w=new T.Vector3(),n=new T.Vector3(),avg=new T.Vector3();
 const positions=[],colors=[],normals=[],faces=[],glass=[];
 for(let i=0;i<ix.length;i+=3){
   u.fromArray(p,3*ix[i]);v.fromArray(p,3*ix[i+1]);w.fromArray(p,3*ix[i+2]);
   n.crossVectors(v.sub(u),w.sub(u)).normalize();
   for(let j=0;j<3;j++){
     const a=ix[i+j];avg.fromBufferAttribute(norm,a);
     if(avg.dot(n)>.85){faces.push(a);continue}
     const index=norm.count+positions.length/3;
     positions.push(p[3*a],p[3*a+1],p[3*a+2]);colors.push(data.color[3*a],data.color[3*a+1],data.color[3*a+2]);
     normals.push(n.x,n.y,n.z);faces.push(index);glass.push(data.glazing?.[a]||0);
   }
 }
 function extend(name,more){
   const old=geo.attributes[name].array,all=new Float32Array(old.length+more.length);
   all.set(old);all.set(more,old.length);geo.setAttribute(name,new T.BufferAttribute(all,3));
 }
 extend('normal',normals);extend('position',positions);extend('color',colors);geo.setIndex(faces);
 geo.setAttribute('glazing',new T.BufferAttribute(data.glazing||new Float32Array(p.length/3),1));extend('glazing',glass);
 const group=new T.Group(),body=new T.Mesh(geo,mat);group.add(body);
 const line=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffcd63,depthTest:false}));
 line.renderOrder=2;line.visible=false;group.add(line);
 const plane=new T.Plane();
 let edges;
 function section(axis,ratio){
   line.visible=ratio<1;
   if(!line.visible){mat.clippingPlanes=[];if(edges)edges.material.clippingPlanes=[];return}
   const level=data.extent[axis]*(ratio-.5);
   plane.normal.set(0,0,0).setComponent(axis,-1);plane.constant=level;
   mat.clippingPlanes=[plane];if(edges)edges.material.clippingPlanes=[plane];
   const out=[],p=data.pos,q=data.indices;
   for(let i=0;i<q.length;i+=3){
     const start=out.length;
     for(let j=0;j<3;j++){
       const a=q[i+j]*3,b=q[i+(j+1)%3]*3,da=p[a+axis]-level,db=p[b+axis]-level;
       if((da>0)===(db>0))continue;
       const t=da/(da-db);for(let k=0;k<3;k++)out.push(p[a+k]+(p[b+k]-p[a+k])*t);
     }
     if(out.length-start!==6)out.length=start;
   }
   line.geometry.dispose();line.geometry=new T.BufferGeometry();
   line.geometry.setAttribute('position',new T.Float32BufferAttribute(out,3));
 }
 function mode(print,tint,ghost){
   finish.value=print||tint||ghost?0:1;
   if(print&&!edges){
     edges=new T.LineSegments(new T.EdgesGeometry(geo,34),new T.LineBasicMaterial({color:0xaadeff,transparent:true,opacity:.73}));
     group.add(edges);
   }
   if(edges){edges.visible=print;edges.material.color.set(tint||0xaadeff)}
   mat.color.set(tint||(print?0x123c58:0xffffff));mat.vertexColors=!tint&&!print;
   mat.transparent=ghost;mat.opacity=ghost?.46:1;mat.depthWrite=true;
   mat.side=ghost?T.FrontSide:T.DoubleSide;
   mat.polygonOffset=!!print;mat.polygonOffsetFactor=1;mat.polygonOffsetUnits=1;mat.needsUpdate=true;
 }
 function dispose(){group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
 return {data,group,mode,section,dispose};
}
// Reuse the page's imported module. Opening Study must not depend on the
// original animated scene starting first, especially on mobile.
export async function graphics(){
 let gl;
 try{
   const T=window.W104?.view?.THREE||await import('three');
   const canvas=document.createElement('canvas');
   const opts={alpha:true,antialias:true,powerPreference:'low-power'};
   gl=canvas.getContext('webgl2',opts);
   if(gl){
     const renderer=new T.WebGLRenderer({...opts,canvas,context:gl});
     return {canvas,renderer,T};
   }
 }catch{gl?.getExtension('WEBGL_lose_context')?.loseContext()}
 const {project}=await import('./project.js?v=17');
 return {canvas:document.createElement('canvas'),project};
}
// Project the actual silhouette instead of the corners of an empty bounding box.
// Use one pixels-per-metre value for a pair, even when the two panes are different.
function bounds(data,az,alt){
 const ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(alt),se=Math.sin(alt);
 let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
 const p=data.pos;
 for(let i=0;i<p.length;i+=3){
   const x=ca*p[i]-sa*p[i+2],y=ce*p[i+1]-se*(sa*p[i]+ca*p[i+2]);
   left=Math.min(left,x);right=Math.max(right,x);bottom=Math.min(bottom,y);top=Math.max(top,y);
 }
 return {left,right,top,bottom};
}
function framing(group,w,h,az,alt,stack,spin,layout,straight){
 const split=group.length===2&&!stack,boxes=group.map(m=>bounds(m.data,az,alt));
 if(stack&&boxes.length===2){
   const [a,b]=boxes;
   boxes.fill({left:Math.min(a.left,b.left),right:Math.max(a.right,b.right),
     bottom:Math.min(a.bottom,b.bottom),top:Math.max(a.top,b.top)});
 }
 const wide=Math.max(.001,...boxes.map(b=>b.right-b.left));
 const tall=Math.max(.001,...boxes.map(b=>b.top-b.bottom));
 // Orbit with a fixed radius so the object does not grow and shrink every turn.
 const diameter=Math.max(.001,...group.map(m=>Math.hypot(...m.data.extent)));
 const margin=(x,y)=>straight&&y>=172?51:Math.min(stack&&x<560?54:36,y*.18);
 const fit=(x,y)=>Math.min(x*.90/(spin?diameter:wide),
    Math.max(1,y-2*margin(x,y))/(spin?diameter:tall));
 const vertical=split&&(layout?layout==='rows':fit(w,h/2)>=fit(w/2,h));
 const dw=split&&!vertical?w/2:w,dh=vertical?h/2:h;
 const centers=boxes.map(b=>spin?[0,0]:[(b.right+b.left)/2,(b.top+b.bottom)/2]);
 return {dw,dh,vertical,split,centers,scale:fit(dw,dh),layout:vertical?'rows':split?'columns':'single'};
}

export async function viewer(ctx,host,catalog,alive,openPlate,openDrawing){
 const session=ctx.session,requested=session.second;
 host.setAttribute('data-metric','');
 const keys=Object.keys(catalog).filter(k=>catalog[k].mesh).sort();
 const first=keys.includes(session.first)?session.first:ctx.id,second=keys.includes(requested)&&requested!==first?requested:'';
 const {canvas,renderer,T,project}=await graphics();
 if(!alive()){renderer?.dispose();renderer?.forceContextLoss();return}
 const symbol=path=>'<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
 const cube='M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10';
 const expand='M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',collapse='M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3';
 host.innerHTML=
 '<div class="as-panel"><div class="as-visual">'+
 '<div class="as-line as-ctrl"><button data-view="iso" aria-label="Three-quarter view">3/4</button><button data-view="plan">Plan</button><button data-view="side">Side</button><button data-view="front">Front</button>'+
 '<span class="as-split"></span><button data-act="out" aria-label="Zoom out">−</button><button data-act="fit" title="Center and fit the model">Fit</button><button data-act="in" aria-label="Zoom in">+</button>'+
 '<button data-act="focus" aria-label="Expand viewer"></button></div>'+
 '<div class="as-canvas"><div class="as-caption" aria-live="polite"></div><div class="as-scale"></div><div class="as-pose"></div></div>'+
 '<div class="as-modes" role="group" aria-label="Display options">'+
 '<button data-act="solid">'+symbol(cube)+'Solid</button>'+
 '<button data-act="print">'+symbol('M4 4h16v16H4zM4 10h16M4 15h16M10 4v16M15 4v16')+'Blueprint</button>'+
 '<button data-act="slice"></button><span class="as-split"></span>'+
 '<button data-act="spin">'+symbol('M19 6c3 2 3 5-2 9s-11 6-14 3 1-9 5-11m4-3 5 1-3 4M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0')+'Orbit</button></div>'+
 '<div class="as-foot">Drag to rotate · Pinch or scroll to zoom · Shift-drag to pan · Double-click to reset</div></div>'+
 '<div class="as-tools" role="region" aria-label="Model settings" tabindex="0">'+
 '<div class="as-set"><label><b>Subject A</b><select class="as-first"></select></label><div class="as-read"></div>'+
 '<label><b>Compare with B</b><select class="as-peer"></select></label><div class="as-read"></div>'+
 '<div class="as-line"><button data-act="stack">Overlay</button><button data-act="wipe">Wipe</button></div></div>'+
 '<div class="as-set as-presentation"><label><b>Scale reference</b><select class="as-guide"><option value="">No reference</option><option value="person">Person</option><option value="car">Car</option><option value="field">Football field</option></select></label>'+
 '<div class="as-line"><button data-act="gallery">Gallery</button><button data-act="ar">View in AR</button></div></div>'+
 '<div class="as-set"><label><b>Section plane</b><output class="as-percent"></output><select class="as-axis"><option value="0">Length</option><option value="1">Height</option><option value="2">Width</option></select></label>'+
 '<input aria-label="Visible section" type="range" min="1" max="100" value="100" step="1">'+
 '<div class="as-line"><button data-act="restore">Whole</button><button data-act="units">Use metres</button></div></div>'+
 '<div class="as-line as-views"><button data-act="plate">Model views</button><button data-act="trace">Match drawing</button></div>'+
 '<div class="as-line"><button data-act="share">Copy link</button><button data-act="save">Save view</button></div><div class="as-saved" role="status"></div>'+
 '<div class="as-kicker">Model dimensions</div><p class="as-info"></p></div></div>';

 const q=s=>host.querySelector(s),qa=s=>[...host.querySelectorAll(s)];
 const a=q('.as-first'),b=q('.as-peer'),axis=q('.as-axis'),range=q('input'),el=q('.as-canvas'),caption=q('.as-caption');
 const act=k=>q('[data-act="'+k+'"]');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const dropMetric=()=>host.removeAttribute('data-metric');
 if(!first)a.add(new Option('Choose a 3D subject',''));
 b.add(new Option('One model',''));
 for(const k of keys)for(const s of [a,b])s.add(new Option(k.toUpperCase()+'  '+(catalog[k].subject||catalog[k].name),k));
 a.value=first;b.value=second;
 let metric=window.__unitsMode?window.__unitsMode()==='met':ctx.read('metric',false);
 const len=x=>+(metric?x:x/.3048).toFixed(2)+(metric?'\u202fm':'\u202fft');
 const rulers=[0,1].map(()=>{
   const line=document.createElement('div');
   line.className='as-dimension';line.hidden=true;line.setAttribute('aria-hidden','true');
   line.append(document.createElement('span'));el.append(line);return line;
 });
 el.prepend(canvas);canvas.tabIndex=0;canvas.ariaLabel='3D study. Drag or use arrow keys to turn. Plus and minus zoom. When zoomed, hold Shift to pan. Zero resets.';
 let camera,scene;
 if(renderer){
   renderer.autoClear=false;renderer.localClippingEnabled=true;renderer.setClearColor(0,0);
   renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.3:1.7));
   camera=new T.OrthographicCamera(-1,1,1,-1,.01,6000);scene=new T.Scene();
   scene.add(new T.HemisphereLight(0xe6f5ff,0x8495b5,1.32));
   for(const [c,i,x,y,z] of [[0xfff0d9,2.36,5,8,4],[0x9bcfff,1.64,-4,4,-6],[0xd9efff,.59,1,-2,4]]){
     const light=new T.DirectionalLight(c,i);light.position.set(x,y,z);scene.add(light)
   }
 }else{
   act('spin').hidden=true;
   q('.as-foot').textContent='Lightweight mode · Drag to rotate · Scroll to zoom · Shift-drag to pan';
 }
 let group=[],width=0,height=0,az=.58,alt=.38,zoom=1,view='iso',spin=false,stack=false,print=false,serial=0,disposed=false;
 const views={plan:[0,Math.PI/2],front:[Math.PI/2,0],side:[0,0],iso:[.58,.38]};
 const params=session.query,initial=session.pose;
 const number=(v,f,lo,hi)=>v!=null&&v!==''&&Number.isFinite(+v)?Math.max(lo,Math.min(hi,+v)):f;
 const key=initial?.view??params.get('view');
 view=Object.hasOwn(views,key)?key:'iso';
 [az,alt]=views[view];
 if(key==='free'||key===''){
   view='';az=number(initial?.az??params.get('az'),az,-7,7);alt=number(initial?.alt??params.get('alt'),alt,-1.569,1.569);
 }
 print=initial?.print??(params.get('surface')==='blueprint');
 zoom=number(initial?.zoom??params.get('zoom'),1,.25,12);
 axis.value=String(Math.round(number(initial?.axis??params.get('axis'),0,0,2)));
 range.value=String(Math.round(number(initial?.cut??params.get('cut'),100,1,100)));
 let panX=number(initial?.panX??params.get('panx'),0,-6,6),panY=number(initial?.panY??params.get('pany'),0,-6,6);
 const dialog=host.closest('dialog');
 const guide=reference(host),wipe=divider(el,request);
 let wiping=false,restore=null;
 guide.setup(initial?.guide??params.get('ref'),metric);
 let focused=initial?.focused??(params.get('focus')==='1');
 function focusMode(){
   dialog.classList.toggle('as-immersive',focused);
   const btn=act('focus'),name=focused?'Show model settings':'Expand viewer';
   btn.innerHTML=symbol(focused?collapse:expand)+'<span>'+(focused?'Controls':'Focus')+'</span>';
   btn.ariaLabel=btn.title=name;btn.setAttribute('aria-pressed',String(focused));
   host.scrollTop=0;
 }
 act('focus').onclick=()=>{focused=!focused;focusMode();request()};
 focusMode();
 const pose=()=>({view,az:az%(2*Math.PI),alt,zoom,print,stack,focused,panX,panY,guide:guide.sel.value,wipe:wiping?wipe.value:null,axis:axis.value,cut:range.value});
 let layoutLock='',panWidth=1,panHeight=1;
 function resetPan(){panX=panY=0}
 function clampPan(){
   const limit=Math.max(0,(zoom-1)*.5);
   panX=Math.max(-limit,Math.min(limit,panX));panY=Math.max(-limit,Math.min(limit,panY));
 }
 clampPan();
 let raf=0,last=0,cutDirty=false,motion=null,softwareTick;
 const nominal=renderer?renderer.getPixelRatio():1;
 let low=false,dragTimer;
 function refine(){
   if(!renderer||nominal<=1)return;
   if(!low){low=true;renderer.setPixelRatio(1)}
   clearTimeout(dragTimer);dragTimer=setTimeout(()=>{if(disposed)return;low=false;renderer.setPixelRatio(nominal);request()},180);
 }
 const select=(n,on)=>n.setAttribute('aria-pressed',String(on));
 function draw(now){
   raf=0;if(disposed||!alive())return;
   const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
   if(w!==width||h!==height){
     width=w;height=h;layoutLock='';
     if(renderer)renderer.setSize(w,h,false);else{canvas.width=w;canvas.height=h}
   }
   if(motion){
     const k=Math.min(1,Math.max(0,(now-motion.time)/380)),t=k*k*(3-2*k);
     az=motion.az+t*motion.da;alt=motion.alt+t*motion.dh;zoom=motion.zoom+t*(1-motion.zoom);
     if(k===1){motion=null;[az,alt]=views[view];zoom=1}else request();
   }
   if(spin&&!document.hidden){
     const dt=Math.min(.06,(now-(last||now))*.001);last=now;
     // Ease through broadside views and rise gradually to reveal the planform.
     az+=dt*(.26-.085*Math.cos(2*az));
     alt+=(.47+.41*Math.sin(az)-alt)*(1-Math.exp(-dt*1.25));
     if(renderer)request();else{clearTimeout(softwareTick);softwareTick=setTimeout(request,60)}
   }
   const max=Math.max(.001,...group.map(m=>Math.hypot(...m.data.extent)));
   const straight=!spin&&!stack&&!wiping&&!reel.active()&&['plan','front','side'].includes(view);
   const {dw,dh,centers,scale,layout,split,vertical}=framing(group,w,h,az,alt,stack||wiping,spin,layoutLock,straight);
   const px=zoom*guide.fit(scale,zoom);
   const seam=Math.round(w*wipe.value/100);
   panWidth=dw;panHeight=dh;
   const status=q('.as-pose'),label=(group.length===2?'Same scale · ':'')+Math.round(zoom*100)+'%';
   if(status.textContent!==label)status.textContent=label;
   status.hidden=!group.length;
   if(el.dataset.layout!==layout)el.dataset.layout=layout;
   // Dimension the complete model only in an orthographic preset at fit.
   // A ruler on a partial, moving, or foreshortened silhouette is misleading.
   for(const [i,line] of rulers.entries()){
     const model=group[i];
     if(!straight||zoom!==1||motion||range.value!=='100'||!model||dh<172){if(!line.hidden)line.hidden=true;continue}
     const extent=model.data.extent,wide=extent[view==='front'?2:0],span=wide*px;
     const tall=extent[view==='plan'?2:1]*px;
     const y=(dh+tall)/2+16;
     if(span<120||y>dh-32||span>dw-4){line.hidden=true;continue}
     const item=catalog[i?b.value:a.value],estimated=item.estimate||!item.ft;
     line.style.width=span+'px';
     line.style.left=((dw-span)/2+(split&&!vertical?dw*i:0))+'px';
     line.style.top=(y+(vertical?dh*i:0))+'px';
     line.firstChild.textContent=(estimated?'≈ ':'')+len(wide);
     line.classList.toggle('as-marked',!!estimated);
     line.hidden=false;
   }
   if(renderer){
     camera.position.set(Math.sin(az)*Math.cos(alt),Math.sin(alt),Math.cos(az)*Math.cos(alt)).multiplyScalar(max*2);
     camera.up.set(0,1,0);if(view==='plan'&&!spin&&!motion)camera.up.set(0,0,-1);
     camera.lookAt(0,0,0);camera.near=Math.max(.0001,max*.08);camera.far=max*5;
     renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);renderer.clear();
   }else canvas.getContext('2d').clearRect(0,0,w,h);
   for(const [i,m] of group.entries()){
     const cx=centers[i][0]-panX*dw/px,cy=centers[i][1]+panY*dh/px;
     if(!renderer){
       const g=canvas.getContext('2d');
       if(wiping){g.save();g.beginPath();g.rect(i?seam:0,0,i?w-seam:seam,h);g.clip()}
       project(canvas,m.data,dw/2+(split&&!vertical?dw*i:0),dh/2+(split&&vertical?dh*i:0),dw,dh,px,az,alt,
         {cx,cy,blue:print,tint:stack?(i?0xf9bd53:0x62c5ff):0,ghost:stack&&i===1,axis:+axis.value,ratio:+range.value/100});
       if(wiping)g.restore();
       continue;
     }
     camera.left=cx-dw/(2*px);camera.right=cx+dw/(2*px);
     camera.bottom=cy-dh/(2*px);camera.top=cy+dh/(2*px);camera.updateProjectionMatrix();
     if(cutDirty)m.section(Number(axis.value),Number(range.value)/100);
     renderer.setViewport(split&&!vertical?dw*i:0,split&&vertical?dh*(1-i):0,dw,dh);
     if(wiping)renderer.setScissor(i?seam:0,0,i?w-seam:seam,h);
     else renderer.setScissor(split&&!vertical?dw*i:0,split&&vertical?dh*(1-i):0,dw,dh);
     renderer.setScissorTest(true);
     renderer.clearDepth();scene.add(m.group);renderer.render(scene,camera);scene.remove(m.group);
   }
   cutDirty=false;
   const bar=q('.as-scale');bar.hidden=!group.length;
   const mult=metric?1:.3048,base=Math.min(dw*.36,130)/px/mult,pow=10**Math.floor(Math.log10(base));
   const tick=pow*([5,2,1].find(x=>x<=base/pow)||1);
   bar.style.width=tick*px*mult+'px';bar.textContent=+tick.toPrecision(3)+(metric?'\u202fm':'\u202fft');
 }
 function request(){if(!raf&&!disposed)raf=requestAnimationFrame(draw)}
 const resize=new ResizeObserver(request);resize.observe(el);
 function controls(){
   for(const el of qa('[data-view]'))select(el,el.dataset.view===view&&!spin);
   el.dataset.mode=print?'blueprint':'solid';
   select(act('spin'),spin);select(act('print'),print);select(act('solid'),!print);select(act('stack'),stack);
   act('plate').disabled=!a.value;
   act('trace').hidden=!catalog[a.value]?.reg;
   act('ar').disabled=act('gallery').disabled=!group.length;
   act('wipe').disabled=group.length!==2;
   select(act('wipe'),wiping);wipe.show(wiping);
   act('wipe').textContent=wiping?'Separate':'Slider';
   el.classList.toggle('as-wiping',wiping);
   act('save').disabled=act('share').disabled=!group.length;
   act('stack').disabled=group.length!==2;act('stack').textContent=stack?'Separate':'Overlay';
   const slice=act('slice'),cut=range.value!=='100';
   select(slice,cut);
   if(slice.dataset.cut!==String(cut)){
     slice.dataset.cut=String(cut);
     slice.innerHTML=symbol('M4 5h16v14H4zM12 2v20M4 11l6-6m2 4-8 8m4 2 4-4')+(cut?'Whole':'Half section');
   }
   q('.as-percent').textContent=range.value+'% visible';
   range.setAttribute('aria-valuetext',range.value+' percent visible');
   act('restore').disabled=!cut;
   act('units').textContent=metric?'Use feet':'Use metres';
   request();
 }
 function finish(){
   group.forEach((g,i)=>g.mode?.(print,stack?(i?0xf9bd53:0x62c5ff):null,stack&&i===1));
   cutDirty=true;controls();
 }
 function readings(){
   caption.replaceChildren();
   qa('.as-read').forEach((m,i)=>{
     const model=group[i],k=i?b.value:a.value;
     m.replaceChildren();if(!model||!k)return;
     const item=catalog[k],title=document.createElement('span');
     title.textContent=(i?'B  ':'A  ')+k.toUpperCase()+' · '+(item.subject||item.name);
     caption.append(title);
     const [l,h,w]=model.data.extent;
     const readings=[['Length',l],['Width',w],['Height',h]];
     for(const [label,value] of readings){
       const cell=document.createElement('span'),num=document.createElement('strong');
       num.textContent=len(value);cell.append(label,num);m.append(cell);
     }
     m.classList.toggle('as-marked',item.estimate||!item.ft);
     if(item.estimate||!item.ft)m.append('Estimated');
   });
   q('.as-info').textContent='Illustrative geometry, including visible fittings. Amber marks estimates. Sections show modeled surfaces.';
   if(group.length===2){
     const delta=group[0].data.extent[0]-group[1].data.extent[0];
     const d=document.createElement('strong');d.className='as-delta';
     d.textContent=Math.abs(delta)<.005?'Same model length':(delta>0?'A':'B')+' is '+len(Math.abs(delta))+' longer';
     q('.as-info').prepend(d);
   }
   if(['x-04','a-01','p-17'].includes(a.value)){
     const source=document.createElement('a');
     source.href=({'x-04':'https://www.dvidshub.net/news/232877/x-37b-orbital-test-vehicle-fact-sheet','a-01':'https://www.af.mil/About-Us/Fact-Sheets/Display/Article/104506/f-22-raptor/','p-17':'https://www.tusas.com/urunler/ucak/ozgun-gelistirme/kaan'})[a.value];
     source.textContent=' Published dimensions ↗';source.target='_blank';source.rel='noopener noreferrer';q('.as-info').append(source);
   }
   if(catalog[a.value]?.profile||catalog[b.value]?.profile)q('.as-info').prepend('X-02 shows a schematic based on the GBI drawing. ');
 }
 async function load(){
   const seq=++serial;
   if(a.value===b.value||!a.value)b.value='';
   session.first=a.value;session.second=b.value;
   b.disabled=!a.value;for(const opt of b.options)opt.disabled=!!a.value&&opt.value===a.value;
   const keys=[a.value,b.value].filter(Boolean);
   caption.textContent='Loading models…';
   const restoreStack=seq===1&&!!b.value&&(initial?.stack??(params.get('overlay')==='1'));
   const mark=seq===1&&b.value?(initial?initial.wipe:params.get('wipe')):null;
   stack=false;wiping=false;layoutLock='';if(seq!==1){zoom=1;resetPan()}
   for(const x of group)x.dispose?.();group=[];controls();
   qa('.as-read').forEach(n=>n.replaceChildren());
   try{
     const loaded=await Promise.all(keys.map(getModel));if(seq!==serial||disposed||!alive())return;
     group=loaded.map(data=>renderer?surface(T,data):{data});stack=restoreStack;wiping=mark!=null&&!stack&&group.length===2;
     wipe.set(number(mark,50,0,100));readings();finish();return true;
   }catch{if(seq===serial&&!disposed){readings();caption.textContent='Model unavailable. Choose another subject.';request()}}
 }
 function update(k){
   spin=false;view=k;layoutLock='';resetPan();
   if(renderer&&!reduced.matches&&group.length){
     const da=views[k][0]-az;
     motion={az,alt,zoom,time:performance.now(),da:Math.atan2(Math.sin(da),Math.cos(da)),dh:views[k][1]-alt};
   }else{motion=null;[az,alt]=views[k];zoom=1}
   controls();
 }
 a.onchange=b.onchange=load;
 for(const v of qa('[data-view]'))v.onclick=()=>update(v.dataset.view);
 act('plate').onclick=()=>{
   if(a.value===ctx.id)openPlate();
   else if(catalog[a.value]?.mesh)ctx.goDirect('/atlas/'+a.value+'/?study=plate');
 };
 act('trace').onclick=()=>{
   const item=catalog[a.value];if(!item?.reg)return;
   const drawing=item.drawing||(item.reg==='ft'?(view==='side'?'side':'plan'):item.reg==='elev'&&view==='plan'?'plan':'ga');
   if(a.value===ctx.id)openDrawing(drawing);
   else ctx.goDirect('/atlas/'+a.value+'/?study=draw&drawing='+drawing+'&outline=1');
 };
 act('solid').onclick=()=>{print=false;finish()};
 act('print').onclick=()=>{print=true;finish()};
 guide.sel.onchange=()=>{guide.setup(guide.sel.value,metric);zoom=1;resetPan();request()};
 act('units').onclick=()=>{metric=!metric;guide.setup(guide.sel.value,metric);ctx.save('metric',metric);window.__setUnits?.(metric?'met':'imp');readings();controls()};
 act('wipe').onclick=()=>{stack=false;wiping=!wiping;wipe.set(50);layoutLock='';resetPan();zoom=1;finish()};
 act('stack').onclick=()=>{wiping=false;stack=!stack;layoutLock='';resetPan();zoom=1;finish()};
 act('spin').onclick=()=>{motion=null;spin=!spin;last=0;view='';layoutLock=el.dataset.layout;if(spin){zoom=1;resetPan()}if(Math.abs(alt)>1.35)alt=.59;controls()};
 const section=()=>{cutDirty=true;controls()};
 range.oninput=axis.onchange=section;
 act('slice').onclick=()=>{range.value=range.value==='100'?50:100;section()};
 act('restore').onclick=()=>{range.value=100;section()};
 act('fit').onclick=()=>{zoom=1;resetPan();layoutLock='';request()};
 const scale=f=>{if(motion){motion=null;view='';controls()}refine();zoom=Math.max(.25,Math.min(12,zoom*f));clampPan();request()};
 act('out').onclick=()=>scale(.8);act('in').onclick=()=>scale(1.25);
 function viewLink(){
   if(!a.value)return;
   const url=new URL('/atlas/'+a.value+'/',location.origin);url.searchParams.set('study','compare');
   if(b.value)url.searchParams.set('with',b.value);
   const p=pose(),set=(k,v)=>url.searchParams.set(k,String(v));
   if(stack)set('overlay',1);
   if(wiping)set('wipe',wipe.value);
   if(guide.sel.value)set('ref',guide.sel.value);
   if(print)set('surface','blueprint');
   if(view!=='iso')set('view',view||'free');
   if(!view){set('az',p.az.toFixed(4));set('alt',alt.toFixed(4))}
   if(zoom!==1)set('zoom',zoom.toFixed(3));
   if(panX)set('panx',panX.toFixed(4));
   if(panY)set('pany',panY.toFixed(4));
   if(focused)set('focus',1);
   if(p.cut!=='100'){set('axis',p.axis);set('cut',p.cut)}
   return url;
 }
 act('save').onclick=()=>{
   const url=viewLink(),value=url.pathname+url.search;
   ctx.save('bookmark',value);
   q('.as-saved').textContent=ctx.bookmark()===value?'Saved on this device. Open it from Explore or the register.':'Browser storage is unavailable.';
 };
 act('share').onclick=async()=>{
   const url=viewLink(),el=act('share');
   try{await navigator.clipboard.writeText(url.href);el.textContent='View link copied'}catch{
     let input=q('.as-url');
     if(!input){input=document.createElement('input');input.className='as-url';input.readOnly=true;input.ariaLabel='Study link';el.after(input)}
     input.value=url.href;input.focus();input.select();
   }
   setTimeout(()=>el.textContent='Copy link',1800);
 };
 const points=new Map();let span=0;
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);span=0;spin=false;controls()};
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>points.delete(e.pointerId);
 function turn(x,y){
   if(!layoutLock)layoutLock=el.dataset.layout;
   view='';spin=false;motion=null;refine();az+=x;alt=Math.max(-1.565,Math.min(1.565,alt+y));controls()
 }
 function pan(dx,dy){
   panX+=dx/panWidth;panY+=dy/panHeight;clampPan();refine();request();
 }
 canvas.onpointermove=e=>{
   const old=points.get(e.pointerId);if(!old)return;
   points.set(e.pointerId,[e.clientX,e.clientY]);
   if(points.size===2){
     const [a,b]=points.values(),next=Math.hypot(a[0]-b[0],a[1]-b[1]);
     if(span&&next)scale(next/span);span=next;
     pan((e.clientX-old[0])*.5,(e.clientY-old[1])*.5);
   }else if(e.shiftKey&&zoom>1)pan(e.clientX-old[0],e.clientY-old[1]);
   else turn((old[0]-e.clientX)*.008,(e.clientY-old[1])*.008);
 };
 canvas.addEventListener('wheel',e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001))},{passive:false});
 canvas.ondblclick=()=>update('iso');
 canvas.onkeydown=e=>{
   const d={ArrowUp:[0,.1],ArrowDown:[0,-.1],ArrowRight:[.1,0],ArrowLeft:[-.1,0]}[e.key];
   if(d){e.preventDefault();e.stopPropagation();if(e.shiftKey&&zoom>1)pan(d[0]*360,-d[1]*360);else turn(...d)}
   else if(['+','=','-','0'].includes(e.key)){e.preventDefault();e.stopPropagation();if(e.key==='0')update('iso');else scale(e.key==='-'?.8:1.25)}
 };
 let dismissAR;
 act('ar').onclick=async()=>{
   const model=group[0]?.data,k=a.value;if(!model)return;
   try{
     const {openAR}=await import('./ar.js?v=17');
     if(!disposed&&model===group[0]?.data) dismissAR=openAR(host,model,catalog[k],len,surface,act('ar'));
   }catch{q('.as-saved').textContent='Unable to load the AR preview.'}
 };
 const reel=gallery(dialog,canvas,Object.keys(catalog).filter(k=>catalog[k].mesh),k=>catalog[k].subject||catalog[k].name,
 async(k,play)=>{
   spin=play&&!reduced.matches;last=0;
   if(!k){controls();return}
   a.value=k;b.value='';view='';az=.7;alt=.34;motion=null;print=false;
   guide.setup('',metric);range.value='100';return load();
 },dispose=>{
   if(!restore)return;
   const r=restore;restore=null;motion=null;spin=false;layoutLock='';
   a.value=r.a;b.value=r.b;session.first=r.a;session.second=r.b;
   ({az,alt,view,zoom,panX,panY,stack,print}=r);range.value=r.cut;wiping=r.wipe!=null;
   guide.setup(r.guide,metric);wipe.set(r.wipe??50);
   if(dispose)return;
   act('gallery').focus({preventScroll:true});
   load().then(ok=>{
     if(!ok)return;
     ({az,alt,view,zoom,panX,panY,stack,print}=r);wiping=r.wipe!=null;wipe.set(r.wipe??50);finish();
   });
 },reduced);
 function startGallery(full){
   if(restore||!group.length)return;
   restore={...pose(),a:a.value,b:b.value};reel.open(a.value,full);
 }
 act('gallery').onclick=()=>startGallery(true);
 load().then(ok=>{if(ok&&session.ar){session.ar=false;act('ar').click();return}if(ok&&params.get('gallery')==='1'&&!session.shown){session.shown=true;startGallery(false)}});
 const stopSpin=()=>{if(reduced.matches){spin=false;motion=null;controls()}};
 reduced.addEventListener('change',stopSpin);
 return ()=>{dismissAR?.();reel.stop(true);dialog.classList.remove('as-immersive');dropMetric();reduced.removeEventListener('change',stopSpin);clearTimeout(dragTimer);clearTimeout(softwareTick);session.pose=pose();disposed=true;cancelAnimationFrame(raf);resize.disconnect();group.forEach(m=>m.dispose?.());renderer?.dispose();renderer?.forceContextLoss()};
}
