// Orthographic globe. Each visible point is on the unit sphere. The
// equirectangular land mask is the same local Natural Earth file as the map.
const radians=Math.PI/180,tau=2*Math.PI;
const clamp=(value,a,b)=>Math.max(a,Math.min(b,value));
const wrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
const node=(tag,cls,text)=>{
 const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;return e
};
const button=(text,label,click)=>{
 const b=node('button','',text);b.type='button';b.ariaLabel=label;b.title=label;b.onclick=click;return b
};
const vector=({lon,lat})=>[Math.cos(lat*radians)*Math.sin(lon*radians),Math.sin(lat*radians),Math.cos(lat*radians)*Math.cos(lon*radians)];
function center(members){
 const [x,y,z]=members.map(vector).reduce((p,q)=>p.map((v,i)=>v+q[i]),[0,0,0]);
 return [Math.atan2(x,z),Math.atan2(y,Math.hypot(x,z))]
}
let texture;
function coastlines(){
 if(texture)return texture;
 const file=new Image();
 file.src='/atlas/study/land.svg';
 texture=file.decode().then(()=>{
   const c=document.createElement('canvas');c.width=2880;c.height=1440;
   const g=c.getContext('2d');g.drawImage(file,0,0,c.width,c.height);
   const pixels=g.getImageData(0,0,c.width,c.height).data;
   // Keep only land coverage and the brighter strokes of the coastline.
   const mask=new Uint8Array(c.width*c.height);
   for(let i=0;i<mask.length;i++)mask[i]=Math.min(255,pixels[i*4+3]*(.69+Math.max(0,pixels[i*4]-36)/130));
   return {mask,w:c.width,h:c.height}
 }).catch(error=>{texture=null;throw error});
 return texture
}

export function globe(host,select,unavailable){
 const screen=node('canvas','mx-sphere'),tools=node('div','mx-sphere-tools'),menu=node('div','mx-sphere-menu');
 const hint=node('small','mx-sphere-hint','Drag to rotate · Select a marker to explore');
 const canvas=screen.getContext('2d'),surface=document.createElement('canvas'),g=surface.getContext('2d');
 if(!canvas||!g)throw Error('Canvas unavailable');
 screen.tabIndex=0;screen.setAttribute('role','application');
 screen.ariaLabel='Interactive globe of program origins';
 screen.setAttribute('aria-description','Rotate with arrow keys. Plus and minus zoom. Enter selects the nearest marker. Home returns to the chosen origin. The country menu lists all results.');
 const status=node('div','mx-sphere-status');status.setAttribute('role','status');
 menu.hidden=true;
 host.append(screen,tools,menu,status,hint);
 let origins=[],chosen=null,lon=0,lat=0,zoom=1,drag=null,turn=null,hover=null,targets=[],mask,disposed=false,active=false,frame=0;
 let width=0,height=0,radius=0,cx=0,cy=0,cacheKey='';
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const plus=button('+','Zoom in',()=>magnify(1.35)),minus=button('−','Zoom out',()=>magnify(1/1.35));
 tools.append(plus,minus,button('Center','Center selected origin',()=>recenter(true)));
 function schedule(){
   if(!frame&&active&&!disposed)frame=requestAnimationFrame(draw)
 }
 function hideMenu(focus=false){menu.hidden=true;menu.replaceChildren();if(focus)screen.focus({preventScroll:true})}
 function magnify(step){
   hideMenu();zoom=clamp(zoom*step,1,3.5);turn=null;hover=null;
   plus.disabled=zoom>=3.5;minus.disabled=zoom<=1;schedule()
 }
 function recenter(animated){
   if(!chosen)return;
   hideMenu();hover=null;zoom=1;plus.disabled=false;minus.disabled=true;
   const [a,b]=center(chosen.members);
   if(animated&&!reduced.matches&&Math.abs(wrap(a-lon))+Math.abs(b-lat)>.01){
     turn={t:performance.now(),lon,lat,delta:wrap(a-lon),to:b}
   }else{lon=a;lat=b;turn=null}
   schedule()
 }

 // Use a smaller raster during a gesture. Restore the detailed coastlines on
 // release. Hover and keyboard selection reuse the last shaded hemisphere.
 function shade(size){
   const key=[size,lon,lat,zoom].join('/');
   if(cacheKey===key)return;
   cacheKey=key;
   surface.width=surface.height=size;
   const out=g.createImageData(size,size),data=out.data;
   const {mask:land,w,h}=mask,cos=Math.cos(lat),sin=Math.sin(lat);
   const du=w/tau,dv=h/Math.PI,u0=w/2+lon*du;
   for(let j=0;j<size;j++){
     const y=1-(2*j+1)/size,ys=1-y*y;
     for(let i=0;i<size;i++){
       const x=(2*i+1)/size-1,z2=ys-x*x;if(z2<=0)continue;
       const z=Math.sqrt(z2),dy=y*cos+z*sin,dz=z*cos-y*sin;
       let u=Math.floor(u0+du*Math.atan2(x,dz));
       if(u<0)u+=w;else if(u>=w)u-=w;
       const v=clamp(Math.floor(h/2-dv*Math.asin(clamp(dy,-1,1))),0,h-1);
       const terrain=land[v*w+u]/176;
       const light=.42+.58*Math.max(0,-.38*x+.47*y+.8*z);
       const edge=1-z,glow=edge*edge*edge;
       const idx=(i+j*size)*4;
       data[idx]=(11+terrain*45)*light+28*glow;
       data[idx+1]=(49+terrain*76)*light+98*glow;
       data[idx+2]=(79+terrain*68)*light+131*glow;
       data[idx+3]=Math.min(255,z2*size*116)
     }
   }
   g.putImageData(out,0,0)
 }

 function draw(now){
   frame=0;if(disposed||!active||!mask||!chosen||!screen.clientWidth)return;
   if(turn){
     const f=Math.min(1,Math.max(0,(now-turn.t)/400)),s=f*f*(3-2*f);
     lon=wrap(turn.lon+turn.delta*s);lat=turn.lat+(turn.to-turn.lat)*s;
     if(f===1)turn=null;else schedule()
   }
   const dpr=Math.min(2,devicePixelRatio||1);
   width=screen.clientWidth;height=screen.clientHeight;
   if(screen.width!==Math.round(width*dpr)||screen.height!==Math.round(height*dpr)){
     screen.width=Math.round(width*dpr);screen.height=Math.round(height*dpr)
   }
   canvas.setTransform(dpr,0,0,dpr,0,0);canvas.clearRect(0,0,width,height);
   const c=canvas,base=Math.min(width*.455,height*.456);
   radius=base*zoom;cx=width/2;cy=height/2;
   const a=Math.sin(lon),b=Math.cos(lon),s=Math.sin(lat),t=Math.cos(lat);
   function project([x,y,z]){
     const f=x*a+z*b;
     return [cx+radius*(x*b-z*a),cy-radius*(y*t-f*s),f*t+y*s]
   }
   function circle(x,y,r,fill,stroke,weight=1){
     c.beginPath();c.arc(x,y,r,0,tau);
     if(fill){c.fillStyle=fill;c.fill()}
     if(stroke){c.strokeStyle=stroke;c.lineWidth=weight;c.stroke()}
   }
   function curve(fn,steps){
     let open=false;
     for(let i=0;i<=steps;i++){
       const [x,y,z]=project(fn(i/steps));
       if(z<=0){open=false;continue}
       if(open)c.lineTo(x,y);else c.moveTo(x,y);
       open=true
     }
   }
   shade(Math.min(turn||drag?380:1100,Math.ceil(radius*dpr*2)));
   c.save();c.shadowColor='#3375a0';c.shadowBlur=22;
   c.drawImage(surface,cx-radius,cy-radius,2*radius,2*radius);
   c.restore();
   c.beginPath();
   for(let x=-180;x<180;x+=30)curve(u=>vector({lon:x,lat:180*u-90}),120);
   for(let y=-75;y<=75;y+=15)curve(u=>vector({lon:360*u,lat:y}),192);
   c.strokeStyle='rgba(174,219,239,.22)';c.lineWidth=.75;c.stroke();
   circle(cx,cy,radius,null,'#8bbcd5',.85);
   // Great-circle links represent membership in the selected partnership.
   const points=chosen.members.map(vector);
   c.beginPath();
   for(let i=1;i<points.length;i++)curve(u=>{
     const p=points[0].map((v,j)=>v*(1-u)+points[i][j]*u),n=Math.hypot(...p);
     return p.map(value=>value/n)
   },100);
   c.save();c.setLineDash([4,4]);c.lineWidth=1.6;c.strokeStyle='#ffcf76';c.stroke();c.restore();
   targets=[];
   const pins=new Map();
   for(const group of origins)for(const member of group.members){
     const [x,y,z]=project(vector(member));
     if(z<=0||x<0||y<0||x>width||y>height)continue;
     const p=pins.get(member.key)||{x,y,member,groups:[],selected:false};
     p.groups.push(group);
     if(group.key===chosen.key)p.selected=true;
     pins.set(member.key,p)
   }
   targets=[...pins.values()].sort((p,q)=>+p.selected-+q.selected);
   for(const {x,y,selected,member} of targets){
     const hot=hover===member.key,color=selected?'#ffd182':'#c3f0ff';
     circle(x,y,selected?13:9,selected?'#ffcc682e':'#6bc6ff22',selected||hot?color:null);
     circle(x,y,selected?6:hot?5:3.9,color,'#04182a',1.7)
   }
   const labels=hover?targets.filter(p=>p.member.key===hover):targets.filter(p=>p.selected);
   c.font='600 12px system-ui';c.textAlign='center';c.textBaseline='middle';
   let prior=[];
   for(const {x,y,member,selected} of labels){
     const text=member.name,half=c.measureText(text).width/2+8;
     const lx=clamp(x,half+5,width-half-5);
     let ly=y>height*.76?y-32:y+32;
     if(prior.some(p=>Math.abs(lx-p.x)<half+p.half&&Math.abs(ly-p.y)<27))ly=y-32;
     ly=clamp(ly,17,height-17);prior.push({x:lx,y:ly,half});
     const color=selected?'#ffd182':'#c3f0ff';
     c.beginPath();c.moveTo(x,y+(ly<y?-10:10));c.lineTo(lx,ly);c.strokeStyle=color;c.stroke();
     c.fillStyle='#061b2df5';c.beginPath();c.roundRect(lx-half,ly-12,2*half,24,6);c.fill();
     c.fillStyle=color;c.fillText(text,lx,ly+1)
   }
   screen.dataset.ready='true'
 }

 function pick(x,y,nearest=false){
   const hits=targets.map(p=>({...p,d:Math.hypot(p.x-x,p.y-y)})).sort((a,b)=>a.d-b.d);
   const choices=new Map();
   for(const p of hits){
     if(p.d>(nearest?hits[0].d+3:14))break;
     for(const group of p.groups)choices.set(group.key,group)
   }
   if(!choices.size){status.textContent='No origin here. Rotate the globe or choose from the country list.';return}
   if(choices.size===1){select(choices.keys().next().value);return}
   hideMenu();menu.append(node('strong','','Choose an origin'));
   for(const group of choices.values())menu.append(button(group.title+' · '+group.count,group.title,()=>{hideMenu(true);select(group.key)}));
   menu.append(button('Cancel','Cancel',()=>hideMenu(true)));
   menu.hidden=false;menu.querySelector('button').focus({preventScroll:true})
 }
 function locate(event){
   const rect=screen.getBoundingClientRect();
   return [event.clientX-rect.left,event.clientY-rect.top]
 }
 screen.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   const [x,y]=locate(e);
   hideMenu();turn=null;hover=null;
   drag={id:e.pointerId,x,y,lon,lat,moved:false};
   screen.setPointerCapture(e.pointerId)
 };
 screen.onpointermove=e=>{
   const [x,y]=locate(e);
   if(!drag){
     const near=targets.map(p=>({key:p.member.key,d:Math.hypot(x-p.x,y-p.y)})).sort((a,b)=>a.d-b.d)[0];
     const key=near&&near.d<13?near.key:null;
     if(hover!==key){hover=key;screen.style.cursor=hover?'pointer':'';schedule()}
     return
   }
   if(drag.id!==e.pointerId||!radius)return;
   const dx=x-drag.x,dy=y-drag.y;
   if(!drag.moved&&Math.hypot(dx,dy)<4)return;
   drag.moved=true;
   lon=wrap(drag.lon-dx*1.4/radius);lat=clamp(drag.lat+dy*1.4/radius,-Math.PI/2,Math.PI/2);
   screen.style.cursor='grabbing';schedule()
 };
 screen.onpointerleave=()=>{hover=null;schedule()};
 screen.onpointerup=e=>{
   if(e.pointerId!==drag?.id)return;
   const click=!drag.moved;drag=null;screen.style.cursor='';
   if(click)pick(...locate(e));
   schedule()
 };
 screen.onlostpointercapture=screen.onpointercancel=e=>{
   if(e.pointerId===drag?.id){drag=null;screen.style.cursor='';schedule()}
 };
 menu.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hideMenu(true)}};
 screen.onkeydown=e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   const d=(e.shiftKey?28:10)*radians/zoom;
   switch(e.key){
     case 'ArrowLeft':lon=wrap(lon-d);break;
     case 'ArrowRight':lon=wrap(lon+d);break;
     case 'ArrowUp':lat=Math.min(Math.PI/2,lat+d);break;
     case 'ArrowDown':lat=Math.max(-Math.PI/2,lat-d);break;
     case '+':case '=':magnify(1.35);break;
     case '-':magnify(1/1.35);break;
     case '0':case 'Home':recenter(false);break;
     case 'Enter':case ' ':pick(cx,cy,true);break;
     default:return
   }
   if(e.key.startsWith('Arrow')){
     hover=null;turn=null;hideMenu();schedule();
     const p=origins.flatMap(group=>group.members).map(m=>[m.name,vector(m)]).map(([name,v])=>[name,v[0]*Math.sin(lon)*Math.cos(lat)+v[1]*Math.sin(lat)+v[2]*Math.cos(lon)*Math.cos(lat)]).sort((a,b)=>b[1]-a[1])[0];
     status.textContent=p?.[1]>0?'Nearest visible origin is '+p[0]+'. Press Enter to select.':'No origins in this hemisphere.'
   }
   e.preventDefault();e.stopPropagation()
 };
 const observer=new ResizeObserver(schedule);observer.observe(screen);
 coastlines().then(data=>{if(!disposed){mask=data;schedule()}}).catch(()=>{if(!disposed)unavailable()});
 return {
   update(groups,key,enabled){
     const animate=!!chosen&&active&&chosen.key!==key;
     origins=groups;active=enabled;chosen=groups.find(a=>a.key===key);
     if(!chosen||!active)return;
     screen.ariaLabel='Globe of program origins. '+chosen.title+', '+chosen.count+' '+(chosen.count===1?'exhibit':'exhibits')+'.';
     status.textContent=screen.ariaLabel;
     recenter(animate)
   },
   dispose(){
     disposed=true;cancelAnimationFrame(frame);observer.disconnect();
     host.replaceChildren()
   }
 }
}
