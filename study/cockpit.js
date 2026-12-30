// Schematic forward view. Project the rim, coaming, dash and glazing
// from a common eye point. All indications below are animation cues.
import {sky} from './environment.js?v=19';
const TAU=2*Math.PI;
const smooth=t=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x)};
const mint='#97ffdd',ice='#a5e6fa',amber='#ffc880';
function line(g,a,b,color,width=1){
 g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()
}
function panel(g,points,c,border){
 g.beginPath();for(const pt of points)g.lineTo(...pt);
 g.closePath();g.fillStyle=c;g.fill();
 if(border){g.strokeStyle=border;g.lineWidth=1;g.stroke()}
}
function shade(g,y1,y2,...tones){
 const gr=g.createLinearGradient(0,y1,0,y2);
 tones.forEach((c,i)=>gr.addColorStop(i/(tones.length-1),c));return gr
}
function text(g,label,x,y,size,color=ice,align='center'){
 g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';
 g.font='600 '+size+'px ui-monospace,monospace';g.fillText(label,x,y)
}
function strip(g,pts,a,b,color){
 for(let i=1;i<pts.length;i++)panel(g,[a(pts[i-1]),a(pts[i]),b(pts[i]),b(pts[i-1])],color)
}
function glassFlare(g,cx,cy,r,warm){
 if(r<1)return;
 const k=g.createRadialGradient(cx,cy,0,cx,cy,r),color=warm?'#ffda8f':'#ace7fc';
 k.addColorStop(0,color+'c0');k.addColorStop(.19,color+'63');k.addColorStop(1,color+'00');
 g.fillStyle=k;g.fillRect(cx-r,cy-r,r*2,r*2)
}
function forward(g,w,h,t,id,bank,skyScene){
 const ground=id==='a-10'||id==='l-04',hover=id==='a-10';
 const airborne=hover?smooth((t-.53)/.33):smooth((t-.04)/.34);
 const rise=airborne*(hover?.05:.19);
 g.save();g.translate(w/2,h*.43);g.rotate(-bank);
 // Bypass the exterior observer's view. Look down the runway from an
 // elevated, tilted seat. Paint its moving markers at real perspective depth.
 const unit=Math.max(w,h),ww=unit*1.6,hh=unit*1.8;
 if(ground){
   const hz=h*(rise+.015*Math.sin(t*TAU)),speed=hover?.12*t:Math.pow(t,2)*3.6;
   g.translate(0,hz);
   g.fillStyle=shade(g,-unit,0,'#143655','#6997b5','#ffdfb3');g.fillRect(-unit,-unit,unit*2,unit);
   const sun=g.createRadialGradient(w*.21,-h*.145,0,w*.21,-h*.145,h*.36);
   sun.addColorStop(0,'#fff8db');sun.addColorStop(.04,'#fff4ce94');sun.addColorStop(1,'#ffc47d00');
   g.fillStyle=sun;g.fillRect(-unit,-unit,unit*2,unit);
   const a=h*(.105+rise*3.6);
   const p=(x,z)=>[x*h/Math.max(.08,z),a/Math.max(.08,z)];
   g.fillStyle=shade(g,0,unit,'#7a8781','#535c48','#666655');g.fillRect(-unit,0,2*unit,unit);
   const drift=t*(hover?.012:.026);
   for(let j=-28;j<28;j++){
     const x=(j*.06-drift)*unit;
     const roof=h*(.011+.029*Math.sin(7.7*j)**2);
     g.fillStyle='#4a5d65aa';g.fillRect(x,-roof,.065*unit,roof);
     g.fillStyle='#d0e7e2aa';g.fillRect(x,-roof,.055*unit,1)
   }
   panel(g,[p(-.56,65),p(.56,65),p(.56,.08),p(-.56,.08)],shade(g,0,h,'#7c8690','#434c58','#263140'));
   for(const s of [-1,1]){
     panel(g,[p(s*.49,65),p(s*.51,65),p(s*.51,.08),p(s*.49,.08)],'#dde1d4cc');
     for(let j=0;j<40;j++){
       const z=.2+((40+j-speed)%40)*.38,[x,y]=p(s*.532,z);
       if(z<3.4&&y<h*.57)glassFlare(g,x,y,Math.min(.027*h,7/z),j%3===0);
       g.fillStyle=j%3?'#b6d7ff':'#ffee9f';g.fillRect(x,y,2+2/z,1+1/z)
     }
   }
   for(let j=0;j<22;j++){
     const z=.18+((22+j-speed)%22)*.6;
     panel(g,[p(-.009,z),p(.009,z),p(.009,z+.27),p(-.009,z+.27)],'#f1ebe0da')
   }
   g.fillStyle=shade(g,0,h*.115,'#ffd8a955','#ffd8a900');g.fillRect(-unit,0,2*unit,h*.12)
 }else if(id==='a-23'){
   // Keep the external-vision illustration readable against a bright sky.
   // The same rolling terrain is visible in the feed and side windows.
   g.fillStyle=shade(g,-h*.59,h*.04,'#1d445f','#85bad1','#ffe0b5');
   g.fillRect(-unit,-unit,2*unit,2*unit);
   glassFlare(g,w*.167,-h*.129,.105*h,true);
   for(let j=0;j<5;j++){
     g.beginPath();g.moveTo(-unit,unit);
     for(let i=-80;i<=80;i++){
       const z=i*.096+6*j+t*(.36+j*.48),x=i*unit/80;
       const y=h*(-.074+j*.065+.044*Math.sin(z)+.019*Math.sin(3.15*z)+.009*Math.cos(7*z));
       g.lineTo(x,y)
     }
     g.lineTo(unit,unit);g.closePath();
     g.fillStyle=['#92a7a9','#738e96','#597782','#395766','#243b4b'][j];g.fill()
   }
 }else{
   g.translate(-ww*.5,-hh*.52);
   skyScene.draw(g,{w:ww,h:hh,extent:[1,1,1],x:ww*.5,y:hh*.5,f:h,az:t*.84,pitch:.44+.065*Math.sin(TAU*t),size:1,id,guide:{time:t}})
 }
 g.restore()
}
function radial(g,cx,cy,r,t,tilt){
 g.save();g.translate(cx,cy);g.beginPath();g.arc(0,0,r,0,TAU);g.clip();g.rotate(-tilt);
 g.translate(0,r*.118*Math.sin(t*TAU*1.5));
 g.fillStyle=shade(g,-r,0,'#14364f','#36779a');g.fillRect(-r,-1.2*r,2*r,1.2*r);
 g.fillStyle=shade(g,0,r,'#896940','#453629');g.fillRect(-r,0,2*r,1.2*r);
 line(g,[-r,0],[r,0],'#d5eff3',1.2);
 for(let j=-4;j<=4;j++)if(j)line(g,[-r*.25,j*r*.205],[r*.25,j*r*.205],'#d9e5e4',1);
 g.restore();g.beginPath();g.arc(cx,cy,r,0,TAU);g.strokeStyle='#85ccda';g.lineWidth=1;g.stroke();
 for(let j=-9;j<=9;j++){
   const a=j*.16,dir=[Math.sin(a),-Math.cos(a)],q=j%3?.89:.82;
   line(g,[cx+dir[0]*r,cy+dir[1]*r],[cx+dir[0]*r*q,cy+dir[1]*r*q],ice)
 }
 const pointer=tilt+.078*Math.sin(t*TAU);
 g.save();g.translate(cx,cy);g.rotate(pointer);
 panel(g,[[-r*.071,-r*.813],[0,-r*.973],[r*.071,-r*.813]],amber);g.restore();
 line(g,[cx-r*.68,cy],[cx-r*.23,cy],amber,2);line(g,[cx+r*.23,cy],[cx+r*.68,cy],amber,2)
}
function indicators(g,x,y,w,h,t,id,bank){
 const r=Math.min(w*.14,h*.37),font=Math.max(8,Math.min(h*.1,w*.034)),c=x+w*.5;
 g.fillStyle='#061723';g.fillRect(x,y,w,h);
 radial(g,c,y+h*.545,r,t,bank);
 const cue=id==='a-10'?(t<.34?'INLET':t<.68?'CONVERT':'LIFT'):
   id==='l-04'?(t<.32?'LIFT':t<.72?'CONVERT':'CRUISE'):id==='a-23'?'XVS':'FLIGHT';
 text(g,cue,c,y+h*.091,font,mint);
 for(const side of [-1,1]){
   const l=x+w*(side===1?.706:.045),d=w*.25;
   line(g,[l,y+h*.24],[l+d,y+h*.24],'#2b586a');
   text(g,side===1?'MOTION':'AIRFRAME',l,y+h*.14,font,'#90c6dd','left');
   if(side===1){
     for(let j=0;j<4;j++){
       const v=.41+.36*Math.sin(t*TAU+j*.6),ty=y+h*(.36+j*.154);
       g.fillStyle='#17394f';g.fillRect(l,ty,d,h*.056);
       g.fillStyle=j===1?amber:mint;g.fillRect(l,ty,d*v,h*.056)
     }
   }else{
     const cx=l+d/2,cy=y+h*.56,u=Math.min(d,h*.61)*.46;
     g.save();g.translate(cx,cy);g.scale(u,u);
     const shape=id==='a-02'?[[0,-.78],[1,.26],[.35,.18],[.22,.47],[0,.25],[-.22,.47],[-.35,.18],[-1,.26]]:[[0,-1],[.15,-.21],[1,.48],[.92,.65],[.17,.4],[.43,.82],[.25,.86],[0,.78],[-.25,.86],[-.43,.82],[-.17,.4],[-.92,.65],[-1,.48],[-.15,-.21]];
     panel(g,shape,'#3d6a7b');
     g.restore();line(g,[cx-u,cy+u*.48],[cx+u,cy+u*.48],mint,1);
     g.fillStyle=amber;g.fillRect(cx-2,cy+u*(t-.5),4,4)
   }
 }
}

export function cockpit(canvas,id){
 const g=canvas.getContext('2d'),view=sky('sky'),outside=document.createElement('canvas'),feed=outside.getContext('2d');
 const remote=id==='a-23',hover=id==='a-10'||id==='l-04',quiet=matchMedia('(prefers-reduced-motion:reduce)');
 let closed=false;
 function draw(t){
   if(closed||!canvas.clientWidth||!canvas.clientHeight)return;
   if(quiet.matches)t=.6;
   const px=Math.min(devicePixelRatio,1.6,1520/Math.max(canvas.clientWidth,canvas.clientHeight));
   const w=Math.round(canvas.clientWidth*px),h=Math.round(canvas.clientHeight*px);
   if(!w||!h)return;
   if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
   if(w!==outside.width||h!==outside.height){outside.width=w;outside.height=h}
   const sense=Math.sin(t*TAU),bank=hover?.018*sense:.22*Math.sin(t*TAU-.5);
   const lookX=.025*sense,lookY=.008*Math.cos(t*TAU);
   const focal=Math.min(h*1.05,w*.97);
   // World axes run right, down and forward. Each arc has a depth profile.
   const point=(x,y,z)=>[w*.5+focal*(x-lookX)/z,h*.426+focal*(y-lookY)/z];
   forward(feed,w,h,t,id,bank,view);g.drawImage(outside,0,0);
   const arc=Array.from({length:81},(_,j)=>Math.PI*j/80);
   const at=(r,z)=>(a)=>point(r*Math.cos(a),.13-r*.79*Math.sin(a),z+.19*Math.sin(a));
   // Structural arches, inner seal, and the ground-facing side sills.
   for(const side of [-1,1]){
     panel(g,[[w*(.5+side*.56),h*1.13],[w*(.5+side*.56),h*.32],point(side*.51,.13,.94),point(side*.18,.21,1.08),point(side*.2,.49,.67)],shade(g,h*.48,h,'#384554','#15202a','#070b10'));
     line(g,point(side*.49,.135,.94),point(side*.24,.203,1.03),'#6a7a89',2)
   }
   strip(g,arc,at(.52,.89),at(.52,.986),'#1a2530');
   strip(g,arc,at(.528,.877),at(.533,.871),'#71818d');
   strip(g,arc,at(.55,.879),at(.52,.89),'#09111c');
   strip(g,arc,at(.52,.977),at(.518,.983),'#79818a');
   for(const a of arc.filter((_,j)=>j%3===0)){const [x,y]=at(.522,.922)(a);g.fillStyle='#55616a';g.beginPath();g.arc(x,y,h*.0025,0,TAU);g.fill()}
   g.fillStyle=shade(g,0,h*.72,'#05182f61','#26415d11','#baded200','#2453743a');g.fillRect(0,0,w,h*.72);
   // A pair of highlights tracks the glass, while the outside scenery rolls.
   g.save();g.beginPath();
   for(const a of arc)g.lineTo(...at(.515,.99)(a));
   g.closePath();g.clip();
   const sxGlass=w*(.69+.09*Math.cos(t*TAU));
   const band=g.createLinearGradient(sxGlass-h*.09,0,sxGlass+h*.14,h*.168);
   for(const [pos,color] of [[0,'#d6f8ff00'],[.4,'#ecfaff0e'],[.457,'#fffdfa34'],[.46,'#f2f7ff06'],[.62,'#e0f5fd16'],[1,'#d6f8ff00']])band.addColorStop(pos,color);
   g.fillStyle=band;g.fillRect(0,0,w,h*.71);g.restore();
   const cx=point(0,0,.82)[0],base=point(0,.17,.82)[1],r=Math.min(w*.35,h*.37);
   const dash=shade(g,base-8,h,'#364554','#131d2a','#040914');
   if(remote){
     // A solid forward bulkhead surrounds the illustrative camera display.
     const q=Math.min(w*.337,h*.34),top=base-h*.448;
     panel(g,[[cx-q*1.33,base+.16*h],[cx-q*1.14,top-h*.036],[cx-q*.7,top-h*.135],[cx+q*.7,top-h*.135],[cx+q*1.14,top-h*.036],[cx+q*1.33,base+.16*h]],shade(g,top,base,'#1a2d3b','#394754','#101e2a'),'#647483');
     g.fillStyle='#050f16';g.fillRect(cx-q,top,q*2,h*.427);
     const aa=q*.932,wide=aa*2,dy=top+h*.056,high=h*.347;
     g.drawImage(outside,(w-wide)*.5,h*.21,wide,high,cx-aa,dy,wide,high);
     for(const s of [-1,1])for(const b of [-1,1]){
       const x=cx+s*aa*.92,y=dy+high*(b===1?.89:.11);
       line(g,[x-s*aa*.082,y],[x,y],'#e3fff0',1.4);
       line(g,[x,y],[x,y-b*high*.069],'#e3fff0',1.4)
     }
     text(g,'X-59   /   EXTERNAL VISION',cx,top+.029*h,Math.max(8,.021*h),ice);
     g.strokeStyle='#9ad8c4';g.strokeRect(cx-aa,dy,wide,high)
   }else{
     const left=point(-.162,-.13,.72),right=point(.162,-.13,.72);
     const low=point(.19,.145,.82);
     panel(g,[left,right,low,point(-.19,.145,.82)],'#103c5450','#b2d8d973');
     const center=point(0,.006,.78);
     const span=Math.min(w*.177,h*.191);
     const stripY=left[1]+.036*h;
     for(let j=-9;j<=9;j++){
       const dx=span*(j/9+.16*sense);
       if(Math.abs(dx)>span)continue;
       const top=stripY+(j%3?.011:.018)*h;
       line(g,[center[0]+dx,stripY],[center[0]+dx,top],'#ceffe2b8',1.1)
     }
     panel(g,[[center[0],stripY+.014*h],[center[0]-.008*h,stripY+.027*h],[center[0]+.008*h,stripY+.027*h]],'#dfffe9');
     g.save();g.translate(...center);g.rotate(-bank);
     for(let j=-2;j<=2;j++)for(const s of [-1,1]){
       const u=j===0?.131:.077;
       line(g,[h*.037*s,j*h*.045],[h*u*s,j*h*.045],j===0?'#dbfff5':'#c7ffe3bc',j===0?1.9:1)
     }
     g.restore()
   }
   g.fillStyle='#0b121b';g.fillRect(0,base+h*.161,w,h*.5);
   // Side consoles taper towards the front of the cabin.
   for(const s of [-1,1]){
     const ob=(u,v,z)=>point(u*s,v,z);
     const face=[ob(.301,.179,.77),ob(.58,.176,.87),ob(.54,.29,.44),ob(.208,.298,.47)];
     panel(g,face,shade(g,base,h,'#536575','#203040','#080e18'),'#64707d');
     for(let row=0;row<5;row++){
       const d=.77-row*.066,v=.186+.02*row;
       for(let j=0;j<6;j++){
         const a=ob(.343+.032*j,v,d),rad=focal*.007/d;
         const left=a[0]-rad,top=a[1]-rad*.66;
         g.fillStyle='#08101a';g.fillRect(left-1,top,rad*2+2,rad*1.9);
         g.fillStyle=j===row&&row%2===0?'#d2a463':'#3b4c5a';
         g.fillRect(left,top,rad*2,rad*1.27);
         line(g,[left,top],[left+rad*2,top],j===row?'#f4dd9e':'#8193a1');
         if(j===0||j===5){
           const glow=.74+.21*Math.sin(t*TAU*1.4+row*.42);
           g.save();g.globalAlpha=glow;g.fillStyle=j===0?mint:amber;
           g.fillRect(left+rad*.35,top+rad*.41,rad*1.29,Math.max(1,rad*.24));g.restore()
         }
       }
     }
   }
   const a=[point(-.51,.41,.62),point(-.34,.188,.83),point(-.24,.134,.88),point(.24,.134,.88),point(.34,.188,.83),point(.51,.41,.62)];
   panel(g,a,dash,'#5c6c7b');
   const rim=a.map(([x,y])=>[x,y+.033*h]);
   panel(g,[...a,...rim.slice().reverse()],'#0a1019','#51606b');
   const y=base+.042*h,d=Math.min(h*.279,h-y-.08*h);
   g.fillStyle='#030912';g.fillRect(cx-r*.88,base+.013*h,r*1.76,d+h*.053);
   const sw=r*1.46;
   indicators(g,cx-sw/2,y,sw,d,t,id,bank);
   const glare=g.createLinearGradient(cx-sw/2,y,cx+sw/2,y+d);
   glare.addColorStop(0,'#c6f4ff1c');glare.addColorStop(.29,'#c6f4ff06');glare.addColorStop(.3,'#c6f4ff18');glare.addColorStop(.58,'#92cced00');
   g.fillStyle=glare;g.fillRect(cx-sw/2,y,sw,d);
   g.strokeStyle='#445361';g.lineWidth=1.2;g.strokeRect(cx-sw/2-1,y-1,sw+2,d+2);
   for(const s of [-1,1]){
     const x=cx+r*.803*s;
     for(let j=0;j<6;j++){
       const top=y+d*j/6+.006*h;
       g.fillStyle='#243242';g.fillRect(x-r*.042,top,r*.084,d*.105);
       line(g,[x-r*.023,top+2],[x+r*.023,top+2],j===2?amber:'#aabec6')
     }
   }
   // A curved glare shield catches a narrow highlight from the canopy.
   g.save();g.lineCap='round';
   for(const s of [-1,1]){
     const u=cx+s*.95*r;
     const q=.032*h;
     g.fillStyle='#0b141d';g.beginPath();g.arc(u,y+d*.59,q,0,TAU);g.fill();
     g.strokeStyle='#586675';g.lineWidth=1.5;g.stroke();
     for(let j=-4;j<=4;j++){
       const angle=j*.54,dx=q*Math.sin(angle),dy=-q*Math.cos(angle);
       line(g,[u+dx*.82,y+d*.59+dy*.82],[u+dx,y+d*.59+dy],'#8b9ba8')
     }
     const angle=s*(.55+Math.sin(t*TAU)*.18);
     line(g,[u,y+d*.59],[u+.78*q*Math.sin(angle),y+d*.59-.78*q*Math.cos(angle)],amber,1.5)
   }
   g.restore();
   const sx=Math.max(9,Math.min(h*.023,w*.026)),lb=remote?'XVS • ILLUSTRATION':'COCKPIT • ILLUSTRATION';
   g.fillStyle='#05121ddb';g.fillRect(0,h-sx*2.25,w,sx*2.25);
   text(g,lb,w*.5,h-sx*1.08,sx,'#c4dbe7')
 }
 return {draw,destroy(){closed=true;outside.width=outside.height=1}}
}
