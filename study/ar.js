/* Room previews use only the selected compact mesh. No video is fetched,
   recorded or uploaded. Only the explicit Place action can request XR. */
import {project} from './project.js?v=18';
export function miniature(data,target){
 return Math.min(1,target/Math.max(...data.extent));
}

// Single, uncompressed USDA layer. Align the local file data at byte 64
// using an extra field. The central directory has no extra fields.
export function packageModel(data,factor){
 const {pos,color,indices,extent}=data;
 const xyz=[],rgb=[];
 const fmt=x=>Number(x.toFixed(6));
 for(let i=0;i<pos.length;i+=3){
   xyz.push('('+fmt(pos[i]*factor)+', '+fmt((pos[i+1]+extent[1]/2)*factor)+', '+fmt(pos[i+2]*factor)+')');
   rgb.push('('+fmt(color[i])+', '+fmt(color[i+1])+', '+fmt(color[i+2])+')');
 }
 const layer='#usda 1.0\n'+
 '(\n    defaultPrim = "Exhibit"\n    metersPerUnit = 1\n    upAxis = "Y"\n)\n'+
 'def Xform "Exhibit" {\n'+
 '    def Mesh "Shape" (\n        prepend apiSchemas = ["MaterialBindingAPI"]\n    ) {\n'+
 '        uniform token subdivisionScheme = "none"\n        uniform bool doubleSided = true\n'+
 '        point3f[] points = ['+xyz.join(',')+']\n'+
 '        int[] faceVertexCounts = ['+new Array(indices.length/3).fill(3).join(',')+']\n'+
 '        int[] faceVertexIndices = ['+indices.join(',')+']\n'+
 '        color3f[] primvars:displayColor = ['+rgb.join(',')+'] (\n            interpolation = "vertex"\n        )\n'+
 '        rel material:binding = </Exhibit/Finish>\n    }\n'+
 '    def Material "Finish" {\n'+
 '        token outputs:surface.connect = </Exhibit/Finish/Paint.outputs:surface>\n'+
 '        def Shader "Paint" {\n            uniform token info:id = "UsdPreviewSurface"\n'+
 '            color3f inputs:diffuseColor.connect = </Exhibit/Finish/Color.outputs:result>\n'+
 '            float inputs:metallic = 0.19\n            float inputs:roughness = 0.48\n            token outputs:surface\n        }\n'+
 '        def Shader "Color" {\n            uniform token info:id = "UsdPrimvarReader_float3"\n'+
 '            string inputs:varname = "displayColor"\n            float3 inputs:fallback = (0.35, 0.41, 0.48)\n'+
 '            float3 outputs:result\n        }\n    }\n}\n';
 const encoder=new TextEncoder(),bytes=encoder.encode(layer),name=encoder.encode('Atlas.usda');
 let crc=0xffffffff;
 for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 crc=(~crc)>>>0;
 const len=bytes.length,cd=64+len,end=cd+46+name.length;
 const pack=new Uint8Array(end+22),v=new DataView(pack.buffer);
 const u16=(p,x)=>v.setUint16(p,x,true),u32=(p,x)=>v.setUint32(p,x,true);
 function header(p){
   u16(p,20);u16(p+8,33);u32(p+10,crc);u32(p+14,len);u32(p+18,len);u16(p+22,name.length);
 }
 u32(0,0x04034b50);header(4);u16(28,34-name.length);pack.set(name,30);
 u16(30+name.length,0x1986);u16(32+name.length,30-name.length);pack.set(bytes,64);
 u32(cd,0x02014b50);u16(cd+4,20);header(cd+6);pack.set(name,cd+46);
 u32(end,0x06054b50);u16(end+8,1);u16(end+10,1);u32(end+12,end-cd);u32(end+16,cd);
 return new Blob([pack],{type:'model/vnd.usdz+zip'});
}

async function place(session,data,factor,build,readout,root,onEnd){
 let renderer,mesh,hit,ring,ended=false;
 function dispose(){
   if(ended)return;ended=true;
   hit?.cancel();renderer?.setAnimationLoop(null);
   mesh?.dispose();ring?.geometry.dispose();ring?.material.dispose();
   renderer?.dispose();renderer?.forceContextLoss();onEnd();
 }
 session.addEventListener('end',dispose,{once:true});
 try{
   const T=window.W104?.view?.THREE||await import('three');
   if(ended)return;
   renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
   renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');
   renderer.setClearColor(0x000000,0);
   await renderer.xr.setSession(session);
   const viewer=await session.requestReferenceSpace('viewer');
   if(ended)return;
   hit=await session.requestHitTestSource({space:viewer});if(ended){hit?.cancel();return}
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.01,100);
   scene.add(new T.HemisphereLight(0xffffff,0x758599,2.25));
   const lamp=new T.DirectionalLight(0xfff5e9,2.2);lamp.position.set(3,7,4);scene.add(lamp);
   mesh=build(T,data);mesh.group.scale.setScalar(factor);
   mesh.group.visible=false;scene.add(mesh.group);
   ring=new T.Mesh(new T.RingGeometry(.065,.073,56).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffce68,side:T.DoubleSide}));
   ring.visible=false;ring.matrixAutoUpdate=false;scene.add(ring);
   let placed=false,prev='';
   const message=s=>{if(s!==prev)readout.textContent=prev=s};
   const put=()=>{
     if(placed||!ring.visible)return;
     placed=true;
     mesh.group.position.setFromMatrixPosition(ring.matrix);
     mesh.group.position.y+=data.extent[1]*factor/2;
     mesh.group.visible=true;ring.visible=false;
     message('Placed. Walk around the model or tap Move.');
   };
   for(const [key,n] of [['smaller',.8],['bigger',1.25]])root.querySelector('[data-xr='+key+']').onclick=()=>{
     const prev=mesh.group.scale.x,k=Math.max(.0001,Math.min(1,prev*n));
     mesh.group.scale.setScalar(k);mesh.group.position.y+=(k-prev)*data.extent[1]/2;factor=k;
     if(placed)message('Model scale 1∶'+Number((1/k).toFixed(2))+' · '+Number((Math.max(...data.extent)*k).toFixed(2))+' m overall')
   };
   session.addEventListener('select',put);
   root.querySelector('[data-xr=move]').onclick=()=>{placed=false;mesh.group.visible=false};
   root.querySelector('[data-xr=turn]').onclick=()=>{mesh.group.rotation.y+=Math.PI/6};
   renderer.setAnimationLoop((_,frame)=>{
     if(!frame||ended)return;
     if(!placed){
       const pose=frame.getHitTestResults(hit)[0]?.getPose(renderer.xr.getReferenceSpace());
       ring.visible=!!pose&&pose.transform.matrix[5]>.86;
       if(ring.visible){ring.matrix.fromArray(pose.transform.matrix);ring.matrixWorldNeedsUpdate=true}
       message(ring.visible?'Tap the ring to place the model.':'Move your phone slowly over a flat surface.');
     }
     renderer.render(scene,camera);
   });
 }catch(e){try{await session.end()}catch{}finally{dispose()}throw e}
}

export function openAR(host,data,item,len,build,from){
 const root=document.createElement('dialog');root.className='as-ar';root.setAttribute('aria-label','View in your space');
 root.innerHTML='<div class="ar-details"><b>AR · SUBJECT A</b><h2></h2><label>Model size<select><option value=".4">Tabletop</option><option value="1">Floor</option><option value="real">Actual model scale</option><option value="72x">1∶72 scale</option><option value="144x">1∶144 scale</option><option value="700x">1∶700 scale</option></select></label><canvas class="ar-preview" width="680" height="234" aria-label="Rotatable model preview"></canvas><label>Preview angle<input type="range" class="ar-orbit" min="-180" max="180" value="32" step="1"></label><p class="ar-measure"></p><p class="ar-status" role="status">Checking this device…</p><div class="as-line"><button class="ar-start" hidden>Place in room</button><a class="ar-file"></a><button class="ar-close">Close</button></div></div>'+
 '<div class="ar-hud" hidden><p></p><button data-xr="move">Move</button><button data-xr="turn">Turn 30°</button><button data-xr="smaller">−</button><button data-xr="bigger">+</button><button data-xr="end">End AR</button></div>';
 const q=s=>root.querySelector(s),sel=q('select'),file=q('a'),launch=q('.ar-start'),note=q('.ar-status');
 q('h2').textContent=item.subject||item.name;
 const ios=file.relList?.supports?.('ar');
 const orbit=q('.ar-orbit'),preview=q('.ar-preview'),g=preview.getContext('2d');
 function render(){
   const w=preview.width,h=preview.height;
   g.fillStyle='#061421';g.fillRect(0,0,w,h);
   g.strokeStyle='#1d3348';for(let i=0;i<w;i+=34){g.beginPath();g.moveTo(i,h);g.lineTo((i-w/2)*.26+w/2,h*.44);g.stroke()}
   const a=Number(orbit.value)*Math.PI/180,[l,dy,dz]=data.extent,ca=Math.abs(Math.cos(a)),sa=Math.abs(Math.sin(a)),f=Math.min(w*.87/(l*ca+dz*sa),h*.78/(dy+.33*(l*sa+dz*ca)));
   project(preview,data,w/2,h/2,w,h,f,a,.33)
 }
 orbit.oninput=render;render();
 let url,xr,scale,closed=false;
 function update(){
   scale=sel.value==='real'?1:sel.value.endsWith('x')?1/parseInt(sel.value,10):miniature(data,Number(sel.value));
   const ratio=scale===1?'1∶1':'1∶'+Number((1/scale).toFixed(2));
   const measure=data.extent.map(v=>len(v*scale));
   q('.ar-measure').textContent=ratio+' · '+measure[0]+' long × '+measure[2]+' wide × '+measure[1]+' high. '+(item.estimate||!item.ft?'Estimated shape and scale. ':'Illustrative shape. ')+(scale===1&&Math.max(...data.extent)>3?'Large model. Choose an open space.':'');
   if(url)URL.revokeObjectURL(url);
   url=URL.createObjectURL(packageModel(data,scale));file.href=url;
   if(ios){
     file.rel='ar';
     const img=document.createElement('img');img.src='/atlas/thumb.jpg';img.alt='';img.width=36;img.height=20;
     file.replaceChildren(img,'Open in Quick Look');
   }else{file.download='Atlas-'+item.name.replace(/[^a-z0-9_-]/gi,'-')+'.usdz';file.textContent='Save USDZ'}
 }
 function restore(){
   xr=null;q('.ar-details').hidden=false;q('.ar-hud').hidden=true;root.classList.remove('ar-running');launch.disabled=false;
 }
 function cleanup(){
   if(closed)return;closed=true;
   xr?.end().catch(()=>{});if(url)URL.revokeObjectURL(url);
   root.remove();if(from.isConnected)from.focus({preventScroll:true});
   removeEventListener('pagehide',cleanup);
 }
 q('.ar-close').onclick=()=>root.close();sel.onchange=update;
 root.onclose=cleanup;root.oncancel=e=>{if(xr){e.preventDefault();xr.end().catch(()=>{})}};
 q('[data-xr=end]').onclick=()=>xr?.end().catch(()=>{});
 root.addEventListener('beforexrselect',e=>{if(e.target.closest('button'))e.preventDefault()});
 launch.onclick=async()=>{
   if(xr)return;launch.disabled=true;
   try{
     const session=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test'],optionalFeatures:['dom-overlay'],domOverlay:{root}});
     if(closed){await session.end();return}
     xr=session;root.classList.add('ar-running');q('.ar-details').hidden=true;q('.ar-hud').hidden=false;
     await place(session,data,scale,build,q('.ar-hud p'),root,restore);
   }catch{restore();note.textContent='AR could not start. Check camera access and surface tracking or open the USDZ model.'}
 };
 host.append(root);root.showModal();update();addEventListener('pagehide',cleanup);
 async function check(){
   let ok=false;
   try{ok=await navigator.xr?.isSessionSupported('immersive-ar')}catch{}
   if(closed)return;
   launch.hidden=!ok;
   note.textContent=ok?'Use a clear, level surface. Tap the ring to place the model.':ios?'Open the model in Apple Quick Look, then select AR.':'Live placement is unavailable in this browser. Save the USDZ file and open it on a compatible phone or tablet.';
 }
 check();return cleanup;
}
