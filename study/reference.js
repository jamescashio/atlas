// Compare an actual projected mesh with the filled exterior of an independently
// drawn SVG, at its original scale and origin. Never optimize for a closer fit.
import {getModel} from './view.js?v=8';
export async function compareDrawing(doc,k,subject){
 const key=subject.reg==='ft'||subject.reg==='elev'?'plan':subject.drawing||'ga';
 const svg=doc.getElementById(key);if(!svg?.dataset.mpu)return null;
 const {extent:[L,H,W],pos,indices}=await getModel(k);
 let scale=(subject.viewScale||1)/Number(svg.dataset.mpu);
 const b=svg.viewBox.baseVal,legacy=subject.reg==='ft';
 let [cx,cy,dir]=subject.views?.[0]||[660,300];
 const up=k==='a-02'||dir==='up',isLeft=k==='x-04'||dir==='left'||dir==='side-left',side=dir==='side'||dir==='side-left';
 if(k==='p-07'){cx=470+.69*scale;cy=530}
 if(k==='c-01'){cx=360;cy=420}
 if(legacy){cx=(b.width+2*b.x)/2-2.5*.3048*scale;cy=(b.height+2*b.y)/2-(up?1:3)*.3048*scale}
 if(k==='x-04'){cx=96+L*scale/2;cy=244}
 if(dir==='front'||!(scale>0))return null;
 const res=320,pix=res*.92/Math.max(L,side?H:W),ratio=pix/scale;
 const create=()=>{const c=document.createElement('canvas');c.width=c.height=res;return c.getContext('2d',{willReadFrequently:true})};
 const mesh=create(),drawing=create();
 mesh.translate(res/2,res/2);mesh.scale(pix,pix);
 for(let i=0;i<indices.length;i+=3){
   mesh.beginPath();
   for(let j=0;j<3;j++){
     const p=indices[i+j]*3,x=pos[p],z=pos[p+2];
     mesh.lineTo(up?z:isLeft?-x:x,up?-x:side?-pos[p+1]:z)
   }
   mesh.closePath();mesh.fill()
 }
 const origin=svg.getCTM();if(!origin)return null;
 const paths=legacy?[svg.querySelector('path.hull')]:svg.querySelectorAll('path.gal.fill,path.gal.fill2');
 let used=0;
 for(const path of paths){
   if(!path?.getAttribute('d')||path.closest('defs,clipPath,symbol,mask'))continue;
   const matrix=path.getCTM();if(!matrix)continue;
   const tr=origin.inverse().multiply(matrix),rect=path.getBBox();
   const x=tr.a*(rect.x+rect.width/2)+tr.e,y=tr.d*(rect.y+rect.height/2)+tr.f;
   if(Math.abs(x-cx)>scale*(up?W:L)*.55||Math.abs(y-cy)>scale*(up?L:side?H:W)*.55)continue;
   drawing.setTransform(ratio,0,0,ratio,res/2-cx*ratio,res/2-cy*ratio);
   drawing.transform(tr.a,tr.b,tr.c,tr.d,tr.e,tr.f);
   drawing.fill(new Path2D(path.getAttribute('d')));used++;
 }
 if(!used)return null;
 const a=mesh.getImageData(0,0,res,res).data,d=drawing.getImageData(0,0,res,res).data;
 let union=0,both=0,ink=0;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=res;
 const g=canvas.getContext('2d'),image=g.createImageData(res,res);
 for(let i=3;i<a.length;i+=4){
   const blue=d[i]>100,gold=a[i]>24;
   if(blue)ink++;
   if(!gold&&!blue)continue;
   union++;if(gold&&blue)both++;
   image.data.set(gold&&blue?[145,193,208,255]:gold?[255,186,86,255]:[73,148,255,255],i-3)
 }
 if(!ink||!union)return null;
 g.putImageData(image,0,0);return {score:both/union,canvas,key}
}
