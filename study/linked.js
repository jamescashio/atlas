import {el,button} from './guide.js?v=23';

import {project} from './project.js?v=20';

// These orthographic plates use the mesh's own extents. Live pins track
// normalized model coordinates, even while the camera orbits.
export function linked(id,item,session,jump){
 const panel=el('details',null,'ix-linked'),head=el('summary','Linked drawings'),strip=el('div',null,'ix-plates');
 const readout=el('p','Pick a part in either view.'),go=button('Open sheet drawings',()=>{
   const k=item.reg==='ft'||item.reg==='elev'?'plan':item.drawing||'ga';
   const pages=[...document.querySelectorAll('.panel .scroller svg')].filter(s=>s.id&&!s.closest('dialog'));
   session.drawing=Math.max(0,pages.findIndex(s=>s.id===k));
   session.part='';session.trace=item.reg?k:'';
   const mark=last?.find(x=>x.key===selection);
   session.ixMark=mark&&item.reg?{id,key:k,point:[...mark.point],label:mark.label}:null;
   jump()
 });
 const views=[],buttons=[];let last,selection='',select,started=false;
 for(const [index,label] of ['Plan','Side'].entries()){
   const canvas=el('canvas');canvas.width=600;canvas.height=260;canvas.ariaLabel=label+' projection';
   const plate=el('div'),badge=el('span',label.toUpperCase());plate.append(canvas,badge);strip.append(plate);
   const dot=el('button');dot.type='button';dot.className='ix-target';dot.hidden=true;
   plate.append(dot);buttons.push(dot);
   canvas.onclick=e=>{
     if(!last?.length)return;
     const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*600/r.width,y=(e.clientY-r.top)*260/r.height;
     const proj=views[index];if(!proj)return;
     let near=Infinity,key;
     for(const p of last){const [a,b]=proj(p.point),d=Math.hypot(a-x,b-y);if(d<near){near=d;key=p.key}}
     if(key)select(key)
   };
   dot.onclick=()=>select?.(selection)
 }
 panel.append(head,strip,readout,go);
 const draw=()=>{
   if(!panel.open||!last||!views.length)return;
   const pin=last.find(x=>x.key===selection);
   for(const [i,dot] of buttons.entries()){
     dot.hidden=!pin;
     if(!pin)continue;
     const [x,y]=views[i](pin.point);
     dot.style.left=Math.max(4,Math.min(96,x/6))+'%';dot.style.top=Math.max(8,Math.min(92,y/2.6))+'%';
     dot.ariaLabel=pin.label+' on '+(i?'side':'plan')
   }
   const text=pin?pin.label+' · Approximate position on the parked outline.':'Select a component or tap either drawing to mark the nearest part.';
   if(readout.textContent!==text)readout.textContent=text
 };
 panel.ontoggle=async()=>{
   if(!panel.open||started)return draw();
   started=true;
   try{
     const {getModel}=await import('./view.js?v=22');
     const m=await getModel(id),[l,h,d]=m.extent;
     for(const [i,c] of [...strip.querySelectorAll('canvas')].entries()){
       const g=c.getContext('2d'),f=Math.min(530/l,190/(i?h:d));
       g.strokeStyle='#19425c';g.fillStyle='#071e32';g.fillRect(0,0,600,260);
       for(let j=0;j<600;j+=25){g.beginPath();g.moveTo(j,0);g.lineTo(j,260);g.moveTo(0,j);g.lineTo(600,j);g.stroke()}
       project(c,m,300,139,600,260,f,0,i?0:Math.PI/2,{blue:true});
       views.push(([x,y,z])=>[300+f*l*x,139+f*(i?-y*h:z*d)])
     }
     draw()
   }catch{started=false;readout.textContent='Reconnect to load the projections.'}
 };
 return {panel,update(items,key,focus){last=items;selection=key;select=focus;draw()}}
}

export function plateMarker(layer,marker,cx,cy,k,extent,top,front,vertical,left){
 const ns='http://www.w3.org/2000/svg',svg=(name,attrs)=>{const e=document.createElementNS(ns,name);for(const [n,v] of Object.entries(attrs))e.setAttribute(n,v);return e};
 const [x,y,z]=marker.point.map((a,i)=>a*extent[i]*k),a=cx+(vertical||front?z:left?-x:x),b=cy+(vertical?-x:top?z:-y);
 const g=svg('g',{class:'ix-sheet-marker',transform:'translate('+a+' '+b+')'}),title=svg('title',{});
 title.textContent=marker.label;
 g.append(title,svg('circle',{r:13,fill:'#061e31',stroke:'#ffc457','stroke-width':3}),svg('circle',{r:5,fill:'#ffe6b0'}));
 layer.append(g)
}
