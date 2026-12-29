// Sky and exhibition lighting. Generate once per change of scene, including
// on disconnected devices. Ground contact is a projection of the subject.
export function sky(kind){
 const c=document.createElement('canvas');c.width=2400;c.height=1350;
 const g=c.getContext('2d'),W=c.width,H=c.height;
 let seed=14365;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
 const line=(x,y,u,v,color,w=1)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=color;g.stroke()};
 function haze(x,y,r,light){const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,light);a.addColorStop(1,'transparent');g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r)}
 const colors={hangar:['#060f18','#243747','#718697','#1d2c38','#091420'],day:['#346fa4','#6eabce','#dee6e6','#9ba9b2','#516475'],night:['#010516','#101a3c','#bd8068','#222b43','#080e19'],orbit:['#01050b','#020710','#050d1c','#050e21','#071327']};
 colors.sea=['#152e46','#769db1','#c5cdd1','#245476','#061727'];colors.runway=['#143350','#5b83a4','#f0cda7','#47515b','#101b25'];
 const gr=g.createLinearGradient(0,0,0,H);
 colors[kind].forEach((s,i)=>gr.addColorStop([0,.36,.489,.495,1][i],s));g.fillStyle=gr;g.fillRect(0,0,W,H);
 if(kind==='orbit'||kind==='night')for(let i=0;i<1150;i++){
   g.fillStyle='rgba(231,245,255,'+rnd()*.85+')';const s=.45+2.6*rnd()**5;g.fillRect(rnd()*W,rnd()*740,s,s)
 }
 if(kind==='orbit'){
   g.save();g.translate(1220,5120);g.rotate(-.18);
   const a=g.createRadialGradient(0,0,3380,0,0,913+3500);
   ['#081930','#0e385f','#3069a2','#66caff','#dffaff','#629ccd','#184782','#00132600'].forEach((s,i)=>a.addColorStop([0,.67,.806,.84,.849,.852,.879,1][i],s));g.fillStyle=a;g.fillRect(-2100,-4480,4200,1600);
   for(let i=0;i<4900;i++){const t=rnd()*.86-1.97,r=3630+610*rnd();g.beginPath();g.arc(0,0,r,t,t+rnd()*.018);g.strokeStyle='rgba(198,231,255,'+(.12*rnd())+')';g.lineWidth=rnd()*8;g.stroke()}
   g.restore();haze(W*.88,H*.16,430,'#bce5fe39');
 }else{
   if(kind==='sea'||kind==='runway'){
     haze(500,498,370,'#ffebc854');
     for(let i=0;i<165;i++)line(i*15,667,i*15+18,667-rnd()*10,'#30455988',2);
     if(kind==='sea'){
       for(let i=0;i<7500;i++){const y=rnd()**2,x=rnd()*W;line(x,670+y*690,x+4+45*y,670+y*690,'rgba(203,234,247,'+(.02+rnd()*.14)+')',.5+y*2)}
       for(let i=0;i<150;i++){
         const x=1440+i*6;
         line(x,668,x,667-(6+rnd()*8)*Math.sin(i*Math.PI/150),'#5e798aa8',7)
       }
     }else{
       g.fillStyle='#232d38';g.beginPath();g.moveTo(1035,667);g.lineTo(1365,667);g.lineTo(2440,1350);g.lineTo(-40,1350);g.fill();
       for(const d of [-1,1]){line(1200+159*d,667,1200+1160*d,1350,'#ccd7dd66',5);
         for(let i=0;i<16;i++){const n=(i/16)**2;haze(1200+d*(162+1090*n),667+690*n,5+n*19,'#ffdb80ca')}}
       for(let i=0;i<9;i++){const n=(i/9)**2;g.fillStyle='#dae5ee88';g.fillRect(1197-12*n,667+n*688,6+24*n,7+70*n)}
     }
     return c
   }
   if(kind==='hangar'){
     for(let i=-8;i<=8;i++){
       const x=W/2+i*236;
       line(x,190,x,665,'#06142277',9);line(x+6,194,x+6,665,'#bed8e71c',3);
       line(x,195,x+i*98,-20,'#2f4b5e',6);
       for(let j=0;j<5;j++){g.fillStyle='#d3ecff1d';g.fillRect(x+14+j*43,234,37,68)}
       if(!(i%2)){line(x-47,187,x+46,187,'#ceeaff',6);haze(x,187,195,'#a3dbff55')}
     }
     for(const y of [184,201,316,546,664])line(0,y,W,y,'#09172577',6);
     haze(1250,622,890,'#b4d4e95a');
   }else if(kind==='day'){
     haze(500,182,740,'#fffacbad');
     for(let i=0;i<110;i++){g.save();g.translate(rnd()*W,200+rnd()*575);g.scale(1,.11);haze(0,0,rnd()*440,'#ffffff3c');g.restore()}
   }else for(let i=0;i<140;i++){const x=rnd()*W;g.fillStyle='#101832';g.fillRect(x,665-rnd()*32,35,36);haze(x,658,5+rnd()*9,'#ffc583c0')}
   for(let i=-16;i<=16;i++)line(W/2+80*i,668,W/2+450*i,H,'#a5c9e322',2);
   for(let i=0;i<=9;i++)line(0,669+i*i*8.35,W,669+i*i*8.35,'#06152345',2);
   for(let i=0;i<80;i++){const x=i*31;g.fillStyle=i%8?'#afdcff66':'#ffcc87';g.fillRect(x,666,6,3)}
 }
 return c;
}
export function coat(T,ctx){
 const uniforms={
   split:{value:0},mode:{value:0},timeOfDay:{value:0},span:{value:1},picked:{value:-1},finish:{value:0},focus:{value:0},cue:{value:new T.Vector3()},reach:{value:new T.Vector3()},progress:{value:-1},motion:{value:0}
 };
 // A single program for all materials, including vertex-painted glass,
 // textured markings and the space plane's original thermal tile boundary.
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexShader:`
 attribute vec3 pigment;
 attribute vec3 shift;
 attribute vec3 props;
 attribute float groupID;
 uniform float split,span;
 varying vec3 P,N,C,V,W;
 varying float tag;
 void main(){
    vec3 a=position + shift*split*span;
    P=position/span;C=pigment;W=props;tag=groupID;
    vec4 world=modelViewMatrix*vec4(a,1.);
    N=normalMatrix*normal;V=-world.xyz;
    gl_Position=projectionMatrix*world;
 }`,fragmentShader:`
 uniform float mode,timeOfDay,picked,finish,focus,split,progress,motion;
 uniform vec3 cue,reach;
 varying vec3 P,N,C,V,W;
 varying float tag;
 float grain(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float line(float k){float d=fwidth(k);return (1.-smoothstep(.0,max(.0001,d*1.2),abs(fract(k+.5)-.5)))*(1.-smoothstep(.04,.32,d));}
 void main(){
    if(finish==5.&&timeOfDay==3.&&tag==5.&&split==0.&&picked!=5.)discard;
    vec3 n=normalize(N);vec3 e=normalize(V);if(dot(n,e)<0.)n=-n;
    vec3 r=reflect(-e,n);float rim=pow(1.-abs(dot(e,n)),3.);
    float pick=1.-step(.25,abs(tag-picked)),tile=W.z;
    vec3 l=normalize(vec3(-.51,.86,.63));
    vec3 b=normalize(vec3(.66,.46,-.73));
    float key=max(.0,dot(n,l)),back=max(.0,dot(n,b));
    float glint=pow(max(.0,dot(l,r)),mix(22.,115.,W.y));
    float strip=smoothstep(.93,.99,cos(15.*r.y+1.2*r.x))*smoothstep(.1,.5,r.y);
    vec3 col=C;
    float light=.44+.17*n.y+.57*key+.36*back;
    vec3 spec=vec3(.78,.9,1.)*(.22*rim+.36*glint+strip*.085)*(.4+W.y);
    float hi=smoothstep(.18,.87,n.y);
    vec3 lightColor=mix(vec3(.68,.78,.94),vec3(1.,.985,.96),.45+.46*key);
    if(timeOfDay==1.){light*=1.14;lightColor.b+=.055;}
    if(timeOfDay==2.){light*=.73;lightColor=vec3(.71,.88,1.09);spec+=vec3(.85,.38,.14)*back*back;}
    if(timeOfDay==3.){lightColor=vec3(.9,.95,1.05);light=.18+1.04*key+.35*back;spec+=vec3(.09,.24,.39)*max(.0,-n.y);}
    if(timeOfDay==4.){
      lightColor+=vec3(.025,.006,-.03)*hi;
      spec+=vec3(.21,.12,.05)*pow(max(.0,dot(r,normalize(vec3(-.83,.23,-.44)))),22.);
    }
    if(timeOfDay==5.){
      lightColor=mix(vec3(.58,.81,1.),lightColor,.72+.24*n.y);
      spec+=vec3(.04,.14,.19)*max(0.,-r.y)*rim;
    }
    float chan=grain(floor(P*vec3(340.,1350.,1800.)));
    float joint=max(line(P.x*(tile>.25?64.:13.)+abs(P.z)*1.6),line(P.z*(tile>.25?58.:20.)+P.y*9.));
    float pattern=tile>.25?.16:(finish==2.?.032:.052);
    col*=1.-pattern*joint+(chan-.5)*(.033+W.y*.048);
    if(finish==3.)col+=vec3(.035,.018,.003)*key;
    // Presentation finishes preserve the colors of the original meshes.
    if(finish==6.){
      spec+=vec3(.07,.081,.09)*glint+vec3(.04,.06,.1)*rim*hi;
      col*=1.-.025*line(P.x*27.+abs(P.z)*5.);
    }else if(finish==7.){
      float streak=grain(floor(P*vec3(480.,25.,440.)));
      col*=1.-.045*hi*(1.-W.y)+.04*(streak-.5)*(1.-hi);
      spec*=1.-.34*hi;
    }else if(finish==8.){
      col=mix(col,col*vec3(.86,.94,1.),.58);
      spec=spec*.68+vec3(.045,.08,.11)*rim;
    }else if(finish==9.){
      col=mix(col,col*vec3(1.08,1.025,.9),.4+.32*hi);
      spec*=.65+.27*W.y;
    }else if(finish==10.){
      spec+=vec3(.1,.13,.15)*W.y*(glint+.36*strip);
    }else if(finish==11.){
      spec*=.74+.39*W.y;
      col*=1.-.022*line(P.x*19.);
    }
    col=col*lightColor*max(.22,light)+spec;
    if(W.x>.5){
      vec3 pane=mix(vec3(.04,.095,.15),vec3(.31,.59,.76),smoothstep(-.15,.8,r.y));
      if(finish==1.||finish==3.)pane=mix(pane,vec3(.96,.62,.2),.23);
      col=mix(pane,col,.14)+.46*rim+.27*strip+.66*glint;
    }
    float edge=smoothstep(.08,.48,length(fwidth(n)));
    float alpha=1.;
    if(mode==1.){
      col=mix(vec3(.055,.32,.46),vec3(.45,.93,1.),.27*key+.61*rim+.15*edge);
      alpha=min(.82,.075+.43*rim+.18*edge+.12*step(.5,tag));
    }
    if(picked>=0.){
      col=mix(col*mix(.73,.49,focus),col*vec3(1.14,.94,.57)+vec3(.27,.145,.03),pick);
      if(mode==1.)alpha=mix(alpha*.42,.94,pick);
    }
    float brushed=grain(floor(P*vec3(34.,1170.,1440.)));
    if(W.x<.4 && mode==0.)col*=1.+(brushed-.5)*.046*W.y-.026*edge;
    if(progress>=0.){
       vec3 q=vec3(P.x,P.y,abs(P.z));
       float d=length((q-cue)/max(reach,vec3(.0001)));
       float local=1.-smoothstep(.53,1.1,d);
       float sweep=1.-smoothstep(.015,.105,abs(d-fract(progress*3.0)));
       vec3 area=(q-cue)/max(reach,vec3(.0001));
       float phase=fract(progress*3.);
       float path=area.x;
       if(motion==1.)path=area.z;
       if(motion==2.)path=area.y;
       if(motion==3.)path=atan(area.y,area.z+.00001)/3.141593;
       if(motion==4.)path=-area.x;
       float band=(1.-smoothstep(.04,.24,abs(path-(-1.+2.*phase))))*local;
       vec3 gold=vec3(1.,.58,.16);
       col=mix(col*.75,col*vec3(1.,.84,.52)+gold*.54,local)+gold*(.33*sweep*local+.26*band);
    }
    gl_FragColor=vec4(col,alpha);
 }`});
 // Short-range depth comparisons darken creases at contacts. Transparent
 // inspection bypasses the depth pass. Distances use camera-space depth.
 const screen=new T.Scene(),quad=new T.PlaneGeometry(2,2);
 let target;
 const post=new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,uniforms:{image:{value:null},depth:{value:null},pixel:{value:new T.Vector2()},planes:{value:new T.Vector3()}},
 vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 v;
 uniform sampler2D image,depth;
 uniform vec2 pixel;uniform vec3 planes;
 float Z(vec2 p){float z=texture2D(depth,p).x;return planes.z>.5?mix(planes.x,planes.y,z):(planes.x*planes.y)/(planes.y-z*(planes.y-planes.x));}
 void main(){
   vec4 color=texture2D(image,v);if(color.a<.01){gl_FragColor=color;return;}
   float center=Z(v),occ=0.;
   for(int j=0;j<12;j++){
     float a=float(j)*2.39996;
     vec2 d=vec2(cos(a),sin(a))*pixel*(1.5+.62*float(j));
     float delta=(center-Z(v+d))/planes.y;
     occ+=smoothstep(.00035,.0025,delta)*(1.-smoothstep(.004,.014,delta));
   }
   gl_FragColor=vec4(color.rgb*(1.-occ*.043),color.a);
 }`});
 const pass=new T.Mesh(quad,post);
 // Its vertices are clip coordinates, independent of the inspection camera.
 pass.frustumCulled=false;screen.add(pass);
 function render(scene,camera,opts){
   const {kind,xray,occlude,part,spread,size,style,inspect}=opts;
   uniforms.split.value=spread;uniforms.span.value=size;uniforms.mode.value=xray?1:0;uniforms.timeOfDay.value=['hangar','day','night','orbit','runway','sea'].indexOf(kind);
   uniforms.progress.value=opts.guide?.time??-1;
   if(opts.guide){
     const z=opts.guide.zone,s=opts.extent;
     uniforms.motion.value=({wing:1,tip:1,fins:2,mast:2,top:2,glass:2,rotor:3,stern:3,jet:4,return:4,air:4,hull:4,lift:4})[opts.guide.kind]||0;
     uniforms.cue.value.set(...z.slice(0,3).map((n,i)=>n*s[i]/size));
     uniforms.reach.value.set(...z.slice(3,6).map((n,i)=>n*s[i]/size));
   }
   uniforms.picked.value=part;uniforms.finish.value=style;uniforms.focus.value=inspect?1:0;
   if(material.transparent!==xray){material.transparent=xray;material.depthWrite=!xray;material.needsUpdate=true}
   const w=ctx.domElement.width,h=ctx.domElement.height;
   if(!occlude||xray||w*h>4200000){ctx.render(scene,camera);return}
   if(!target||target.width!==w||target.height!==h){
     target?.dispose();target=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h),samples:2});
     post.uniforms.pixel.value.set(1/w,1/h);
     post.uniforms.image.value=target.texture;post.uniforms.depth.value=target.depthTexture;
   }
   post.uniforms.planes.value.set(camera.near,camera.far,camera.isOrthographicCamera?1:0);
   ctx.setRenderTarget(target);ctx.render(scene,camera);ctx.setRenderTarget(null);ctx.render(screen,camera);
 }
 return {material,render,dispose:()=>{target?.dispose();quad.dispose();post.dispose();material.dispose()}};
}
