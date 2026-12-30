import {softboxes} from './room.js';
import {finishesFor} from './pbr.js';
import {makePost} from './fx.js';
export {sky} from './environment.js?v=22';
// Mirror the same illustrative regions in the software renderer. Cache a
// separate color buffer to avoid both mesh mutation and per-frame allocation.
const previews=new WeakMap();
export function applyLayer(model,guide){
 const layer=guide?.layer;
 if(!['flow','heat','energy'].includes(layer)||!guide.zone)return;
 let out=previews.get(model);
 if(!out){out={...model,color:model.color.slice()};previews.set(model,out)}
 const z=guide.zone,s=model.extent,t=guide.time||0,p=model.pos,c=model.color;
 for(let i=0;i<p.length;i+=3){
   const x=p[i]/s[0],y=p[i+1]/s[1],u=Math.abs(p[i+2]/s[2]);
   const dx=(x-z[0])/z[3],dy=(y-z[1])/z[4],dz=(u-z[2])/z[5];
   const hot=Math.max(0,1.12-.79*Math.sqrt(dx*dx+dy*dy+dz*dz));
   const pulse=.5+.5*Math.sin(16*x+32*t+6*u);
   const red=layer==='heat'?Math.min(.95,.035+hot):.045;
   const green=layer==='heat'?.035+.42*hot*hot:.53;
   const blue=layer==='heat'?.37*(1-Math.min(hot,1)):layer==='energy'?.41:.93;
   const a=layer==='heat'?.68:.23+.34*hot+.24*pulse;
   out.color[i]=c[i]*(1-a)+red*a;out.color[i+1]=c[i+1]*(1-a)+green*a;out.color[i+2]=c[i+2]*(1-a)+blue*a
 }
 return out
}
export function coat(T,ctx){
 const library=finishesFor(T,ctx);
 const profiles=['satin','ram','ram','ram','ram','enamel','ram','marine','acoustic','armor','armor','satin'];
 const postFX=makePost(ctx,{alpha:true,samples:matchMedia('(max-width:720px)').matches?2:4});
 let rooms;
 const keyDirections=[[-.51,.86,.63],[-.47,.88,.38],[-.87,.19,.43],[.6,.73,.14]].map(v=>new T.Vector3(...v).normalize());
 const uniforms={
   roomMap:{value:null},grainMap:{value:null},sheenMap:{value:null},heightMap:{value:null},
   baseRoughness:{value:.38},hdr:{value:0},
   keyDirection:{value:keyDirections[0]},shadeMatrix:{value:new T.Matrix4()},shadeDepth:{value:null},shadeSize:{value:0},
   split:{value:0},mode:{value:0},timeOfDay:{value:0},span:{value:1},movingPick:{value:0},picked:{value:-1},finish:{value:0},focus:{value:0},cue:{value:new T.Vector3()},reach:{value:new T.Vector3()},progress:{value:-1},table:{value:0},motion:{value:0},
   layer:{value:0},section:{value:0},envelope:{value:new T.Vector3()},floatLine:{value:-1},
   cutVector:{value:new T.Vector3(1,0,0)},daylight:{value:0},exposure:{value:1},raking:{value:0},nav:{value:0},
   peel:{value:0},axis:{value:new T.Vector3()},ghost:{value:0},solo:{value:0},detail:{value:0},deck:{value:null}
 };
 // A single program for all materials, including vertex-painted glass,
 // textured markings and the space plane's original thermal tile boundary.
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms,
 defines:{ENVMAP_TYPE_CUBE_UV:1,CUBEUV_MAX_MIP:'9.0',CUBEUV_TEXEL_WIDTH:'0.0006510416667',CUBEUV_TEXEL_HEIGHT:'0.00048828125'},vertexShader:`
 attribute vec3 pigment;
 attribute vec3 finishPosition;
 attribute vec3 shift;
 attribute vec3 props;
 attribute float groupID,interior,movingID;
 uniform float movingPick;
 uniform mat4 shadeMatrix;
 varying vec3 inLight;
 varying vec2 deckUV;
 uniform float split,span;
 varying vec3 P,N,C,V,W,F;
 varying float tag,core;
 void main(){
    vec3 a=position + shift*split*span;
    F=finishPosition/span;P=position/span;C=pigment;W=props;tag=movingPick>0.?16.+movingID:groupID;core=interior;deckUV=uv;
    vec4 world=modelViewMatrix*vec4(a,1.);
    inLight=(shadeMatrix*modelMatrix*vec4(a,1.)).xyz*.5+.5;
    N=normalMatrix*normal;V=-world.xyz;
    gl_Position=projectionMatrix*world;
 }`,fragmentShader:`
 uniform float mode,timeOfDay,picked,finish,focus,split,progress,motion,table,raking,nav,span;
 uniform float layer,section,floatLine,peel,ghost,solo,detail,daylight,exposure;
 uniform vec3 cue,reach,envelope,axis,cutVector;
 uniform sampler2D deck,roomMap,grainMap,sheenMap,heightMap;
 uniform float baseRoughness,hdr;
 #include <cube_uv_reflection_fragment>
 uniform sampler2D shadeDepth;
 uniform float shadeSize;
 uniform vec3 keyDirection;
 varying vec3 inLight;
 varying vec2 deckUV;
 varying vec3 P,N,C,V,W,F;
 varying float tag,core;
 float grain(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 // Smooth a patch of four stable paint samples. Coordinates are the rest
 // position, so the finish follows the blades, gear and folding panels.
 float patina(vec2 p){
    vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    vec4 x=cell.x+vec4(0.,1.,0.,1.),y=cell.y+vec4(0.,0.,1.,1.);
    x=fract(x*.1031);y=fract(y*.11369);
    vec4 t=(x+y)*(x*y+31.71),v=fract((x+t)*(y+t));
    return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y)-.5;
 }
 float line(float k){float d=fwidth(k);return (1.-smoothstep(.0,max(.0001,d*1.2),abs(fract(k+.5)-.5)))*(1.-smoothstep(.04,.32,d));}
 // Analytic rectangular studio lights. Sample in reflected direction, widening
 // the lobe with roughness. No cubemap, texture downloads or extra samplers.
 float panel(vec2 p,vec2 span,float blur){
    vec2 m=abs(p)-span;
    vec2 falloff=1.-smoothstep(vec2(-blur),vec2(blur),m);
    return falloff.x*falloff.y;
 }
 vec3 room(vec3 ray,float blur){
    vec3 a=abs(ray);
    vec2 roof=ray.xz/max(.12,ray.y);
    float top=panel(roof,vec2(1.07,.18),blur)*smoothstep(.22,.62,ray.y);
    vec2 wall=vec2(ray.x,ray.y)/max(.12,a.z);
    float soft=panel(wall-vec2(0.,.74),vec2(1.29,.038),blur);
    float bounce=panel(wall-vec2(.08,.15),vec2(.86,.061),blur);
    vec2 side=ray.zy/max(.12,a.x);
    float end=panel(side-vec2(0.,.29),vec2(.31,.083),blur);
    return vec3(1.,.97,.93)*top+vec3(.85,.935,1.)*(soft*1.4+.37*bounce)
      +mix(vec3(.60,.79,1.),vec3(1.,.87,.71),smoothstep(-.1,.1,ray.x))*end;
 }
 // Compare against the plane of this triangle at each texel centre.
 // Correcting the slope per tap keeps long oblique wings free of stripes.
 // The depth camera's three axes share one scale, independent of metres.
 float keyOcclusion(float incident){
    if(shadeSize<1.)return 0.;
    vec3 plane=cross(dFdx(inLight),dFdy(inLight));
    if(incident<=.025)return 0.;
    vec2 slope=clamp(-plane.xy*sign(plane.z)/max(1.e-12,abs(plane.z)),vec2(-5.),vec2(5.));
    if(any(lessThan(inLight,vec3(.005)))||any(greaterThan(inLight,vec3(.995))))return 0.;
    vec2 texel=inLight.xy*shadeSize;
    vec2 base=floor(texel)+.5-texel;
    float occlusion=0.,weight=0.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
       vec2 d=base+vec2(float(i),float(j));
       vec2 tent=max(vec2(0.),vec2(1.5)-abs(d));
       float w=tent.x*tent.y;
       float z=texture2D(shadeDepth,inLight.xy+d/shadeSize).x;
       float gap=(inLight.z-z)*shadeSize+dot(slope,d);
       occlusion+=w*smoothstep(.34,1.12,gap);
       weight+=w;
    }
    return occlusion/weight;
 }
 void main(){
    float pick=1.-step(.25,abs(tag-picked)),tile=W.z>1.5?0.:W.z;
    // Keep the interior, section passes and original projection materials
    // intact. Auto can resolve larger exterior features on a full model.
    bool skin=core<.5&&mode==0.&&section==0.&&peel==0.&&split==0.&&finish>0.;
    bool resolvedSkin=skin&&detail>0.;
    if(solo>.5&&pick<.5)discard;
    // The cut is measured in posed model coordinates. The peel direction
    // follows the visitor, while this plane stays fixed as the view turns.
    float planeDist=(.5-.94*section)*dot(envelope,abs(cutVector))-dot(P,cutVector);
    if(section>0.&&planeDist<0.)discard;
    if(floatLine>-.5 && P.y<envelope.y*floatLine)discard;
    if(finish==5.&&timeOfDay==3.&&tag==5.&&split==0.&&picked!=5.)discard;
    // Progressively uncover the camera-facing skin. Interior components and
    // the selected group stay in the normal depth pass as they articulate.
    float depth=dot(P/max(envelope,vec3(.00001)),axis);
    float reveal=depth-(.5-peel*.86),sealed=max(core,pick);
    bool exposed=sealed<.5&&(mode==1.||(peel>0.&&reveal>0.));
    if((ghost>.5)!=exposed)discard;
    vec3 n=normalize(N);vec3 e=isOrthographic?vec3(0.,0.,1.):normalize(V);if(dot(n,e)<0.)n=-n;
    // Relief is sampled in the unposed mesh, including on parts without
    // UVs. Recover the tangent gradient on the posed surface. This keeps
    // the light travelling across the grain as the part moves.
    float grainTone=0.,coatGloss=0.;
    if(skin&&W.x<.5){
      float hard=smoothstep(.34,.8,W.y);
      float duct=finish==11.?1.:0.;
      float moulded=finish==10.||finish==9.?1.:0.;
      float marine=finish==8.||finish==7.?1.:0.;
      float enamel=1.-max(marine,max(moulded,duct));
      // Finer, flatter lacquer on aircraft. Moulded covers scatter a
      // broader highlight, while bare bands reflect along the tool marks.
      float freq=mix(184.,306.,enamel)-30.*marine;
      vec2 chart=vec2(dot(F,vec3(1.,.373,.262)),dot(F,vec3(.106,.618,-.911)));
      vec2 uv0=chart*freq;
      vec2 uv1=vec2(F.x*.88-.24*F.z,F.y+.226*F.x+.37*F.z)*freq;
      float density=max(length(fwidth(uv0)),length(fwidth(uv1)));
      float visible=1.-smoothstep(.4,1.24,density);
      float chips=patina(uv0)+.68*patina(uv1);
      float velvet=patina(uv0*.19+vec2(2.4,3.6));
      float grainLine=patina(vec2(uv1.x*.12,uv1.y*2.17));
      float relief=mix(chips,grainLine*.9+chips*.18,hard*.8);
      vec3 dx=dFdx(-V),dy=dFdy(-V);
      vec3 v1=cross(dy,n),v2=cross(n,dx);
      float det=dot(dx,v1);
      vec3 grad=(dFdx(relief)*v1+dFdy(relief)*v2)*(span/freq)*sign(det)/max(1.e-12,abs(det));
      grad/=max(1.,length(grad)*.63);
      float reliefScale=.032+moulded*.038+marine*.025+duct*.012;
      float paintMask=(W.z>1.5?.52:1.)*(1.-.49*tile);
      n=normalize(n-grad*reliefScale*visible*paintMask*smoothstep(.04,.28,dot(n,e)));
      // The broader variation survives at ordinary viewing distances.
      // Very fine flecks and brushing fade below a screen pixel.
      float broad=1.-smoothstep(1.,4.2,density);
      grainTone=paintMask*(velvet*broad*(.046+.036*marine)+relief*visible*(.048+.048*moulded+.021*duct));
      coatGloss=paintMask*((.09+.12*moulded)*velvet*broad+.15*visible*relief);
    }
    vec2 texel=(F.xz+vec2(.21,.87)*F.y)*6.;
    float variation=1.;
    if(skin&&W.x<.5){
      float relief=texture2D(heightMap,texel).r;
      // Convert the height derivative to a surface gradient, including
      // foreshortening, so both edges of a seam catch the light.
      vec3 dx=dFdx(-V),dy=dFdy(-V);
      vec3 tx=cross(dy,n),ty=cross(n,dx);
      float det=dot(dx,tx);
      vec3 bump=(tx*dFdx(relief)+ty*dFdy(relief))*sign(det)*span/max(abs(det),1.e-12);
      n=normalize(n-.0014*bump/max(1.,length(bump)*.006));
      variation=texture2D(sheenMap,texel).g;
    }
    vec3 r=reflect(-e,n);float rim=pow(max(0.,1.-abs(dot(e,n))),3.);
    vec3 l=keyDirection;
    vec3 b=normalize(vec3(.66,.46,-.73));
    // Separate the lighting rig from the authored setting. It should be
    // possible to keep a ship at sea while changing its incident light.
    if(daylight==1.)b=normalize(vec3(.54,.46,-.69));
    if(daylight==2.)b=normalize(vec3(.5,.52,-.84));
    if(daylight==3.)b=normalize(vec3(-.75,.38,-.47));
    float incident=max(.0,dot(n,l)),back=max(.0,dot(n,b));
    float transmission=1.-.76*keyOcclusion(incident)*smoothstep(.025,.22,incident);
    float key=incident*transmission;
    float glint=pow(max(.0,dot(l,r)),mix(22.,115.,W.y))*transmission;
    float strip=smoothstep(.93,.99,cos(15.*r.y+1.2*r.x))*smoothstep(.1,.5,r.y);
    vec3 col=C;
    if(W.z>1.5){
      vec4 paint=texture2D(deck,deckUV);
      if(paint.a<.36)discard;
      col=paint.rgb*(W.z>2.5?1.:1.14);
    }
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
      // A low, warm horizon under a cool sky, including on the canopy.
      spec+=vec3(.18,.088,.025)*(1.-smoothstep(.006,.14,abs(r.y-.036)))*(.2+W.y);
    }
    if(timeOfDay==5.){
      lightColor=mix(vec3(.58,.81,1.),lightColor,.72+.24*n.y);
      spec+=vec3(.04,.14,.19)*max(0.,-r.y)*rim;
      float late=smoothstep(.43,1.,progress);
      lightColor*=mix(vec3(1.),vec3(1.10,.92,.78),late);
      spec+=late*(.29*rim+.37*glint)*vec3(1.,.48,.23);
    }
    // Surface coordinates remain attached to the same vertex throughout
    // articulation. Optical effects and the cut plane still use live P.
    vec3 tooth=F*vec3(340.,1350.,1800.);
    float resolved=1.-smoothstep(.52,2.,length(fwidth(tooth)));
    float chan=mix(.5,grain(floor(tooth)),resolved);
    float pigment=max(max(C.r,C.g),C.b);
    // Retain the low gloss of tires and gaskets, which would otherwise
    // pick up the same sky stripe as the metal rims on a small wheel.
    float rubber=(1.-smoothstep(.09,.21,pigment))*(1.-smoothstep(.13,.31,W.y))*(1.-W.x);
    float joint=max(line(F.x*(tile>.25?64.:13.)+abs(F.z)*1.6),line(F.z*(tile>.25?58.:20.)+F.y*9.));
    float pattern=tile>.25?.16:(finish==2.?.032:.052);
    // Do not stamp a second set of joints across the actual livery, deck
    // markings, glass or tyres. Let the model's own panel lines show.
    if(skin&&(W.z>1.5||W.x>.5||rubber>.5))pattern=0.;
    else if(skin&&finish==3.)pattern*=.5;
    col*=1.-pattern*joint+(chan-.5)*(.033+W.y*.048);
    if(finish==3.)col+=vec3(.035,.018,.003)*key;
    // Presentation finishes preserve the colors of the original meshes.
    if(finish==6.){
      spec+=vec3(.07,.081,.09)*glint+vec3(.04,.06,.1)*rim*hi;
      col*=1.-.025*line(F.x*27.+abs(F.z)*5.);
    }else if(finish==7.){
      float streak=grain(floor(F*vec3(480.,25.,440.)));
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
      col*=1.-.022*line(F.x*19.);
    }
    // Surface microfacets. A polished pane has a narrow reflection lobe,
    // powder-coated panels and non-slip decks scatter the same source.
    float metal=clamp(W.y,0.,1.);
    col*=1.+grainTone;
    float roughness=mix(baseRoughness,.22,metal)*variation+coatGloss*.36;
    if(skin&&W.x<.5&&finish!=5.){
      roughness=mix(baseRoughness,.44,smoothstep(.35,.72,metal))*variation+coatGloss*.36;
    }
    if(finish==5.&&tile>.25)roughness=.72;
    if(finish==7.&&W.z>1.5)roughness=.86;
    if(rubber>.5)roughness=.84;
    if(skin&&W.z<1.5&&W.x<.5)col*=.89+.11*texture2D(grainMap,texel).rgb;
    if((detail>.5||resolvedSkin)&&mode==0.&&W.x<.5){
      vec2 p=vec2(F.x+.18*F.y+.054*F.z,F.z+.87*F.y-.12*F.x);
      float wash=patina(p*vec2(11.,23.));
      float striae=patina(p*vec2(16.,240.))*(1.-smoothstep(.003,.012,fwidth(p.y)));
      float stain=wash*.73+striae*.57;
      if(finish==7.){
        // Gravity streaks and a narrow tide mark on painted hulls.
        float wetLine=abs(F.y/max(.0001,envelope.y)+.34+.009*wash);
        float salt=1.-smoothstep(.0,.036,wetLine);
        float runs=patina(vec2(F.x*310.+F.z*106.,F.y*24.));
        stain+=runs*(1.-hi)*.82;
        col*=1.+.13*salt*(1.-hi);
      }else if(finish==9.){
        // Airborne dust on matte finishes fades towards upper surfaces.
        float dust=1.-smoothstep(-.48,.06,F.y/max(.0001,envelope.y)+.18*wash);
        col=mix(col,vec3(.48,.42,.34),dust*(.07+.09*wash)*(1.-metal));
      }
      float weather=finish==2.?.065:finish==7.?.21:finish==9.?.17:.12;
      float abrasion=stain*(1.-rubber);
      col*=1.+weather*abrasion;
      roughness+=.21*abrasion;
      spec*=1.-.32*abrasion;
      // Broad, irregular polishing marks visible at inspection distance.
      // Keep high-contrast deck markings and dark rubber out of this pass.
      if(focus>.5&&tile<.1&&W.z<1.5&&rubber<.5){
        vec2 drag=vec2(p.x,p.y+.09*p.x+.012*wash);
        float resolvedScratch=1.-smoothstep(.00045,.0024,fwidth(drag.y));
        float trail=smoothstep(.29,.44,patina(drag*vec2(87.,1120.)));
        float scuffed=trail*resolvedScratch*smoothstep(-.28,.3,striae+.27*wash);
        spec+=vec3(.152,.157,.155)*scuffed*(.27+metal)*key;
        roughness+=scuffed*.09;
      }
    }
    roughness=W.x>.5?.04:clamp(roughness,.04,.96);
    if(timeOfDay==0.){
      vec3 box=textureCubeUV(roomMap,normalize((vec4(r,0.)*viewMatrix).xyz),roughness).rgb;
      spec+=min(box,vec3(6.))*(.018+.083*metal+.10*W.x+.12*rim);
    }
    vec3 h=normalize(l+e);
    float nv=max(.001,dot(n,e)),nh=max(.001,dot(n,h));
    float alpha2=pow(roughness,4.);
    float dMicro=alpha2/max(.001,3.14159*pow(1.+nh*nh*(alpha2-1.),2.));
    float kVis=.125*pow(roughness+1.,2.);
    float vis=1./(4.*mix(kVis,1.,nv)*mix(kVis,1.,incident));
    vec3 f0=mix(vec3(.044),C,metal*metal*.7);
    vec3 fr=f0+(1.-f0)*pow(max(0.,1.-dot(e,h)),5.);
    vec3 reflected=(.10+.20*metal)*mix(vec3(.14,.18,.245),vec3(.73,.87,1.),smoothstep(-.28,.47,r.y));
    spec+=min(vec3(.48),fr*dMicro*vis*key*.6)+reflected*(.25+.75*rim);
    if(timeOfDay==6.){
      float beam=.5+.5*sin(23.*(P.x+.47*P.z+.23*P.y)+max(progress,0.)*7.);
      light=.49+.81*key+.34*hi;
      lightColor=vec3(.40,.83,.94);
      spec=.5*spec+(.11+.1*beam)*vec3(.24,.69,.82)*hi+.13*vec3(.13,.52,.55)*rim;
    }
    if(timeOfDay==7.){light*=1.1;spec+=vec3(.05,.1,.15)*max(.0,-n.y);}
    if(timeOfDay==8.){
      float dust=1.-smoothstep(-.44,-.05,P.y/max(.0001,envelope.y));
      col=mix(col,vec3(.54,.435,.345),dust*.22);
      spec*=.86;
    }
    // Directional key, sky fill and a separate edge light. Preserve
    // contextual effects, including the waterline and orbital glow.
    vec3 lamp=vec3(1.);
    if(daylight==1.){
      light=.44+.16*n.y+.71*key+.29*back;
      lightColor=mix(vec3(.75,.86,1.05),vec3(1.04,1.01,.95),.24+.74*key);
      spec=spec*.88+vec3(.12,.16,.21)*hi*rim;
      lamp=vec3(1.,.96,.87);
    }else if(daylight==2.){
      light=.46+.11*n.y+.68*key+.21*back;
      lightColor=mix(vec3(.66,.76,1.06),vec3(1.29,.79,.44),smoothstep(.04,.81,key));
      lamp=vec3(1.,.53,.20);
      float amber=1.-smoothstep(.005,.15,abs(r.y-.095));
      spec=spec*mix(vec3(.62,.74,.97),lamp,key)+lamp*(.25*rim*key+.22*amber*(.24+metal));
      spec+=vec3(.055,.096,.18)*back*back;
    }else if(daylight==3.){
      light=.387+.10*n.y+.49*key+.21*back;
      lightColor=vec3(.56,.755,1.04);
      lamp=vec3(.57,.81,1.);
      spec=spec*lamp*.62+vec3(.12,.21,.35)*rim+.1*lamp*key*key;
      spec+=vec3(.68,.30,.092)*back*back*(.28+.58*rim+.14*metal);
    }
    if((detail>.5||resolvedSkin)&&metal>.47&&W.x<.5&&mode==0.){
      // Brushed rims and collars show a broad secondary lobe along the
      // machining grain. Fade it into the base coat as the surface dulls.
      float glossy=smoothstep(.47,.84,metal);
      float brushed=exp(-pow(abs(dot(r-l,vec3(.13,.92,.37))),2.)*19.);
      spec+=lamp*glossy*brushed*(.07+.105*key)*(.55+.45*resolved);
      // Overhead strip with a blurred shoulder, interrupted by rafters.
      if(daylight==0.&&timeOfDay==0.){
        float distanceToBox=abs(r.y+.083*r.x-.55);
        float glare=1.-smoothstep(.025,.059+roughness*.39,distanceToBox);
        float beam=1.-smoothstep(.01,.042+roughness*.07,abs(fract(2.6*r.x+.4*r.z)-.5));
        spec+=glossy*glare*(1.-.6*beam)*vec3(.11,.15,.185);
      }
    }
    // Preserve the object's authored paint. The polished clear layer picks up
    // the overhead strip and two side banks while soot, rubber and thermal
    // blankets scatter their light. Use room-space directions so reflections
    // travel across a panel as the camera orbits.
    bool studio=timeOfDay==0.&&daylight==0.;
    vec3 banks=vec3(0.);
    if(mode==0.&&studio){
      vec3 ray=r*mat3(viewMatrix);
      float blur=W.x>.5?.041:.039+.49*roughness*roughness;
      banks=room(ray,blur);
      float lacquer=(finish==2.?.47:finish==7.?.65:finish==9.?.51:1.);
      float coating=clamp((.35+.65*metal)*lacquer,.12,.92);
      float silhouette=pow(1.-clamp(nv,0.,1.),2.);
      float wrap=smoothstep(-.45,.85,dot(n,normalize(vec3(-.2,.92,.55))));
      light=.315+.24*wrap+.61*key+.27*back;
      lightColor=mix(vec3(.61,.76,.96),vec3(1.07,1.04,1.),wrap);
      spec*=.61;
      spec+=banks*(.26+silhouette*.29)*coating;
      spec+=vec3(.35,.54,.84)*silhouette*(.20+.74*back);
      spec+=vec3(1.,.9,.75)*pow(max(0.,dot(n,normalize(vec3(-.91,.26,-.48)))),5.)*.16;
      // Subtle warm/cool shift on the edges of lacquered panels.
      spec+=vec3(.08,.115,.17)*coating*smoothstep(.46,.98,ray.y);
    }
    // Use the posed normals for a continuous reflection along shoulders,
    // cowlings and curved hulls. The horizon stays level as the model banks.
    // A broad, low-contrast reflection belongs to paint. Only polished metal
    // picks up the narrow strip along the rim.
    if(skin&&W.x<.5&&timeOfDay!=6.){
      vec3 ray=r*mat3(viewMatrix);
      float satin=(1.-rubber)*(1.-tile*.72);
      float roll=1.-smoothstep(.0,.095+.29*roughness,abs(ray.y-.115));
      float ridge=pow(max(0.,dot(r,normalize(vec3(.47,.77,-.55)))),14.+49.*metal);
      float paint=(finish==2.||finish==9.)?.52:finish==7.?.64:1.;
      float fresco=pow(1.-clamp(nv,0.,1.),3.);
      float gain=satin*paint*(.55+.45*transmission);
      if(daylight==3.||timeOfDay==2.)gain*=.53;
      vec3 horizon=mix(vec3(.50,.67,.88),vec3(.98,.68,.42),float(daylight==2.));
      spec+=gain*(horizon*roll*(.024+.105*fresco+.067*metal)+lamp*ridge*(.056+metal*.23));
      // A cool sky above warm ground lets the two sides of a convex panel
      // read differently even between the main light sources.
      if(studio){
        float sky=smoothstep(-.34,.64,ray.y);
        spec+=gain*sky*vec3(.024,.041,.064)*(.55+.65*metal);
        light*=.94+.094*smoothstep(-.43,.52,n.y);
      }
    }
    if(raking>0.&&mode==0.&&progress>=0.){
      // On a rigid turntable sweep a narrow backlight around the exhibit.
      // It follows normalized film time, including when scrubbing backwards.
      float phase=progress*6.2831853;
      vec3 rail=normalize(vec3(-cos(phase),.43+.68*sin(phase),-.58));
      float edgeLift=pow(max(.0,dot(n,rail)),2.)*pow(max(0.,1.-nv),2.);
      float gleam=pow(max(.0,dot(r,rail)),mix(18.,98.,metal));
      spec+=raking*mix(vec3(.37,.82,1.),vec3(1.,.73,.45),.5+.5*sin(phase))
        *(edgeLift*.92+gleam*(.17+.39*metal));
    }
    // The orbiter's pale ceramic surfaces scatter the highlights that
    // roll sharply off its exposed hardware. Keep the tile joints visible.
    if(tile>.5){
      spec*=.48;
      light=light/(1.+.23*max(0.,light-.56));
    }
    spec*=1.-.78*rubber;
    if(skin&&W.x<.5){
      // Preserve the visible boundary between a satin coating and the
      // glossier metal of a hinge without drawing a screen-space outline.
      float edgeLight=pow(1.-nv,4.)*smoothstep(.12,.86,n.y+.36);
      spec=spec*(1.-.74*coatGloss)+vec3(.048,.064,.083)*edgeLight*(1.-rubber);
    }
    // Fine seams and recessed fasteners are artistic material details.
    // Suppress tiny features as the projected surface recedes.
    if(W.x<.5&&tile<.1&&mode==0.&&rubber<.5&&(!skin||W.z<2.5)){
      vec2 seam=vec2(F.x+.11*abs(F.z),F.z+F.y*.78)*vec2(13.,20.);
      float spacing=max(fwidth(seam.x),fwidth(seam.y));
      float enabled=1.-smoothstep(.018,.1,spacing);
      vec2 bolt=vec2(abs(fract(seam.x+.5)-.5)-.052,fract(seam.y*6.+.5)-.5);
      float pin=1.-smoothstep(.017,.022+spacing,length(bolt*vec2(1.,.155)));
      float margin=abs(fract(seam.x+.5)-.5);
      if(skin&&finish==3.)enabled*=.54;
      float wear=(1.-smoothstep(.013,.042+spacing,margin))*(chan-.44);
      // Large hulls have welded plate seams rather than rows of scale-
      // defying fasteners. Keep recessed detail on machinery and aircraft.
      float fastener=(finish==7.||finish==8.||W.z>1.5)?0.:finish==2.?.046:.115;
      col*=1.+enabled*(wear*.15-pin*fastener);
      if(finish==3.&&core<.5&&tag<3.){
        // Broad sawtooth panel breaks on the illustrated airframe. Fade
        // details before their pitch drops below the pixel footprint.
        float side=abs(F.z);
        float zig=abs(fract((side+F.y*.14)*20.)-.5);
        float track=F.x+.48*side-.019*zig;
        float join=max(line((track-.09)*4.4),line((track+.17)*6.4));
        float stripe=1.-smoothstep(.001,.005+fwidth(track),abs(track+.138));
        col*=1.+(.06*stripe-.096*join)*enabled;
      }
      if((detail>.5||resolvedSkin)&&enabled>.02){
        vec2 uv=vec2(F.x+.11*abs(F.z),F.z+.78*F.y);
        // A paired bevel around each fastener adds a bright and a recessed
        // edge. Use derivative-sized anti-aliasing when a plate is distant.
        vec2 uvBolt=bolt*vec2(1.,.155);
        float ring=1.-smoothstep(.001,.004+.75*spacing,abs(length(uvBolt)-.018));
        float grainWidth=fwidth(uv.y)*380.;
        float fibre=sin(uv.x*1024.+uv.y*2150.)*sin(uv.x*1205.-uv.y*1960.);
        float weave=(1.-smoothstep(.08,.32,grainWidth))*(1.-W.y)*fibre;
        col*=1.+enabled*(ring*clamp((uvBolt.y-uvBolt.x)*13.,-fastener,fastener)+weave*(.014+.009*detail));
        float lip=line((seam.x-.024)*1.);
        spec+=vec3(.045,.051,.054)*lamp*lip*enabled*max(key,back);
        // A narrow groove and the raised face beside it catch opposing
        // light. Resolve the screw slot only when its recess spans pixels.
        vec2 local=fract(seam+.5)-.5;
        vec2 face=local/max(vec2(.0001),fwidth(seam));
        float bevel=dot(face*exp(-face*face*.68),vec2(.075,.045));
        float slot=(1.-smoothstep(.001,.003+spacing*.4,abs(uvBolt.x+uvBolt.y*.45)))*pin;
        float plate=grain(vec3(floor(seam+.5),finish))-.5;
        col*=1.+enabled*(bevel*key+plate*(finish==2.?.026:.054)-slot*fastener*.76);
        if(fastener>.08&&detail>1.5){
          // The upper rim of a recessed head catches the raking light.
          // Let the lower wall fall into shadow on the opposing side.
          vec2 radial=uvBolt/max(.001,length(uvBolt));
          float slope=dot(radial,l.xy);
          float spot=ring*enabled*(1.-smoothstep(.008,.038,spacing));
          spec+=lamp*spot*max(0.,slope)*(.085+.09*metal);
          col*=1.-spot*max(0.,-slope)*.23;
        }
        if(finish==2.&&core<.5){
          // Matte swept panels meet along the center of the flying wing.
          float seamAxis=F.x+.59*abs(F.z);
          col*=1.-enabled*.069*line(19.*seamAxis+.47);
          spec*=.83;
        }
        if(W.z>1.5&&W.z<2.5){
          // Coarse deck aggregate stays below the authored paint.
          float grit=grain(floor(F*vec3(880.,90.,880.)))-.5;
          col*=1.+.19*grit*(1.-smoothstep(.41,.82,col.g))*enabled;
        }
      }
      if(finish==7.&&timeOfDay==5.){
        float wet=1.-smoothstep(-.34,-.28,P.y/max(.001,envelope.y));
        col*=1.-.19*wet;spec+=vec3(.08,.12,.14)*wet;
      }
    }
    if(skin&&W.x<.5&&finish!=5.){
      // Painted metal scatters the studio banks. Keep the brushed
      // fittings brighter than the surrounding absorptive coatings.
      float gloss=1.-smoothstep(.34,.85,roughness);
      float gain=mix(.24,.54,gloss)+.12*metal;
      spec*=gain;
      light*=.92;
    }
    col=col*lightColor*max(.22,light)+spec;
    if((detail>.5||resolvedSkin)&&tile>.5&&mode==0.){
      vec2 tiles=vec2(F.x,F.z+.71*F.y)*vec2(77.,76.);
      float visible=1.-smoothstep(.07,.29,max(fwidth(tiles.x),fwidth(tiles.y)));
      float bond=max(line(tiles.x),line(tiles.y));
      float batch=grain(vec3(floor(tiles),4.))-.5;
      col*=1.+visible*(.084*batch-.19*bond);
    }
    if(W.x>.5){
      vec3 pane=mix(vec3(.04,.095,.15),vec3(.31,.59,.76),smoothstep(-.15,.8,r.y));
      bool coated=finish==1.||finish==3.;
      if(coated)pane=mix(pane,vec3(.96,.62,.2),.22);
      float horizon=1.-smoothstep(.008,.062,abs(r.y-.04));
      pane+=horizon*(timeOfDay==4.?vec3(.48,.26,.075):vec3(.13,.19,.24));
      if(daylight==1.)pane+=vec3(.05,.106,.16)*smoothstep(-.14,.79,r.y);
      if(daylight==2.){
        float afterglow=1.-smoothstep(.05,.73,abs(r.y-.07));
        pane=mix(pane*vec3(.68,.53,.72),vec3(.96,.53,.22),afterglow*.74);
        pane+=vec3(.41,.21,.04)*horizon;
      }
      if(daylight==3.)pane=pane*vec3(.24,.4,.59)+vec3(.14,.26,.4)*horizon;
      float sun=pow(clamp(dot(r,daylight>0.?l:normalize(vec3(-.59,.32,.71))),0.,1.),131.);
      pane+=lamp*sun*.68;
      if(detail>.5||resolvedSkin){
        // Thin-film shifts follow the viewing angle of the coated canopy.
        // Keep plain smoked glazing neutral, especially on the flying wing.
        if(coated)pane+=vec3(.095,.048,.079)*sin(8.*nv+vec3(.4,2.,4.));
        if(finish==2.)pane*=vec3(.59,.71,.78);
        if(timeOfDay==0.&&daylight==0.){
          // Wide skylight reflections crossed by dark hangar mullions.
          vec2 roof=r.xz/max(.095,r.y);
          float rib=1.-smoothstep(.009,.035+fwidth(roof.x),abs(fract(roof.x*1.2)-.5));
          float skylight=(1.-smoothstep(.11,.18,abs(fract(roof.y*.7)-.5)))*smoothstep(.24,.63,r.y);
          pane+=vec3(.23,.28,.31)*skylight*(1.-rib);
        }else{
          // Broad, feathered cloud reflections or distant point lights.
          float field=patina((r.xy+.28*r.z)*vec2(3.,11.));
          float veil=smoothstep(-.08,.33,field)*smoothstep(.08,.41,r.y);
          if(daylight==3.){
            float lights=1.-smoothstep(.004,.035,abs(r.y-.015));
            pane+=vec3(.87,.58,.27)*lights*smoothstep(.13,.38,field);
          }else if(timeOfDay!=3.&&timeOfDay!=6.)pane+=lamp*veil*.129;
        }
        // The source island's blue glass is distinct from gold canopies.
        if(finish==7.)pane=mix(pane,C,.33);
      }
      float fresnel=.045+.955*pow(1.-min(nv,1.),5.);
      if(studio){
        pane=mix(pane,C*.44,.36)+banks*(.47+.38*fresnel);
        if(coated)pane+=vec3(.21,.089,.013)*(1.-fresnel);
      }
      if(skin&&studio){
        vec3 sight=r*mat3(viewMatrix);
        // The same curved canopy reflects both the hangar opening and a
        // narrower header beam. Fade the highlight at grazing pixel sizes.
        float width=.027+min(.14,fwidth(sight.y));
        float opening=smoothstep(-.16,.28,sight.y);
        float lintel=1.-smoothstep(.0,width,abs(sight.y-.24));
        pane*=.68+.34*opening;
        pane+=mix(vec3(.35,.61,.82),vec3(1.,.78,.42),coated?.84:.03)*(.23*lintel+.11*opening);
      }
      float haze=1.-smoothstep(.008,.28,abs(r.y-.063));
      pane+=lamp*haze*(.047+.11*fresnel);
      col=mix(pane,col,.15)+lamp*(.4*fresnel+(daylight==0.?.24:.065)*strip+.61*glint);
    }
    if(nav>.5&&mode==0.){
      // Retain the port/starboard lamp colors authored in the F-35B
      // and MV-75 sheets. Never infer lighting from unrelated red paint.
      float port=distance(C,vec3(1.,.23137,.18824));
      float starboard=distance(C,vec3(.20392,1.,.41569));
      if(min(port,starboard)<.008){
        float beat=.75+.25*sin(max(progress,0.)*12.566);
        float lightLevel=(daylight==3.||timeOfDay==2.)?.54:.23;
        col=C*(.95+lightLevel*beat)+vec3(.14)*beat*(1.-rim);
      }
    }
    // Grade only the material. Keep the section keyline, heat overlays,
    // selection tint and x-ray annotations legible at any exposure.
    // A cool floor bounce reveals joins on dark undersides. Keep
    // the sky and studio broad lights from clipping light paint to white.
    if(skin&&W.x<.5&&timeOfDay!=6.){
      vec3 albedo=W.z>1.5?texture2D(deck,deckUV).rgb:C;
      float down=smoothstep(.03,.93,-n.y);
      float direct=daylight==3.?.29:1.;
      col+=albedo*vec3(.092,.123,.171)*down*direct;
      float white=smoothstep(.64,.96,max(max(albedo.r,albedo.g),albedo.b));
      col*=1.-white*(.047+.078*hi);
    }
    col=max(col,vec3(0.))*exposure;
    float edge=smoothstep(.08,.48,length(fwidth(n)));
    float alpha=W.x>.5?clamp((finish==2.?.59:.43)+.48*rim+.16*strip+.19*glint,.43,.95):1.;
    if(mode==1.&&exposed){
      col=mix(vec3(.055,.32,.46),vec3(.45,.93,1.),.27*key+.61*rim+.15*edge);
      alpha=min(.82,.075+.43*rim+.18*edge+.12*step(.5,tag));
    }else if(sealed>.5&&(mode==1.||peel>0.)){
      col+=vec3(.1,.16,.17)*max(mode,peel)*(.6+.4*key);
      alpha=1.;
    }
    if(picked>=0.&&solo<.5){
      col=mix(col*mix(.73,.49,focus),col*vec3(1.14,.94,.57)+vec3(.27,.145,.03),pick);
      if(mode==1.)alpha=mix(alpha*.63,.94,pick);
    }
    float brushed=grain(floor(F*vec3(34.,1170.,1440.)));
    if(W.x<.4 && mode==0.)col*=1.+(brushed-.5)*.046*W.y*resolved-.026*edge;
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
       // The amber outline gives way to a translucent surface tint.
       // Directional streaks track each projected component's coordinates.
       vec3 gold=vec3(1.,.63,.215);
       if(timeOfDay==3.&&finish==5.){
         float transit=smoothstep(.21,.41,progress)*(1.-smoothstep(.53,.68,progress));
         float lower=1.-smoothstep(-.09,.04,q.y);
         float glow=.06+.58*rim+.63*smoothstep(.24,.48,q.x)+.24*lower;
         float plume=.5+.5*cos(47.*P.z+112.*P.y-53.*progress+3.*sin(47.*P.x+43.*progress));
         col+=vec3(1.,.31,.075)*transit*glow*(.81+.19*plume);
         col+=vec3(1.,.68,.31)*transit*pow(max(0.,rim),3.)*lower;
         col*=1.-.13*joint*transit*lower;
       }
       float trace=(1.-smoothstep(.018,.075,abs(d-.87)));
       float intro=1.-smoothstep(.17,.42,progress);
       float strength=.14+.19*intro;
       if(table>.5&&layer==0.&&picked<0.){
         // Soft raking light moves along the actual hull. A thin edge response
         // reveals changes in curvature even on an axially symmetric model.
         float position=P.x/max(.0001,envelope.x)+.14*P.y;
         float delta=abs(position-mix(-.65,.65,smoothstep(.035,.965,progress)));
         float wash=1.-smoothstep(.006,.145,delta);
         float hairline=1.-smoothstep(.001,.003+fwidth(position),delta);
         col=mix(col,col*vec3(1.03,1.17,1.24)+vec3(.08,.14,.16),wash);
         col+=vec3(.40,.76,.90)*(hairline*(.24+.33*rim)+wash*edge*.20);
         col+=gold*local*(.085+.11*trace);
       }else if(layer>=0.){
         col=mix(col*(.89+.08*local),mix(col,gold,strength),local);
         col+=gold*(.26*trace+(.24*sweep+.15*band)*local);
       }
       float lineWeight=.5+.5*cos(25.*q.x+60.*q.z+progress*42.);
       float pulse=1.-smoothstep(.01,.12,abs(fract(P.x*2.5+progress*4.+.5)-.5));
       if(layer==1.){
         float ripple=pow(lineWeight,4.);
         col=mix(col,vec3(.21,.80,1.),.17+.38*local*ripple)+vec3(.18,.34,.42)*pulse;
       }else if(layer==2.){
         // Relative heat and energy are illustrative, never telemetry.
         float intensity=clamp(local*.79+.13*lineWeight+.15*pulse,0.,1.);
         vec3 thermal=mix(vec3(.08,.18,.5),vec3(.8,.14,.07),smoothstep(.1,.64,intensity));
         thermal=mix(thermal,vec3(1.,.84,.31),smoothstep(.61,.96,intensity));
         col=col*.43+thermal*(.42+.22*key);
       }else if(layer==3.){
         float wave=pow(.5+.5*cos(30.*d-46.*progress),6.);
         col=mix(col,vec3(.42,.97,.84),local*.36)+vec3(.23,.49,.49)*pulse+vec3(.22,.52,.45)*wave*local;
       }
    }
    if(mode==0.&&peel>0.&&sealed<.5){
      float border=1.-smoothstep(.0,max(.002,1.6*fwidth(reveal)),abs(reveal));
      if(exposed){
        col=mix(vec3(.06,.27,.38),vec3(.53,.91,.96),.42*key+.46*rim+.11*edge);
        alpha=(timeOfDay==7.||timeOfDay==1.?.143:.078)+.24*rim+.10*edge;
      }
      col=mix(col,vec3(1.,.74,.29),border*.86);
      alpha=max(alpha,border*.87);
    }
    if(section>0.){
      if(!gl_FrontFacing&&core<.5){
        float hatch=line(108.*dot(P,vec3(1.)-abs(cutVector)));
        col=mix(col,vec3(.036,.13,.19),.47)+hatch*vec3(.06,.14,.18);
      }
      // Pixel-sized edge over a dark keyline. Apply after ghost and peel so
      // even translucent glass keeps its section contour at grazing angles.
      float px=max(.000045,fwidth(planeDist));
      float boundary=1.-smoothstep(.52,2.1,planeDist/px);
      float outline=1.-smoothstep(1.,3.8,planeDist/px);
      col=mix(col,vec3(.04,.07,.12),outline*.52);
      col=mix(col,vec3(1.,.754,.293),boundary);
      alpha=max(alpha,boundary*.95);
    }
    // Only the instrument inks in the interior have their own light.
    if(core>.5&&mode==0.){
      float led=min(distance(C,vec3(.388,.776,.757)),distance(C,vec3(1.,.765,.459)));
      float panel=1.-smoothstep(.005,.012,distance(C,vec3(.067,.176,.220)));
      float power=daylight==3.?1.:.74;
      col+=power*((1.-smoothstep(.004,.012,led))*C*.84+panel*vec3(.017,.096,.136));
    }
    // Roll off the brightest exterior highlights together to retain hue.
    if(skin&&W.x<.5&&finish!=5.&&layer<=0.&&picked<0.){
      float peak=max(col.r,max(col.g,col.b));
      if(peak>.75)col*=(.75+.22*(1.-exp(-max(peak-.75,0.)/.22)))/peak;
    }
    // Preserve light energy until the HDR picture pass.
    if(hdr>.5)col=pow(max(col,vec3(0.)),vec3(2.2));
    else col=col/(1.+max(col-.92,0.)*.72);
    gl_FragColor=vec4(col,alpha);
 }`});
 // Short-range depth comparisons darken creases at contacts. Transparent
 // inspection bypasses the depth pass. Distances use camera-space depth.
 // Opaque surfaces must write depth before a tinted window blends over
 // them. Only reorder triangle references on the private museum geometry.
 const prepared=new WeakMap();
 function glazing(geometry){
   if(!geometry?.index)return false;
   if(prepared.has(geometry))return prepared.get(geometry);
   // Only animated objects need a second coordinate buffer. Reuse the
   // existing GPU attribute for unposed geometry and the compact path.
   const a=geometry.attributes.position;
   geometry.setAttribute('finishPosition',a.usage===T.DynamicDrawUsage?new T.BufferAttribute(a.array.slice(),3):a);
   const ix=geometry.index.array,attr=geometry.attributes.props.array;
   let end=0;const panes=[];
   for(let i=0;i<ix.length;i+=3){
     const a=ix[i],b=ix[i+1],c=ix[i+2];
     if(attr[3*a]>.5)panes.push(a,b,c);
     else if(end!==i){ix[end++]=a;ix[end++]=b;ix[end++]=c}
     else end+=3
   }
   if(panes.length){ix.set(panes,end);geometry.index.needsUpdate=true}
   prepared.set(geometry,!!panes.length);return !!panes.length
 }
 // One depth target per viewer. Render the already-posed assembly without
 // decals floating outside the deck, transparent panes or annotation meshes.
 // This pass never changes the original scene material or the model buffers.
 const lightView=new T.OrthographicCamera(),casters=new T.Scene();
 const depthOnly=new T.ShaderMaterial({
   side:T.DoubleSide,colorWrite:false,
   uniforms:{deck:uniforms.deck,omit:{value:-1}},
   vertexShader:`
     attribute vec3 props;
     attribute float groupID;
     varying vec2 paintUV;
     varying vec3 surface;
     void main(){
       paintUV=uv;surface=vec3(props.x,props.z,groupID);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     uniform sampler2D deck;
     uniform float omit;
     varying vec2 paintUV;
     varying vec3 surface;
     void main(){
       if(surface.x>.5||abs(surface.z-omit)<.25)discard;
       if(surface.y>1.5&&texture2D(deck,paintUV).a<.36)discard;
       gl_FragColor=vec4(0.);
     }`
 });
 let shadow,caster,renderedVersion=-1;
 const nextPosition=new T.Vector3(),nextUp=new T.Vector3();
 function shade(model,camera,opts){
   const resolution=opts.ultra?1536:opts.fine?1024:640;
   if(!shadow||shadow.width!==resolution){
     shadow?.dispose();
     const depthTexture=new T.DepthTexture(resolution,resolution,T.UnsignedIntType);
     depthTexture.minFilter=depthTexture.magFilter=T.NearestFilter;
     shadow=new T.WebGLRenderTarget(resolution,resolution,{depthTexture,stencilBuffer:false});
     renderedVersion=-1
   }
   if(!caster){
     caster=new T.Mesh(model.geometry,depthOnly);caster.matrixAutoUpdate=false;
     caster.frustumCulled=false;casters.add(caster)
   }
   model.updateWorldMatrix(true,false);
   // Light direction and up axis rotate together, avoiding pole flips.
   const span=1.08*Math.hypot(...opts.extent);
   nextPosition.copy(uniforms.keyDirection.value).transformDirection(camera.matrixWorld).multiplyScalar(span*.75);
   nextUp.set(0,1,0).transformDirection(camera.matrixWorld);
   const omit=opts.style===5&&uniforms.timeOfDay.value===3&&opts.part!==5?5:-1;
   const version=model.geometry.attributes.position.version;
   // Reuse depth for exposure changes, zooming or panning a static pose.
   // Moving meshes update the position buffer or their world transform.
   uniforms.shadeDepth.value=shadow.depthTexture;uniforms.shadeSize.value=resolution;
   if(renderedVersion===version&&caster.geometry===model.geometry&&caster.matrix.equals(model.matrixWorld)&&
      omit===depthOnly.uniforms.omit.value&&lightView.position.equals(nextPosition)&&lightView.up.equals(nextUp))return;
   caster.geometry=model.geometry;
   caster.matrix.copy(model.matrixWorld);caster.matrixWorldNeedsUpdate=true;
   depthOnly.uniforms.omit.value=omit;
   lightView.right=lightView.top=span*.5;lightView.left=lightView.bottom=-span*.5;
   lightView.near=span*.25;lightView.far=span*1.25;lightView.updateProjectionMatrix();
   lightView.position.copy(nextPosition);lightView.up.copy(nextUp);
   lightView.lookAt(0,0,0);lightView.updateMatrixWorld();
   uniforms.shadeMatrix.value.multiplyMatrices(lightView.projectionMatrix,lightView.matrixWorldInverse);
   const previous=ctx.getRenderTarget();
   try{ctx.setRenderTarget(shadow);ctx.render(casters,lightView)}
   finally{ctx.setRenderTarget(previous)}
   renderedVersion=version
 }
 const screen=new T.Scene(),quad=new T.PlaneGeometry(2,2);
 let target,mirror;
 const post=new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,uniforms:{image:{value:null},depth:{value:null},rack:{value:new T.Vector3()},pixel:{value:new T.Vector2()},planes:{value:new T.Vector3()}},
 vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 v;
 uniform sampler2D image,depth;
 uniform vec2 pixel;uniform vec3 planes,rack;
 float Z(vec2 p){float z=texture2D(depth,p).x;return planes.z>.5?mix(planes.x,planes.y,z):(planes.x*planes.y)/(planes.y-z*(planes.y-planes.x));}
 void main(){
   vec4 color=texture2D(image,v);if(color.a<.01){gl_FragColor=color;return;}
   float center=Z(v),occ=0.,contact=0.;
   for(int j=0;j<12;j++){
     float a=float(j)*2.39996;
     vec2 d=vec2(cos(a),sin(a))*pixel*(1.5+.62*float(j));
     float delta=(center-Z(v+d))/planes.y;
     float blocked=smoothstep(.00035,.0025,delta)*(1.-smoothstep(.004,.014,delta));
     occ+=blocked;
     // A short directional contact shadow beneath lips and raised parts.
     contact+=blocked*max(.0,sin(a)*.83-cos(a)*.47);
   }
   // Sample only visible surfaces at similar depths. Avoid smearing the
   // background through an antenna or the edge of an opening canopy.
   if(rack.z>0.){
     float softness=smoothstep(.035,.42,abs(center-rack.x)/rack.y)*rack.z;
     if(softness>.03){
       vec3 sum=color.rgb;float total=1.;
       for(int i=0;i<12;i++){
         float a=2.39996*float(i);
         vec2 d=vec2(cos(a),sin(a))*pixel*(.4+.22*float(i))*softness;
         vec4 tap=texture2D(image,v+d);
         float weight=tap.a*(1.-smoothstep(.018,.09,abs(Z(v+d)-center)/rack.y));
         sum+=tap.rgb*weight;total+=weight;
       }
       color.rgb=mix(color.rgb,sum/total,softness);
     }
   }
   float occlusion=min(.5,occ*.037+contact*.031);
   gl_FragColor=vec4(color.rgb*(vec3(1.)-occlusion*vec3(1.,.94,.84)),color.a);
 }`});
 const pass=new T.Mesh(quad,post);
 // Its vertices are clip coordinates, independent of the inspection camera.
 pass.frustumCulled=false;screen.add(pass);
 function render(scene,camera,opts){
   const {kind,xray,occlude,part,spread,size,style,inspect}=opts;
   const maps=library.get(profiles[style]||'satin');
   uniforms.grainMap.value=maps.map;
   uniforms.sheenMap.value=maps.roughnessMap;
   uniforms.heightMap.value=maps.bumpMap;
   uniforms.baseRoughness.value=['a-03','a-18','a-19','a-23'].includes(opts.id)?.14:maps.roughness;
   if(kind==='hangar'){
     rooms??=softboxes(ctx);
     uniforms.roomMap.value=opts.daylight==='day'?rooms.day:rooms.night
   }
   uniforms.solo.value=opts.solo?1:0;
   uniforms.deck.value=scene.children[0]?.geometry.userData.deck||null;
   uniforms.peel.value=opts.peel||0;
   uniforms.detail.value=opts.ultra?2:opts.fine?1:occlude&&!opts.light?.25:0;
   const axis=uniforms.axis.value;
   camera.getWorldDirection(axis).negate();
   axis.multiplyScalar(1/(Math.abs(axis.x)+Math.abs(axis.y)+Math.abs(axis.z)));
   uniforms.split.value=spread;uniforms.span.value=size;uniforms.mode.value=xray?1:0;uniforms.timeOfDay.value=['hangar','day','night','orbit','runway','sea','underwater','sky','ground'].indexOf(kind);
   uniforms.progress.value=opts.guide?.time??-1;
   uniforms.table.value=opts.table?1:0;
   uniforms.raking.value=opts.table?Math.min(1,Math.max(0,opts.raking??.75)):0;
   uniforms.nav.value=opts.id==='a-10'||opts.id==='l-04'?1:0;
   if(kind==='orbit'&&opts.id==='x-04'&&uniforms.progress.value>.685)uniforms.timeOfDay.value=4;
   uniforms.envelope.value.set(...opts.extent.map(n=>n/size));
   // Opening films already direct the eye with movement and lighting.
   // Keep their base surface free of the instructional amber locator.
   uniforms.layer.value=opts.guide?.intro&&opts.guide.layer==='surface'?-1:['surface','flow','heat','energy'].indexOf(opts.guide?.layer);
   uniforms.section.value=Math.min(1,Math.max(0,opts.guide?.cut||0));
   const cut=opts.sliceAxis===1||opts.sliceAxis===2?opts.sliceAxis:0;
   uniforms.cutVector.value.set(0,0,0).setComponent(cut,opts.sliceReverse?-1:1);
   uniforms.daylight.value=Math.max(0,['studio','day','sunset','night'].indexOf(opts.daylight));
   uniforms.keyDirection.value=keyDirections[uniforms.daylight.value];
   uniforms.exposure.value=Number.isFinite(opts.exposure)?Math.min(1.5,Math.max(.5,opts.exposure)):1;
   uniforms.floatLine.value=kind==='sea'&&style===7&&!inspect&&!xray&&!spread&&part<0&&!uniforms.section.value&&(camera.position.y>=0||camera.isPerspectiveCamera)?-.34:-1;
   if(opts.guide?.zone){
     const z=opts.guide.zone,s=opts.extent;
     uniforms.motion.value=({wing:1,tip:1,fins:2,mast:2,top:2,glass:2,rotor:3,stern:3,jet:4,return:4,air:4,hull:4,lift:4})[opts.guide.kind]||0;
     uniforms.cue.value.set(...z.slice(0,3).map((n,i)=>n*s[i]/size));
     uniforms.reach.value.set(...z.slice(3,6).map((n,i)=>n*s[i]/size));
   }
   uniforms.movingPick.value=opts.movingPick||0;
   uniforms.picked.value=opts.movingPick?16+opts.movingPick:part;uniforms.finish.value=style;uniforms.focus.value=inspect?1:0;
   const transparent=xray||uniforms.peel.value>0;
   const blend=glazing(scene.children[0]?.geometry)||transparent;
   uniforms.shadeSize.value=0;
   if((opts.fine||occlude)&&!opts.light&&!transparent&&!spread&&!opts.solo&&!uniforms.section.value)
     shade(scene.children[0],camera,opts);
   uniforms.ghost.value=0;
   if(material.transparent!==blend){
     material.transparent=blend;material.forceSinglePass=true;material.needsUpdate=true
   }
   const w=ctx.domElement.width,h=ctx.domElement.height;
   const hdr=!!postFX&&camera.isPerspectiveCamera&&!opts.reflection&&kind==='hangar';
   uniforms.hdr.value=+hdr;
   if(hdr){
     postFX.size(w,h);
     postFX.aoR=size*.038;
     postFX.fin.uniforms.st.value=.35;
     postFX.fin.uniforms.vg.value=opts.daylight==='day'?.12:.55;
     postFX.render(scene,camera,1,false,()=>{
       ctx.render(scene,camera);
       if(transparent){
         const clear=ctx.autoClear;
         try{ctx.autoClear=false;uniforms.ghost.value=1;material.uniformsNeedUpdate=true;ctx.render(scene,camera)}
         finally{ctx.autoClear=clear;uniforms.ghost.value=0}
       }
     });
     return
   }
   if(transparent){
     // Lay down moving internals first, then a ghost shell against the same
     // depth buffer. This keeps the hull from occluding the mechanism below.
     ctx.render(scene,camera);
     const clear=ctx.autoClear;
     try{ctx.autoClear=false;uniforms.ghost.value=1;material.uniformsNeedUpdate=true;ctx.render(scene,camera)}
     finally{ctx.autoClear=clear;uniforms.ghost.value=0}
     return
   }
   if(opts.reflection){
     const {width,height}=opts.reflection;
     mirror??=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(width,height)});
     mirror.setSize(width,height);
     ctx.setRenderTarget(mirror);
     ctx.render(scene,camera);
     ctx.setRenderTarget(null);
     post.uniforms.image.value=mirror.texture;
     post.uniforms.depth.value=mirror.depthTexture;
     post.uniforms.pixel.value.set(0,0);
     post.uniforms.rack.value.set(0,1,0);
     post.uniforms.planes.value.set(camera.near,camera.far,0);
     ctx.render(screen,camera);
     return
   }
   if(w*h>(opts.ultra?6100000:4200000)){ctx.render(scene,camera);return}
   if(!target||target.width!==w||target.height!==h){
     target?.dispose();target=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(w,h),samples:opts.light?2:4});
     post.uniforms.pixel.value.set(1/w,1/h);
     post.uniforms.image.value=target.texture;post.uniforms.depth.value=target.depthTexture;
   }
   post.uniforms.image.value=target.texture;post.uniforms.depth.value=target.depthTexture;
   post.uniforms.pixel.value.set(1/w,1/h);
   const rack=post.uniforms.rack.value;
   rack.set(0,1,0);
   if(opts.guide?.focusDepth>0&&!opts.light&&!opts.guide.cut&&!opts.solo&&!spread&&!inspect){
     const anchor=opts.guide.anchors?.at(-1)||[0,0,0];
     const z=-nextPosition.set(...anchor.map((n,i)=>n*opts.extent[i]))
       .applyMatrix4(scene.children[0].matrixWorld).applyMatrix4(camera.matrixWorldInverse).z;
     if(Number.isFinite(z))rack.set(z,Math.max(.001,size),Math.min(1,opts.guide.focusDepth));
   }
   post.uniforms.planes.value.set(camera.near,camera.far,camera.isOrthographicCamera?1:0);
   ctx.setRenderTarget(target);ctx.render(scene,camera);ctx.setRenderTarget(null);ctx.render(screen,camera);
 }
 return {material,render,dispose:()=>{mirror?.dispose();postFX?.dispose();rooms?.dispose();library.dispose();target?.dispose();shadow?.dispose();depthOnly.dispose();quad.dispose();post.dispose();material.dispose()}};
}
