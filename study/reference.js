// Compare a projected mesh with an SVG at its native scale and origin.
// A same-source CAD or profile check only measures consistency between views.
import {getModel,planCenter,drawingScale} from './view.js?v=14';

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
 const name=['upper left','top center','upper right','middle left','center','middle right','lower left','bottom center','lower right'][n];
 // Use the very same integer grid as the counts. Retain a little context
 // outside the cell when zooming, without changing what gets counted.
 const x=n%3,y=Math.floor(n/3);
 const start=(a,size,i)=>Math.max(0,a+Math.ceil(i*size/3)-4);
 const end=(a,size,i)=>Math.min(res,a+Math.ceil((i+1)*size/3)+4);
 const x0=start(left,width,x),y0=start(top,height,y);
 return {name,share:peak/counts.reduce((a,b)=>a+b,0),box:[x0,y0,end(left,width,x)-x0,end(top,height,y)-y0]}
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
// Registered plates may contain multiple vehicles or poses. Only include the
// named exterior at the drawing datum. The dashed Zumwalt waterline and the
// raised Enduring Shield magazine are part of the selected projections.
const plateLayers={
 'a-09':'path.gal.wing,path.gal.b5',
 's-01':'path.hull',
 's-05':'path.gal.deck,path.gal.fill,path.gal.fill2,path.gal.air',
 's-06':'path.gal.fill,path.gal.fill2,path.gal.dash',
 'x-02':'[data-k="gbi"] .mis-body',
 'n-01':'path.estl',
 'l-01':'path.gal.fill,path.gal.fill2',
 'l-02':'path.gal.e.f,path.gal.e.occ',
 // Typhon's plan shows two poses. The .ph path is the stowed box
 // carried in the mesh. The solid .box path is the raised alternative.
 'l-03':'path.gal.f,path.gal.tire,path.gal.cab,path.gal.ph,path.gal.thin[d$="Z"]',
 'e-01':'path.gal.f',
 'l-11':'rect.gal.fill,rect.gal.fill2,path.gal.dash.fill,path.gal.dash.fill2,rect.gal.fill2 + path.gal.fill',
 'c-02':'path.gal.fill,path.gal.fill2,rect.gal.fill2,ellipse.gal.fill,rect.gal.fill',
 'c-04':'rect.gal.fill,path.gal.fill2,path.gal.thin[d$="Z"]'
};
function layers(k,subject){
 if(subject.referenceSource==='cad')return 'path.gal.cadf:not(.dash)';
 if(subject.referenceSource)return plateLayers[k]||'path.gal.fill,path.gal.fill2,rect.gal.fill,rect.gal.fill2,circle.gal.fill,circle.gal.fill2';
 return ['path.gal.fill','path.gal.fill2',exterior[k]].filter(Boolean).join(',')
}
function outline(node,rect){
 if(node.localName==='path')return new Path2D(node.getAttribute('d'));
 const p=new Path2D(),{x,y,width:w,height:h}=rect;
 if(node.localName==='ellipse'||node.localName==='circle')p.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);
 else p.rect(x,y,w,h);
 return p
}
export async function compareDrawing(doc,k,subject,view=0){
 const key=subject.reg==='ft'||subject.reg==='elev'?'plan':subject.drawing||'ga';
 const svg=doc.getElementById(key),scale=drawingScale(svg,subject);
 if(!svg||!Number.isFinite(scale)||scale<=0||view&&!subject.views?.[view])return null;
 const {extent:[L,H,W],pos,indices}=await getModel(k);
 const b=svg.viewBox.baseVal,legacy=subject.reg==='ft';
 let [cx,cy,dir]=subject.views?.[view]||planCenter(subject,scale);
 const up=k==='a-02'||dir==='up',isLeft=k==='x-04'||dir==='left'||dir==='side-left',side=dir==='side'||dir==='side-left';
 if(k==='p-07'){cx=470+.69*scale;cy=530}
 if(k==='c-01'){cx=360;cy=420}
 if(legacy){cx=(b.width+2*b.x)/2-2.5*.3048*scale;cy=(b.height+2*b.y)/2-(up?1:3)*.3048*scale}
 if(k==='x-04'){cx=96+L*scale/2;cy=244}
 if(dir==='front')return null;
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
 const selector=layers(k,subject);
 const paths=legacy?[svg.querySelector('path.hull')]:svg.querySelectorAll(selector);
 let used=0;
 for(const path of paths){
   if(!path||path.closest('defs,clipPath,symbol,mask')||(subject.referenceSource||k==='a-04')&&path.closest('[clip-path]'))continue;
   const matrix=path.getCTM();if(!matrix)continue;
   // Sentinel's lineup animates a CSS reveal from scaleY(0). Its paths
   // already use sheet coordinates, even while the sheet is off screen.
   const tr=k==='n-01'?new DOMMatrix():origin.inverse().multiply(matrix),rect=path.getBBox();
   const {x,y}=new DOMPoint(rect.x+rect.width/2,rect.y+rect.height/2).matrixTransform(tr);
   if(Math.abs(x-cx)>scale*(up?W:L)*.55||Math.abs(y-cy)>scale*(up?L:side?H:W)*.55)continue;
   drawing.setTransform(ratio,0,0,ratio,res/2-cx*ratio,res/2-cy*ratio);
   drawing.transform(tr.a,tr.b,tr.c,tr.d,tr.e,tr.f);
   drawing.fill(outline(path,rect),subject.referenceSource&&path.getAttribute('fill-rule')==='evenodd'?'evenodd':'nonzero');used++;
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
   if(!gold&&!blue){a[i]=0;continue}
   union++;if(gold&&blue)both++;
   const pixel=(i-3)/4,x=pixel%res,y=Math.floor(pixel/res);
   bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);
   bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y);
   image.data.set(gold&&blue?[145,193,208,255]:gold?[255,186,86,255]:[73,148,255,255],i-3);
   a[i]=(gold?1:0)+(blue?2:0)
 }
 if(!ink||!union)return null;
 const region=differenceArea(a,bounds,res);
 // Layer and zoom controls only display the measured pixels. They never
 // re-register, resample or change the full-view overlap and regression gate.
 function paint(layer='both',zoom=false){
   const [left,top,right,bottom]=bounds;
   const [x,y,w,h]=zoom&&region?region.box:[left,top,right-left+1,bottom-top+1];
   const out=g.createImageData(w,h);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const p=4*((y+j)*res+x+i),t=4*(j*w+i);
     if(layer==='both'){
       if(image.data[p+3])out.data.set(image.data.subarray(p,p+4),t)
     }else if(a[p+3]&(layer==='model'?1:2)){
       out.data.set(layer==='model'?[255,186,86,255]:[73,148,255,255],t)
     }
   }
   canvas.width=w+12;canvas.height=h+12;
   g.putImageData(out,6,6)
 }
 g.putImageData(image,0,0);
 return {score:both/union,canvas,key,area:region?.name,share:region?.share,paint,modelOnly:(union-ink)/union,drawingOnly:(ink-both)/union}
}
