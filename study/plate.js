/* Draw on demand from the same data used by the 3D viewer.
   Orthographic views share a scale. The angled inset is independently fitted. */
import {getModel,surface,graphics} from './view.js?v=16';

export async function plate(ctx,item,active){
 const data=await getModel(ctx.id);
 if(!active())return;
 const [L,H,W]=data.extent;
 const metric=window.__unitsMode?window.__unitsMode()==='met':ctx.read('metric',false);
 const unit=metric?1:.3048;
 const fmt=v=>+(v/unit).toPrecision(3)+(metric?' m':' ft');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 1440 900');svg.setAttribute('role','img');
 svg.setAttribute('aria-label','Views of '+(item.subject||item.name)+' · Length '+fmt(L)+', width '+fmt(W)+', height '+fmt(H));
 function el(tag,attrs,text){
   const n=document.createElementNS(svg.namespaceURI,tag);
   for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
   if(text)n.textContent=text;svg.append(n);return n;
 }
 function label(x,y,t,size=20,c='#a2cee8',anchor='start'){
   const n=el('text',{x,y,fill:c,'text-anchor':anchor},t);
   n.style.cssText='font:600 '+size+'px ui-monospace,Consolas,monospace;letter-spacing:1px;fill:'+c;
 }
 function line(x,y,X,Y,stroke='#33546c',dash=''){
   el('path',{d:'M'+x+' '+y+'L'+X+' '+Y,stroke,'stroke-width':1.5,'stroke-dasharray':dash||'none'});
 }
 const px=Math.min(762/L,428/W,502/(W+H),280/H),split=428+(W-H)*px/2;
 const top=149+(split-149)/2,base=split+52+(758-split-52)/2;
 const amber='#ffd07a',white='#e5f5ff';
 el('rect',{x:22,y:18,width:1396,height:864,fill:'#0b2135',stroke:'#6188a3','stroke-width':2});
 for(let i=60;i<1410;i+=40)line(i,99,i,807,'#12304a');
 for(let i=140;i<800;i+=40)line(23,i,1417,i,'#12304a');
 line(22,99,1418,99);line(22,807,1418,807);line(900,99,900,807);line(22,split,1418,split);
 label(50,68,ctx.id.toUpperCase()+'   /   '+(item.subject||item.name).slice(0,53),27,white);
 label(1390,66,'ATLAS    /    MODEL VIEWS',19,amber,'end');
 // Keep witness lines outside the projected object and reserve space for the title.
 const lhs=460-L*px/2,rhs=460+L*px/2,wt=W*px/2;
 function dimension(a,b,y,t){
   const mid=(a+b)/2,space=t.length*7+10;
   for(const x of [a,b])line(x,y-7,x,y+7,amber);
   if(b-a>2*space+12){line(a,y,mid-space,y,amber);line(mid+space,y,b,y,amber)}
   label(mid,y+6,t,17,amber,'middle');
 }
 dimension(lhs,rhs,124,fmt(L));
 if(W*px>120)dimension(1159-wt,1159+wt,782,fmt(W));
 label(47,131,'01   PLAN');label(927,131,'02   ANGLED VIEW   /   FITTED',18);
 label(47,split+34,'03   SIDE');label(927,split+34,'04   FRONT');
 for(const [x,cx,X,cy] of [[53,460,866,top],[53,460,866,base],[931,1159,1387,base]]){
   line(x,cy,X,cy,'#43738a','10 5 2 5');
   line(cx,cy-31,cx,cy+31,'#43738a','8 4');
 }
 const mark=item.estimate||!item.ft;
 label(48,854,(mark?'EST.  ':'MODEL   ')+'L  '+fmt(L)+'     W  '+fmt(W)+'     H  '+fmt(H),23,mark?amber:white);
 const approx=235/px/unit,mag=10**Math.floor(Math.log10(approx));
 const tick=mag*([5,2,1].find(v=>v<=approx/mag)||1),end=1381,start=end-px*tick*unit;
 label(start-24,854,fmt(tick*unit),20,white,'end');
 label(1381,828,'ORTHOGRAPHIC SCALE',13,'#a2cee8','end');line(start,848,end,848,white);for(let i=0;i<=4;i++){const x=start+(end-start)*i/4;line(x,838,x,858,white)}
 const {T,renderer,project,canvas}=await graphics();
 let m;
 try{
   if(!active())return;
   const max=Math.hypot(L,H,W);let scene;
   if(renderer){
     renderer.autoClear=false;renderer.setClearColor(0,0);renderer.setPixelRatio(innerWidth<650?1:1.5);renderer.setSize(1440,900,false);renderer.clear();
     scene=new T.Scene();
     m=surface(T,data);m.mode(true,null,false);scene.add(m.group);
     scene.add(new T.HemisphereLight(0xf0fbff,0x97c8ff,2.55));
     const key=new T.DirectionalLight(0xcdebff,2.4);key.position.set(3,6,4);scene.add(key);
   }else{canvas.width=1440;canvas.height=900}
   function plot(x,y,w,h,dir,u,scale){
     if(!renderer)return project(canvas,data,x,y,w,h,scale,Math.atan2(dir[0],dir[2]),Math.asin(dir[1]/Math.hypot(...dir)),{blue:true});
     const cam=new T.OrthographicCamera(-w/(2*scale),w/(2*scale),h/(2*scale),-h/(2*scale),max*.01,max*5);
     cam.position.set(...dir).setLength(max*2);cam.up.set(...u);cam.lookAt(0,0,0);
     renderer.setViewport(x-w/2,900-y-h/2,w,h);renderer.render(scene,cam);
   }
   plot(460,top,812,split-149,[0,1,0],[0,0,-1],px);
   plot(460,base,812,706-split,[0,0,1],[0,1,0],px);
   plot(1159,base,474,706-split,[1,0,0],[0,1,0],px);
   plot(1159,top,474,split-149,[.66,.44,1],[0,1,0],Math.min(456,split-165)/max);
   const img=el('image',{x:0,y:0,width:1440,height:900,href:canvas.toDataURL()});
   img.style.mixBlendMode='screen';
   if(img.decode)await img.decode().catch(()=>{});
 }finally{
   m?.dispose();renderer?.dispose();renderer?.forceContextLoss();
 }
 return svg;
}
