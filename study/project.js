/* Optional CPU rendering for browsers without WebGL. One depth buffer per
   viewport. Limit the work on high-resolution devices and draw on demand. */
export function project(canvas,data,x,y,w,h,scale,az,alt,{blue=false,tint=0,ghost=false,axis=0,ratio=1,cx=0,cy=0,reverse=false,skin=1,exposure=1,daylight='studio'}={}){
 const shrink=Math.min(1,960/Math.max(w,h));
 const W=Math.max(1,Math.round(w*shrink)),H=Math.max(1,Math.round(h*shrink));
 const dst=document.createElement('canvas');dst.width=W;dst.height=H;
 const ctx=dst.getContext('2d'),img=ctx.createImageData(W,H),px=img.data;
 const depth=new Float32Array(W*H).fill(-Infinity);
 const {pos:p,indices:q,color:c}=data,points=new Float32Array(p.length);
 const cut=data.extent[axis]*(ratio-.5),s=scale*shrink;
 const rgb=daylight==='sunset'?[1.13,.88,.68]:daylight==='night'?[.51,.68,.94]:daylight==='day'?[1.09,1.1,1.12]:[1,1,1];
 const ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(alt),se=Math.sin(alt);
 for(let n=0;n<p.length;n+=3){
   const z=sa*p[n]+ca*p[n+2];
   points[n]=W/2+s*(ca*p[n]-sa*p[n+2]-cx);
   points[n+1]=H/2+s*(se*z-ce*p[n+1]+cy);
   points[n+2]=s*(ce*z+se*p[n+1]);
 }
 for(let j=0;j<q.length;j+=3){
   const a=q[j]*3,b=q[j+1]*3,d=q[j+2]*3;
   const X=points[a],Y=points[a+1],Z=points[a+2];
   const u=points[b]-X,v=points[b+1]-Y,r=points[b+2]-Z;
   const U=points[d]-X,V=points[d+1]-Y,R=points[d+2]-Z;
   const det=u*V-v*U;if(Math.abs(det)<.00001)continue;
   const low=Math.max(0,Math.floor(Y+Math.min(0,v,V))),high=Math.min(H,Math.ceil(Y+Math.max(0,v,V)));
   const left=Math.max(0,Math.floor(X+Math.min(0,u,U))),right=Math.min(W,Math.ceil(X+Math.max(0,u,U)));
   if(left>=right||low>=high)continue;
   const dx=(r*V-R*v)/det,dy=(u*R-U*r)/det;
   const light=exposure*(.48+.64*Math.max(0,(.62+.3*dx+.72*dy)/Math.hypot(dx,dy,1)));
   const color=tint||(blue?0x366587:0),red=light*(color?color>>16:255*Math.sqrt(c[a]));
   const green=light*(color?(color>>8)&255:255*Math.sqrt(c[a+1])),bch=light*(color?color&255:255*Math.sqrt(c[a+2]));
   for(let row=low;row<high;row++)for(let col=left;col<right;col++){
     const A=col+.5-X,B=row+.5-Y;
     const s1=(A*V-B*U)/det,s2=(B*u-A*v)/det;
     if(s1<0||s2<0||s1+s2>1)continue;
     const index=row*W+col,z=Z+r*s1+R*s2;
     if(z<=depth[index])continue;
     if(skin<1&&p[a]*(1-s1-s2)+p[b]*s1+p[d]*s2>data.extent[0]*(skin-.5))continue;
     let edge=false;
     if(ratio<1){
       const distance=cut-(reverse?-1:1)*(p[a+axis]*(1-s1-s2)+p[b+axis]*s1+p[d+axis]*s2);
       if(distance<0)continue;
       edge=distance*s<1.2;
     }
     depth[index]=z;
     const o=index*4;px[o]=edge?255:red*rgb[0];px[o+1]=edge?205:green*rgb[1];px[o+2]=edge?99:bch*rgb[2];px[o+3]=255;
   }
 }
 if(blue)for(let i=W+1;i<depth.length;i++){
   if(depth[i]!==-Infinity&&(Math.abs(depth[i]-depth[i-1])>3||Math.abs(depth[i]-depth[i-W])>3)){
     px[i*4]=175;px[i*4+1]=222;px[i*4+2]=255;
   }
 }
 ctx.putImageData(img,0,0);
 const g=canvas.getContext('2d');g.save();if(ghost)g.globalAlpha=.5;
 g.drawImage(dst,x-w/2,y-h/2,w,h);g.restore();
}
