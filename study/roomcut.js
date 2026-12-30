// Local, on-demand interior illustrations. Coordinates are composition units,
// not engineering dimensions. All views use the same world-space geometry.
import {graphics} from './view.js?v=16';
import {fixtures,panelTexture} from './fixtures.js?v=16';
import {cabins,windshield} from './cabins.js?v=16';
import {annex} from './annex.js?v=16';

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const slate=0x415564,pale=0x9eafbb,ink=0x122130,panel=0x223744,steel=0x758999,gold=0xebb557,teal=0x54deee;
export async function room(host,id,quality){
 const {T,renderer,canvas}=await graphics();if(!T)return null;
 const light=quality==='light',ultra=quality==='ultra',reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.03,160),group=new T.Group();
 scene.add(group);renderer.setClearColor(0x000000,0);
 const world=new T.HemisphereLight(0xd3ebff,0x70849a,1.91);
 const key=new T.DirectionalLight(0xfff0cc,2.35),rim=new T.DirectionalLight(0x89cfff,2.9),fill=new T.DirectionalLight(0x7197be,.75);
 scene.add(world,key,rim,fill);key.position.set(4,6,3);rim.position.set(-1,4,-4);fill.position.set(-3,2,3);
 const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,light?8:16),mid=new T.Vector3(0,1,0);
 const palette=new Map(),textures=[],mat=(color,shine=false)=>{
   if(typeof color!=='number')return color;
   const k=color+':'+shine;
   const alloy=color===steel||color===pale;
   if(!palette.has(k))palette.set(k,shine?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:alloy?.32:.71,metalness:alloy?.51:.11}));
   return palette.get(k)
 };
 function obj(geo,m,x,y,z,parent=group){
   const a=new T.Mesh(geo,m);a.position.set(x,y,z);parent.add(a);return a
 }
 function box(x,y,z,w,h,d,c,rx=0,ry=0,rz=0,p=group,glow=false){
   const a=obj(cube,mat(c,glow),x,y,z,p);a.scale.set(w,h,d);a.rotation.set(rx,ry,rz);return a
 }
 function line(a,b,r,c,p=group){
   const v=new T.Vector3(...a),u=new T.Vector3(...b),len=u.distanceTo(v),ctr=v.clone().lerp(u,.5);
   const m=obj(rod,mat(c),ctr.x,ctr.y,ctr.z,p);m.scale.set(r,len,r);m.quaternion.setFromUnitVectors(mid,u.sub(v).normalize());return m
 }
 const lamp=(x,y,z,w,h,d,c=0xeaefe5,p=group)=>box(x,y,z,w,h,d,c,0,0,0,p,true);
 const glass=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
   vertexShader:`varying vec3 v,n;
   void main(){vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*q;}`,
   fragmentShader:`varying vec3 v,n;
   void main(){
     vec3 eye=normalize(v),u=normalize(n),r=reflect(-eye,u);
     float edge=pow(max(0.,1.-abs(dot(eye,u))),3.);
     float sheen=1.-smoothstep(.015,.115,abs(r.y+.15*r.x-.48));
     vec3 reflected=mix(vec3(.09,.24,.31),vec3(.58,.83,.93),smoothstep(-.48,.83,r.y));
     gl_FragColor=vec4(reflected+vec3(.26,.21,.12)*sheen,.11+.37*edge+.17*sheen);
   }`});
 const props=fixtures({T,group,box,line,lamp,obj,mat,light,textures});
 const {contact,crew,tug}=props;
 const displays=[];
 function display(mode){
   const d=panelTexture(T,mode);displays.push(d);textures.push(d.map);return d.material
 }
 let ui;
 function dash(x,w,z){
   ui??=display('instruments');
   box(x,.409,z-.049,.56,.835,.254,panel);
   contact(x,z,1.28,.78);
   box(x,1.05,z,w,.66,.23,ink,-.18);
   const face=obj(new T.PlaneGeometry(w*.87,.47),ui,x,1.07,z+.124);face.rotation.x=-.18;
   box(x,1.392,z-.01,w+.06,.046,.5,panel,-.03);
   for(let i=0;i<10;i++)box(x+w*(i-4.5)*.083,.758,z+.065,w*.041,.025,.015,i===8?gold:steel,-.18);
   for(const s of [-1,1]){
     line([x+s*w*.479,.80,z+.069],[x+s*w*.479,.80,z+.107],.029,pale);
     for(let j=0;j<7;j++){
       const y=.891+.064*j,front=z+.105+(y-1.05)*.18;
       box(x+s*w*.473,y,front+.017,.044,.042,.033,slate,-.18);
       lamp(x+s*w*.473,y+.009,front+.034,.021,.006,.006,j===2?gold:teal)
     }
     for(let j=0;j<3;j++){
       const q=x+s*w*(.414-.091*j);
       line([q,1.416,z+.197],[q,1.421,z+.197],.009,steel)
     }
   }
 }
 function chair(x,z,rot=0,scale=1){
   const p=new T.Group();p.position.set(x,0,z);p.rotation.y=rot;p.scale.setScalar(scale);group.add(p);
   contact(0,0,1.29,1.35,.009,p);
   box(0,.29,0,.47,.48,.49,panel,0,0,0,p);
   box(0,.56,-.04,.65,.16,.69,0x51635e,.09,0,0,p);
   box(0,.98,.25,.64,.93,.14,0x263a43,.15,0,0,p);
   box(0,1.53,.335,.47,.31,.23,0x405254,.15,0,0,p);
   box(0,1.11,.349,.355,.575,.044,panel,.15,0,0,p);
   for(let i=0;i<5;i++)box(0,1.014+i*.049,.36+i*.007,.202,.013,.017,ink,.15,0,0,p);
   for(let i=0;i<5;i++)box(0,.69+.145*i,.114+.023*i,.477,.129,.106,0x536761,.153,0,0,p);
   for(const s of [-1,1]){
     line([s*.32,.17,-.28],[s*.32,.17,.27],.045,steel,p);
     line([s*.23,.56,.27],[s*.23,1.413,.398],.021,steel,p);
     for(const y of [.64,.86,1.31])box(s*.23,y,.28+(y-.64)*.15,.058,.039,.065,ink,.15,0,0,p);
     box(s*.28,.94,.18,.084,.95,.21,0x293e44,.15,0,0,p);
     box(s*.14,1.018,.075,.066,.91,.022,0xb8ad86,.15,0,-s*.092,p);
     box(s*.139,.94,.036,.085,.082,.04,steel,.15,0,0,p);
     box(s*.36,.79,.015,.09,.1,.52,ink,0,0,0,p)
     line([s*.235,.667,-.216],[s*.04,.688,-.129],.029,0xb8ad86,p);
     box(s*.138,.944,.008,.055,.045,.012,ink,.15,0,0,p);
     for(const z of [-.17,.17])line([s*.351,.16,z],[s*.38,.16,z],.029,steel,p);
     if(!light)for(let j=0;j<6;j++)box(s*(.118+j*.009),.785+j*.095,.027+j*.014,.035,.005,.007,0xdbc995,.15,0,0,p)
   }
   box(0,.685,-.132,.106,.044,.089,steel,0,0,0,p);
   box(0,.708,-.132,.059,.013,.047,gold,0,0,0,p)
 }
 function rib(z,w,h,y,c){
   const n=light?10:ultra?32:23;
   const pt=i=>[w*Math.cos(i*Math.PI/n),y+h*Math.sin(i*Math.PI/n),z];
   for(let i=0;i<n;i++){
     line(pt(i),pt(i+1),.035,c);
     if(!light)props.ellipsoid(...pt(i),.069,.069,.069,c)
   }
 }
 const views=[];let lift=null,doors=[];
 function cabin(){
   const vision=id==='a-23',twin=id!=='a-10'&&!vision,transport=id==='l-04',w=twin?1.48:.9,end=transport?4.45:1.15;
   box(0,-.077,(end-2.15)*.5,2*w,.15,end+2.15,panel);
   for(const side of [-1,1]){
     box(side*(w-.05),.27,(end-2.15)*.5,.11,.55,end+2.15,slate);
     box(side*(w-.05),.56,(end-2.15)*.5,.13,.035,end+2.15,steel);
     box(side*(w-.21),.43,-.38,.28,.7,1.98,0x1a303f);
     for(const z of [-1.27,-.69,-.1,.473]){
       box(side*(w-.05),.288,z,.171,.565,.042,slate);
       line([side*(w-.053),.565,z],[side*(w-.053),.59,z],.023,ink);
       box(side*(w-.209),.784,z,.206,.011,.011,steel)
     }
     for(let j=0;j<13;j++){
       const z=-1.19+j*.125;
       box(side*(w-.21),.796,z,.16,.028,.088,ink);
       lamp(side*(w-.225),.815,z,.045,.012,.043,j===7?gold:j%3?0x588180:teal)
     }
     for(let k=0;k<2;k++)box(side*(.2+k*.08),.014,(end-2)*.5,.027,.022,end+2,steel);
   }
   const canopy=new T.CylinderGeometry(1,1,1.82,36,1,true,Math.PI/2,Math.PI);
   canopy.rotateX(Math.PI/2);canopy.scale(w,1.35,1);
   obj(canopy,glass,0,.74,-.19);
   for(const z of [-1.1,.72]){
     rib(z,w,1.35,.74,steel);
     for(const s of [-1,1])line([s*w,.51,z],[s*w,.78,z],.05,slate)
   }
   for(const s of [-1,1]){
     line([s*w,.74,-1.1],[s*.67*w,1.32,-1.99],.048,steel);
     line([s*.67*w,1.32,-1.99],[s*.55*w,1.91,-1.1],.044,panel);
     line([s*.55*w,1.91,-1.1],[s*.55*w,1.91,.71],.03,slate)
   }
   line([-.67*w,1.32,-1.99],[.67*w,1.32,-1.99],.038,steel);
   if(!vision)windshield(T,obj,display('horizon'),[.67*w,1.32,-1.99],[.55*w,1.91,-1.1]);
   if(vision){
     // The X-59 uses a forward display in place of a windscreen.
     box(0,1.643,-1.565,1.24,.586,.067,ink);
     obj(new T.PlaneGeometry(1.113,.469),display('vision'),0,1.675,-1.529);
     for(const s of [-1,1])line([s*.61,1.346,-1.565],[s*.51,1.905,-1.119],.035,slate)
   }
   if(twin){
     line([0,1.319,-1.938],[0,1.913,-1.052],.028,panel);
     line([0,1.913,-1.052],[0,2.09,-1.052],.023,steel)
   }
   for(const s of twin?[-1,1]:[0]){
     const x=s*.626;chair(x,.03);dash(x,1.03,-1.37);
     for(const d of [-1,1])box(x+d*.16,.236,-.92,.184,.052,.29,steel,-.49)
   }
   if(!twin){
     line([.51,.38,-.64],[.469,.928,-.591],.027,steel);
     line([.469,.919,-.591],[.449,1.031,-.636],.046,ink);
     lamp(.448,1.038,-.625,.038,.018,.031,gold)
   }
   if(twin){
     box(0,.406,-.6,.34,.8,1.7,ink);
     for(let j=0;j<12;j++)box(0,.814,.115-j*.123,.273,.027,.077,j===9?gold:slate)
   }
   if(transport){
     for(let j=0;j<4;j++){
       const z=1.24+j*.86;
       for(const s of [-1,1]){
         chair(s*1.09,z,s*Math.PI/2,.81);
         box(s*1.47,1.22,z,.035,.57,.65,glass);
         box(s*1.47,.79,z,.08,.42,.83,slate);
         line([s*1.46,.57,z-.42],[s*1.46,1.44,z-.42],.04,steel)
       }
       if(j!==2)rib(z-.42,w,.75,1.44,slate);
       lamp(0,2.15,z,.087,.03,.63)
     }
     views.push([[4.9,3.28,6.98],[0,.96,1.1]],[[.05,1.68,.61],[0,1.1,-1.43]],[[.06,1.54,4.82],[0,1,1.65]])
   }else views.push([[twin?3.62:2.86,2.42,twin?3.54:2.95],[0,.94,-.39]],[[twin?-.625:0,1.642,-.096],[twin?-.625:0,vision?1.414:1.227,-1.34]],vision?[[.135,1.71,-.556],[0,1.67,-1.54]]:(twin?[[0,1.911,.328],[0,.867,-.576]]:[[.114,1.69,-1.119],[0,1.052,.067]]))
 }
 function orbital(){
   box(0,.035,0,2.46,.092,5.3,ink);
   for(let j=-6;j<=6;j++){
     const z=j*.395;
     for(const s of [-1,1]){
       box(s*.58,.151,z,1.12,.1,.375,j%2?0x948878:0xab9e89);
       box(s*1.2,.59,z,.114,.96,.374,0x8999a5);
       box(s*1.12,.55,z,.052,.81,.368,0xbaa57c);
       for(const a of [-1,1])line([s*.15,.207,z+a*.167],[s*1.016,.207,z-a*.167],.007,0x766750)
     }
   }
   for(const s of [-1,1]){
     box(s*.822,.278,0,.068,.11,5.24,steel);box(s*1.16,1.102,0,.21,.1,5.28,pale);
     for(let j=-4;j<=4;j++){
       box(s*.823,.352,j*.577,.14,.071,.19,slate);
       for(const a of [-1,1])line([s*.823,.388,j*.577+a*.054],[s*.823,.403,j*.577+a*.054],.021,pale);
       box(s*.951,.249,j*.577,.128,.032,.042,steel)
     }
     const pivot=new T.Group();pivot.position.set(1.2*s,1.1,0);pivot.userData.side=s;doors.push(pivot);group.add(pivot);
     for(let j=0;j<6;j++){
       const t=(j+.5)*Math.PI/12;
       box(-s*1.2*(1-Math.cos(t)),.9*Math.sin(t),0,.085,.281,5.22,j%2?steel:pale,0,0,s*t,pivot)
     }
     for(let j=-4;j<=4;j++)line([s*1.2,1.1,j*.58-.11],[s*1.2,1.1,j*.58+.11],.071,slate)
   }
   box(0,.66,-2.61,2.39,1.19,.12,panel);
   for(let k=0;k<3;k++)rib(-2.54,1.085-.18*k,.79-.15*k,.33,pale);
   views.push([[5.3,5.51,6.12],[0,.73,0]],[[1.03,1.76,2.86],[.54,.33,.11]],[[0,1.41,3.32],[0,.59,-1.8]])
 }
 function hangar(){
   box(0,-.14,0,13,.25,19,slate);box(0,2.55,-9.46,13,5.15,.2,panel);
   for(const s of [-1,1]){
     box(s*6.5,2.52,0,.16,5.06,19,slate);
     box(s*4,.016,0,.06,.024,18.9,gold);
     box(s*3.7,.018,0,.023,.024,18.9,pale);
     for(let j=-4;j<5;j++){
       const z=j*2;
       box(s*6.3,2.5,z,.31,5,.27,steel);
       box(s*5.77,3.3,z,1.2,.15,2,ink);
       for(let i=0;i<2;i++)line([s*5.19,3.33,z+i*.58],[s*5.19,4,z+i*.58],.024,gold);
       box(s*5.19,4,z,.034,.044,2,gold);
       lamp((s===1&&z<-3?5.929:s*4),4.66,z,.24,.08,1.39);
       if(j%2===0)box(s*6.16,1.23,z+.57,.25,1.85,.95,0x844337)
     }
   }
   for(let j=-3;j<=3;j++){
     // The outboard lift must pass through an unobstructed opening.
     const z=j*2.6,cut=z<-3.1,l=cut?4.89:13,x=cut?-4.055:0;
     box(x,5.29,z,l,.22,.24,panel);box(x,4.71,z,l,.14,.14,steel);
     for(let k=-6;k<(cut?-2:6);k++)line([k,4.72+(k%2?.51:0),z],[k+1,4.72+(k%2?0:.51),z],.052,steel);
     lamp(x,4.54,z,cut?2.87:4,.05,.13);
     for(let k=-4;k<=4;k++)box(k*1.01,.012,z,.066,.025,.066,ink)
   }
   box(0,5.44,3.15,13,.11,12.7,panel);box(-4.07,5.44,-6.34,4.86,.11,6.28,panel);
   for(let k=0;k<21;k++)for(const z of [-8.68,-3.019]){
     box(-1.246+k*.346,5.514,z,.335,.024,.164,k%2?ink:gold)
   }
   box(2.414,5.44,-9.225,8.123,.11,.638,panel);
   box(6.23,5.44,-6.028,.582,.11,5.772,panel);
   for(let j=-3;j<9;j++)box(-.5,.022,j,.1,.016,.51,pale);
   for(const z of [-8.28,-3.34])for(const x of [-1.49,5.69]){
     for(let k=0;k<11;k++)box(x,.201+k*.48,z+.064,.145,.15,.032,k%2?ink:gold);
     lamp(x,5.43,z,.162,.088,.165,0xffcc7c)
   }
   lift=new T.Group();group.add(lift);
   box(2.1,.042,-5.82,7,.24,5.1,ink,0,0,0,lift);
   for(let k=0;k<12;k++)box(-1.11+.584*k,.182,-5.82,.568,.047,5,steel,0,0,0,lift);
   for(const s of [-1,1]){
     box(2.1,.214,-5.82+s*2.39,6.78,.033,.087,gold,0,0,0,lift);
     for(const z of [-8.28,-3.34])box(2.1+s*3.59,2.69,z,.115,5.38,.115,pale)
   }
   tug(2.02,-5.56,-.23,lift,.206);
   crew(-2.41,-3.15,.91,0xdeb93a);crew(4.98,1.17,-1.53,0x5d9b67);
   tug(-4.69,1.41,Math.PI*.43);
   for(let i=-4;i<=4;i++)for(const s of [-1,1])lamp(2.1+s*3.338,.23,-5.81+i*.5,.065,.035,.135,0xfee89d,lift);
   views.push([[.11,2.95,11.38],[0,2,-4]], [[-3.05,1.58,7],[1.44,1.59,-5]], [[5.887,13.116,-3.539],[2.01,2.369,-5.743]])
 }
 let adjustAnnex;
 if(id==='x-04')orbital();
 else if(id==='s-05')hangar();
 else if(['a-10','a-02','l-04','a-23'].includes(id))cabin();
 else {
   const api={T,group,box,line,lamp,mat,obj,glass,values:{slate,pale,ink,panel,steel,gold,teal},views,display,light,props,rib,chair,dash};
   adjustAnnex=cabins(id,api)??annex(id,api)
 }
 const geom=new Set(),materials=new Set();
 group.traverse(o=>{if(o.isMesh){geom.add(o.geometry);materials.add(o.material)}});
 // Batch each independently moving assembly, including its local props.
 // Fixed seats, vehicles and visitors share the main gallery draw calls.
 if(lift)lift.userData.mobile=true;
 for(const pivot of doors)pivot.userData.mobile=true;
 group.updateMatrixWorld(true);
 const batches=new Map();
 group.traverse(o=>{
   if(!o.isMesh||o.material.transparent||![cube,rod].includes(o.geometry)&&o.geometry.type!=='SphereGeometry')return;
   let root=o.parent;
   while(root!==group&&!root.userData.mobile)root=root.parent;
   const k=root.uuid+o.geometry.uuid+o.material.uuid;
   if(!batches.has(k))batches.set(k,{root,arr:[]});
   batches.get(k).arr.push(o)
 });
 for(const {arr,root} of batches.values())if(arr.length>2){
   const mesh=new T.InstancedMesh(arr[0].geometry,arr[0].material,arr.length);
   const inv=root.matrixWorld.clone().invert(),local=new T.Matrix4();
   arr.forEach((o,i)=>{mesh.setMatrixAt(i,local.multiplyMatrices(inv,o.matrixWorld));o.removeFromParent()});root.add(mesh)
 }
 const target=new T.Vector3(),origin=new T.Vector3(),start=new T.Vector3(),finish=new T.Vector3(),aim=new T.Vector3();
 let seq=0,frame,then=0,disposed=false,lastW,lastH,lastR;
 host.append(canvas);canvas.tabIndex=0;canvas.ariaLabel='Interior view. Drag to orbit, pinch or scroll to zoom or use the arrow keys.';
 const render=()=>{
   const w=host.clientWidth,h=host.clientHeight;
   if(!h||!w||disposed)return;
   const ratio=Math.min(ultra?2:light?1:1.55,devicePixelRatio,2300/Math.max(w,h));
   if(w!==lastW||h!==lastH||ratio!==lastR){
     renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
     lastW=w;lastH=h;lastR=ratio
   }
   camera.aspect=w/h;camera.fov=clamp(52/Math.min(1,w/h),52,84);camera.updateProjectionMatrix();camera.lookAt(target);renderer.render(scene,camera)
 };
 const draw=now=>{
   frame=0;if(!then)return render();
   const k=clamp((now-then)/710,0,1),s=k*k*(3-2*k);
   target.lerpVectors(origin,aim,s);camera.position.lerpVectors(start,finish,s);render();
   if(k<1)frame=requestAnimationFrame(draw);else then=0
 };
 function visit(i){
   const [a,b]=views[i];start.copy(camera.position);origin.copy(target);finish.set(...a);aim.set(...b);
   cancelAnimationFrame(frame);
   if(!seq++&&!reduce.matches){
     origin.copy(aim);
     start.copy(finish).sub(aim).multiplyScalar(1.17).add(aim);
     camera.position.copy(start);target.copy(origin);render()
   }
   if(reduce.matches){then=0;camera.position.copy(finish);target.copy(aim);render()}
   else{then=performance.now();frame=requestAnimationFrame(draw)}
 }
 function turn(dx,dy,scale=1){
   cancelAnimationFrame(frame);then=0;
   const s=new T.Spherical().setFromVector3(camera.position.clone().sub(target));
   s.radius=clamp(s.radius*scale,.35,32);s.theta-=dx;s.phi=clamp(s.phi-dy,.12,3.07);
   camera.position.setFromSpherical(s).add(target);render()
 }
 const events=new AbortController(),listen=(n,fn)=>canvas.addEventListener(n,fn,{signal:events.signal,passive:false});
 canvas.style.touchAction='none';
 const fingers=new Map();
 const distance=()=>{const [a,b]=fingers.values();return b?Math.hypot(b.x-a.x,b.y-a.y):0};
 listen('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})});
 listen('pointermove',e=>{
   const a=fingers.get(e.pointerId);if(!a)return;
   const gap=distance(),dx=e.clientX-a.x,dy=e.clientY-a.y;
   a.x=e.clientX;a.y=e.clientY;
   if(fingers.size===1)turn(dx*.009,dy*.009);
   else if(gap>1&&distance()>1)turn(0,0,clamp(gap/distance(),.8,1.25))
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(event,e=>fingers.delete(e.pointerId));
 listen('wheel',e=>{e.preventDefault();turn(0,0,Math.exp(e.deltaY*.0014))});
 listen('keydown',e=>{const d={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,-.15],ArrowDown:[0,.15],'=':[0,0,.85],'+':[0,0,.85],'-':[0,0,1.15]}[e.key];if(d){e.preventDefault();turn(...d)}});
 const observer=new ResizeObserver(render);observer.observe(host);
 // Idle galleries have no animation loop. Update display textures at a
 // modest cadence and suspend them in background tabs or offscreen.
 let ticking=displays.length>0&&!reduce.matches,elapsed=0,clock,previous,visible=true;
 function schedule(){
   clearTimeout(clock);
   if(disposed||!ticking||!visible||document.hidden)return;
   previous=performance.now();
   clock=setTimeout(()=>{
     if(disposed||!ticking||!visible||document.hidden)return;
     elapsed+=performance.now()-previous;
     for(const d of displays)d.draw(elapsed);
     if(!then)render();
     schedule()
   },light?210:ultra?84:125)
 }
 const intersection=typeof IntersectionObserver==='function'?new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}):null;
 intersection?.observe(host);
 document.addEventListener('visibilitychange',schedule,{signal:events.signal});
 schedule();
 return {visit,hasDisplays:!!displays.length,get live(){return ticking},toggle(){ticking=!ticking;schedule()},adjust(v){
   if(lift)lift.position.y=5.27*v;
   else if(doors.length)for(const p of doors)p.rotation.z=-p.userData.side*v*2.16;
   else if(adjustAnnex)adjustAnnex(v);
   else{world.intensity=.43+v*2.09;key.intensity=.31+v*2.61;rim.intensity=.64+v*2.54}
   render()
 },destroy(){
   disposed=true;observer.disconnect();intersection?.disconnect();clearTimeout(clock);events.abort();cancelAnimationFrame(frame);canvas.remove();
   group.traverse(o=>{if(o.isInstancedMesh)o.dispose()});
   for(const m of new Set([...geom,...materials,...textures,glass,rod,cube]))m.dispose();
   renderer.dispose();renderer.forceContextLoss()
 }}
}
