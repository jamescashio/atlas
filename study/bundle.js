// Prepared exhibit for remote views. Shares the original sheet's vertex
// order so the recorded moving ranges work on the decoded geometry.
import {record,replay} from './recording.js?v=12';
const fail=()=>{throw Error('Invalid Atlas scene bundle')};
const byte=v=>Math.max(0,Math.min(255,Math.round(v*255)));
async function convert(parts,encoder){
 const stream=new Blob(parts).stream().pipeThrough(encoder);
 return new Uint8Array(await new Response(stream).arrayBuffer())
}
async function deckImage(tex){
 const image=tex.image;
 const blob=await new Promise(resolve=>image.toBlob(resolve,'image/webp',.91));
 if(!blob)throw Error('Unable to encode flight deck');
 return blob
}
export async function encode(T,id,src,prepared){
 const {geo,bins}=prepared,{attributes:a}=geo;
 const n=a.position.count,ix=geo.index.array,p=a.position.array;
 const data=new Uint8Array(n*14),indices=new Uint8Array(ix.length*4);
 const groups=[],box=new T.Box3(),deltas={};
 for(const [part,b] of bins){
   if(part<0||part>7||!Number.isInteger(part))fail();
   box.union(b);groups.push([part,b.min.toArray(),b.max.toArray()])
 }
 const base=box.min.toArray(),span=box.getSize(new T.Vector3()).toArray();
 // Byte planes keep the slowly changing high bytes next to each other.
 for(let axis=0;axis<3;axis++){
   let last=0;
   const step=65535/(span[axis]||1);
   for(let i=0,j=axis;i<n;i++,j+=3){
     const k=Math.max(0,Math.min(65535,Math.round((p[j]-base[axis])*step)));
     const delta=k-last;last=k;
     data[n*axis+i]=delta;data[n*(axis+3)+i]=delta>>8;
     data[n*(axis+6)+i]=Math.round(127*a.normal.array[j])+127;
     data[n*(axis+9)+i]=byte(a.pigment.array[j])
   }
 }
 const uv=[];
 for(let i=0;i<n;i++){
   const j=3*i,g=a.groupID.array[i],props=a.props.array;
   deltas[g]??=Array.from(a.shift.array.subarray(j,j+3));
   data[12*n+i]=byte(props[j+1]);
   data[13*n+i]=g|props[j]<<3|props[j+2]<<4|a.interior.array[i]<<6;
   if(props[j+2]===2)uv.push(a.uv.getX(i),a.uv.getY(i))
 }
 let len=0,previous=0;
 for(let i=0;i<ix.length;i++){
   const delta=ix[i]-previous;previous=ix[i];
   let v=(delta<<1)^(delta>>31);
   while(v>127){indices[len++]=(v&127)|128;v>>>=7}
   indices[len++]=v
 }
 const tex=geo.userData.deck,image=tex?await deckImage(tex):null;
 const animation=await record(T,id,src,geo);
 const meta=new TextEncoder().encode(JSON.stringify({id,n,m:ix.length,base,span,groups,deltas,extent:src.extent,uv,flip:tex?.flipY,mime:image?.type,animation}));
 const head=new Uint8Array([65,84,76,8,0,0,0,0]);new DataView(head.buffer).setUint32(4,meta.length,true);
 return convert([head,meta,data,indices.subarray(0,len),...(image?[image]:[])],new CompressionStream('gzip'))
}

export async function decode(T,bytes){
 const buf=await convert([bytes],new DecompressionStream('gzip'));
 if(buf.length<8||buf[0]!==65||buf[1]!==84||buf[2]!==76||buf[3]!==8)fail();
 const offset=8+new DataView(buf.buffer).getUint32(4,true);
 if(offset>buf.length)fail();
 const {n,m,base,span,groups,deltas,extent,uv,flip,mime,animation}=JSON.parse(new TextDecoder().decode(buf.subarray(8,offset)));
 if(!Number.isInteger(n)||!Number.isInteger(m)||n<3||n>3000000||m<3||m%3||offset+14*n+m>buf.length)fail();
 if(extent.length!==3||!extent.every(v=>Number.isFinite(v)&&v>0))fail();
 const data=buf.subarray(offset,offset+14*n);
 const position=new Float32Array(3*n),normal=new Float32Array(3*n),pigment=new Float32Array(3*n);
 const props=new Float32Array(3*n),shift=new Float32Array(3*n),groupID=new Float32Array(n);
 const interior=new Uint8Array(n),movingID=new Uint8Array(n),coords=uv.length?new Float32Array(n*2):null;
 for(let axis=0;axis<3;axis++){
   let k=0;const step=span[axis]/65535;
   for(let i=0,j=axis;i<n;i++,j+=3){
     k=(k+data[axis*n+i]+(data[(axis+3)*n+i]<<8))&65535;
     position[j]=base[axis]+k*step;
     normal[j]=(data[(axis+6)*n+i]-127)/127;
     pigment[j]=data[(axis+9)*n+i]/255
   }
 }
 let u=0;
 for(let i=0;i<n;i++){
   const j=i*3,packed=data[n*13+i],g=packed&7;
   const d=deltas[g];if(!d)fail();
   groupID[i]=g;interior[i]=(packed>>6)&1;
   shift[j]=d[0];shift[j+1]=d[1];shift[j+2]=d[2];
   props[j]=(packed>>3)&1;props[j+1]=data[12*n+i]/255;props[j+2]=(packed>>4)&3;
   if(props[j+2]===2){
     if(!coords||u+2>uv.length)fail();
     coords[i*2]=uv[u++];coords[i*2+1]=uv[u++]
   }
 }
 const indices=n>65535?new Uint32Array(m):new Uint16Array(m);
 let at=offset+14*n,index=0;
 for(let i=0;i<m;i++){
   let b,v=0,s=0;
   do{
     if(at>=buf.length||s>21)fail();
     b=buf[at++];v|=(b&127)<<s;s+=7
   }while(b&128);
   index+=(v>>>1)^-(v&1);
   if(index<0||index>=n)fail();
   indices[i]=index
 }
 const geo=new T.BufferGeometry(),bins=new Map();
 for(const [part,lo,hi] of groups)bins.set(part,new T.Box3(new T.Vector3(...lo),new T.Vector3(...hi)));
 for(const [k,array] of Object.entries({position,normal,pigment,props,shift,groupID,interior,movingID})){
   geo.setAttribute(k,new T.BufferAttribute(array,array.length===n?1:3))
 }
 geo.setIndex(new T.BufferAttribute(indices,1));
 if(coords){
   const blob=new Blob([buf.subarray(at)],{type:mime});
   const bitmap=await createImageBitmap(blob,{imageOrientation:flip?'flipY':'from-image'});
   const tex=new T.Texture(bitmap);tex.flipY=false;tex.anisotropy=4;tex.needsUpdate=true;
   geo.userData.deck=tex;geo.setAttribute('uv',new T.BufferAttribute(coords,2));
   geo.addEventListener('dispose',()=>{tex.dispose();bitmap.close()})
 }
 try{return {geo,bins,extent,animate:animation?replay(T,animation,geo):null}}
 catch(e){geo.dispose();throw e}
}
