/* node tools/compare_strips.cjs before after [4|3]
   Use equally sized strips from inspect (4) or audit (3). Rank changes for review.
   A difference can be intentional. Missing, blank and mismatched strips fail. */
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const [before,after,parts='4']=process.argv.slice(2);
if(!before||!after||!['3','4'].includes(parts))throw Error('Expected before-directory after-directory [4|3]');
const catalog=require('../study/catalog.json');
async function compare({pair,n}){
 const images=await Promise.all(pair.map(async data=>{
   const i=new Image();i.src='data:image/jpeg;base64,'+data;await i.decode();return i;
 }));
 const [{width:w,height:h},rhs]=images;
 if(w!==rhs.width||h!==rhs.height||w%n)throw Error('Inconsistent strip sizes');
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d',{willReadFrequently:true});
 const [a,b]=images.map(i=>{g.drawImage(i,0,0);return g.getImageData(0,0,w,h).data});
 return Array.from({length:n},(_,j)=>{
   let sum=0,changed=0,lo=255,hi=0;
   for(let y=0;y<h;y++)for(let x=j*w/n;x<(j+1)*w/n;x++){
     let p=4*(w*y+x),d=(Math.abs(a[p]-b[p])+Math.abs(a[p+1]-b[p+1])+Math.abs(a[p+2]-b[p+2]))/3;
     sum+=d;if(d>24)changed++;lo=Math.min(lo,b[p]);hi=Math.max(hi,b[p]);
   }
   return {mad:+(sum*n/w/h).toFixed(2),percent:+(changed*100*n/w/h).toFixed(2),contrast:hi-lo};
 });
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),rows=[];
 try{
   const page=await browser.newPage();
   for(const key of Object.keys(catalog)){
     const pair=[before,after].map(dir=>fs.readFileSync(path.join(dir,key+'.jpg'),'base64'));
     const frames=await page.evaluate(compare,{pair,n:Number(parts)});
     if(frames.some(f=>f.contrast<5))process.exitCode=1;
     rows.push({key,peak:Math.max(...frames.map(f=>f.percent)),frames});
   }
   for(const r of rows.sort((a,b)=>b.peak-a.peak))console.log(JSON.stringify(r));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
