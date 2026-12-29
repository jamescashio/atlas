// Atlas environments. Camera and contact cues share one model-space origin.
// Generated textures stay local and are reused as the visitor rotates.
import {project} from './project.js?v=4';
const TAU=2*Math.PI, sat=n=>Math.max(0,Math.min(1,n));
const smooth=n=>sat(n)**2*(3-2*sat(n));
function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216}
function surface(w,h=w){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')
}
function glow(g,x,y,r,c){
 const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,c);grad.addColorStop(1,c.slice(0,7)+'00');
 g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r)
}
function gradient(g,lo,hi,...colors){
 const gr=g.createLinearGradient(0,lo,0,Math.max(lo+1,hi));
 colors.forEach((c,i)=>gr.addColorStop(i/(colors.length-1),c));g.fillStyle=gr
}
function path(g,p,color,width=0){
 g.beginPath();for(const [x,y] of p)g.lineTo(x,y);
 if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke()}
 else{g.fillStyle=color;g.fill()}
}
function line(g,x,y,u,v,c,l=1){path(g,[[x,y],[u,v]],c,l)}
const cache=new Map();
function texture(key){
 if(cache.has(key))return cache.get(key);
 const rnd=random(134298),W=1024,H=512,c=surface(W,H);
 // Multiscale noise from small interpolated tiles. Compute once per material.
 if(key==='clouds'||key==='grain'||key==='sea'||key==='cumulus'){
   for(let k=0;k<7;k++){
     const w=8<<k,h=(key==='sea'?12:4)<<k;
     const s=surface(w,h),im=s.createImageData(w,h),d=im.data;
     for(let i=0;i<d.length;i+=4){d[i]=d[i+1]=d[i+2]=rnd()*255;d[i+3]=255}
     s.putImageData(im,0,0);
     c.globalAlpha=key==='grain'?.72:1/(k+1);
     c.drawImage(s.canvas,0,0,W,H)
   }
   const data=c.getImageData(0,0,W,H),d=data.data;
   for(let i=0;i<d.length;i+=4){
     const n=d[i]/255;
     if(key==='clouds'||key==='cumulus'){
       const x=(i/4%W)/W,y=Math.floor(i/4/W)/H;
       const feather=smooth(y*7)*smooth((1-y)*6)*smooth(x*12)*smooth((1-x)*12);
       if(key==='cumulus'){
         // A low cloud bank has lit crowns and a blue, diffused underside.
         const height=.52-.22*Math.sin(7*x)-.089*Math.cos(17*x);
         const body=smooth((y-height+1.34*(n-.48))*4);
         const l=smooth(.79-1.04*(y-height)+2.3*(n-.5));
         d[i]=138+117*l;d[i+1]=166+89*l;d[i+2]=193+62*l;d[i+3]=255*body*feather
       }else{
         const v=225+26*smooth((n-.52)*7);d[i]=v-11;d[i+1]=v-4;d[i+2]=v;d[i+3]=215*smooth((n-.435)*6.6)*feather
       }
     }else if(key==='sea'){
       const m=40*smooth((n-.38)*5)+112*smooth((n-.58)*8);
       d[i]=12+m;d[i+1]=37+m*1.16;d[i+2]=55+m*1.26;d[i+3]=255
     }
   }
   c.putImageData(data,0,0);
 }else if(key==='stars'){
   for(let i=0;i<880;i++){
     c.fillStyle='rgba(223,234,252,'+(.14+.82*rnd())+')';
     const s=.36+1.2*rnd()**5;c.fillRect(W*rnd(),H*rnd(),s,s)
   }
 }else if(key==='hangar'){
   gradient(c,0,H,'#05101b','#142738','#243a4b','#5a7485');c.fillRect(0,0,W,H);
   for(let i=0;i<12;i++){
     const x=i*W/12;
     path(c,[[x,0],[x+28,0],[x+18,240],[x,245]],'#0a1928');
     for(let k=0;k<3;k++)for(let j=0;j<6;j++){
       c.fillStyle='rgba(169,213,233,'+(.19+.21*rnd())+')';
       c.fillRect(x+8+j*11.7,271+k*17,10,15)
     }
     line(c,x+4,0,x+4,H,'#091622',5);line(c,x+7,253,x+7,H,'#9fbfd34d',2);
     line(c,x,247,x+85,490,'#162e3d',3);line(c,x+85,247,x,490,'#162e3d',3);
     if(!(i%2)){
       line(c,x+15,236,x+77,236,'#e2f8ff',5);glow(c,x+46,236,85,'#b8e4ff66')
     }
   }
   for(let j=0;j<8;j++)line(c,0,30*j,W,30*j,'#051320',5);
   for(const j of [252,264,325,460,499])line(c,0,j,W,j,'#11263a',5);
   gradient(c,352,H,'#11263900','#0918289c');c.fillRect(0,352,W,H-352);
   for(let i=0;i<16;i++){c.fillStyle='#e0c087';c.fillRect(10+64*i,496,8,3)}
 }
 cache.set(key,c.canvas);return c.canvas
}
function image(g,key,x,y,w,h,alpha=1){
 g.save();g.globalAlpha*=alpha;g.drawImage(texture(key),x,y,w,h);g.restore()
}
function edge(g,w,h){
 const v=g.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,Math.hypot(w,h)*.55);
 v.addColorStop(0,'#0b1c3300');v.addColorStop(.53,'#03172a00');v.addColorStop(1,'#01091772');
 g.fillStyle=v;g.fillRect(0,0,w,h)
}
function airy(g,o,kind,t,hz){
 const {w,h,az,pitch}=o,night=kind==='night',runway=kind==='runway',high=kind==='sky';
 if(hz<0)return;
 const top=night?'#010619':high?'#123a68':'#203e62',mid=night?'#28355b':runway?'#7395ae':'#6e9fb9';
 gradient(g,Math.min(0,hz-h*1.1),hz,top,mid,night?'#bd8274':runway?'#f5d1a4':'#dfedef');g.fillRect(0,0,w,hz+1);
 if(night)image(g,'stars',-w*.1,0,w*1.2,h*.85,.7);
 const y=hz-h*(runway?.124:.23),sx=w*(.36+Math.sin(az-1.1)*.36);
 if(!night){
   glow(g,sx,y,h*.42,runway?'#ffd4a97c':'#fce6c76a');glow(g,sx,y,h*.09,'#ffefcb74');glow(g,sx,y,h*.016,'#fffff5ea');
 }
 const off=w*(.12*Math.sin(az)+.07*Math.sin(t*.14));
 image(g,'clouds',off-w*.25,hz-h*.64,w*1.5,h*.35,night?.08:.24);
 image(g,'clouds',-w*.3+off*.63,hz-h*.34,w*1.6,h*.22,night?.12:.35);
 if(!high){
   // Shoreline and hills stay behind the subject, even in the low eye view.
   const rnd=random(427),d=kind==='sea'?.24:1;
   for(let j=0;j<2;j++){
     const ridge=[[0,hz+2]];
     for(let i=0;i<=170;i++){
       const p=i/170,a=az*2+p*13;
       const altitude=(.027-j*.014+.012*Math.sin(a)+.007*Math.sin(a*3.6+j)+.007*rnd())*h*d;
       ridge.push([p*w,hz-Math.max(0,altitude)])
     }
     ridge.push([w,hz+2]);path(g,ridge,j?'#263e50a6':'#40627a5e')
   }
 }else{
   gradient(g,hz,hz+h*.85,'#dfedef','#89afc8','#668eaa');g.fillRect(0,hz,w,h);
   image(g,'clouds',-w*.27-off,hz-h*.11,w*1.58,h,.59);
   if(!o.light){
     const drift=Math.sin(az)*.12-Math.sin(t*.14-.88)*.17;
     image(g,'cumulus',(-.44+drift)*w,hz-.35*h,1.77*w,.73*h,.59);
     image(g,'cumulus',(-.51-drift)*w,hz-.15*h,1.91*w,1.38*h,.85);
     glow(g,sx,hz-h*.07,h*.39,'#fff6df6e')
   }
 }
}
function airfield(g,o,hz){
 const {w,h,az}=o;
 if(hz<1)return;
 // Distant terminal silhouettes and floodlights scroll with the horizon.
 const rnd=random(5401),s=h/620;
 g.save();g.translate(-w*(.75+.64*Math.sin(az)),hz);g.scale(s,s);
 const width=w/s*2.5;
 for(let i=0;i<43;i++){
   const x=rnd()*width,b=16+rnd()*76,y=3+11*rnd();
   path(g,[[x,2],[x,-y],[x+.18*b,-y-2],[x+.84*b,-y-2],[x+b,-y],[x+b,2]],'#475c6b93');
   line(g,x,-y,x+b,-y,'#b8b0a39b',1);
   for(let j=1;j<b-4;j+=5){
     g.fillStyle=rnd()>.66?'#fed09da8':'#0b344759';
     g.fillRect(x+j,-y+2,3,2)
   }
 }
 const a=width*.54;
 path(g,[[a,0],[a+1,-28],[a+8,-28],[a+9,0]],'#4c5b68');
 path(g,[[a-2,-27],[a-5,-35],[a+14,-35],[a+11,-27]],'#354855');
 line(g,a+4,-35,a+4,-43,'#4d5965');
 line(g,a-5,-35,a+14,-35,'#cab6a6');
 glow(g,a+4,-43,4,'#ff8c419e');
 line(g,0,1,width,1,'#59616b',3);
 g.restore()
}
function orbit(g,o,t){
 const {w,h,az,pitch}=o;
 gradient(g,0,h,'#010611','#05132c','#123258');g.fillRect(0,0,w,h);
 image(g,'stars',-w*(.2+.16*Math.sin(az)),0,w*1.4,h);
 const R=Math.max(w,h)*2.25,cx=w*(.5+.28*Math.sin(az+t*.014)),cy=R+h*(.47-.21*pitch+.07*Math.cos(.06*t));
 const air=g.createRadialGradient(cx,cy,R*.94,cx,cy,R*1.048);
 for(const [n,c] of [[0,'#1c507f'],[.3,'#307fbd'],[.46,'#5caff2'],[.51,'#c1f3ff'],[.54,'#6ccfff'],[.58,'#3482d4a2'],[.74,'#2254a449'],[1,'#14285c00']])air.addColorStop(n,c);
 g.fillStyle=air;g.fillRect(0,0,w,h);
 g.save();g.beginPath();g.arc(cx,cy,R*.995,0,TAU);g.clip();
 gradient(g,cy-R,h,'#79c2eb','#2f628f','#0e2e59','#071b38');g.fillRect(0,cy-R,w,h);
 const u=w*(.12*Math.sin(az)+.13*Math.cos(.08*t));
 image(g,'clouds',u-w*.32,cy-R,w*1.75,h*.72,.57);
 image(g,'clouds',u-w*.2,cy-R,w*1.65,h*.26,.48);
 const shade=g.createLinearGradient(0,h,w*.83,h*.2);shade.addColorStop(0,'#020519df');shade.addColorStop(.62,'#061a344b');shade.addColorStop(1,'#07163400');
 g.fillStyle=shade;g.fillRect(0,0,w,h);g.restore();
 glow(g,w*.78,cy-R+12,h*.38,'#6ec6ff55')
}
function underwater(g,o,t){
 const {w,h,az,pitch}=o;
 gradient(g,-.2*h*pitch,h,'#227490','#0f4056','#072238','#011121');g.fillRect(0,0,w,h);
 glow(g,.28*w,0,h*.83,'#40def14d');
 const rnd=random(82);
 for(let j=0;j<32;j++){
   const tx=w*(.1+.8*rnd()+.038*Math.cos(az+t*.25+j)),size=1+w*.021*rnd();
   const drift=.19*h+.08*h*Math.cos(az+j);
   path(g,[[tx,0],[tx+size,0],[tx+drift+size*2,h],[tx+drift,h]],'#86ffff08')
 }
 if(pitch<.3)image(g,'sea',-w*.2,-h*(.09+.36*pitch),w*1.4,h*.23,.22);
 for(let i=0;i<(o.light?65:170);i++){
   const r=rnd(),x=(rnd()-.028*t*(r+.12)+Math.sin(az)*.24+9)%1;
   const y=(rnd()+.1*pitch+.009*Math.sin(i+t*.55)+2)%1;
   g.fillStyle='rgba(180,243,247,'+(.08+r*.45)+')';g.fillRect(x*w,y*h,.65+r*1.32,.65+r*1.18)
 }
}

// Limit perspective convergence to the background. Inside the immediate
// footprint, every contact shares the orthographic model's pixels per metre.
function groundPlane(g,o,kind,t,hz,floor){
 const {w,h,x,f,pitch,az,size,groundOffset}=o;
 const runway=kind==='runway',terrain=kind==='ground',hangar=kind==='hangar',night=kind==='night';
 const unit=f*size,cs=Math.cos(az),sn=Math.sin(az),alt=Math.max(.018,Math.sin(pitch));
 const step=Math.max(1,floor-hz),fog=Math.min(h,Math.max(h*.13,hz+h*.1));
 g.save();g.beginPath();g.rect(0,hz,w,h-hz+1);g.clip();
 const colors=terrain?['#9c9d89','#847b68','#534a42']:runway?['#8e8f88','#525967','#252d3b']:night?['#1e3550','#101c32','#060d1c']:['#425e70','#2c4152','#0f1c2a'];
 gradient(g,Math.max(-h*.1,hz),h,...colors);g.fillRect(0,0,w,h);
 const proj=(i,j)=>{
   const nx=unit*(cs*i-sn*j),nz=unit*(sn*i+cs*j),v=alt*nz;
   const k=1/Math.max(.06,1-v/step);
   return [x+nx*k,hz+k*step]
 };
 // Clip long stripes before perspective division. A point behind the near
 // plane otherwise sends a diagonal stripe back across the tarmac.
 const depth=(i,j)=>step*.94-alt*unit*(sn*i+cs*j);
 function clipped(points,color,px){
   const out=[];
   let a=points.at(-1),da=depth(...a);
   for(const b of points){
     const db=depth(...b);
     if((da>0)!==(db>0)){
       const k=da/(da-db);
       out.push(proj(a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1])))
     }
     if(db>0)out.push(proj(...b));
     a=b;da=db
   }
   if(out.length>1)path(g,out,color,px)
 }
 const stroke=(a,b,c,d,color,px)=>clipped([[a,b],[c,d]],color,px);
 const strip=(a,b,c,d,color)=>clipped([[a,b],[c,b],[c,d],[a,d]],color);
 if(!terrain){
   if(runway){
     strip(-42,-.92,42,.92,'#18283970');
     for(const side of [-1,1]){
       strip(-42,side*.84,42,side*.854,'#dde0cc9a');strip(-42,side*.876,42,side*.88,'#eeeece60');
       for(let i=-25;i<=25;i++){
         const [a,b]=proj(i*.25,.9*side);if(b>h||a<0||a>w)continue;
         const px=Math.max(.8,Math.min(3,(b-hz)/step*2));
         glow(g,a,b,6*px,'#ffbf6689');g.fillStyle='#ffe7be';g.fillRect(a-px,b-px,2*px,px*1.6);
         if(!o.light){
           gradient(g,b,b+px*9,'#ffce7756','#ffbb7300');
           g.fillRect(a-.72*px,b,px*1.44,px*9)
         }
       }
     }
     for(let i=-15;i<16;i++)strip(i*.43-.087,-.012,i*.43+.087,.012,'#f5f3db88');
     for(let i=-4;i<5;i++)if(i)strip(-.7, .14*i-.038,-.58,.14*i+.038,'#eceacf8a');
     for(let i=-8;i<9;i++)stroke(-7,i*.088,7,i*.088,'#060d1620',1);
   }
   if(hangar){
     for(const j of [-1,1]){
       strip(-4,j*.737,4,j*.742,'#efbc6490');strip(-4,j*.756,4,j*.759,'#efbc6466')
     }
     const q=Math.max(.1,h*.00028);
     for(let j=-12;j<13;j++){
       stroke(j*q,-6,j*q,6,'#09152271',1.5);stroke(-6,j*q,6,j*q,'#09152271',1.5);
       stroke(j*q+.001,-6,j*q+.001,6,'#a2def72e',1);stroke(-6,j*q+.001,6,j*q+.001,'#a2def72e',1)
     }
   }
 }else{
   const rnd=random(1068);
   for(let i=0;i<450;i++){
     const a=rnd()*2.8-1.4,b=rnd()*3-1.5,u=proj(a,b);
     if(u[0]<0||u[0]>w||u[1]>h)continue;
     const l=Math.min(5,1.5*(u[1]-hz)/step);g.fillStyle=rnd()>.4?'#e7be893d':'#160e054a';g.fillRect(...u,3*l,l)
   }
   for(const s of [-1,1]){
     const j=.415*s*o.extent[2]/size;
     strip(-3,j-.024,.3,j+.024,'#251c1650');
     for(let i=-85;i<=-10;i++)stroke(i*.023,j-.024,i*.023,j+.024,'#eac99855',1)
   }
 }
 // Light pools, texture grain and horizon haze.
 image(g,'grain',0,0,w,h,terrain?.21:runway?.083:.043);
 if(hangar){
   for(const j of [-1,1]){
     g.save();g.translate(w*.5+w*.3*j,floor);g.scale(1,.42);glow(g,0,0,.34*w,'#a3daff30');g.restore()
   }
 }
 if(hz>-h*.27){
   const tone=hangar?'#15293c':terrain?'#a9b6a5':night?'#172638':runway?'#c7bab0':'#a7c9d3';
   gradient(g,hz,hz+Math.min(step*.8,fog),tone+'cc',tone+'00');g.fillRect(0,hz,w,h-hz)
 }
 if(groundOffset>0&&o.id==='a-10'){
   const lift=sat(groundOffset/size*7),rnd=random(9);
   for(let i=0;i<78;i++){
     const radius=.2+.63*((rnd()+t*.55)%1),angle=TAU*rnd();
     const pt=proj(-.12+radius*Math.cos(angle),radius*Math.sin(angle));
     glow(g,...pt,Math.min(.054*unit,110),'#f0d5b6'+Math.floor(23*lift*(1-radius)).toString(16).padStart(2,'0'))
   }
   if(!o.light&&o.pitch>0){
     for(const center of [.077,-.406])for(let i=0;i<56;i++){
       const k=(rnd()+t*.77)%1,angle=rnd()*TAU,dist=.024+k**.72*.255;
       const streak=d=>proj(center+Math.cos(angle)*d,Math.sin(angle)*d);
       path(g,[streak(dist),streak(dist+.008+.027*rnd())],'rgba(229,214,195,'+(.22*lift*Math.sin(Math.PI*k))+')',1.4)
     }
   }
 }
 g.restore()
}
function water(g,o,t,hz){
 const {w,h,az}=o,band=Math.max(0,hz);
 g.save();g.beginPath();g.rect(0,band,w,h-band+1);g.clip();
 gradient(g,band,h,'#6e9cb1','#20546e','#0c344f','#082536');g.fillRect(0,band,w,h-band+1);
 const a=Math.sin(.28*t+az)*.04;
 image(g,'sea',-w*.2+w*a,band,w*1.4,h-band,.46);
 image(g,'sea',-w*.3-w*a,band,w*1.5,(h-band)*.55,.19);
 // Multiple glancing angles produce irregular wave crests towards the viewer.
 const rnd=random(782),sun=w*(.36+.36*Math.sin(az-1.1));
 for(let i=0;i<(o.light?350:960);i++){
   const u=rnd(),p=rnd(),v=hz>0?u*u:u,x=w*(p+Math.cos(i+t*.74)*.007),y=band+v*(h-band);
   const lit=Math.max(0,1-Math.abs(x-sun)/(.16*w));
   const b=(.36+.34*Math.cos(i+t*1.65))*(.08+lit*.37);
   g.fillStyle='rgba(183,224,243,'+b+')';g.fillRect(x,y,2+v*24*rnd(),.5+1.2*v)
 }
 if(hz>0){
   gradient(g,hz,hz+h*.075,'#aec9d0bc','#aec9d000');g.fillRect(0,hz,w,h*.075)
 }
 if(!o.light){
   // A moving path of light broadens towards the camera as wave facets
   // align with the sun. Seeded roughness keeps frame seeking repeatable.
   const warm=o.guide?.time??.5;
   for(let i=0;i<(o.ultra?620:285);i++){
     const k=rnd(),dx=(rnd()+rnd()-1)*(.12+.14*k),a=rnd();
     const x=sun+w*(dx+.013*Math.cos(1.8*t+15*k+a)),y=band+(h-band)*k;
     const v=Math.max(0,Math.sin(i+2.4*t))**4;
     g.fillStyle='rgba(252,'+Math.floor(241-43*warm)+',187,'+v*(1-k*.81)*.62+')';
     g.fillRect(x,y,w*(.002+.022*a*k),Math.max(.75,h*.0019))
   }
 }
 g.restore()
}
function wake(g,o,floor,t){
 const {x,f,pitch,az,extent:[l,,d]}=o;
 g.save();g.translate(x,floor);g.scale(f,f*Math.max(.055,Math.sin(pitch)));g.rotate(az);g.scale(l,l);
 const b=d/l,k=o.id==='s-05'||o.id==='c-06'||o.id==='p-18'||o.id==='c-02'?.24:.45;
 const rnd=random(517);
 for(const side of [-1,1]){
   g.save();g.scale(1,side);
   path(g,[[.49,0],[.33,b*k],[-.55,b*k+.014],[-1.4,b*k+.19],[-1.18,b*k+.04],[-.4,0]],'#84d5ea35');
   path(g,[[.48,0],[.21,b*k+.024],[-.85,b*k+.256],[-.53,b*k+.135],[.2,b*k+.011]],'#b4edf037');
   for(let i=0;i<(o.light?68:158);i++){
     const z=(rnd()+t*(.07+.012*rnd()))%1,x=.49-z*1.63;
     const y=b*k*smooth(z*7)+Math.max(0,z-.46)*(.04+.26*rnd())+rnd()*.011;
     const alpha=(1-z)*(.14+rnd()*.68),r=.003+.012*rnd();
     line(g,x,y,x-r,y+.002,'rgba(230,252,255,'+alpha+')',.001+.005*rnd())
   }
   g.restore()
 }
 g.restore()
}
function spray(g,o,floor,t){
 const {az,f,pitch,x,extent:[l,,d]}=o;
 if(pitch<=0||o.eye||o.light)return;
 const bearing=Math.cos(az),cross=Math.sin(az),tilt=Math.sin(pitch);
 const rnd=random(957),s=f*l,beam=d/l*(['s-05','c-02','c-06','p-18'].includes(o.id)?.27:.44);
 const at=(u,v,lift)=>[x+s*(u*bearing-v*cross),floor+s*(tilt*(u*cross+v*bearing)-lift*Math.cos(pitch))];
 for(let i=0;i<(o.ultra?228:122);i++){
   const drift=.09*rnd(),q=(rnd()+t*(.4+drift))%1,k=.009+.028*rnd();
   const a=.474-drift-q*.17;
   const b=beam*smooth((.48-a)*7)+.05*q;
   const lift=k*4*q*(1-q)*.63,fade=.64*Math.sin(Math.PI*q);
   const p=at(a,b*Math.sign(bearing),lift);
   const end=at(a+.005,(b-.0025)*Math.sign(bearing),lift+.002*(2*q-1));
   line(g,...p,...end,'rgba(209,244,255,'+fade+')',Math.max(.65,s*.0015))
 }
}
function plankton(g,o,t){
 const {w,h,az,pitch}=o,rnd=random(1264);
 for(let i=0;i<(o.ultra?93:39);i++){
   const k=rnd(),x=(rnd()-(.033+.037*k)*t+.39*Math.sin(az)+90)%1;
   const y=(rnd()+.2*pitch+.022*Math.sin(i+t*.5)-.013*k*t+40)%1;
   const r=(k*k*3+.75)*Math.max(.75,h/620);
   g.globalAlpha=(.055+.25*Math.cos(i+1.36*t)**2)*(1-.48*k);
   glow(g,x*w,y*h,r,'#adebffdd')
 }
}
function mirror(g,o,floor,store,isSea){
 const {x,y,f,pitch,az,size,model}=o;
 if(o.light||!model||pitch>.61||pitch<0||o.eye||o.groundOffset>size*.03)return;
 const key=[Math.round(az*18),Math.round(pitch*18)].join('/');
 if(store.key!==key){
   const base=surface(256),soft=surface(256);
   project(base.canvas,model,128,128,256,256,196/Math.max(...model.extent),az,-pitch);
   soft.filter='blur(2.5px)';soft.drawImage(base.canvas,0,0);store.key=key;store.mirror=soft.canvas
 }
 const d=size*f*256/196;
 g.save();g.globalAlpha=(isSea?.26:.125)*(1-smooth(pitch/.62));g.translate(x,2*floor-y);g.scale(1,-1);
 if(isSea){
   const t=o.guide?o.guide.time*16:o.still?0:performance.now()*.001;
   for(let i=0;i<256;i+=4){
     const shift=Math.sin(.72*i+t*2.3)*.008*d;
     g.drawImage(store.mirror,0,i,256,4,-d/2+shift,(i-128)*d/256,d,d/64+.6)
   }
 }else g.drawImage(store.mirror,-d/2,-d/2,d,d);
 g.restore()
}
function contact(g,o,floor,store,sea){
 const {x,f,pitch,az,size,shadow,groundOffset=0}=o;
 if(!shadow||pitch<0||o.spread>.02||o.inspect||o.xray)return;
 if(!store.shadow||store.silhouette!==shadow){
   store.silhouette=shadow;
   const soft=surface(420);soft.filter='blur(6px)';soft.drawImage(shadow,0,0,420,420);store.shadow=soft.canvas
 }
 const d=size*f*1.032;
 g.save();g.translate(x,floor);g.scale(1,Math.max(.046,Math.sin(pitch)));g.rotate(az);
 g.globalAlpha=(sea?.64:.53)/(1+groundOffset/size*6);
 g.drawImage(store.shadow,-d*.5,-d*.5,d,d);
 g.globalAlpha*=.34;g.translate(d*.036,d*.029);
 g.drawImage(store.shadow,-d*.5,-d*.5,d,d);g.restore()
}

function atmosphericPass(g,o,t){
 const {x,y,az,pitch,size,f}=o,r=size*f;
 const strength=smooth((t-.21)/.20)*(1-smooth((t-.53)/.15));
 if(!strength||o.inspect||o.spread||o.xray)return;
 const cs=Math.cos(az),sn=Math.sin(az)*Math.sin(pitch),rr=r*Math.hypot(cs,sn);
 g.save();g.translate(x,y);g.rotate(Math.atan2(sn,cs));
 g.globalAlpha=.67*strength;g.scale(1,.5);
 glow(g,.12*rr,0,.56*r,'#ff8354df');
 g.scale(1,2);g.globalAlpha=strength*.66;
 const rnd=random(249);
 for(let i=0;i<26;i++){
   const d=(rnd()+t*6)%1,j=(rnd()-.5)*.29*r;
   const X=rr*(.37-d*1.25),Y=j*(.42+d);
   const color=i%2?'#ffbb8422':'#e1f8ff29';
   line(g,X,Y,X-rr*(.04+.25*rnd()),Y+j*.24,color,Math.max(.7,r*.0027*rnd()))
 }
 g.restore()
}
export function sky(kind){
 const store={};
 function draw(g,o){
   const {w,h,f,pitch,groundOffset=0,guide,id,az}=o;
   const t=guide?guide.time*16:o.still?0:performance.now()*.001;
   const arrival=kind==='orbit'&&id==='x-04'&&guide?smooth((guide.time-.62)/.13):0;
   const actual=arrival>=.5?'runway':kind;
   const sea=actual==='sea',hangar=actual==='hangar';
   // The hull sits partly below the waterline. At grazing camera angles the
   // projection's footprint still follows the ship, in either renderer.
   const hull=sea&&o.finish===7;
   const base=(hull?.34:.5)*o.extent[1]+groundOffset;
   const floor=o.y+Math.cos(pitch)*f*base;
   const hScale=o.eye?h/(2*Math.tan(.2967)):Math.max(.91*h,.76*o.size*f);
   const tilt=o.eye?pitch:Math.max(-.08,pitch);
   let hz=o.eye?h*.5-hScale*Math.tan(tilt):o.y-h*.054-hScale*Math.tan(tilt);
   if(hangar)hz=Math.min(floor-h*.12,o.y-h*.13-h*.45*Math.tan(tilt));
   g.save();
   if(actual==='orbit'){
     orbit(g,o,t);
     if(id==='x-04'&&guide)atmosphericPass(g,o,guide.time)
   }
   else if(actual==='underwater')underwater(g,o,t);
   else if(actual==='sky'){
     const skyLine=Math.min(.83*h,Math.max(h*.27,.73*h-h*.57*Math.sin(pitch)));
     airy(g,o,actual,t,skyLine);
     image(g,'clouds',-w*.29+w*.14*Math.sin(t*.14),skyLine,w*1.6,h*.74,.64)
   }else{
     if(hangar){
       if(hz>0){
         const H=Math.max(h*.76,hz);
         image(g,'hangar',-w*.35+w*.24*Math.sin(az),hz-H,w*1.7,H)
       }
     }else airy(g,o,actual,t,hz);
     if(sea)water(g,o,t,hz);else groundPlane(g,o,actual,t,hz,floor);
     if(actual==='runway'&&!o.light)airfield(g,o,hz);
     if(!o.inspect&&!o.xray&&!o.spread&&(sea||hangar||actual==='night'||actual==='runway')){
       mirror(g,o,floor,store,sea)
     }
     contact(g,o,floor,store,sea);
     if(hull&&!o.inspect&&!o.xray&&!o.spread&&pitch>0&&!o.eye)wake(g,o,floor,t)
   }
   if(arrival>0&&arrival<1){
     const mix=Math.sin(Math.PI*arrival);
     g.save();g.globalAlpha=mix;
     gradient(g,0,h,'#8fb0d1','#d7edfc','#7892ad');g.fillRect(0,0,w,h);
     image(g,'clouds',-w*arrival,0,w*2,h);g.restore()
   }
   if(sea&&guide){
     const k=smooth((guide.time-.43)/.57);
     gradient(g,0,h*.81,'rgba(243,164,100,'+k*.28+')','rgba(79,85,131,'+k*.14+')','rgba(26,46,75,'+k*.17+')');
     g.fillRect(0,0,w,h)
   }
   edge(g,w,h);g.restore()
 }
 function after(g,o){
   if(o.inspect||o.xray||o.spread||o.guide?.cut||o.peel)return;
   const {w,h}=o,t=o.guide?o.guide.time*16:o.still?0:performance.now()*.001;
   if(kind==='underwater'){
     g.save();gradient(g,0,h,'#89eef91b','#0727430e','#081f3626');g.fillRect(0,0,w,h);
     if(!o.light)plankton(g,o,t);g.restore()
   }else if(kind==='sea'&&o.finish===7){
     const floor=o.y+Math.cos(o.pitch)*o.f*(.34*o.extent[1]+o.groundOffset);
     spray(g,o,floor,t)
   }
 }
 return {draw,after}
}
