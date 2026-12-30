import {word} from './brand.js';
// Atlas environments. Camera and contact cues share one model-space origin.
// Generated textures stay local and are reused as the visitor rotates.
import {presentation} from './exhibit-motion.js?v=21';
import {project} from './project.js?v=20';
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
   // Retain unlit heights while turning the noise into local shading.
   // Computing these slopes once avoids a full-size filter on every frame.
   const heights=key==='cumulus'||key==='sea'?d.slice():null;
   for(let i=0;i<d.length;i+=4){
     const n=d[i]/255;
     if(key==='clouds'||key==='cumulus'){
       const x=(i/4%W)/W,y=Math.floor(i/4/W)/H;
       const feather=smooth(y*7)*smooth((1-y)*6)*smooth(x*12)*smooth((1-x)*12);
       if(key==='cumulus'){
         // A low cloud bank has lit crowns and a blue, diffused underside.
         const height=.52-.22*Math.sin(7*x)-.089*Math.cos(17*x);
         const body=smooth((y-height+1.34*(n-.48))*4);
         // Sample towards the light at three distances. The shoulders
         // of each bank shade the finer billows lower in the cloud.
         const sample=j=>(heights[i-4*j*(W+1)]??d[i])/255;
         const shade=.46*sample(4)+.33*sample(15)+.21*sample(38);
         const l=smooth(.76-1.04*(y-height)+1.31*(n-.5)+2.4*(n-shade));
         d[i]=101+154*l;d[i+1]=138+117*l;d[i+2]=177+78*l;d[i+3]=255*body*feather
       }else{
         const v=225+26*smooth((n-.52)*7);d[i]=v-11;d[i+1]=v-4;d[i+2]=v;d[i+3]=215*smooth((n-.435)*6.6)*feather
       }
     }else if(key==='sea'){
       const slope=((heights[i-4*W]??d[i])-(heights[i+4*W]??d[i]))/255;
       const m=50*smooth((n-.38)*5)+63*smooth((n-.58)*8)+125*smooth((slope-.069)*6);
       d[i]=7+m;d[i+1]=28+m*1.16;d[i+2]=48+m*1.24;d[i+3]=255
     }
   }
   c.putImageData(data,0,0);
 }else if(key==='caustic'){
   // Highlights form where neighboring rays converge in the wave field.
   const rays=c.createImageData(W,H),pixels=rays.data;
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){
     const a=.046*x+.015*y,b=.048*y-.012*x;
     const n=Math.sin(a+1.7*Math.sin(b))+Math.cos(b+.74*Math.cos(a*1.8))+.46*Math.sin(2.1*a-b*1.2);
     const i=(x+y*W)*4;
     pixels[i]=139;pixels[i+1]=237;pixels[i+2]=248;pixels[i+3]=220/(1+66*n*n)
   }
   c.putImageData(rays,0,0)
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
const timeOfDay=o=>o.guide?.daylight??o.daylight??'studio';
function airy(g,o,kind,t,hz){
 const {w,h,az}=o,light=timeOfDay(o),night=light==='night'||kind==='night',dusk=light==='sunset',day=light==='day',runway=kind==='runway',high=kind==='sky';
 if(hz<0)return;
 const palette=night?['#010517','#0b1d3c','#244164']:dusk?['#142a54','#765979','#d98a72','#ffce8b']:
   day?['#0d5591','#70b4dc','#e5f5fa']:[high?'#123a68':'#203e62',runway?'#7395ae':'#6e9fb9',runway?'#f5d1a4':'#dfedef'];
 gradient(g,Math.min(0,hz-h*(dusk?.58:1.1)),hz,...palette);g.fillRect(0,0,w,hz+1);
 const y=hz-h*(dusk?.056:day?.34:night?.175:runway?.124:.23),sx=w*(.36+Math.sin(az-1.1)*.36);
 if(night){
   image(g,'stars',w*(-.2+.18*Math.sin(az)),0,w*1.4,hz,.72);
   glow(g,sx,y,h*.2,'#a1ccff46');glow(g,sx,y,h*.049,'#d7eaff89');
   g.beginPath();g.arc(sx,y,h*.013,0,TAU);g.fillStyle='#ecf6ff';g.fill()
 }else{
   glow(g,sx,y,h*.42,dusk?'#ff833eae':runway?'#ffd4a97c':'#fce6c76a');
   glow(g,sx,y,h*.09,'#ffefcb74');glow(g,sx,y,h*.016,'#fffff5ea');
   if(dusk){
     g.beginPath();g.arc(sx,y,h*.023,0,TAU);g.fillStyle='#fff5cc';g.fill();
     g.save();g.translate(sx,y);g.scale(1,.05);glow(g,0,0,.31*w,'#ffe8a139');g.restore()
   }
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
   const cloudBase=night?['#244164','#122b4e','#061936']:dusk?['#ffce8b','#a57b84','#535478']:['#dfedef','#89afc8','#668eaa'];
   gradient(g,hz,hz+h*.85,...cloudBase);g.fillRect(0,hz,w,h);
   image(g,'clouds',-w*.27-off,hz-h*.11,w*1.58,h,night?.29:.59);
   if(!o.light){
     const drift=Math.sin(az)*.12-Math.sin(t*.14-.88)*.17;
     image(g,'cumulus',(-.44+drift)*w,hz-.35*h,1.77*w,.73*h,.59);
     image(g,'cumulus',(-.51-drift)*w,hz-.15*h,1.91*w,1.38*h,.85);
     glow(g,sx,hz-h*.07,h*.39,night?'#90bdff29':'#fff6df6e')
   }
 }
}
// Distance along the runway in model lengths. Use an absolute curve
// rather than integrating frames, so scrubbing and slow motion agree.
function runwayOffset(o){
 if(!o.guide?.intro||o.still||o.guide.drive||o.inspect||o.guide.cut||o.spread)return 0;
 const t=o.guide.time;
 if(o.id==='a-10'){
   // The downwash stays beneath the aircraft as forward drift eases out.
   const u=sat(t/.6);return 3.6*(1-u)**2.7
 }
 if(o.id==='x-04'){
   // Keep a continuous velocity through the tire-contact mark, then
   // progressively slow the runway in the last part of the rollout.
   const u=sat((t-.94)/.06);
   return t<.94?9.2*(.94-t):-.552*(u-.36*u*u)
 }
 return 0
}
function airfield(g,o,hz){
 const {w,h,az}=o;
 if(hz<1)return;
 // Distant terminal silhouettes and floodlights scroll with the horizon.
 const rnd=random(5401),s=h/620;
 const shift=.028*runwayOffset(o)*Math.cos(az);
 g.save();g.translate(-w*(.75+.64*Math.sin(az)-shift),hz);g.scale(s,s);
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
// Curved airglow follows the same horizon as the Earth disc. Thin bands
// of emitted light fade at their ends and stay fixed when the clock stops.
function airglow(g,o,t,R,cx,cy){
 if(o.light)return;
 const {w,h}=o,rnd=random(1957),night=timeOfDay(o)==='night';
 g.save();
 const hue=night?'#80ffdf':'#9bffe5';
 for(let i=0;i<145;i++){
   const u=i/144,x=w*(.024+u*.67+.052*Math.sin(t*.14+o.az));
   const y=cy-Math.sqrt(Math.max(0,R**2-(cx-x)**2));
   const base=y-h*(.009+.013*Math.sin(9*u-.13*t)+.006*Math.cos(21*u+t*.21));
   const top=base-h*(.025+.049*rnd()+.022*Math.sin(23*u));
   g.globalAlpha=(night?.39:.2)*Math.sin(Math.PI*u)*(.3+.67*rnd());
   gradient(g,top,base,'#6168ff00',hue+'57',hue+'e9',hue+'00');
   g.fillRect(x,top,.0052*w,Math.max(1,base-top))
 }
 g.restore()
}
// A refracted pattern on the seabed uses one repeated texture. Projection
// compresses distant ripples and stretches nearby ones as the camera dips.
function seabed(g,o,t){
 if(o.light||o.pitch<.04)return;
 const {w,h,az,pitch}=o;
 const horizon=h*(.91-.44*Math.sin(pitch)),drift=.052*Math.sin(.39*t+az);
 g.save();
 g.globalAlpha=.56*smooth((pitch-.04)*3);
 gradient(g,horizon,h,'#102c3e00','#0d3547','#174351');
 g.fillRect(0,horizon,w,h-horizon);
 for(let i=0;i<16;i++){
   const y=horizon+(h-horizon)*(i/16)**1.7;
   const height=horizon+(h-horizon)*((i+1)/16)**1.7-y;
   g.globalAlpha=.12*(i/16)**1.8*smooth((pitch-.04)*3);
   const d=w*(1.1+.05*i);
   g.drawImage(texture('caustic'),0,32*i,1024,32,w*(.5+drift)-.5*d,y,d,height+.7)
 }
 g.restore()
}
function clerestory(g,o,hz){
 if(o.light||hz<.01*o.h)return;
 const {w,h,az}=o,H=Math.max(h*.76,hz),pan=w*(-.35+.24*Math.sin(az)),span=w*1.7;
 const hue=timeOfDay(o)==='sunset'?'#ffdd9b':'#d1f1ff';
 const y=hz-H*(1-236/512);
 g.save();
 for(let j=0;j<12;j+=2){
   const x=pan+span*(j/12+46/1024);
   if(x<-.2*w||x>w*1.2)continue;
   const d=span*.029,r=span*.11;
   g.save();g.beginPath();g.moveTo(x-d,y);g.lineTo(x+d,y);
   g.lineTo(x+r,hz+.35*h);g.lineTo(x-r,hz+.35*h);g.clip();
   gradient(g,y,hz+.35*h,hue+'29',hue+'0d',hue+'00');
   g.fillRect(x-r,y,2*r,hz+.35*h-y);g.restore();
   if(timeOfDay(o)==='night')glow(g,x,y,.094*H,'#afdcff4b')
 }
 g.restore()
}
// The small vapor streamers follow the moving jet's true model-space
// origin. Compact models have no moving jet, so they receive no overlay.
function deckVapor(g,o){
 const {guide,extent,f}=o;
 if(o.light||!guide?.moving||o.still||guide.drive||guide.movingLabel)return;
 const t=guide.time,a=fade(t,.72,.84)*(1-fade(t,.92,1));if(!a)return;
 const [u,v,z]=guide.moving,l=extent[0],project=projector(o,guide.roll||0);
 function at(d,b){
   // Both museum hulls face +X after the sheet-to-museum rotation.
   // Let the vapor follow the same pitch and roll as the deck aircraft.
   const X=(u-d)*l,Z=z*extent[2]+b*l;
   return project(X,v*extent[1]-d*l*.09+(guide.heave||0)+X*(guide.seaPitch||0),Z)
 }
 g.save();
 for(const sign of [-1,1])for(let i=0;i<26;i++){
   const q=i/26,r=.016+.006*q;
   g.globalAlpha=.29*a*(1-q);
   line(g,...at(.012+q*.079,sign*r),...at(.012+(q+.04)*.079,sign*r),'#dbefff',Math.max(.72,l*f*(.001+.003*q)))
 }
 g.restore()
}
function grading(g,o,kind,hz){
 const mode=timeOfDay(o),{w,h}=o;
 if(mode==='studio')return;
 g.save();
 if(mode==='night'){
   if(kind==='sky'){
     gradient(g,hz-h*.44,hz+h*.16,'#09152f00','#09142fca','#0b1e38db');
     g.fillRect(0,hz-h*.44,w,h)
   }else if(kind==='orbit'){
     const shade=g.createLinearGradient(0,h,w,0);
     shade.addColorStop(0,'#010410cf');shade.addColorStop(.7,'#0a0d2b33');shade.addColorStop(1,'#0a102300');
     g.fillStyle=shade;g.fillRect(0,0,w,h)
   }else{
     g.fillStyle=kind==='underwater'?'#01071b8f':kind==='hangar'?'#07132b42':'#03102822';
     g.fillRect(0,0,w,h)
   }
 }else if(mode==='sunset'){
   if(kind==='orbit')glow(g,.72*w,.43*h,.45*h,'#ff984558');
   gradient(g,0,h,'#b575690f','#ffa25629','#45346332');g.fillRect(0,0,w,h)
 }else if(mode==='day'){
   gradient(g,0,h,'#c1eaff1a','#bcd5ef0a','#6f9cb100');g.fillRect(0,0,w,h)
 }
 g.restore()
}
function orbit(g,o,t){
 const {w,h,az,pitch}=o;
 gradient(g,0,h,'#010611','#05132c','#123258');g.fillRect(0,0,w,h);
 image(g,'stars',-w*(.2+.16*Math.sin(az)),0,w*1.4,h);
 const descent=o.guide?fade(o.guide.time,.14,.675):0;
 const R=Math.max(w,h)*(o.guide?1.56+2.35*descent:2.25);
 const cx=w*(.5+.28*Math.sin(az+t*.014)),cy=R+h*(.47-.21*pitch+.07*Math.cos(.06*t)-.21*descent);
 const air=g.createRadialGradient(cx,cy,R*.94,cx,cy,R*1.048);
 for(const [n,c] of [[0,'#1c507f'],[.3,'#307fbd'],[.46,'#5caff2'],[.51,'#c1f3ff'],[.54,'#6ccfff'],[.58,'#3482d4a2'],[.74,'#2254a449'],[1,'#14285c00']])air.addColorStop(n,c);
 g.fillStyle=air;g.fillRect(0,0,w,h);
 airglow(g,o,t,R,cx,cy);
 g.save();g.beginPath();g.arc(cx,cy,R*.995,0,TAU);g.clip();
 gradient(g,cy-R,h,'#79c2eb','#2f628f','#0e2e59','#071b38');g.fillRect(0,cy-R,w,h);
 const u=w*(.12*Math.sin(az)+.13*Math.cos(.08*t)-.19*descent);
 image(g,'clouds',u-w*.32,cy-R,w*1.75,h*.72,.57);
 image(g,'clouds',u-w*.2,cy-R,w*1.65,h*.26,.48);
 const shade=g.createLinearGradient(0,h,w*.83,h*.2);shade.addColorStop(0,'#020519df');shade.addColorStop(.62,'#061a344b');shade.addColorStop(1,'#07163400');
 g.fillStyle=shade;g.fillRect(0,0,w,h);g.restore();
 if(o.guide){
   g.save();g.globalAlpha=.56*(1-.8*descent);
   g.strokeStyle='#b9efff';g.lineWidth=Math.max(.8,h*.0028);
   g.beginPath();g.arc(cx,cy,R*.996,Math.PI,TAU);g.stroke();
   g.globalAlpha=descent*.69;
   gradient(g,0,h,'#387bb7cc','#7cb6e1aa','#aadcf277');g.fillRect(0,0,w,h);
   g.restore()
 }
 glow(g,w*.78,cy-R+12,h*.38,'#6ec6ff55');sunrise(g,o,R,cx,cy)
}
function underwater(g,o,t){
 const {w,h,az,pitch}=o;
 gradient(g,-.2*h*pitch,h,'#227490','#0f4056','#072238','#011121');g.fillRect(0,0,w,h);
 glow(g,.28*w,0,h*.83,'#40def14d');seabed(g,o,t);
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
// Studio renders the measured pose when parked. Only an active exterior
// borrows the film's secondary effects. It never takes over the backdrop,
// focal point, camera or time of day.
function exterior(o){
 const guide=o.guide||o.ambient;
 if(!guide||o.still||o.inspect||o.eye||o.spread||o.xray||o.peel||guide.suppressExterior||
   guide.drive||guide.cut||guide.movingLabel||guide.study||guide.layer!=='surface')return;
 if(guide.studio&&!(guide.time>0&&guide.time<1))return;
 return guide
}
function groundTravel(o){
 const g=exterior(o);
 if(!g?.articulated?.some(label=>/^(Wheels|Road wheels|Track links|Tractor wheels)$/.test(label)))return 0;
 // Distances in motion.js are metres. The moving terrain and the static
 // camera see equal and opposite travel in model-length units.
 return 4.2*fade(g.time,.04,.94)/o.size
}
function groundPlane(g,o,kind,t,hz,floor){
 const {w,h,x,f,pitch,az,size,groundOffset}=o,light=timeOfDay(o);
 const runway=kind==='runway',terrain=kind==='ground',hangar=kind==='hangar',night=kind==='night'||light==='night';
 const unit=f*size,cs=Math.cos(az),sn=Math.sin(az),alt=Math.max(.018,Math.sin(pitch));
 const step=Math.max(1,floor-hz),fog=Math.min(h,Math.max(h*.13,hz+h*.1));
 g.save();g.beginPath();g.rect(0,hz,w,h-hz+1);g.clip();
 const colors=night?['#1b3850','#101c32','#060d1c']:light==='sunset'&&!terrain?['#ac8572','#594c50','#271e30']:terrain?['#9c9d89','#847b68','#534a42']:runway?['#8e8f88','#525967','#252d3b']:['#425e70','#2c4152','#0f1c2a'];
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
     const travel=runwayOffset(o);
     strip(-42,-.92,42,.92,'#18283970');
     for(const side of [-1,1]){
       strip(-42,side*.84,42,side*.854,'#dde0cc9a');strip(-42,side*.876,42,side*.88,'#eeeece60');
       for(let i=-41;i<=27;i++){
         const distance=i*.25+travel;
         if(depth(distance,.9*side)<=0)continue;
         const [a,b]=proj(distance,.9*side);if(b>h||a<0||a>w)continue;
         const px=Math.max(.8,Math.min(3,(b-hz)/step*2));
         glow(g,a,b,6*px,'#ffbf6689');g.fillStyle='#ffe7be';g.fillRect(a-px,b-px,2*px,px*1.6);
         if(!o.light){
           gradient(g,b,b+px*9,'#ffce7756','#ffbb7300');
           g.fillRect(a-.72*px,b,px*1.44,px*9)
         }
       }
     }
     for(let i=-25;i<18;i++){
       const center=i*.43+travel;
       strip(center-.087,-.012,center+.087,.012,'#f5f3db88')
     }
     for(let i=-4;i<5;i++)if(i)strip(travel-.7,.14*i-.038,travel-.58,.14*i+.038,'#eceacf8a');
     for(let i=-8;i<9;i++)stroke(-7,i*.088,7,i*.088,'#060d1620',1);
     if(o.guide?.intro&&!o.light){
       // Expansion joints and rubber scuffs stay in the same ground
       // coordinates as the threshold paint throughout the arrival.
       for(let i=-23;i<=9;i++){
         const a=travel+.34*i+.112;
         stroke(a,-.84,a,.84,'#12213335',Math.max(.5,h*.0013))
       }
       const seed=random(7331);
       for(let i=0;i<64;i++){
         const a=travel+(seed()-.61)*3.25,z=(i%2?1:-1)*(.107+.09*seed());
         strip(a,z,a+.026+.27*seed(),z+.0028,'#08142535')
       }
     }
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
   const rnd=random(1068),travel=groundTravel(o);
   for(let i=0;i<450;i++){
     // Consume all random values before culling. Otherwise each pebble
     // entering the picture moves every other pebble to a new location.
     const a=((rnd()*2.8-travel)%2.8+2.8)%2.8-1.4,b=rnd()*3-1.5,u=proj(a,b),pale=rnd()>.4;
     if(depth(a,b)<=0||u[0]<0||u[0]>w||u[1]>h)continue;
     const l=Math.min(5,1.5*(u[1]-hz)/step);g.fillStyle=pale?'#e7be893d':'#160e054a';g.fillRect(...u,3*l,l)
   }
   for(const s of [-1,1]){
     const j=.415*s*o.extent[2]/size;
     strip(-3,j-.024,.3,j+.024,'#251c1650');
     const offset=travel%.023;
     for(let i=-85;i<=-10;i++)stroke(i*.023-offset,j-.024,i*.023-offset,j+.024,'#eac99855',1)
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
   const tone=night?'#18314b':hangar?light==='sunset'?'#594753':'#15293c':light==='sunset'?'#fbaf75':terrain?'#a9b6a5':runway?'#c7bab0':'#a7c9d3';
   gradient(g,hz,hz+Math.min(step*.8,fog),tone+'cc',tone+'00');g.fillRect(0,hz,w,h-hz)
 }
 if(groundOffset>0&&o.id==='a-10'&&exterior(o)){
   const phase=(o.guide||o.ambient).time;
   const lift=sat(groundOffset/size*7)*fade(phase,.39,.61),rnd=random(9);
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
 const {w,h,az}=o,band=Math.max(0,hz),night=timeOfDay(o)==='night',dusk=timeOfDay(o)==='sunset';
 g.save();g.beginPath();g.rect(0,band,w,h-band+1);g.clip();
 const waterPalette=night?['#203c58','#0d1c32','#041226']:dusk?['#e1aa85','#6e5d68','#34465d','#0f2b42']:['#6e9cb1','#20546e','#0c344f','#082536'];
 gradient(g,band,h,...waterPalette);g.fillRect(0,band,w,h-band+1);
 const a=Math.sin(.28*t+az)*.04;
 if(!o.light&&h>band){
   // Vary spatial frequency and drift with distance from the eye.
   // A continuous projection compresses the far waves at the horizon.
   const field=texture('sea'),bands=o.ultra?52:30;
   g.globalAlpha=night?.25:dusk?.35:.51;
   for(let i=0;i<bands;i++){
     const v=i/bands,next=(i+1)/bands;
     const y=band+(h-band)*v*(.24+.76*v);
     const end=band+(h-band)*next*(.24+.76*next);
     const size=w*(1.16+.78*v);
     const shift=w*(a+.017*v*Math.cos(v*16+1.4*t)+.007*Math.sin(24*v-t));
     g.drawImage(field,0,field.height*v,field.width,field.height/bands,(w-size)*.5+shift,y,size,end-y+.65)
   }
   g.globalAlpha=1
 }else image(g,'sea',-w*.2+w*a,band,w*1.4,h-band,night?.22:dusk?.32:.46);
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
   const rim=night?'#456589':dusk?'#ffbd87':'#aec9d0';
   gradient(g,hz,hz+h*.075,rim+'bc',rim+'00');g.fillRect(0,hz,w,h*.075)
 }
 if(!o.light){
   // A moving path of light broadens towards the camera as wave facets
   // align with the sun. Seeded roughness keeps frame seeking repeatable.
   const warm=dusk?1:o.guide?.time??.5;
   for(let i=0;i<(o.ultra?620:285);i++){
     const k=rnd(),dx=(rnd()+rnd()-1)*(.12+.14*k),a=rnd();
     const x=sun+w*(dx+.013*Math.cos(1.8*t+15*k+a)),y=band+(h-band)*k;
     const v=Math.max(0,Math.sin(i+2.4*t))**4;
     g.fillStyle=(night?'rgba(190,223,255,':'rgba(255,'+Math.floor(241-65*warm)+',154,')+v*(1-k*.81)*.62+')';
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
 // Two streams of churned water separate behind the transom. Render
 // expanding patches in ship coordinates so their width follows the
 // beam at any heading instead of stretching across the screen.
 const wash=random(731),broad=Math.max(.027,Math.min(.085,b*k));
 const energy=o.guide?.weather==='rain'?1.15:.94;
 for(const sign of [-1,1]){
   const count=o.light?16:41;
   for(let i=0;i<count;i++){
     const q=(i/count+t*.081)%1;
     const width=broad*(.34+1.36*q);
     const center=sign*(broad*(.44+.89*q)+.013*Math.sin(17*q-1.4*t));
     g.save();g.translate(-.466-q*.95,center);g.scale(2.3,1);
     g.globalAlpha=energy*.48*(1-q)**1.54;
     glow(g,0,0,width,'#a5ebeebc');g.restore()
   }
   if(!o.light)for(let i=0;i<(o.ultra?220:110);i++){
     const q=(wash()+t*(.07+.017*wash()))%1,swirl=wash()-.5;
     const x=-.455-.87*q,z=sign*broad*(.47+.74*q+swirl*(1+2.2*q));
     const strength=energy*(1-q)**1.5*(.16+.64*wash());
     line(g,x,z,x-.004-.022*wash(),z-.001+wash()*.003,'rgba(225,255,255,'+strength+')',.0009+.0024*wash())
   }
 }
 for(const side of [-1,1]){
   g.save();g.scale(1,side);
   // Soft, widening ribbons of foam break into separate crests at the stern.
   // The centerline follows the hull projected into the water plane.
   const bands=o.light?3:7;
   for(let j=0;j<bands;j++){
     const strip=[],width=(j+1)/bands;
     for(let n=0;n<=54;n++){
       const u=n/54,x=.49-1.98*u,drift=1.82*t+side;
       const center=b*k*smooth(u*11)+.004*Math.sin(u*39-drift)+Math.max(0,u-.435)*.25;
       const rough=.81+.14*Math.cos(156*u-3*drift)+.05*Math.sin(215*u+drift);
       const span=width*rough*smooth(u*19)*(1-smooth((u-.63)/.37))*(.012+.071*u);
       strip.push([x,center-span]);strip.unshift([x,center+span])
     }
     path(g,strip,o.light?'#abe8f215':'#abe8f20b')
   }
   if(!o.light)for(let j=0;j<16;j++){
     const u=(j/16+t*.055)%1,origin=.27-1.83*u;
     const p=b*k+.013+.17*u;
     const alpha=.43*Math.sin(Math.PI*u)*(1-u);
     g.beginPath();g.moveTo(origin,p);
     g.quadraticCurveTo(origin-.05,p+.014,origin-.13,p+.068);
     g.strokeStyle='rgba(215,246,255,'+alpha+')';
     g.lineWidth=.002+.0025*u;g.stroke()
   }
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
 g.save();g.lineCap='round';
 for(let i=0;i<(o.ultra?228:122);i++){
   const drift=.09*rnd(),q=(rnd()+t*(.4+drift))%1,k=.009+.028*rnd();
   const a=.474-drift-q*.17;
   const b=beam*smooth((.48-a)*7)+.05*q;
   const pressure=1-.24*(o.guide?.heave||0)+.09*Math.sin(i*.05+3*t);
   const lift=k*4*q*(1-q)*.63*pressure,fade=.64*Math.sin(Math.PI*q);
   const p=at(a,b*Math.sign(bearing),lift);
   const end=at(a+.003,(b-.0025)*Math.sign(bearing),lift+.003*(2*q-1));
   line(g,...p,...end,'rgba(209,244,255,'+fade+')',Math.max(.65,s*.00086));
   if(i%3===0){
     g.save();
     g.translate(...p);g.scale(1.6,.62);g.globalAlpha=fade*.54;
     glow(g,0,0,.018*s,'#d1f7ffc7');g.restore()
   }
 }
 g.restore()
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
// The inspection studio is a continuous cyclorama. Its floor compass shares
// the mesh's orthographic projection and remains fixed in model space.
function studio(g,o,floor,store){
 const {w,h,pitch,daylight}=o;
 const day=daylight==='day',dusk=daylight==='sunset',night=daylight==='night';
 const colors=day?['#e6e9ee','#f4f5f6','#c5cbd3','#d8dce1']:
   dusk?['#111424','#675161','#332f3b','#0d0e1b']:
   night?['#03050b','#162946','#0a1324','#04060d']:
   ['#05070c','#142439','#0d1015','#05070c'];
 const sin=Math.sin(pitch),cy=h*(.46-.32*sin);
 const grade=g.createLinearGradient(0,0,0,h);
 grade.addColorStop(0,colors[0]);grade.addColorStop(cy/h,colors[1]);
 grade.addColorStop(Math.min(1,cy/h+.19),colors[2]);grade.addColorStop(1,colors[3]);
 g.fillStyle=grade;g.fillRect(0,0,w,h);
 g.save();g.translate(w*.49,cy);g.scale(1,.32);
 glow(g,0,0,w*.72,day?'#ffffff77':dusk?'#ffbc7e82':'#84bcff49');g.restore();
 if(o.inspect||o.eye||o.xray||o.spread||o.peel||o.guide?.cut||sin<=0)return;
 if(!o.planar){
   mirror(g,o,floor,store,false);
   compass(g,o,floor)
 }
 contact(g,o,floor,store,false)
}
function compass(g,o,floor){
 const {w,h,x,f,pitch,az,size,daylight}=o;
 const day=daylight==='day',dusk=daylight==='sunset';
 const sin=Math.sin(pitch),d=f*size,radius=d*.605,ell=radius*sin;
 if(floor-ell>h||floor+ell<0)return;
 g.save();g.globalAlpha=smooth(sin/.16)*(1-smooth((d/w-1.36)/.69));
 g.translate(x,floor);
 if(!o.planar){
   g.save();g.scale(1,sin);
   glow(g,0,0,radius*1.37,day?'#fffdfabd':dusk?'#dfa47932':'#8bbbf530');
   glow(g,0,0,radius*.96,day?'#6a788733':'#020711c4');
   g.restore();
 }
 // The strokes are in screen space so even the back edge stays legible
 // at a very low angle. Fade the far side into the horizon light.
 const ink=day?'#284362':dusk?'#ffe1bf':'#bad5ff';
 const arc=g.createLinearGradient(0,-ell,0,ell);
 arc.addColorStop(0,ink+'58');arc.addColorStop(.57,ink+'a0');arc.addColorStop(1,ink+'da');
 g.strokeStyle=arc;g.lineWidth=Math.min(3,Math.max(.85,w/950));
 g.beginPath();g.ellipse(0,0,radius,ell,0,0,TAU);g.stroke();
 const steps=180;
 g.beginPath();
 for(let i=0;i<steps;i++){
   const a=az+TAU*i/steps,u=Math.cos(a)*radius,v=Math.sin(a)*ell;
   const t=i%5===0?.937:.975;
   g.moveTo(t*u,t*v);g.lineTo(.991*u,.991*v)
 }
 g.stroke();
 g.save();g.translate(-radius*.15,ell*.69);g.scale(1,Math.max(.15,sin));
 word(g,0,0,radius*.3,{ink:day?'#455061':'#e2e6ee'});g.restore();
 g.restore();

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
 const wet=o.guide?.weather==='rain',ground=1-smooth((o.groundOffset||0)/(size*.03));
 g.save();g.globalAlpha=(isSea?.26:wet?.24:.125)*(1-smooth(pitch/.62))*ground;g.translate(x,2*floor-y);g.scale(1,-1);
 if(isSea){
   const t=elapsed(o);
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
 const slip=exterior(o)?.slip;
 if(slip){g.translate(slip.x*f,slip.z*f);g.rotate(-slip.yaw)}
 g.globalAlpha=(sea?.64:.53)/(1+groundOffset/size*6);
 g.drawImage(store.shadow,-d*.5,-d*.5,d,d);
 g.globalAlpha*=.34;g.translate(d*.036,d*.029);
 g.drawImage(store.shadow,-d*.5,-d*.5,d,d);g.restore()
}


// The same orthographic projection as the mesh. Coordinates are metres,
// including the current roll of the airframe or ship.
function projector(o,roll=0){
 const ca=Math.cos(o.az),sa=Math.sin(o.az),se=Math.sin(o.pitch),ce=Math.cos(o.pitch);
 const sr=Math.sin(roll),cr=Math.cos(roll);
 return (x,y,z)=>{
   const b=cr*y-sr*z,c=sr*y+cr*z;
   return [o.x+o.f*(ca*x-sa*c),o.y+o.f*(se*(sa*x+ca*c)-ce*b)]
 }
}
// Refract only the air between the nozzle and the ground. A single
// bounded canvas copy avoids reading pixels back from the GPU each frame.
function heatShimmer(g,o,t,store){
 const {guide,size,f,w,h}=o;
 if(o.light||o.still||o.eye||!guide||guide.drive||guide.layer!=='surface')return;
 const at=projector(o),u=guide.time,vertical=fade(u,.31,.64);
 const open=guide.intro,fadeout=open?1-.9*fade(u,.935,1):1;
 const height=.5*o.extent[1]+(open?.19*size*(1-fade(u,.58,.94)):o.groundOffset||0);
 const {x:dx0=0,y:dy0=0,z:dz0=0,yaw=0}=guide.slip||{};
 const tail=dz0+.405*size*yaw;
 const a=at(dx0-size*(.475-.073*vertical),dy0-.29-.95*vertical,tail);
 const b=at(dx0-size*(.823-.405*vertical),-.34-(height-.34)*vertical,tail);
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
 if(len<7)return;
 const radius=Math.min(.1*h,size*f*.06),r=radius/len;
 const x=Math.max(0,Math.floor(Math.min(a[0],b[0])-radius-3));
 const y=Math.max(0,Math.floor(Math.min(a[1],b[1])-radius-3));
 const width=Math.min(w-x,Math.ceil(Math.abs(dx)+2*radius+6)),heightPx=Math.min(h-y,Math.ceil(Math.abs(dy)+2*radius+6));
 if(width<=0||heightPx<=0)return;
 const scratch=store.heat??=surface(384,256);
 scratch.drawImage(g.canvas,x,y,width,heightPx,0,0,384,256);
 const verticalFlow=Math.abs(dy)>Math.abs(dx);
 g.save();g.beginPath();
 for(const k of [-.28,.28])g.lineTo(a[0]+dy*r*k,a[1]-dx*r*k);
 for(const k of [1,-1])g.lineTo(b[0]+dy*r*k,b[1]-dx*r*k);
 g.closePath();g.clip();
 const bands=o.ultra?44:28;
 for(let i=0;i<bands;i++){
   const v=i/bands,turbulence=Math.sin(v*19+t*23)+.47*Math.sin(39*v-t*32);
   const shift=Math.min(2.7,.0026*w)*turbulence;
   g.globalAlpha=fadeout*(.31+.31*Math.sin(v*Math.PI));
   if(verticalFlow)g.drawImage(scratch.canvas,0,256*v,384,256/bands,x+shift,y+heightPx*v,width,heightPx/bands+.45);
   else g.drawImage(scratch.canvas,384*v,0,384/bands,256,x+width*v,y+shift,width/bands+.45,heightPx)
 }
 g.restore()
}
// Each stream starts at the flexed tip and curls behind the aircraft.
// Dry air and the light renderer suppress the extra condensation.
function condensation(g,o,t){
 const {guide,extent:[l,,d]}=o;
 if(o.still||guide.weather==='clear'||!guide.flex)return;
 const u=guide.clock??guide.time,k=fade(u,.37,.6)*(1-fade(u,.77,.95));
 if(!k)return;
 const project=projector(o,guide.bank),width=Math.max(.6,o.f*d*.0021);
 const moisture=guide.weather==='mist'||guide.weather==='rain'?1:.76;
 g.save();g.lineCap='round';
 for(const s of [-1,1]){
   for(let j=0;j<(o.light?2:4);j++){
     const length=l*(.74-.055*j);
     let prev;
     for(let i=0;i<=25;i++){
       const q=i/25,phase=q*13-t*3+s+j*1.57;
       const curl=.045+q*.31;
       const p=project(-.39*l-length*q,-.19+(guide.flex||0)+curl*Math.sin(phase)-.49*q*q,
         s*(.494*d+curl*Math.cos(phase)+.27*q));
       if(prev){
         g.globalAlpha=.38*moisture*k*(1-q)**1.26;
         if(!j)line(g,prev[0],prev[1]+width,p[0],p[1]+width,'#56748a68',width*(2+q*4));
         line(g,...prev,...p,'#f7fdff',width*(1.28+q*2.7))
       }
       prev=p
     }
   }
 }
 g.restore()
}
// Short exposure of the actual moving blade tips. Project a series of
// sectors in the tilted disc plane. Unlike a fixed screen-space oval this
// is still correct from below and when the viewer orbits a paused frame.
function bladeSweep(g,o,guide){
 if(!guide?.rotorTips||!guide.rotorAxis||!guide.anchors?.length||o.still)return;
 const [cx,cy]=guide.rotorAxis,project=projector(o);
 const gain=fade(guide.time,0,.055)*(1-fade(guide.time,.955,1));
 if(!gain)return;
 // At a grazing angle the three bands overlap, so soften the exposure.
 const facing=Math.abs(cx*Math.sin(o.az)*Math.cos(o.pitch)+cy*Math.sin(o.pitch));
 const alpha=gain*(.41+.59*fade(facing,.06,.32));
 const samples=o.light?3:o.ultra?9:6;
 const span=.37-.09*cx;
 g.save();g.lineCap='round';
 for(const hub of guide.anchors){
   const [x,y,z]=hub.map((v,i)=>v*o.extent[i]);
   for(const {side,point} of guide.rotorTips){
     if(Math.sign(z)!==side)continue;
     const dx=cy*(point[0]-x)-cx*(point[1]-y),dz=point[2]-z;
     const angle=Math.atan2(dz,dx),radius=Math.hypot(dx,dz);
     const load=cx*(point[0]-x)+cy*(point[1]-y);
     function tip(u,k){
       const a=angle+side*span*u,r=radius*k,bend=load*k*k;
       return project(x+r*Math.cos(a)*cy+cx*bend,y-r*Math.cos(a)*cx+cy*bend,z+r*Math.sin(a))
     }
     let a=tip(0,.22),b=tip(0,1);
     for(let i=1;i<=samples;i++){
       const q=i/samples,c=tip(q,.22),d=tip(q,1);
       g.globalAlpha=alpha*(1-(i-.5)/samples)**1.5;
       path(g,[a,b,d,c],'#0a192f46');
       line(g,...b,...d,'#dce7e5be',Math.max(.82,o.f*.063));
       a=c;b=d
     }
   }
 }
 g.restore()
}
// Wet-air vortices advect away from the disc along its measured axis.
function bladeMist(g,o,t){
 const {guide,extent}=o;
 if(o.still||!guide.anchors||!guide.rotorAxis||!guide.rotorTips||guide.weather==='clear')return;
 const [cx,cy]=guide.rotorAxis,show=(.15+.85*cy)*(guide.weather==='auto'?.59:1);
 const project=projector(o),count=guide.anchors.length;
 g.save();
 for(let j=0;j<count;j++){
   const [x,y,z]=guide.anchors[j].map((n,i)=>n*extent[i]);
   const s=Math.sign(z);
   for(const {side,point} of guide.rotorTips){
     if(side!==s)continue;
     const [a,b,c]=point;
     const dx0=cy*(a-x)-cx*(b-y),dy0=cx*(a-x)+cy*(b-y);
     const radius=Math.hypot(c-z,dx0),phase=Math.atan2(c-z,dx0);
     let last=project(...point);
     for(let i=1;i<=16;i++){
       const q=i/16,a=phase+s*q*1.73;
       const dx=radius*Math.cos(a),dz=radius*Math.sin(a),aft=dy0-q*.75;
       const p=project(x+cy*dx+cx*aft,y-cx*dx+cy*aft,z+dz);
       if(last){
         g.globalAlpha=show*.65*(1-q);
         line(g,...last,...p,'#f8ffff',Math.max(1,.054*o.f))
       }
       last=p
     }
   }
 }
 g.restore()
}
// Light pressure arcs at the bow, and short, breaking crosswaves in the
// stern wash. Foam changes sides in step with the carrier's slow roll.
function breakingWake(g,o,floor,t){
 if(o.light||o.pitch<=0||o.eye)return;
 const {extent:[l,,d],az,x,f}=o;
 const sn=Math.sin(az),cs=Math.cos(az),depth=Math.sin(o.pitch),roll=o.guide?.roll||0;
 const rough=o.guide?.weather==='rain'?1.25:.92;
 const water=(a,b,crest)=>[x+f*(cs*a-sn*b),floor+f*(depth*(sn*a+cs*b)-crest)];
 g.save();g.lineCap='round';
 for(const side of [-1,1]){
   for(let j=0;j<11;j++){
     const u=(j/11+t*.108)%1,foam=rough*(1+side*roll*15)*Math.sin(Math.PI*u);
     const beam=d*(['s-05','c-02','c-06','p-18'].includes(o.id)?.226:.398);
     let last;
     for(let i=0;i<=16;i++){
       const q=i/16,k=.015*Math.sin(i*1.7+15*u+t);
       const a=l*(-.437-.68*u-.094*q*q+k*.22);
       const b=side*(.41*beam+l*(.076*u+(.055+.094*u)*q));
       const p=water(a,b,.002*l*(1+Math.cos(5*q+12*u)));
       if(last){
         g.globalAlpha=Math.min(.44,foam*(.16+.1*Math.sin(i+j+t*2))*Math.sin(Math.PI*q));
         line(g,...last,...p,'#c3f4ff',Math.max(.8,f*l*.0021))
       }
       last=p
     }
   }
 }
 g.restore()
}
// Disturbed particles follow visible wheels, track links and marine rotors.
// Rigid exhibits never acquire a wheel trail, prop wash or a moving part.
function particles(g,o,kind,t){
 const {guide,extent:[l,h,d],f}=o;
 if(o.still||o.light||!guide?.articulated?.length||guide.suppressExterior||guide.drive)return;
 const water=kind==='underwater',rain=guide.weather==='rain';
 const moving=water?/^(Rotor|Propellers|Pod propellers)$/:/^(Wheels|Road wheels|Track links|Tractor wheels)$/;
 if(!guide.articulated.some(label=>moving.test(label)))return;
 const u=guide.time,power=fade(u,.06,.22)*(1-fade(u,.82,.94));if(!power)return;
 const point=projector(o),rnd=random(water?1437:2119);
 g.save();
 for(let i=0;i<(o.ultra?94:44);i++){
   const phase=(rnd()+t*(.19+.15*rnd()))%1;
   const side=i%2?1:-1,a=phase*5.1+i+t*.21;
   const x=l*(water?-.461-phase*.375:-.362-phase*.287);
   const y=water?h*(.13*Math.cos(a)+.074*phase):h*(-.49+phase*(.08+.21*rnd()));
   const z=water?d*(.09+.14*phase)*Math.sin(a):side*d*(.391+phase*.109);
   const [px,py]=point(x,y,z),strength=power*Math.sin(Math.PI*phase)*(1-phase);
   if(water){
     g.globalAlpha=.39*strength;
     const tail=point(x-l*.022,y+.004*h,z+.02*d*Math.cos(a));
     line(g,px,py,...tail,'#c9fbff',Math.max(.65,l*f*.0011))
   }else{
     g.globalAlpha=.23*strength;
     glow(g,px,py,l*f*(.015+phase*.085),rain?'#d7e4e9ad':'#f2cf9fbd')
   }
 }
 g.restore()
}
function sweepLight(g,o,kind){
 const {guide,w,h}=o,u=guide.time;
 const focus=.5-.44*Math.cos(Math.PI*2*u);
 // Show the outline against a moving softbox. The body remains an
 // intact exterior on its display axis for the entire study.
 const at=o.x+w*(focus-.5)*.94;
 g.save();g.globalAlpha=.35+.5*fade(u,.44,.58)*(1-fade(u,.61,.76));
 g.translate(at,o.y);g.scale(.6,1);
 glow(g,0,0,h*.71,kind==='ground'?'#ffe7b271':'#9fdfff8f');
 g.restore()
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
 // The leading bow of the heated layer curves around the nose and opens
 // downstream. Both the bow and the wake travel with the line of flight.
 if(!o.light){
   g.globalCompositeOperation='lighter';
   const plume=g.createLinearGradient(.53*rr,0,-.56*rr,0);
   plume.addColorStop(0,'#ffdfaea1');plume.addColorStop(.17,'#ff843d6a');
   plume.addColorStop(.58,'#ed674321');plume.addColorStop(1,'#fb8b4300');
   g.lineCap='round';
   for(const side of [-1,1]){
     const base=g.globalAlpha;
     for(const [width,alpha] of [[.089,.09],[.061,.13],[.033,.19],[.015,.29],[.005,.38]]){
       g.beginPath();g.moveTo(.517*rr,0);
       g.bezierCurveTo(.517*rr,side*.108*r,.105*rr,side*.15*r,-.61*rr,side*.373*r);
       g.globalAlpha=base*alpha;g.strokeStyle=plume;g.lineWidth=Math.max(.75,r*width);g.stroke()
     }
     for(let i=0;i<23;i++){
       const q=(t*5+i/23)%1;
       const a=.5-q*1.03;
       g.globalAlpha=base*(1-q);
       glow(g,a*rr,side*(.016+.282*Math.sqrt(q))*r,r*(.039+.074*q),'#ff884647')
     }
     g.globalAlpha=base
   }
   g.globalCompositeOperation='source-over'
 }
 const rnd=random(249);
 for(let i=0;i<26;i++){
   const d=(rnd()+t*6)%1,j=(rnd()-.5)*.29*r;
   const X=rr*(.37-d*1.25),Y=j*(.42+d);
   const color=i%2?'#ffbb8422':'#e1f8ff29';
   line(g,X,Y,X-rr*(.04+.25*rnd()),Y+j*.24,color,Math.max(.7,r*.0027*rnd()))
 }
 g.restore()
}
// Air and light use a seeded, absolute-time field. Pause, rewind and
// comparisons never start a separate animation loop.
const elapsed=o=>o.guide?o.guide.movie15?.sec??o.guide.time*(o.guide.intro?24:16):o.still?0:performance.now()*.001;
const fade=(t,start,end)=>smooth((t-start)/(end-start));
function setting(kind,o){
 const {id,guide:g}=o;
 if(!g)return kind;
 if(id==='a-10'&&g.movie15&&g.movie15.sec<28)return 'hangar';
 if(id==='x-04'&&kind==='orbit'&&g.time>=.685)return 'runway';
 if(id==='a-02'&&g.intro&&g.time<.27)return 'hangar';
 return kind
}
function airState(o,kind){
 const choice=o.guide?.weather||'auto';
 const profile=o.guide?.intro&&choice==='auto';
 const humidity=choice==='clear'?0:choice==='mist'?.88:choice==='rain'?.61:
   profile?({'a-10':.48,'a-02':.29,'l-04':.43,'s-05':.36,'x-04':.24}[o.id]||.16):
   ({sea:.22,sky:.12,runway:.14,ground:.1,hangar:.07,underwater:.11}[kind]||.07);
 const rain=choice==='rain'&&kind!=='orbit'&&kind!=='underwater';
 return {humidity,rain}
}
function haze(g,o,t,hz,kind){
 if(kind==='orbit')return;
 const {humidity,rain}=airState(o,kind);
 if(!humidity)return;
 const {w,h,az}=o;
 const horizon=Math.max(-h*.24,Math.min(h,hz)),dark=kind==='night'||kind==='hangar'||kind==='underwater';
 g.save();
 g.globalAlpha=humidity;
 if(rain){
   gradient(g,0,h,'#0c2239c9','#2d475b61','#45596631');g.fillRect(0,0,w,h)
 }
 const color=dark?'#819ab1':'#d1e5ec';
 gradient(g,horizon-.44*h,horizon+.47*h,color+'00',color+'c4',color+'00');
 g.fillRect(0,horizon-.44*h,w,.91*h);
 const drift=Math.sin(az)*.13+.20*Math.sin(t*.095);
 if(!o.light&&humidity>.2){
   image(g,'clouds',(-.47+drift)*w,horizon-.22*h,1.87*w,.43*h,dark?.24:.47);
   image(g,'clouds',(-.47-drift)*w,horizon-.24*h,1.91*w,.56*h,dark?.15:.42)
 }
 g.restore()
}
function drops(g,o,t,far,kind,hz){
 const indoor=kind==='hangar';
 if(indoor&&!far)return;
 const {w,h,az}=o,dx=.12+.18*Math.sin(az+.17*t),k=Math.max(.65,h/680);
 const rnd=random(far?982:1672),count=far?(o.light?72:196):(o.light?28:84);
 g.save();
 if(indoor){
   if(hz<=0){g.restore();return}
   // Outside the clerestory. No precipitation falls onto a closed floor.
   const H=Math.max(h*.76,hz);
   g.beginPath();g.rect(0,hz-H*.47,w,H*.10);g.clip()
 }
 for(let l=0;l<2;l++){
   g.lineWidth=(far?.69:1.16)*k;
   g.strokeStyle=far?'#d7f0ff55':'#d0eaff44';
   g.globalAlpha=(l?.87:.49)*(indoor?.42:1);
   g.beginPath();
   for(let i=0;i<count;i++){
     const v=(far?.59:.99)*(1+.56*rnd()),dy=k*(far?5:11)*v;
     const y=((rnd()+t*v)%1)*(h+dy)-dy;
     const x=((rnd()+.11*t*v)%1)*(w+.6*h)-.3*h-dx*(h-y);
     g.moveTo(x,y);g.lineTo(x+dy*dx,y+dy)
   }
   g.stroke()
 }
 if(far&&!indoor&&kind!=='sky'&&!o.light&&hz<h){
   g.lineWidth=Math.max(.7,k*.74);
   for(let i=0;i<60;i++){
     const q=(rnd()+t*(1.3+rnd()))%1,u=rnd(),r=k*(.12+u)*(.41+q*6);
     g.globalAlpha=.29*(1-q);g.strokeStyle='#c2dfeb';g.beginPath();
     g.ellipse(w*rnd(),Math.max(0,hz)+u*(h-Math.max(0,hz)),r,.21*r,0,0,TAU);g.stroke()
   }
 }
 g.restore()
}
function hangarReveal(g,o,hz,floor){
 const {w,h,az}=o,u=o.guide.time,k=fade(u,.015,.24),night=timeOfDay(o)==='night';
 if(hz<=0)return;
 const cx=w*(.5+.08*Math.cos(az)),half=w*(.012+.26*k),left=cx-half,right=cx+half;
 g.save();
 const top=Math.max(0,hz-.5*h);
 gradient(g,top,hz,...(night?['#0e1c33','#243453','#507091']:['#65829c','#bed5dc','#ffdb9f']));g.fillRect(left,top,2*half,hz-top);
 const y=hz-(.035+.025*k)*h;
 for(const s of [-1,1]){
   const p=cx+half*s;
   line(g,p,top,p,hz,'#132637',Math.max(3,w*.009));
   line(g,p-s*w*.004,top,p-s*w*.004,hz,'#c0dfed',w*.0025);
   for(let j=0;j<3;j++)glow(g,p+s*w*.01,hz-h*(.042+.047*j),h*.013,'#ffa553b3')
 }
 if(night)g.globalAlpha=.27;
 glow(g,cx,y,h*(.09+.23*k),night?'#b8d9ffc2':'#ffebbbbd');
 g.save();g.beginPath();g.moveTo(left,hz);g.lineTo(right,hz);g.lineTo(right+w*.26,floor+.45*h);g.lineTo(left-w*.32,floor+.45*h);g.closePath();g.clip();
 gradient(g,hz,floor+.45*h,'#ffe7b99e','#cbe7ed3c','#b9d5e500');g.fillRect(0,hz,w,h);
 g.restore();
 // Warm ground reflections and overhead light gradually meet in the doorway.
 if(!o.light){
   const rnd=random(72);
   for(let j=0;j<42;j++){
     const d=rnd(),x=cx+half*(rnd()*2-1);
     path(g,[[x,y],[x+2,y],[x+(x-cx)*1.9,h],[x+(x-cx)*1.8-w*d*.01,h]],'#ffe5b608')
   }
 }
 g.restore()
}
function sunrise(g,o,R,cx,cy){
 if(!o.guide?.intro||o.id!=='x-04')return;
 const u=o.guide.time,{w,h}=o;
 const strength=(1-fade(u,.18,.38)),phase=fade(u,0,.145);if(!strength)return;
 const x=w*(.73-.11*phase),edge=cy-Math.sqrt(R*R-(x-cx)**2),y=edge+(.025-.123*phase)*h;
 g.save();
 g.globalAlpha=.43*strength*(1-phase);g.fillStyle='#010918';g.fillRect(0,0,w,h);
 g.globalCompositeOperation='lighter';g.globalAlpha=strength*(.3+.7*phase);
 glow(g,x,edge,h*.39,'#f8864036');glow(g,x,y,h*.16,'#ffae6874');
 g.save();g.translate(x,y);g.scale(1,.055);glow(g,0,0,w*.39,'#ffcf8b65');g.restore();
 g.globalAlpha*=phase;glow(g,x,y,h*.049,'#fff3bcee');
 g.fillStyle='#fffadb';g.beginPath();g.arc(x,y,h*.0125,0,TAU);g.fill();g.restore()
}
function downwash(g,o,t,floor){
 if(o.light||o.still)return;
 const {w,h,x,f,pitch,az,extent,guide}=o,cs=Math.cos(az),sn=Math.sin(az);
 if(guide.suppressExterior||guide.drive||guide.movingLabel||guide.study)return;
 const rotor=o.id==='l-04',a=guide.time;
 const deck=!rotor&&guide.movie15;
 const slip=guide.slip;
 const amount=rotor?(1-fade(a,.25,.68)):fade(a,.48,.67)*(guide.intro?1-fade(a,.945,1):.88);
 if(!amount)return;
 const points=rotor?guide.anchors||[]:[[.077,0,0],[-.406,0,0]];
 const rnd=random(9824);
 for(const [u,,z] of points){
   const mx=u*extent[0]+(slip?.x||0),mz=z*extent[2]+(slip?.z||0)-u*extent[0]*(slip?.yaw||0);
   const vx=x+f*(cs*mx-sn*mz);
   const vy=floor+f*Math.sin(pitch)*(sn*mx+cs*mz);
   const unit=f*o.size,ring=rotor?.26:.19,life=rotor?.69:1.04;
   // Tattered curls build in each outflow, broaden and drift downwind.
   // Their parent follows the fan/nozzle or the individual rotor hub.
   if(o.pitch>0){
     const wet=guide.weather==='rain'||guide.weather==='mist';
     const tilt=Math.max(.08,Math.sin(pitch)),flecks=o.ultra?40:21;
     const gust=random(u<0?719:z<0?472:341);
     g.save();
     for(let j=0;j<flecks;j++){
       const q=(gust()+t*life*(.53+.14*gust()))%1;
       const phase=TAU*gust()+.74*q,drift=unit*.075*q*q;
       const radius=unit*(.025+ring*(.9+.3*gust())*Math.sqrt(q));
       const dx=vx+Math.cos(phase)*radius-drift;
       const dy=vy+Math.sin(phase)*tilt*radius-unit*.056*q*q*gust();
       const width=Math.min(w*.26,unit*(.041+.129*q));
       const height=width*(.23+.44*q+.26*tilt);
       g.globalAlpha=amount*(wet?.48:rotor||deck?.26:.34)*Math.sin(q*Math.PI);
       image(g,'clouds',dx-width*.5,dy-height*.63,width,height)
     }
     g.restore()
   }
   g.save();g.globalAlpha=.25*amount;
   for(let i=0;i<(o.ultra?53:27);i++){
     const q=(rnd()+t*life)%1,r=unit*(.035+ring*q),ang=rnd()*TAU;
     const y=vy+r*Math.sin(ang)*Math.max(.08,Math.sin(pitch))-.043*unit*q*q*rnd();
     const px=vx+r*Math.cos(ang)-q*q*unit*.065;
     const size=Math.min(h*.115,unit*(.018+.052*q));
     g.globalAlpha=.28*amount*Math.sin(Math.PI*q);
     glow(g,px,y,size,rotor||deck?'#d9f6ff90':'#f4d3a986')
   }
   g.restore()
 }
}
// A thin boundary layer hides the change from indoor to airborne
// rendering. It sits behind the model so the silhouette remains visible.
function cloudCrossing(g,o,t){
 const {w,h,guide}=o,u=guide.time;
 const b=o.id==='a-02',pass=b?fade(u,.186,.27)*(1-fade(u,.27,.37)):
   fade(u,.642,.728)*(1-fade(u,.728,.842));
 if(!pass)return;
 const night=timeOfDay(o)==='night',gold=timeOfDay(o)==='sunset';
 g.save();g.globalAlpha=pass;
 const colors=night?['#0d1b37','#334a64','#152945']:gold?['#775467','#f7c391','#926980']:['#5b849e','#c6d9df','#849fb1'];
 gradient(g,0,h,...colors);g.fillRect(0,0,w,h);
 const drift=(u-(b?.27:.728))*(b?2.7:1.9);
 image(g,'clouds',w*(-.43-drift),-h*.23,w*1.92,h*1.37,night?.21:.69);
 if(!o.light)image(g,'cumulus',w*(-.62-drift*2),h*(-.47+.23*Math.sin(t*.45)),w*2.2,h*1.73,night?.23:.76);
 g.restore()
}
// Slowly shifting rays and a layer of out-of-focus haze at the edge of
// a view give the camera depth. Keep the middle clear for the assembly.
function depthPass(g,o,kind,t,hz){
 const {w,h,guide,az,pitch}=o;
 if(o.light||o.still||!guide?.intro||guide.drive||guide.layer!=='surface'||guide.study||guide.follow||guide.cut||o.peel)return;
 const u=guide.time,enter=1-fade(u,.073,.33),exit=fade(u,.71,.97),sweep=enter+exit;
 if(!sweep)return;
 const wet=guide.weather==='mist'||guide.weather==='rain';
 const night=timeOfDay(o)==='night';
 const underside=kind==='underwater',hangar=kind==='hangar';
 if(!underside&&!hangar&&!['ground','sky','sea','runway'].includes(kind))return;
 g.save();
 const cx=w*(.38+.59*Math.sin(az-.35)),cy=underside?-.04*h:hangar?hz-.21*h:hz-.086*h;
 const cast=underside?'#95ffed':night?'#a4bcff':hangar?'#b7ddff':'#ffe3bf';
 g.globalAlpha=sweep*(underside?.53:hangar?.47:wet?.29:.22);
 if(cy>-.55*h){
   g.translate(cx,cy);g.rotate(-.15+.19*Math.sin(az));g.scale(1,1.55);
   glow(g,0,0,h*.45,cast+'67')
 }
 g.restore();
 if(guide.weather==='clear'||hangar||underside)return;
 // Passing clouds have a much faster apparent speed at the near edge.
 const moving=kind==='sky',sea=kind==='sea',width=1.56*w;
 const offset=w*(.065*Math.sin(az)+.038*Math.sin(t*.34));
 const drift=moving?.62:.25;
 const level=sea?.75:moving?.60:.81;
 g.save();g.globalAlpha=sweep*(moving?.31:wet?.33:.14)*(night?.41:1);
 image(g,'clouds',w*(-.36+drift*(enter-exit))+offset,h*(level+.08*Math.sin(pitch)) ,width,h*.67);
 g.restore()
}
function cameraFinish(g,o,kind,t){
 const {w,h}=o,u=o.guide.time,id=o.id;
 g.save();
 if(id==='a-02'&&u<.35){
   // Withhold the broad fill until the hangar doors part.
   g.globalAlpha=.52*(1-fade(u,0,.16));g.fillStyle='#030917';g.fillRect(0,0,w,h);
   g.globalAlpha=.44*(1-fade(u,.2,.26));
   glow(g,w*(.16+.74*fade(u,.01,.23)),h*.48,h*.5,'#9edfff60');
   // A gentle exposure change leaves the body visible at the threshold.
   g.globalAlpha=.095*fade(u,.2,.27)*(1-fade(u,.27,.35));g.fillStyle='#f8edcf';g.fillRect(0,0,w,h)
 }else if(id==='a-10'&&kind==='runway'){
   const hgt=o.size*(.19-.19*fade(u,.58,.94));
   downwash(g,o,t,o.y+Math.cos(o.pitch)*o.f*(.5*o.extent[1]+hgt))
 }else if(id==='l-04'&&kind==='sky'){
   downwash(g,o,t,o.y+.31*o.size*o.f*Math.cos(o.pitch))
 }else if(id==='s-05'&&kind==='sea'){
   const x=w*(.36+.36*Math.sin(o.az-1.1));
   glow(g,x,.29*h,.48*h,'#ffbd7c28')
 }else if(id==='x-04'&&kind==='runway'&&!o.still){
   const b=fade(u,.93,.95)*(1-fade(u,.95,1));
   if(b){
     const y=o.y+Math.cos(o.pitch)*o.f*.5*o.extent[1];
     g.globalAlpha=.49*b;
     image(g,'clouds',o.x-o.f*o.size*(.48+(u-.93)*4),y-.095*h,o.size*o.f*.52,.124*h)
   }
 }
 g.restore()
}

// A carrier landing illustration. All deck markings share the aircraft's
// orthographic camera and units. Coordinates are set dressing, not a plan
// of a particular ship. Keep the contact patch on the receiving plane.
function landingDeck(g,o,t,hz,floor,store){
 const {w,h,f,x,pitch,az,guide}=o;
 const light=timeOfDay(o),night=light==='night',dusk=light==='sunset';
 // Horizon shift under a descending, level camera. Paint the sea first so
 // the deck's actual edges, rather than a hard-coded screen band, reveal it.
 const horizon=Math.min(h*.69,Math.max(-.38*h,hz));
 airy(g,o,'sea',t,horizon);
 water(g,o,t,horizon);
 if(pitch<=.001||o.eye)return;
 const c=Math.cos(az),s=Math.sin(az),e=Math.sin(pitch);
 const dolly=24*(1-fade(guide.time,.59,.856));
 g.save();
 g.translate(x,floor);g.scale(f,f*e);g.rotate(az);g.translate(dolly,0);
 const deck=store.deck??=surface(1600,800);
 if(!store.lit||store.lit!==light){
   const u=20;store.lit=light;
   deck.save();deck.setTransform(u,0,0,u,800,400);
   const grd=deck.createLinearGradient(-11,-18,6,19);
   const colors=night?['#465362','#222d42','#0f1729']:dusk?['#ab968b','#5f5b66','#31384a']:['#8694a0','#526275','#2c3a4d'];
   colors.forEach((v,i)=>grd.addColorStop(i*.5,v));deck.fillStyle=grd;deck.fillRect(-40,-20,80,40);
   const rnd=random(614);
   for(let j=0;j<14000;j++){
     deck.fillStyle=rnd()<.5?'#07112819':'#c6ddf714';
     deck.fillRect(80*rnd()-40,40*rnd()-20,rnd()*.36,.031)
   }
   for(let z=-19;z<20;z+=2.5){
     line(deck,-40,z,40,z,'#161e3533',.046);
     for(let x=-38;x<40;x+=8){
       line(deck,x,z,x,z+2.5,'#1721383f',.035);
       for(let i=0;i<4;i++){
         deck.fillStyle='#1d2534ab';deck.beginPath();deck.arc(x+i*2,z+1,.076,0,TAU);deck.fill()
       }
     }
   }
   for(let i=-38;i<40;i+=5)line(deck,i,0,i+2.5,0,'#f2efe3c9',.204);
   for(const a of [-1,1]){
     line(deck,-40,a*11,40,a*11,'#17212f',.48);
     line(deck,-40,a*11,40,a*11,'#e5b759',.224);
     line(deck,-40,a*10.52,40,a*10.52,'#ece9dd',.14);
     for(let i=-24;i<37;i+=11)line(deck,i,a*11.12,i+.91,a*12.18,'#f1edde90',.33)
   }
   deck.strokeStyle='#f6f2dabc';deck.lineWidth=.18;
   deck.beginPath();deck.arc(0,0,6.68,0,TAU);deck.stroke();
   for(const x of [-2.8,2.8])line(deck,x,-3.4,x,3.4,'#f5f2dceb',.34);
   line(deck,-2.8,0,2.8,0,'#f5f2dcdb',.34);
   for(let i=0;i<130;i++){
     const z=(rnd()-.5)*6,x=rnd()*14-12;
     line(deck,x,z,x+2+rnd()*5,z+.09,'#0e1d2a1f',rnd()*.12)
   }
   deck.restore()
 }
 g.drawImage(deck.canvas,0,140,1600,520,-40,-13,80,26);
 line(g,-40,13,40,13,'#172632',1.18);
 line(g,-40,12.48,40,12.48,'#647689',.26);
 line(g,-40,-13,40,-13,'#324253',.46);
 line(g,-40,-12.84,40,-12.84,'#d8e6f7',.114);
 g.restore();
 for(let i=-36;i<40;i+=3){
   const px=x+f*(c*(i+dolly)+s*12.64),py=floor+e*f*(s*(i+dolly)-c*12.64);
   if(px<0||px>w||py<0||py>h)continue;
   const k=i%4?'#5bffdf':'#ffc564';
   glow(g,px,py,f*(night?.44:.23),k+'ae');glow(g,px,py,f*.076,'#fdfffaff')
 }
}
// A shallow wall jet curls outward where each stream meets the flight
// deck. Both emitters move with the airframe while the wind carries the
// spray aft. Keep all disturbances on the deck, away from the sea below.
function deckWash(g,o,t,floor){
 const {guide,f,x,extent,pitch,az}=o;
 if(pitch<=.014||o.eye||o.still||guide.suppressExterior||guide.drive||o.peel)return;
 const u=guide.time,press=fade(u,.622,.69)*(1-fade(u,.945,.996));
 if(!press)return;
 const tilt=Math.sin(pitch),cs=Math.cos(az),sn=Math.sin(az),slip=guide.slip;
 const pressure=.44+.56*fade(u,.72,.935);
 const rough=guide.weather==='rain'||guide.weather==='mist';
 const gust=rough?1.14:.81,count=o.light?12:o.ultra?64:36;
 g.save();g.lineCap='round';
 for(const center of [.077,-.406]){
   const x0=center*extent[0]+(slip?.x||0),z0=(slip?.z||0)-center*extent[0]*(slip?.yaw||0);
   const rnd=random(center>0?251:739),speed=center>0?.73:1;
   const at=(a,b,h)=>[x+f*(cs*a-sn*b),floor+f*(tilt*(sn*a+cs*b)-h*Math.cos(pitch))];
   for(let i=0;i<count;i++){
     const q=(rnd()+t*speed*(.71+.28*rnd()))%1,angle=TAU*rnd()+.24*q;
     const k=Math.sin(q*Math.PI),r=.53+(2.8+2.53*rnd())*Math.sqrt(q)*pressure;
     const drift=q*q*(1.8+rnd()),rise=q*q*rnd()*.51,width=.06+.39*rnd();
     const point=(d,a)=>at(x0+(r+d)*Math.cos(a)-drift,z0+(r+d)*Math.sin(a),rise);
     const p=point(0,angle);
     g.globalAlpha=gust*press*k*(.35+.38*pressure);
     line(g,...p,...point(width,angle+.014),'#d1e9f991',Math.max(.55,.016*f));
     if(i%3===0&&!o.light){
       g.globalAlpha=gust*press*k*.29;
       const arc=[p];
       for(let j=1;j<=4;j++)arc.push(point(width*.38*j,angle+.035*j));
       path(g,arc,'#d1edf9e0',Math.max(.8,f*.04))
     }
   }
 }
 g.restore()
}
function studioCurtain(g,o,sec){
 const {w,h}=o;
 g.save();
 const dim=.65*(1-fade(sec,0,5));
 g.globalAlpha=dim;g.fillStyle='#020612';g.fillRect(0,0,w,h);
 g.globalAlpha=.39*(1-fade(sec,4,9));
 glow(g,w*(.01+.95*fade(sec,0,8)),.48*h,h*.49,'#b8dcff83');
 g.restore()
}

export function sky(kind){
 const store={};
 function draw(g,o){
   const {w,h,f,pitch,guide,id,az}=o;
   const t=elapsed(o);
   // Preserve the forward-running fan and door choreography. The camera
   // follows the airframe as its shadow converges on the landing surface.
   if(guide?.intro&&id==='a-10')o={...o,groundOffset:guide.movie15?.sec<28?0:o.size*.19*(1-fade(guide.time,.58,.94))};
   const groundOffset=o.groundOffset||0;
   const arrival=kind==='orbit'&&id==='x-04'&&guide?smooth((guide.time-.62)/.13):0;
   const actual=setting(kind,o);
   const sea=actual==='sea',hangar=actual==='hangar',landing=guide?.movie15&&id==='a-10';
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
   if(actual==='hangar'&&!guide?.intro){
     studio(g,o,floor,store);
     edge(g,w,h);g.restore();return
   }
   if(actual==='orbit'){
     orbit(g,o,t);
     if(id==='x-04'&&guide)atmosphericPass(g,o,guide.time)
   }
   else if(actual==='underwater')underwater(g,o,t);
   else if(actual==='sky'){
     const skyLine=Math.min(.83*h,Math.max(h*.27,.73*h-h*.57*Math.sin(pitch)));
     hz=skyLine;
     airy(g,o,actual,t,skyLine);
     image(g,'clouds',-w*.29+w*.14*Math.sin(t*.14),skyLine,w*1.6,h*.74,.64)
   }else{
     if(landing&&!hangar)landingDeck(g,o,t,hz,floor,store);
     else if(hangar){
       if(hz>0){
         const H=Math.max(h*.76,hz);
         image(g,'hangar',-w*.35+w*.24*Math.sin(az),hz-H,w*1.7,H)
       }
     }else airy(g,o,actual,t,hz);
     if(sea)water(g,o,t,hz);else if(!landing||hangar)groundPlane(g,o,actual,t,hz,floor);
     if(actual==='runway'&&!landing&&!o.light)airfield(g,o,hz);
     if(hangar)clerestory(g,o,hz);
     if(hangar&&id==='a-02'&&guide?.intro)hangarReveal(g,o,hz,floor);
     if(hangar&&landing)hangarReveal(g,{...o,guide:{time:guide.movie15.sec/26}},hz,floor);
     if((!landing||hangar)&&!o.inspect&&!o.xray&&!o.spread&&(sea||hangar||actual==='night'||actual==='runway')){
       mirror(g,o,floor,store,sea)
     }
     contact(g,o,floor,store,sea);
     if(landing&&!hangar)deckWash(g,o,t,floor);
     if(guide?.intro&&id==='a-10'&&groundOffset<1&&!o.inspect&&!o.eye&&pitch>0){
       const project=projector(o);
       for(const [x,z,s] of [[4.35,0,.42],[-1.7,1.6,.56],[-1.7,-1.6,.56]]){
         const p=project(x,-o.extent[1]*.5-groundOffset,z);
         g.save();g.translate(...p);g.scale(1,Math.max(.19,Math.sin(pitch)));
         g.globalAlpha=.89*fade(guide.time,.82,.94);glow(g,0,0,f*s,'#01050bfa');g.restore()
       }
     }
     if(hull&&!o.inspect&&!o.xray&&!o.spread&&pitch>0&&!o.eye)wake(g,o,floor,t)
   }
   if(guide?.intro&&(id==='a-02'||id==='l-04')&&!o.inspect&&!o.spread&&!o.xray&&!guide.cut){
     cloudCrossing(g,o,t)
   }
   if(arrival>0&&arrival<1){
     const mix=Math.sin(Math.PI*arrival);
     g.save();g.globalAlpha=mix;
     gradient(g,0,h,'#8fb0d1','#d7edfc','#7892ad');g.fillRect(0,0,w,h);
     image(g,'clouds',-w*arrival,0,w*2,h);g.restore()
   }
   if(sea&&guide&&timeOfDay(o)==='studio'){
     const k=smooth((guide.time-.43)/.57);
     gradient(g,0,h*.81,'rgba(243,164,100,'+k*.28+')','rgba(79,85,131,'+k*.14+')','rgba(26,46,75,'+k*.17+')');
     g.fillRect(0,0,w,h)
   }
   if(!o.inspect&&!o.spread&&!o.xray){
     depthPass(g,o,actual,t,hz);
     if(guide&&presentation(id)==='Surface study')sweepLight(g,o,actual);
     const animation=exterior(o);
     if(animation){
       const stage=guide?o:{...o,guide:animation},clock=guide?t:animation.time*16;
       if(id==='a-02'&&actual==='sky')condensation(g,stage,clock);
       if(hull)breakingWake(g,stage,floor,clock);
       if(actual==='ground'||actual==='underwater')particles(g,stage,actual,clock)
     }
     haze(g,o,t,hz,actual);
     if(airState(o,actual).rain)drops(g,o,o.still?0:t,true,actual,hz)
   }
   grading(g,o,actual,hz);
   if(landing&&Math.abs(guide.movie15.sec-28)<1.18){
     g.save();g.globalAlpha=1-fade(Math.abs(guide.movie15.sec-28),0,1.18);
     gradient(g,0,h,'#213756','#8ca8bf','#49637f');g.fillRect(0,0,w,h);
     g.restore()
   }
   edge(g,w,h);g.restore()
 }
 function after(g,o){
   const animation=exterior(o);
   if(animation&&o.id==='l-04')bladeSweep(g,o,animation);
   if(kind==='hangar'&&!o.guide?.intro)return;
   if(o.inspect||o.xray||o.spread||o.guide?.cut||o.peel)return;
   const {w,h}=o,t=elapsed(o),actual=setting(kind,o);
   const {humidity,rain}=airState(o,actual);
   if(o.guide?.intro)cameraFinish(g,o,actual,t);
   if(o.id==='a-10'&&o.guide?.movie15&&actual==='hangar')studioCurtain(g,o,t);
   if(animation){
     const stage=o.guide?o:{...o,guide:animation},clock=o.guide?t:animation.time*16;
     if(o.id==='a-10'&&actual==='runway'){
       heatShimmer(g,stage,clock,store);
       if(!animation.intro)downwash(g,stage,clock,o.y+o.f*Math.cos(o.pitch)*(.5*o.extent[1]+(o.groundOffset||0)))
     }
     if(o.id==='l-04'&&actual==='sky'){
       if(!animation.intro)downwash(g,stage,clock,o.y+.31*o.size*o.f*Math.cos(o.pitch));
       bladeMist(g,stage,clock)
     }
   }
   if(animation&&actual==='sea'&&(o.id==='s-05'||o.id==='p-18'))deckVapor(g,o.guide?o:{...o,guide:animation});
   if(humidity>.25&&actual!=='orbit'){
     g.save();g.globalAlpha=(humidity-.25)*.28;
     gradient(g,0,h,'#c0d8e300','#b4d1e2a3','#f4f9f819');g.fillRect(0,0,w,h);
     if(!o.light&&!o.still)image(g,'clouds',w*(-.46+.27*Math.sin(.12*t)),h*.29,w*1.9,h*.8,.62);
     g.restore()
   }
   if(rain)drops(g,o,o.still?0:t,false,actual,0);
   if(kind==='underwater'){
     g.save();gradient(g,0,h,'#89eef91b','#0727430e','#081f3626');g.fillRect(0,0,w,h);
     if(!o.light)plankton(g,o,t);g.restore()
   }else if(kind==='sea'&&o.finish===7){
     const floor=o.y+Math.cos(o.pitch)*o.f*(.34*o.extent[1]+o.groundOffset);
     spray(g,o,floor,t)
   }
 }
 return {draw,compass:(g,o)=>compass(g,o,o.y+Math.cos(o.pitch)*o.f*(o.extent[1]*.5+o.groundOffset)),after}
}
