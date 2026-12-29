// Selected events transcribed from the linked Atlas exhibits. The event is
// specific to each row. It need not be the debut of the variant in the viewer.
export const events=[
 [1952,'a-04','The first B-52 flies. The Atlas model shows the later J configuration.','a-02'],
 [1961,'a-04','The H series joins the B-52 family.','a-02'],
 [1985,'x-01','An F-15A carries the ASM-135 on its September test flight.','a-06'],
 [1997,'s-03','USS Seawolf enters service as the lead boat in its class.','s-01'],
 [1997,'a-01','The first production-representative Raptor flies in September.','p-17'],
 [1999,'x-04','NASA selects Boeing to develop the X-37.','a-23'],
 [2004,'s-01','USS Virginia becomes the first commissioned boat of its class.','s-03'],
 [2005,'s-03','USS Jimmy Carter joins the fleet with an extended hull.','s-01'],
 [2006,'x-04','The U.S. Air Force announces the X-37B program.','a-23'],
 [2008,'a-10','The short takeoff and vertical landing F-35B makes its first flight.','a-01'],
 [2010,'x-04','The first orbital test vehicle spends 224 days in orbit.','p-32'],
 [2010,'r-05','The T-50 prototype begins the flight program that leads to the Su-57.','a-01'],
 [2012,'a-01','The final production Raptor is delivered in May.','a-10'],
 [2016,'s-06','USS Zumwalt enters service with a tumblehome hull.','s-05'],
 [2017,'s-05','USS Gerald R. Ford is commissioned in July.','c-06'],
 [2017,'l-04','The V-280 demonstrator makes its first flight, preceding the MV-75.','a-14'],
 [2019,'a-07','The MQ-25 test aircraft flies for the first time.','p-05'],
 [2020,'x-04','OTV-6 launches on a mission that will last 908 days.','a-23'],
 [2021,'p-05','The first Ghost Bat flight takes place at Woomera.','p-06'],
 [2022,'p-11','South Korea’s KF-21 Boramae makes its first flight.','p-17'],
 [2022,'p-06','The first Kızılelma takes flight in December.','p-05'],
 [2023,'p-32','The carrier-capable TB3 makes its first flight.','a-07'],
 [2023,'a-02','The B-21 Raider takes to the air in November.','a-04'],
 [2024,'p-17','Türkiye’s KAAN makes its first flight in February.','a-01'],
 [2024,'s-08','The Manta Ray prototype goes through in-water testing.','s-14'],
 [2024,'c-01','The tailless aircraft known as J-36 is seen flying over Chengdu.','a-02'],
 [2025,'p-07','The LOWUS prototype rolls out in February.','p-05'],
 [2025,'x-04','The eighth orbital test flight launches in August.','a-23'],
 [2025,'a-23','NASA’s X-59 makes its first flight from Palmdale.','a-19'],
 [2025,'c-06','Fujian is commissioned at Sanya in November.','s-05'],
 [2026,'l-02','The first M1E3 prototype is shown in January.','l-09'],
 [2026,'a-19','Quarterhorse Mk 2.1 makes its first flight in February.','a-23']
];
const el=(tag,text,cls)=>{
 const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;
};
const domain=k=>k==='x-04'?'Space':k[0]==='s'||k==='c-06'?'Sea':k==='l-02'?'Land':'Air';
export function history(ctx,catalog,host){
 const wrap=el('section','','as-history'),header=el('header'),items=el('ol'),filters=el('div','','as-line'),status=el('small');
 header.append(el('b','COLLECTION    /    1952 – 2026'),el('h2','Design milestones'),filters);
 items.setAttribute('aria-label','Selected events in chronological order');status.setAttribute('role','status');
 const makeLink=(text,link)=>{const a=el('a',text);a.href=link;return a};
 function draw(kind){
   ctx.session.domain=kind;
   for(const b of filters.querySelectorAll('button'))b.ariaPressed=String(kind===b.textContent);
   items.replaceChildren();host.scrollTop=0;
   const subset=events.filter(([,id])=>kind==='All'||kind===domain(id));
   status.textContent=subset.length+' events';
   for(const [year,id,desc,peer] of subset){
     const item=el('li'),details=el('div'),date=el('time',String(year));
     const url='/atlas/'+id+'/';
     const img=el('img');img.loading='lazy';img.alt='';img.src='/atlas/og/'+id+'.jpg';img.decoding='async';
     const image=makeLink('',url);image.ariaLabel='Open '+catalog[id].name;image.append(img);
     const title=makeLink(catalog[id].name,url);
     const compare=makeLink('Compare with '+peer.toUpperCase()+' →',url+'?study=compare&with='+peer+'&view=side&wipe=50');
     compare.title=catalog[peer].name;compare.setAttribute('aria-label','Compare '+catalog[id].name+' with '+catalog[peer].name);
     details.append(el('b',id.toUpperCase()+'  /  '+domain(id)),el('h3'));details.lastChild.append(title);
     details.append(el('p',desc),compare);item.append(date,image,details);items.append(item);
   }
 }
 for(const f of ['All','Air','Sea','Land','Space']){
   const b=el('button',f);b.type='button';b.onclick=()=>draw(f);filters.append(b);
 }
 filters.append(status);wrap.append(header,items);host.append(wrap);draw(ctx.session.domain||'All');
}
