// Carry the sheet's own painted skins and markings into the shared draw.
// UVs occupy the existing deck channel. Code 2 is still reserved for a
// flight deck (used by the carrier animation), 3 is ordinary surface paint.
// This pass runs only when creating a display copy, never on a render tick.
export function finishes(T,list){
 const groups=new Map(),v=new T.Vector2(),size=new T.Vector3();
 const limit=2048,pad=4,min=12;
 let ref=0;
 for(const d of list)ref=Math.max(ref,d.box?.getSize(size).length()||0);
 if(!ref)return;
 for(const d of list){
   const {m,g,glass,tiles,box}=d,map=m.map,a=g.attributes.uv;
   if(!map?.isCanvasTexture||!a||glass||tiles||m.vertexColors||!box||a.count>48000)continue;
   const canvas=map.image;
   if(!canvas||Math.max(canvas.width,canvas.height)<160||canvas.width*canvas.height<1200)continue;
   const decal=m.alphaTest>0,area=box.getSize(size).length()/ref;
   if(!decal&&area<.018)continue;
   // One pattern may be repeated at many native offsets. Bake the smallest
   // tile rectangle containing each part and apply its own UV transform.
   const matrix=new T.Matrix3().setUvTransform(map.offset.x,map.offset.y,map.repeat.x,map.repeat.y,map.rotation,map.center.x,map.center.y);
   let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity;
   for(let i=0;i<a.count;i++){
     v.fromBufferAttribute(a,i).applyMatrix3(matrix);
     loX=Math.min(loX,v.x);loY=Math.min(loY,v.y);hiX=Math.max(hiX,v.x);hiY=Math.max(hiY,v.y)
   }
   if(!Number.isFinite(loX+loY+hiX+hiY)||hiX-loX<.001||hiY-loY<.001)continue;
   const rx=map.wrapS===T.RepeatWrapping,ry=map.wrapT===T.RepeatWrapping;
   const x0=rx?Math.floor(loX+.0001):0,y0=ry?Math.floor(loY+.0001):0;
   const sx=rx?Math.max(1,Math.ceil(hiX-.0001)-x0):1,sy=ry?Math.max(1,Math.ceil(hiY-.0001)-y0):1;
   if(sx*sy>12)continue;
   const ink=d.color.getHexString(),key=[map.id,sx,sy,ink].join('/');
   let row=groups.get(key);
   if(!row){
     row={canvas,sx,sy,ink,links:[],decal,area:0};
     groups.set(key,row)
   }
   row.area=Math.max(row.area,area);
   row.links.push({d,a,map,x0,y0,matrix})
 }
 // Apply the sampled exterior tint only as a fallback. The texture rows
 // above retain the original material colour, avoiding a second tint.
 for(const d of list)if(d.exteriorTint)d.color=d.exteriorTint;
 if(!groups.size)return;
 // Keep the original alpha-tested triangles intact. Four corner samples
 // cannot reproduce outlines or lettering on a transparent label.
 const pool=[...groups.values()].sort((a,b)=>(b.area+.42*+b.decal)-(a.area+.42*+a.decal));
 const chosen=[];
 let x=pad,y=pad,line=0,w=0,h=0,points=0;
 for(const row of pool){
   const {canvas,sx,sy,decal,area}=row;
   // Skip the original full-resolution carrier deck. Its shader and
   // positional lookup share the original texture coordinates.
   const length=canvas.width*sx,height=canvas.height*sy;
   const max=Math.max(length,height);
   const wanted=decal?Math.min(440,164+area*1400):Math.max(96,area*900);
   let res=Math.min(max,wanted,chosen.length?768:1024);
   const total=row.links.reduce((n,r)=>n+r.a.count,0);
   if(points+total>58000)continue;
   let tw,th,ok=false;
   for(;res>=54;res*=.68){
     tw=Math.max(min,Math.round(res*length/max));th=Math.max(min,Math.round(res*height/max));
     if(x+tw+pad<=limit&&y+th+pad<=limit){ok=true;break}
     if(y+line+th+pad*3<=limit){y+=line+2*pad;x=pad;line=0;ok=true;break}
   }
   if(!ok)continue;
   Object.assign(row,{x,y,tw,th});
   chosen.push(row);points+=total;
   w=Math.max(w,x+tw+pad);h=Math.max(h,y+th+pad);
   x+=tw+2*pad;line=Math.max(line,th);
   if(chosen.length>=22)break
 }
 if(!chosen.length)return;
 // The index path in prepare must use every decal triangle, with alpha
 // cut out by the fragment shader after the actual texture is sampled.
 const paints=new Set();
 for(const {links} of chosen)for(const {d} of links)paints.add(d);
 function bind(geo,props){
   const deck=geo.userData.deck;
   const usable=chosen.filter(r=>!deck||r.canvas!==deck.image);
   if(!usable.length)return;
   const oldUV=geo.attributes.uv?.array,top=deck?deck.image.height+pad*2:0;
   const W=Math.max(w,deck?.image.width||0),H=h+top;
   if(H>4096)return;
   const image=document.createElement('canvas');image.width=W;image.height=H;
   const context=image.getContext('2d');
   context.imageSmoothingQuality='high';
   const uv=new Float32Array(2*props.length/3);
   if(deck){
     context.drawImage(deck.image,0,0);
     for(let i=0;i<props.length/3;i++)if(props[i*3+2]===2){
       uv[2*i]=oldUV[2*i]*deck.image.width/W;
       const t=oldUV[2*i+1];uv[2*i+1]=(deck.flipY?1-t:t)*deck.image.height/H
     }
   }
   for(const r of usable){
     const {canvas,sx,sy,tw,th,ink}=r,x=r.x,y=top+r.y;
     context.save();
     context.beginPath();context.rect(x,y,tw,th);context.clip();
     for(let i=0;i<sx;i++)for(let j=0;j<sy;j++){
       const left=Math.round(tw*i/sx),next=Math.round(tw*(i+1)/sx),at=Math.round(th*j/sy);
       context.drawImage(canvas,x+left,y+at,next-left,Math.round(th*(j+1)/sy)-at)
     }
     if(ink!=='ffffff'&&!r.decal){
       context.globalCompositeOperation='multiply';context.fillStyle='#'+ink;context.fillRect(x,y,tw,th)
     }
     context.restore();
     // Replicated edge texels keep mipmapped decals clear of their neighbours.
     for(const [a,b] of [[0,-pad],[th-1,th]])context.drawImage(image,x,y+a,tw,1,x,y+b,tw,pad);
     for(const [a,b] of [[0,-pad],[tw-1,tw]])context.drawImage(image,x+a,y-pad,1,th+pad*2,x+b,y-pad,pad,th+pad*2);
     for(const {d,a,map,x0,y0,matrix} of r.links){
       for(let i=0;i<a.count;i++){
         v.fromBufferAttribute(a,i).applyMatrix3(matrix);
         const u=Math.max(0,Math.min(1,(v.x-x0)/sx)),t=Math.max(0,Math.min(1,(v.y-y0)/sy));
         const k=d.start+i;
         uv[2*k]=(x+u*tw)/W;uv[2*k+1]=(y+(map.flipY?1-t:t)*th)/H;
         props[3*k+2]=3
       }
     }
   }
   const tex=new T.CanvasTexture(image);tex.flipY=false;tex.anisotropy=16;
   geo.userData.deck=tex;geo.userData.paintCount=usable.length;
   geo.setAttribute('uv',new T.BufferAttribute(uv,2));
   geo.addEventListener('dispose',()=>tex.dispose())
 }
 return {paints,bind}
}
