// Qualitative diagrams projected from the display mesh. No physical quantities
// or measured fields are inferred from the triangles.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function drawStudy(g,stage,group,screen,vertices){
 const {w,h,guide,extent,light,id}=stage;
 const {study,time}=guide,scale=Math.max(.65,Math.min(w/480,h/305,3));
 const ocean=['sh','su'].includes(group),ground=['la','el','de','so'].includes(group);
 const pin=guide.regions.find(r=>r.label===(guide.drive?.label||guide.movingLabel||guide.trailLabel));
 g.save();g.lineWidth=1.5*scale;
 if(guide.follow&&pin&&!guide.clean){
   g.strokeStyle='#ffe4aa';g.beginPath();g.arc(pin.x,pin.y,10*scale,0,2*Math.PI);g.stroke()
 }
 if(!study){g.restore();return}
 // Find the projected envelope once, sampling rather than walking every triangle.
 const pts=[],step=3*Math.max(1,Math.floor(vertices.length/(light?2400:6000)));
 let left=w,right=0,top=h,base=0;
 for(let i=0;i<vertices.length;i+=step){
   const p=screen({part:0,point:[vertices[i]/extent[0],vertices[i+1]/extent[1],vertices[i+2]/extent[2]]});
   if(!Number.isFinite(p.x+p.y))continue;
   left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.min(top,p.y);base=Math.max(base,p.y);pts.push(p)
 }
 const x=clamp((left+right)/2,.26*w,.74*w),y=clamp((top+base)/2,.32*h,.68*h);
 const narrow=g.canvas.clientWidth>0&&g.canvas.clientWidth<570;
 const ratio=w/(g.canvas.clientWidth||w);
 const sign=Math.cos(stage.az)<0?-1:1;
 const tag=(text,x,y,color='#d3f5ff')=>{
   g.font='bold '+Math.round(Math.max(11*scale,10*ratio))+'px system-ui';g.textAlign='center';g.textBaseline='middle';
   const tw=Math.min(w-4,g.measureText(text).width+13*scale);
   x=clamp(x,tw/2,w-tw/2);y=clamp(y,11*scale,h-11*scale);
   g.fillStyle='#031320e6';g.fillRect(x-tw/2,y-10*scale,tw,20*scale);
   g.fillStyle=color;g.fillText(text,x,y,tw-8*scale)
 };
 let key='';
 if(study==='wind'||study==='thermal'){
   const n=42,dx=(right-left)/n||1,hi=Array(n).fill(h*99),lo=Array(n).fill(-h*99);
   for(const p of pts){
     const j=clamp(Math.floor((p.x-left)/dx),0,n-1);
     hi[j]=Math.min(hi[j],p.y);lo[j]=Math.max(lo[j],p.y)
   }
   for(let j=0;j<n;j++)if(hi[j]>lo[j]){
     const k=j||hi.findIndex((v,i)=>v<=lo[i])+1;hi[j]=hi[k-1]??y;lo[j]=lo[k-1]??y
   }
   if(study==='wind'){
     key=(ocean?'Water':'Air')+' · amber pressure zone';
     for(const side of [-1,1]){
       const edge=side<0?hi:lo;
       for(let lane=0;lane<5;lane++){
         const gap=scale*(6+lane*8),offset=y+side*(gap+(base-top)*.21);
         let lastX,lastY;
         g.beginPath();g.moveTo(sign>0?w:0,offset);
         for(let i=0;i<n;i++){
           const j=sign>0?n-i-1:i;
           const px=left+(j+.5)*dx,py=(edge[Math.max(j-1,0)]+2*edge[j]+edge[Math.min(n-1,j+1)])/4+side*gap;
           if(!i)g.bezierCurveTo(px+sign*w*.1,offset,px+sign*w*.05,py,px,py);
           else g.quadraticCurveTo(lastX,lastY,(lastX+px)/2,(lastY+py)/2);
           lastX=px;lastY=py
         }
         g.bezierCurveTo(lastX,lastY,lastX-sign*w*.12,offset,sign>0?0:w,offset);
         g.strokeStyle='#75dcff44';g.stroke();
         g.setLineDash([14*scale,26*scale]);g.lineDashOffset=-time*scale*800;
         g.strokeStyle=lane?'#88deff9b':'#fffde9';g.stroke();g.setLineDash([])
       }
     }
     const j=sign>0?n-1:0,cx=sign>0?right:left,cy=(hi[j]+lo[j])/2;
     const r=scale*32,p=g.createRadialGradient(cx,cy,0,cx,cy,r);
     p.addColorStop(0,'#ffb158ef');p.addColorStop(1,'#ff8c3300');g.fillStyle=p;g.fillRect(cx-r,cy-r,2*r,2*r)
   }else{
     key='Thermal study · blue to amber';
     g.save();g.beginPath();
     for(let j=0;j<n;j++)g.rect(left+j*dx,hi[j],dx+1,Math.max(1,lo[j]-hi[j]));
     g.clip();g.fillStyle='#1f6dfe60';g.fillRect(0,0,w,h);
     const source=id==='x-04'?[.28,-.29,0]:id==='l-04'?[0,.16,.35]:ocean||ground?[0,0,0]:[-.32,0,0];
     const c=screen({point:source,part:0}),r=Math.max(18,(right-left)*(.29+.08*Math.sin(time*8)));
     for(const side of id==='l-04'?[1,-1]:[1]){
       const a=side===1?c:screen({point:[0,.16,-.35],part:0});
       const p=g.createRadialGradient(a.x,a.y,0,a.x,a.y,r);
       for(const [t,v] of [[0,'#fff4bce6'],[.22,'#ffb42cc9'],[.58,'#ed503e9d'],[1,'#82278800']])p.addColorStop(t,v);
       g.fillStyle=p;g.fillRect(0,0,w,h)
     }
     g.restore()
   }
 }else{
   key='Force directions · no magnitudes';
   const vector=(name,a,color)=>{
     const u=Math.cos(a),v=Math.sin(a),len=Math.min(w*.21,h*.235);
     const ax=x+u*len,ay=y+v*len;
     g.strokeStyle=color;g.beginPath();g.moveTo(x,y);g.lineTo(ax,ay);
     for(const d of [-.48,.48]){g.moveTo(ax,ay);g.lineTo(ax-10*scale*Math.cos(a+d),ay-10*scale*Math.sin(a+d))}
     g.stroke();tag(name,ax+u*26*scale,ay+v*13*scale,color)
   };
   vector(ocean?'Buoyancy':ground?'Support':'Lift',-Math.PI/2,'#91ffce');
   vector('Weight',Math.PI/2,'#ffd598');
   vector(ground?'Applied':'Thrust',sign>0?0:Math.PI,'#a1eaff');
   vector(ground?'Resistance':'Drag',sign>0?Math.PI:0,'#ffad8c')
 }
 const caption=narrow?({wind:'Amber pressure zone',thermal:'Blue to amber',forces:'Force directions'})[study]:key;
 tag(caption+'   /   Illustrative only',w/2,h-(narrow?53*ratio:15*scale));
 g.restore()
}
export function wipe(g,w,h,guide){
 const c=guide.reference,x=w*guide.divider,scale=Math.max(.8,Math.min(w/590,h/320,3));
 const fit=Math.min(w/c.width,h/c.height);
 g.save();g.beginPath();g.rect(guide.swapped?x:0,0,guide.swapped?w-x:x,h);g.clip();
 g.fillStyle='#071321';g.fillRect(0,0,w,h);
 g.drawImage(c,(w-c.width*fit)/2,(h-c.height*fit)/2,c.width*fit,c.height*fit);g.restore();
 g.save();g.fillStyle='#ffda94';g.fillRect(x-scale,0,scale*2,h);
 g.font='bold '+Math.round(12*scale)+'px system-ui';g.textAlign='center';
 for(const side of [-1,1]){
   const cx=x+side*35*scale;
   g.fillStyle='#091926eb';g.fillRect(cx-34*scale,h*.65,68*scale,24*scale);g.fillStyle='#ffdea9';
   g.fillText((side<0)!==!!guide.swapped?'BEFORE':'AFTER',cx,h*.65+16*scale)
 }
 g.restore()
}
