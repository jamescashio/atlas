// Compare an actual projected mesh with the filled exterior of an independently
// drawn SVG, at its original scale and origin. Never optimize for a closer fit.
import {getModel,planCenter} from './view.js?v=11';

// The review threshold is an editorial triage rule, not a tolerance on
// physical dimensions. The separate 3-point drop is the existing build gate.
export function assessOutline(subject,score=subject?.referenceOverlap){
 const baseline=subject?.referenceOverlap;
 if(!Number.isFinite(baseline))return {status:'unavailable',score:null};
 if(!(Number.isFinite(score)&&score>=0&&score<=1))return {status:'missing',score:null};
 const drop=baseline-score;
 return {status:score<baseline-.03?'regression':score<.90?'review':'compared',score,drop}
}

// Use recorded baselines in the public index. The pre-publish check passes
// fresh measurements instead, keeping unsupported drawings out of the rank.
export function rankOutlines(catalog,measured){
 const rows=Object.keys(catalog).map(id=>{
   const result=assessOutline(catalog[id],measured?measured[id]??null:catalog[id].referenceOverlap);
   return {id,...result}
 });
 rows.sort((a,b)=>(a.score??2)-(b.score??2)||a.id.localeCompare(b.id));
 return rows.map((row,i)=>({...row,rank:row.score===null?null:i+1}))
}

// Locate the greatest concentration of unmatched pixels in the displayed
// projection. Divide the occupied rectangle, not the empty canvas margins.
function differenceArea(data,bounds,res){
 const [left,top,right,bottom]=bounds,counts=new Uint32Array(9);
 const width=right-left+1,height=bottom-top+1;
 for(let y=top;y<=bottom;y++){
   const row=Math.floor((y-top)*3/height);
   for(let x=left;x<=right;x++){
     const i=(x+y*res)*4;
     if(data[i+3]===1||data[i+3]===2)counts[row*3+Math.floor((x-left)*3/width)]++
   }
 }
 const peak=Math.max(...counts);
 if(!peak)return null;
 const n=counts.indexOf(peak);
 return ['upper left','top center','upper right','middle left','center','middle right','lower left','bottom center','lower right'][n]
}
// These plates also draw exterior parts using SVG primitives and named
// layers. Do not include dimensions, transparent discs or enlarged insets.
const exterior={
 'a-04':'ellipse.gal.fill2',
 'a-05':'rect.gal.mis:not(.hid)',
 'l-04':'path.gal.blade',
 's-13':'rect.gal.fill,rect.gal.fill2',
 'p-12':'rect.gal.fill,rect.gal.fill2'
};
function outline(node,rect){
 if(node.localName==='path')return new Path2D(node.getAttribute('d'));
 const p=new Path2D(),{x,y,width:w,height:h}=rect;
 if(node.localName==='ellipse')p.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);
 else p.rect(x,y,w,h);
 return p
}
export async function compareDrawing(doc,k,subject){
 const key=subject.reg==='ft'||subject.reg==='elev'?'plan':subject.drawing||'ga';
 const svg=doc.getElementById(key);if(!svg?.dataset.mpu)return null;
 const {extent:[L,H,W],pos,indices}=await getModel(k);
 let scale=(subject.viewScale||1)/Number(svg.dataset.mpu);
 const b=svg.viewBox.baseVal,legacy=subject.reg==='ft';
 let [cx,cy,dir]=subject.views?.[0]||planCenter(subject,scale);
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
 const selector=['path.gal.fill','path.gal.fill2',exterior[k]].filter(Boolean).join(',');
 const paths=legacy?[svg.querySelector('path.hull')]:svg.querySelectorAll(selector);
 let used=0;
 for(const path of paths){
   if(!path||path.closest('defs,clipPath,symbol,mask')||k==='a-04'&&path.closest('[clip-path]'))continue;
   const matrix=path.getCTM();if(!matrix)continue;
   const tr=origin.inverse().multiply(matrix),rect=path.getBBox();
   const x=tr.a*(rect.x+rect.width/2)+tr.e,y=tr.d*(rect.y+rect.height/2)+tr.f;
   if(Math.abs(x-cx)>scale*(up?W:L)*.55||Math.abs(y-cy)>scale*(up?L:side?H:W)*.55)continue;
   drawing.setTransform(ratio,0,0,ratio,res/2-cx*ratio,res/2-cy*ratio);
   drawing.transform(tr.a,tr.b,tr.c,tr.d,tr.e,tr.f);
   drawing.fill(outline(path,rect));used++;
 }
 if(!used)return null;
 const a=mesh.getImageData(0,0,res,res).data,d=drawing.getImageData(0,0,res,res).data;
 let union=0,both=0,ink=0;
 const bounds=[res,res,-1,-1];
 const canvas=document.createElement('canvas');canvas.width=canvas.height=res;
 const g=canvas.getContext('2d'),image=g.createImageData(res,res);
 for(let i=3;i<a.length;i+=4){
   const blue=d[i]>100,gold=a[i]>24;
   if(blue)ink++;
   if(!gold&&!blue)continue;
   union++;if(gold&&blue)both++;
   const pixel=(i-3)/4,x=pixel%res,y=Math.floor(pixel/res);
   bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);
   bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y);
   image.data.set(gold&&blue?[145,193,208,255]:gold?[255,186,86,255]:[73,148,255,255],i-3);
   a[i]=(gold?1:0)+(blue?2:0)
 }
 if(!ink||!union)return null;
 const area=differenceArea(a,bounds,res);
 g.putImageData(image,0,0);
 return {score:both/union,canvas,key,area,modelOnly:(union-ink)/union,drawingOnly:(ink-both)/union}
}
