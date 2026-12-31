// Tileable relief is the common source for colour, sheen and the height field.
// Keep the sheet artists' UVs and markings. Studio projects the same tiles
// onto the stationary coordinates of the packed display geometry.
import {ctex,rng} from './kit.js';

const profiles={
 ram:[.68,.09], enamel:[.14,.19], tile:[.72,.04], marine:[.56,.19],
 deck:[.86,.03], acoustic:[.68,.06], armor:[.78,.07], rubber:[.84,.025],
 titanium:[.44,.78], carbon:[.26,.14], satin:[.42,.19], concrete:[.88,.01]
};
export function surface(id,group){
 if(['a-03','a-18','a-19','a-23','x-04'].includes(id))return 'enamel';
 return {ac:'ram',dr:'ram',sh:'marine',su:'acoustic',la:'armor',el:'armor',
   so:'armor',ms:'satin',de:'satin'}[group]||'satin'
}
function tile(name){
 const n=512,rand=rng(9201),height=new Float32Array(n*n);
 const [roughness,metalness]=profiles[name];
 const grid=['tile','acoustic'].includes(name),rough=['deck','concrete','armor'].includes(name);
 const period=grid?64:128;
 for(let y=0;y<n;y++){
   const streak=rand()-.5;
   for(let x=0;x<n;x++){
     const grain=rand()-.5;
     const u=x%period,v=y%period;
     const seam=name==='ram'?Math.abs(x%32-16)*.36:0;
     const edge=Math.min(u,period-u,v,period-v);
     let h=grain*(rough?.19:.055);
     if(name==='titanium')h=streak*.24+grain*.045;
     else if(name==='carbon')h+=.1*Math.sin((x+y)*Math.PI/4)*Math.cos((y-x)*Math.PI/4);
     else if(name==='rubber')h-=Math.abs((x+Math.floor(y/32)*8)%32-16)<3?.64:0;
     else if(name==='deck')h+=rand()*.16;
     else if(name==='concrete')h+=.06*Math.sin(x*Math.PI/64)*Math.cos(y*Math.PI/32);
     else {
       const gap=Math.abs((v+seam+period/2)%period-period/2);
       if(gap<1.5||u<1.5)h-=grid?.72:.56;
       else if(gap<3||u<3)h+=.08;
       if(grid)h+=Math.min(edge,5)*.023;
       if(name==='marine')h+=Math.sin(x*Math.PI/8)*Math.cos(y*Math.PI/256)*.03;
       if(name==='armor'&&u>2&&u<6)h+=.25+.07*Math.sin(y*Math.PI/4);
       if(!grid&&name!=='armor'&&Math.hypot(x%32-8,v-7)<1.7)h+=.25;
     }
     height[y*n+x]=h
   }
 }
 function texture(fn,linear){
   return ctex(n,n,c=>{
     const pixels=c.createImageData(n,n),a=pixels.data;
     for(let i=0;i<height.length;i++){
       fn(a,4*i,height[i],i);a[4*i+3]=255
     }
     c.putImageData(pixels,0,0)
   },{linear})
 }
 const map=texture((a,j,h,i)=>{
   const value=(name==='titanium'?212:235)+h*86;
   a[j]=a[j+1]=a[j+2]=value;
   if(name==='titanium'){
     const heat=.5+.5*Math.sin(i%512*Math.PI/256);
     a[j]-=heat*34;a[j+1]-=heat*22
   }
 },false);
 const bumpMap=texture((a,j,h)=>{a[j]=a[j+1]=a[j+2]=128+h*168},true);
 const roughnessMap=texture((a,j,h)=>{a[j]=a[j+1]=a[j+2]=248-h*48},true);
 const envMapIntensity=name==='titanium'?.52:name==='enamel'?1:.64;
 return {map,bumpMap,roughnessMap,roughness,metalness,envMapIntensity}
}
export function finishesFor(T,renderer){
 const materials=new Map();
 const max=renderer.capabilities.getMaxAnisotropy();
 return {
   get(name){
     if(!materials.has(name)){
       const material=tile(name);
       for(const map of [material.map,material.bumpMap,material.roughnessMap]){
         map.wrapS=map.wrapT=T.RepeatWrapping;
         map.anisotropy=max;map.needsUpdate=true
       }
       materials.set(name,material)
     }
     return materials.get(name)
   },
   dispose(){
     for(const material of materials.values()){
       material.map.dispose();material.bumpMap.dispose();material.roughnessMap.dispose()
     }
     materials.clear()
   }
 }
}

// Live light rigs range from direct noon sun to low-angle water reflections.
// Leave the isolated gallery, glass, emissive effects and chrome alone.
const exterior={
 ram:[.77,.12,.46,.025], enamel:[.39,.17,.62,.21],
 acoustic:[.86,.08,.39,0], marine:[.69,.27,.63,.05],
 armor:[.84,.12,.46,.025], satin:[.57,.22,.59,.11],
 rubber:[.89,.035,.36,0], titanium:[.4,.78,.66,.06]
};
export function liveFinish(m,family){
 const role=m.metalness>.64?'titanium':
   m.roughness>.65&&Math.max(m.color.r,m.color.g,m.color.b)<.035?'rubber':family;
 const [rough,metal,env,coat]=exterior[role]||exterior.satin;
 m.roughness=Math.max(m.roughness,rough);
 m.metalness=Math.min(m.metalness,metal);
 m.envMapIntensity=Math.min(m.envMapIntensity,env);
 if(m.isMeshPhysicalMaterial){
   m.clearcoat=Math.min(m.clearcoat,coat);
   m.clearcoatRoughness=Math.max(m.clearcoatRoughness,.32)
 }
 // Preserve authored normal maps and macro-scale weathering.
 if(m.bumpMap&&!m.normalMap&&m.bumpScale>0&&m.bumpScale<.025)m.bumpScale*=1.42;
 if(!m.map&&Math.min(m.color.r,m.color.g,m.color.b)>.78)m.color.multiplyScalar(.89);
 m.needsUpdate=true
}
