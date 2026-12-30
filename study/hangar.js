// Each compact mesh is in metres. Keep its authored bounds and put its lowest
// point on the floor. Only the camera moves when visiting another bay.
import {getModel,graphics,surface} from './view.js?v=22';
import {project} from './project.js?v=20';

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

// The display bundle carries its own smooth normals, per-vertex finishes,
// linear dimensions and optional painted surfaces. Keep these
// on the original mesh, rather than rebuilding the subject from its plate.
function fullModel(T,geo){
 const {props}=geo.attributes,ix=geo.index.array;
 const meshMaterial=glass=>{
   const mat=new T.MeshStandardMaterial({side:T.DoubleSide,transparent:glass,opacity:glass?.59:1,depthWrite:!glass});
   mat.forceSinglePass=true;
   mat.onBeforeCompile=shader=>{
     shader.uniforms.deckImage={value:geo.userData.deck||null};
     const common='varying vec3 paint,finish; varying vec2 deckUV;\n';
     shader.vertexShader=common+'attribute vec3 pigment,props;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       paint=pigment; finish=props; deckUV=uv;`);
     shader.fragmentShader=common+'uniform sampler2D deckImage;\n'+shader.fragmentShader
       .replace('#include <color_fragment>',`
        vec3 base=paint;
        if(finish.z>1.5){
           vec4 marking=texture2D(deckImage,deckUV);
           if(marking.a<.36)discard;
           base=marking.rgb*(finish.z<2.5?1.14:1.);
        }
        diffuseColor.rgb=sRGBTransferEOTF(vec4(base,1.)).rgb;
       `)
       .replace('#include <roughnessmap_fragment>',`
         float roughnessFactor=mix(.81-.48*finish.y,.15,finish.x);`)
       .replace('#include <metalnessmap_fragment>',`
         float metalnessFactor=finish.y*finish.y*.62*(1.-finish.x);`)
       .replace('#include <opaque_fragment>',`
         vec3 eye=normalize(vViewPosition);
         vec3 ref=reflect(-eye,normal)*mat3(viewMatrix);
         float rim=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
         float spec=.2+.8*finish.y;
         float wing=abs(ref.z);
         float band=1.-smoothstep(.018,.056+.12*roughnessFactor,abs(ref.y-.34*wing));
         float roof=1.-smoothstep(.01,.035+.13*roughnessFactor,abs(abs(ref.x)-.27*ref.y));
         float sky=smoothstep(-.12,.91,ref.y);
         outgoingLight+=spec*(vec3(.036,.065,.11)*sky+vec3(.081,.135,.212)*rim);
         outgoingLight+=vec3(.74,.89,1.)*(band*.085+roof*.125)*spec;
         if(finish.x>.5){
           outgoingLight=mix(outgoingLight,vec3(.075,.17,.27)*(.27+.83*sky),.41);
           outgoingLight+=vec3(.64,.84,1.)*(band*.29+.26*roof+.53*rim);
           diffuseColor.a+=.28*rim;
         }
         #include <opaque_fragment>
       `);
   };
   return mat
 };
 // Split glass without touching the vertex order or allocating another
 // index buffer. Draw the solid cockpit, then its transparent canopy.
 let end=ix.length;
 for(let i=0;i<end;){
   if(props.getX(ix[i])<.5){i+=3;continue}
   end-=3;
   for(let k=0;k<3;k++){const tmp=ix[i+k];ix[i+k]=ix[end+k];ix[end+k]=tmp}
 }
 const material=meshMaterial(false);
 if(end===ix.length)return new T.Mesh(geo,material);
 geo.addGroup(0,end,0);geo.addGroup(end,ix.length-end,1);
 return new T.Mesh(geo,[material,meshMaterial(true)])
}
function releaseMesh(o){
 o.geometry?.dispose();
 for(const m of [o.material].flat())if(m){m.map?.dispose();m.dispose()}
}

// A view from floor level separates wheel contact from the broad shadow
// of a raised fuselage. Render once on bay changes, never per orbit frame.
// Each channel represents a different height range and blur radius.
function contactMap(T,renderer,material){
 const view=new T.OrthographicCamera(),scene=new T.Scene();
 const relief=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{height:{value:1}},
   vertexShader:`varying float lift; uniform float height;
     void main(){
       lift=max(0.,(modelMatrix*vec4(position,1.)).y/height);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`varying float lift;
    void main(){gl_FragColor=vec4(exp(-lift*vec3(24.,6.,1.4)),1.);}`
 });
 const rt=new T.WebGLRenderTarget(768,768,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
 const u=material.uniforms;
 return {
   bake(model,mesh){
     const {cx,cz}=model,b=mesh.geometry.boundingBox,l=b.max.x-b.min.x,d=b.max.z-b.min.z,h=b.max.y-b.min.y;
     const size=Math.max(l,d)*1.12;
     const local=new T.Mesh(mesh.geometry,relief);
     local.position.set(0,-b.min.y,0);scene.add(local);
     view.left=view.bottom=-size/2;view.right=view.top=size/2;
     view.near=.005;view.far=h+2;view.position.set(0,-1,0);
     view.up.set(0,0,1);view.lookAt(0,0,0);view.updateProjectionMatrix();
     relief.uniforms.height.value=h;
     const previous=renderer.getRenderTarget();
     try{
       renderer.setRenderTarget(rt);renderer.render(scene,view)
     }finally{renderer.setRenderTarget(previous);scene.remove(local)}
     u.foot.value=rt.texture;u.bay.value.set(cx,cz,size)
   },
   reset(){u.bay.value.z=0},
   dispose(){rt.dispose();relief.dispose()}
 }
}

const stature=1.75;
// A fixed-height visitor in full 3D. Merge the pieces into one draw call.
// Ground clears the sole and no projected label enlarges a small model.
function visitor(T){
 const parts=new T.Group(),p=[],n=[],c=[],indices=[];
 const v=new T.Vector3(),normal=new T.Vector3(),color=new T.Color(),matrix=new T.Matrix4(),basis=new T.Matrix3(),r=new T.Quaternion();
 const cap=0xddeaff,trim=0x72cfff,suit=0x347ba7,belt=0x162d44,shoes=0x1d2e40;
 function add(g,tint,x,y,z,sx,sy,sz,q){
   const a=g.attributes.position,b=g.attributes.normal,off=p.length/3;
   matrix.compose(v.set(x,y,z),q||r.identity(),normal.set(sx,sy,sz));
   basis.getNormalMatrix(matrix);color.setHex(tint);
   for(let i=0;i<a.count;i++){
     v.fromBufferAttribute(a,i).applyMatrix4(matrix);normal.fromBufferAttribute(b,i).applyNormalMatrix(basis);
     p.push(v.x,v.y,v.z);n.push(normal.x,normal.y,normal.z);c.push(color.r,color.g,color.b)
   }
   for(const ix of g.index.array)indices.push(off+ix)
 }
 const oval=new T.SphereGeometry(1,18,14);
 function ell(tint,...args){add(oval,tint,...args)}
 function link(tint,from,to,r1,r2){
   const a=new T.Vector3(...from),b=new T.Vector3(...to),dir=b.clone().sub(a),m=a.lerp(b,.5);
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());
   const g=new T.CylinderGeometry(r2,r1,dir.length(),16);
   add(g,tint,m.x,m.y,m.z,1,1,1,q);g.dispose()
 }
 ell(cap,0,1.624,.001,.089,.126,.103);
 ell(cap,0,1.58,.033,.078,.085,.081);
 link(belt,[0,1.435,0],[0,1.56,0],.084,.057);
 ell(trim,0,1.46,0,.112,.042,.095);
 ell(suit,0,1.31,0,.215,.165,.125);
 const torso=new T.CylinderGeometry(.2,.147,.305,24);add(torso,suit,0,1.196,0,1,1,.69);torso.dispose();
 ell(belt,0,1.035,0,.174,.045,.118);
 ell(suit,0,.965,0,.179,.124,.125);
 const stripe=new T.BoxGeometry(.012,.275,.012);add(stripe,trim,0,1.192,.119,1,1,1);stripe.dispose();
 for(const side of [-1,1]){
   const hip=[side*.085,.944,0],knee=[side*.117,.528,side*.062+.019],ankle=[side*.149,.115,side*.086-.019];
   link(suit,hip,knee,.093,.067);ell(suit,...knee,.068,.09,.074);
   link(suit,knee,ankle,.071,.046);ell(suit,side*.131,.389,side*.075-.015,.07,.15,.077);
   link(trim,[ankle[0]*.95,.199,ankle[2]],[ankle[0]*.94,.221,ankle[2]],.056,.057);
   ell(shoes,...ankle,.056,.074,.078);
   ell(shoes,ankle[0],.051,ankle[2]+.067,.066,.051,.135);
   const shoulder=[side*.192,1.383,0],elbow=[side*.266,1.116,-side*.078],wrist=[side*.256,.886,.035-side*.128];
   ell(suit,...shoulder,.076,.074,.082);link(suit,shoulder,elbow,.072,.054);
   ell(suit,...elbow,.055,.061,.054);link(suit,elbow,wrist,.054,.035);
   ell(trim,...wrist,.039,.019,.039);ell(belt,wrist[0],.828,wrist[2]+.022,.039,.074,.045)
 }
 oval.dispose();
 const body=new T.BufferGeometry();body.setIndex(indices);
 for(const [key,arr] of [['position',p],['normal',n],['color',c]])body.setAttribute(key,new T.Float32BufferAttribute(arr,3));
 body.computeBoundingBox();
 const human=new T.Mesh(body,new T.MeshStandardMaterial({vertexColors:true,roughness:.68}));
 human.scale.y=stature/(body.boundingBox.max.y-body.boundingBox.min.y);
 human.position.y=-body.boundingBox.min.y*human.scale.y;parts.add(human);
 const pad=document.createElement('canvas');pad.width=pad.height=96;const g=pad.getContext('2d');
 const a=g.createRadialGradient(48,48,1,48,48,48);
 a.addColorStop(0,'#030712ff');a.addColorStop(.46,'#081322ad');a.addColorStop(1,'#10203a00');
 g.fillStyle=a;g.fillRect(0,0,96,96);
 g.strokeStyle='#7fd4ffcf';g.lineWidth=1.45;g.beginPath();g.arc(48,48,38,0,2*Math.PI);g.stroke();
 const base=new T.Mesh(new T.PlaneGeometry(1.15,1.15),new T.MeshBasicMaterial({map:new T.CanvasTexture(pad),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));
 base.rotation.x=-Math.PI/2;base.position.y=.003;
 parts.add(base);parts.visible=false;return parts
}

function createHall({renderer,T},models,{width,depth,span,unit},{enhance,report,request}){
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
   uniforms:{foot:{value:null},bay:{value:new T.Vector3()},stepSize:{value:unit<5?1:unit>75?10:5},span:{value:span}},
   vertexShader:`varying vec3 world;
   void main(){world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
   fragmentShader:`varying vec3 world;uniform float stepSize,span;
   uniform sampler2D foot;uniform vec3 bay;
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
     vec2 uv=(world.xz-bay.xy)/max(.001,bay.z)+.5;
     float across=length(uv-.5);
     float focus=bay.z>0.?1.-smoothstep(.35,.94,across):0.;
     base+=vec3(.019,.032,.056)*(grid(p)+.19*grid(p*5.))*(1.-.65*focus);
     base+=vec3(.034,.061,.10)*focus;
     base+=vec3(.024,.055,.095)*pow(glow,7.)*pow(facing,2.);
     if(bay.z>0.&&all(lessThanEqual(abs(uv-.5),vec2(.5)))){
       float lod=log2(max(1.,768.*length(fwidth(uv))));
       float ground=textureLod(foot,uv,max(1.65,lod)).r;
       float low=textureLod(foot,uv,max(3.6,lod)).g;
       float broad=textureLod(foot,uv,max(5.15,lod)).b;
       float shade=clamp(.8*ground+.67*low+.82*broad,0.,.96);
       vec2 edge=abs(uv-.5);
       base*=1.-shade*(1.-smoothstep(.45,.5,max(edge.x,edge.y)));
     }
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
   shadow.rotation.x=-Math.PI/2;m.shadow=shadow;
   const v=[],l=Math.min(.12*m.size,unit*.16);
   for(const a of [-1,1])for(const b of [-1,1]){
     const x=m.cx+a*(m.x*.52+.05),z=m.cz+b*(m.z*.52+.05);
     v.push(x-a*l,.005,z, x,.005,z, x,.005,z, x,.005,z-b*l)
   }
   const marks=new T.BufferGeometry();marks.setAttribute('position',new T.Float32BufferAttribute(v,3));
   m.marks=new T.LineSegments(marks,dim);scene.add(m.marks)
 }
 const ray=new T.Raycaster(),shading=contactMap(T,renderer,floor);
 const person=visitor(T),head=new T.Vector3(),sole=new T.Vector3();scene.add(person);
 let active,controller,hold,requested;
 function cancel(){
   clearTimeout(hold);controller?.abort();controller=null
 }
 function clear(){
   if(!active)return;
   const mesh=active.high;active.high=null;
   active.body.visible=true;active.shadow.visible=true;active.sharpBounds=null;
   if(mesh){scene.remove(mesh);releaseMesh(mesh)}
   active=null;shading.reset()
 }
 function focus(m){
   if(requested===m)return;
   cancel();clear();requested=m;
   if(!m)return;
   active=m;m.shadow.visible=false;
   m.body.geometry.computeBoundingBox();shading.bake(m,m.body);
   report('compact',m);
   if(!enhance)return;
   controller=new AbortController();
   const {signal}=controller;
   // Coalesce a quick run across the bay keys. Aborting a request also
   // invalidates in-flight decoding, including optional painted decks.
   hold=setTimeout(async()=>{
     let geo,mesh;
     try{
       report('loading',m);
       const [{loadScene},{decode}]=await Promise.all([import('./scenes.js?v=22'),import('./bundle.js?v=21')]);
       if(signal.aborted)return;
       const {source}=await loadScene(m.key,signal);
       if(signal.aborted)return;
       if(!source)throw Error('No detail');
       ({geo}=await decode(T,source.bytes));
       if(signal.aborted){geo.dispose();return}
       // The static hangar needs only the display attributes. Free the
       // rig's temporary selection and explosion buffers with the decoder.
       for(const prop of ['shift','movingID','interior','groupID'])geo.deleteAttribute(prop);
       geo.computeBoundingBox();
       const box=geo.boundingBox,d=box.getSize(new T.Vector3());
       if(![d.x,d.y,d.z].every(n=>n>0&&Number.isFinite(n)))throw Error('Invalid dimensions');
       mesh=fullModel(T,geo);
       mesh.position.set(m.cx,-box.min.y,m.cz);
       shading.bake(m,mesh);
       m.high=mesh;m.sharpBounds=[d.x,d.y,d.z];m.body.visible=false;
       scene.add(mesh);report('detail',m,geo.index.count/3);request()
     }catch{
       if(mesh)releaseMesh(mesh);else geo?.dispose();
       if(!signal.aborted)report('compact',m)
     }
   },90)
 }
 function approach(index,x,z){
   const distance=m=>Math.hypot(Math.max(0,Math.abs(m.cx-x)-m.x*.5),Math.max(0,Math.abs(m.cz-z)-m.z*.5));
   let nearest=active||models[index];
   for(const m of models)if(distance(m)+.6<distance(nearest))nearest=m;
   return nearest
 }

 return {
   resize(w,h,ratio){renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()},
   plan(){focus(null)},
   draw(index,mode,show,x,y,z,az,alt){
     const m=models[index];
     if(mode==='walk')focus(approach(index,x,z));else focus(m);
     person.visible=show;
     if(show){person.position.set(m.cx+(m.sharpBounds?.[0]||m.x)*.5+.68,0,m.cz);person.rotation.y=-.22}
     camera.position.set(x,y,z);camera.rotation.set(-alt,az,0,'YXZ');
     models.forEach((m,i)=>m.marks.material=i===index?bright:dim);
     renderer.render(scene,camera);
     if(show&&mode==='orbit'){
       // A visitor beside a carrier may project to only a few pixels.
       // Locate the head without changing the visitor's true height.
       head.copy(person.position);head.y=stature;head.project(camera);
       sole.copy(person.position).project(camera);
       if(head.z>-1&&head.z<1)return {x:(1+head.x)/2,y:(1-head.y)/2,size:Math.abs(head.y-sole.y)/2}
     }
   },
   hit(u,v){
     ray.setFromCamera({x:2*u-1,y:1-2*v},camera);
     const mesh=ray.intersectObjects(models.map(m=>m.high||m.body),false)[0]?.object;
     return models.findIndex(m=>m.body===mesh||m.high&&m.high===mesh)
   },
   dispose(){
     cancel();clear();shading.dispose();scene.traverse(releaseMesh);
     for(const m of models){m.body=m.shadow=m.marks=null}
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

// Orthographic side elevation with the same pixels per metre on both
// silhouettes, including when the browser only has a 2D canvas.
function humanPlan(canvas,m,w,h,format){
 const g=canvas.getContext('2d'),dpr=canvas.width/w;
 g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
 const floor=h-(h<300?60:82),high=Math.max(m.y,stature);
 const scale=Math.min(w*.83/(m.x+1.18),Math.max(10,floor-44)/high);
 const origin=w*.5-(m.x+1.18)*scale*.5;
 g.fillStyle='#9abaff14';
 for(let k=1;k<=5;k++)g.fillRect(w*.05,floor-k*high*scale/5,w*.9,1);
 g.fillStyle='#96b8ed';g.fillRect(w*.05,floor,w*.9,1);
 project(canvas,m.data,origin+m.x*scale/2,floor-m.y*scale/2,Math.ceil(m.x*scale+2),Math.ceil(m.y*scale+2),scale,0,0,{exposure:1.23});
 const x=origin+(m.x+.68)*scale;
 g.save();g.translate(x,floor);g.scale(scale,-scale);g.fillStyle='#9dd5ff';
 g.beginPath();g.ellipse(0,1.626,.098,.124,0,0,Math.PI*2);g.fill();
 g.fillRect(-.054,1.45,.108,.1);
 g.beginPath();
 for(const s of [-1,1]){
   g.moveTo(0,1.464);
   for(const [xx,yy] of [[.196,1.45],[.247,1.39],[.30,.81],[.236,.785],[.18,1.207],[.172,.92],[.20,0],[.082,0],[.078,.13],[.009,.777],[0,.778]])g.lineTo(xx*s,yy);
 }
 g.fill();g.restore();
 g.fillStyle='#cbe5ff';g.font='600 12px Figtree,system-ui';g.textAlign='right';
 g.fillText(format(stature),Math.min(w*.94,x+21),floor-stature*scale-9);
 g.textAlign='left';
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
     <p role="status">Opening hangar.</p>
     <div class="hg-level" role="status" aria-live="polite" hidden></div>
     <button class="hg-person" aria-pressed="false" title="Show a 1.75 m visitor beside the model">
       <svg width="18" height="22" viewBox="0 0 22 26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
         <circle cx="8" cy="4" r="2" fill="currentColor"/><path d="M2 15l2-6h8l2 6m-6-6v6m-3 9 3-9 3 9M17 2h4m-2 0v22m-2 0h4"/>
       </svg><span>Human scale</span>
     </button>
     <div class="hg-locator" hidden aria-hidden="true"></div>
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
 const level=q('.hg-level'),person=q('.hg-person'),locator=q('.hg-locator');
 let showPerson=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let metric=window.__unitsMode?window.__unitsMode()==='met':!!ctx.read?.('metric',false);
 let mode='orbit',index=Math.max(0,initial.indexOf(ctx.id)),models=[],serial=0,closed=false,raf=0,prior=0;
 let driver,hall,room,catalog,w,h,az,alt,zoom,eye,target,transition;
 const held=new Set(),pointers=new Map(),observer=new ResizeObserver(resize);
 const name=key=>catalog[key].subject||catalog[key].name;
 const quality=ctx.read?.('museum-quality','auto')||'auto';
 const enhance=quality!=='light'&&(!navigator.connection?.saveData||quality!=='auto');
 function report(kind,m,count){
   level.dataset.level=kind;level.dataset.id=m.key;
   level.hidden=mode==='plan';
   const prefix=models[index]===m?'':m.key.toUpperCase()+'  ·  ';
   level.textContent=prefix+({compact:'Compact',loading:'Refining',detail:'Detailed 3D'})[kind];
   level.title=count?count.toLocaleString()+' triangles':'Compact display mesh';
   dimensions(models[index])
 }
 function dimensions(m){
   const [x,y,z]=(mode!=='plan'&&m.sharpBounds)||[m.x,m.y,m.z];
   q('.hg-detail span').textContent=[x,z,y].map(format).join(' × ')+'   ·   Model bounds'
 }
 const format=n=>+(metric?n:n/.3048).toFixed(n<1||n===stature?2:1)+(metric?' m':' ft');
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
   const ratio=Math.min(quality==='light'?1:quality==='ultra'?2.4:1.9,Math.max(quality==='fine'?1.35:quality==='ultra'?1.75:1,devicePixelRatio||1),(quality==='ultra'?3260:quality==='fine'?2680:1900)/Math.max(w,h));
   map.width=Math.round(w*ratio);map.height=Math.round(h*ratio);
   hall?.resize(w,h,ratio);request()
 }
 function details(){
   const m=models[index];
   units.textContent=metric?'m':'ft';
   q('small').textContent='Bay '+no(index)+'  /  '+m.key.toUpperCase()+(catalog[m.key].estimate?'  ·  Estimated':'');
   q('h2').textContent=name(m.key);
   dimensions(m);
   level.hidden=mode==='plan'||!level.dataset.level;
   map.ariaLabel=showPerson?'Side view with a '+format(stature)+' visitor':'Same-scale overhead view';
   locator.textContent=format(stature);
   person.ariaPressed=String(showPerson);
   person.querySelector('span').textContent=showPerson?format(stature):'Human scale';
   person.ariaLabel='Human scale, '+format(stature);
   person.title=(showPerson?'Hide':'Show')+' a '+format(stature)+' visitor beside the model';
   for(const opt of change.options)opt.disabled=opt.value!==m.key&&models.some(row=>row.key===opt.value);
   change.value=m.key;
   models.forEach((row,i)=>{row.button.ariaPressed=String(i===index);row.button.title=name(row.key)});
   tip.textContent=mode==='plan'?(buttons[0].hidden?'WebGL is unavailable. Showing all bays at one scale.':'Overhead views at one scale. Select a bay to compare its model bounds.'):
     mode==='walk'?'Eye height '+format(1.68)+'   ·   Drag to look around. Move with the on-screen arrows or WASD.':
       'Drag to orbit   ·   Scroll or pinch to zoom   ·   Select a model to visit its bay';
   for(const b of buttons)b.ariaPressed=String(b.dataset.mode===mode);
   if(mode==='plan'&&showPerson)tip.textContent='Side view at the same scale. The visitor is '+format(stature)+' tall.';
   map.hidden=mode!=='plan';pad.hidden=mode!=='walk';driver.canvas.hidden=mode==='plan'
 }
 function orbit(){
   const r=models[index],p=r.data.pos,ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(alt),se=Math.sin(alt);
   // Fit the actual silhouette inside the perspective frustum. Leave space
   // below it for the floating camera controls, especially on short screens.
   const fx=.36*w/h,fy=Math.max(.21,.37-36/h);
   // Some simplified meshes omit rotor tips and fine aerials. Match
   // framing to the detailed bounds without scaling the model itself.
   const [xSize,ySize,zSize]=r.sharpBounds||[r.x,r.y,r.z];
   const sx=xSize/r.x,sy=ySize/r.y,sz=zSize/r.z;
   target[1]=Math.max(ySize,showPerson?stature:0)*.5;
   let distance=Math.max(xSize,ySize,zSize)*.83;
   for(let i=0;i<p.length;i+=3){
     const x=p[i]*sx,y=p[i+1]*sy,z=p[i+2]*sz;
     const u=ca*x-sa*z,v=sa*x+ca*z;
     const up=ce*y-se*v,near=se*y+ce*v;
     distance=Math.max(distance,near+Math.max(Math.abs(u)/fx,Math.abs(up)/fy))
   }
   if(showPerson){
     // Reserve enough space for the head and soles, including when a subject
     // is so small that it fits in the palm of the visitor's hand.
     for(const x of [r.cx-xSize/2,r.cx+xSize/2+1.03])for(const y of [0,Math.max(ySize,stature)])for(const z of [r.cz-zSize/2,r.cz+zSize/2]){
       const dx=x-target[0],dy=y-target[1],dz=z-target[2],u=ca*dx-sa*dz,v=sa*dx+ca*dz;
       distance=Math.max(distance,se*dy+ce*v+Math.max(Math.abs(u)/fx,Math.abs(ce*dy-se*v)/fy))
     }
   }
   const d=distance*zoom;
   return [target[0]+d*Math.sin(az)*Math.cos(alt),target[1]+d*Math.sin(alt),target[2]+d*Math.cos(az),az,alt]
 }
 function select(i,next=mode,animate=true){
   if(!models[i])return;
   const prev=mode==='orbit'&&target?orbit():null;
   index=i;mode=next;release();transition=null;
   const m=models[i];
   target=showPerson?[m.cx+.48,Math.max(m.y,stature)*.5,m.cz]:[m.cx,m.y*.5,m.cz];zoom=1;
   az=showPerson?0:.49;alt=showPerson?.051:.36;
   if(mode==='walk'){
     const d=Math.max(1.85,(m.x+(showPerson?1.2:0))*.48,m.y*.94);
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
   target=null;level.hidden=true;delete level.dataset.level;
   if(driver.renderer)hall=createHall(driver,models,room,{enhance,report,request});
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
 function step(seconds){
   const stride=clamp(models[index].size*.2,1.65,18)*seconds;
   const f=(+held.has('w')-held.has('s'))*stride,r=(+held.has('d')-held.has('a'))*stride;
   const x=eye[0]+Math.cos(az)*r-Math.sin(az)*f,z=eye[2]-Math.sin(az)*r-Math.cos(az)*f;
   if(Math.hypot(x,z+room.depth/2)<room.span*.95){
     const clear=(x,z)=>!models.some(m=>Math.abs(x-m.cx)<m.x*.5+.08&&Math.abs(z-m.cz)<(m.sharpBounds?.[2]||m.z)*.5+.08);
     if(clear(x,eye[2]))eye[0]=x;
     if(clear(eye[0],z))eye[2]=z
   }
 }
 function draw(now){
   raf=0;
   if(closed||!models.length||!w||!h)return;
   if(mode==='plan'){
     hall?.plan();locator.hidden=true;
     if(showPerson)humanPlan(map,models[index],w,h,format);else plan(map,models,index,w,h,format);
     return
   }
   if(!hall)return;
   if(mode==='walk'&&held.size){
     step(Math.min(.08,prior?(now-prior)*.001:.025));prior=now;request()
   }
   const pose=mode==='walk'?[...eye,az,alt]:orbit();
   if(transition){
     const t=clamp((now-transition.start)/540,0,1),u=t*t*(3-2*t);
     for(let i=0;i<5;i++)pose[i]=transition.prev[i]*(1-u)+pose[i]*u;
     if(t===1)transition=null;else request()
   }
   const pin=hall.draw(index,mode,showPerson,...pose);
   locator.hidden=!pin||pin.size*h>45||pin.x*w<36||pin.x*w>w-36||pin.y*h<114||pin.y*h>h-48;
   if(!locator.hidden){locator.style.left=pin.x*w+'px';locator.style.top=pin.y*h+'px'}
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
     if(mode==='plan'&&showPerson)return;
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
   // Short taps may begin and end between two rendered frames.
   const tap=()=>{held.add(b.dataset.key);step(.065);request()};
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);tap()};
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{held.delete(b.dataset.key);prior=0};
   b.onclick=e=>{if(!e.detail){tap();held.delete(b.dataset.key)}}
 }
 try{
   wait('Opening hangar…');
   catalog=await fetch('/atlas/study/catalog.json?v=20').then(r=>r.json());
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
   person.onclick=()=>{showPerson=!showPerson;select(index,mode,true)};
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
