import {button,el,features} from './guide.js?v=17';
import {getModel} from './view.js?v=17';
import {project} from './project.js?v=17';
import {events} from './history.js?v=17';
import {placesByCode} from './visit.js?v=17';

const flagship=['a-10','a-02','l-04','x-04','s-05'];
const topics={
 flagship:['The first five','Identify five signature exhibits.','a-10'],
 model:['Name the model','Recognize designs from across Atlas.','s-05'],
 origin:['Design origins','Match exhibits with their catalog origins.','p-17'],
 history:['Milestones','Date five events from the Atlas timeline.','x-04']
};
const shuffle=source=>{
 const a=[...source];
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
};
const photo=id=>{const img=el('img');img.src='/atlas/og/'+id+'.jpg';img.alt='';return img};
const actions=(...buttons)=>{const row=el('div',null,'mx-flex');row.append(...buttons);return row};

// One draw per item. Choose dates only from the existing timeline and use
// the museum's own origin labels, including joint programs.
export function questions(topic,catalog){
 const keys=Object.keys(catalog),name=k=>catalog[k].subject||catalog[k].name;
 const years=[...new Set(events.map(([year])=>String(year)))];
 const origins=Object.keys(placesByCode);
 const pool=topic==='history'?events.map(([,id],event)=>({id,event})):
   (topic==='flagship'?flagship:keys).map(id=>({id}));
 return shuffle(pool).slice(0,5).map(({id,event})=>{
   const row=catalog[id],origin=placesByCode[row.origin][0];
   let prompt='Which exhibit does this model show?',correct=name(id),options;
   if(topic==='history'){
     prompt='In which year did this happen?';correct=String(events[event][0]);options=shuffle(years)
   }else if(topic==='origin'){
     prompt='Which origin does Atlas list for '+name(id)+'?';correct=origin;
     options=shuffle(origins.map(k=>placesByCode[k][0]))
   }else{
     const alternatives=topic==='flagship'?flagship:keys;
     const same=alternatives.filter(k=>catalog[k].group===row.group);
     options=[...shuffle(same),...shuffle(alternatives)].map(name)
   }
   const other=[...new Set(options)].filter(v=>v!==correct).slice(0,3);
   const answers=shuffle([correct,...other]);
   if(topic==='history')answers.sort();
   return {id,event,prompt,answers,correct}
 })
}

function awards(stats){
 return [
   ['First round','Finish a round',stats.rounds>0],
   ['Perfect five','Score 5 out of 5',stats.best===5],
   ['Explorer','Answer correctly on 15 different exhibits',stats.known.length>=15],
   ['All around','Finish all four topics',stats.topics.length===4]
 ]
}

export function enter(ctx,host,catalog,open,goto){
 const app=el('section',null,'mq');host.append(app);
 const name=k=>catalog[k].subject||catalog[k].name;
 const raw=ctx.read('quiz',{})||{};
 const unique=(list,set)=>Array.isArray(list)?[...new Set(list.filter(k=>typeof k==='string'&&Object.hasOwn(set,k)))]:[];
 let stats={rounds:Number.isSafeInteger(raw.rounds)&&raw.rounds>0?raw.rounds:0,
   best:Number.isInteger(raw.best)&&raw.best>=0&&raw.best<=5?raw.best:0,
   topics:unique(raw.topics,topics),known:unique(raw.known,catalog)};
 let run=null,index=0,topic='',serial=0,disposed=false;
 function enterView(...nodes){
   serial++;app.replaceChildren(...nodes);host.scrollTop=0;
   const heading=app.querySelector('h2');
   if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
 }
 function badges(){
   const list=el('div',null,'mq-awards');
   for(const [title,goal,earned] of awards(stats)){
     const card=el('div');card.dataset.earned=String(earned);
     card.append(el('strong',(earned?'✓ ':'')+title),el('small',goal+(earned?' · Earned':'')));list.append(card)
   }
   return list
 }
 function menu(){
   const heading=el('div',null,'mx-split');
   heading.append(el('h2','Museum quiz'),button('Passport',()=>open('passport')));
   const cards=el('div',null,'mq-topics');
   for(const [key,[title,note,id]] of Object.entries(topics)){
     const card=button('',()=>start(key));card.dataset.topic=key;
     const text=el('span');text.append(el('strong',title),el('small',note));card.append(photo(id),text);cards.append(card)
   }
   const statsLine=el('p',stats.rounds+(stats.rounds===1?' round':' rounds')+' completed · Best '+stats.best+'/5 · '+stats.known.length+(stats.known.length===1?' exhibit':' exhibits')+' answered correctly');
   const reset=button('Reset quiz',()=>{
     if(!confirm('Reset quiz scores and achievements in this browser? Passport visits and tours will stay saved.'))return;
     stats={rounds:0,best:0,topics:[],known:[]};ctx.save('quiz',stats);menu()
   });
   reset.disabled=!stats.rounds;
   enterView(heading,el('p','Choose a topic for five questions. Take your time and explore each answer.'),cards,el('h3','Achievements'),statsLine,badges(),
     actions(el('small','Progress stays in this browser.'),reset))
 }
 function start(key){topic=key;run=questions(topic,catalog);index=0;ask()}
 function ask(){
   const q=run[index],caption=el('div',null,'mx-split');
   caption.append(el('small',topics[topic][0]+' · '+(index+1)+' of '+run.length),button('Choose topic',menu));
   const progress=el('div',null,'mq-progress');
   for(const item of run)progress.append(el('i',null,item===q?'active':item.answer===undefined?'':item.answer===item.correct?'right':'wrong'));
   const stage=el('div',null,'mq-stage'),panel=el('div'),grid=el('div',null,'mq-grid'),answers=el('div',null,'mq-answers');
   const feedback=el('div',null,'mq-feedback');feedback.setAttribute('role','status');
   const nav=el('div',null,'mx-flex');
   const next=button(index===run.length-1?'See results':'Next question',()=>{
     if(q.answer===undefined)return;
     index++;if(index===run.length)finish();else ask()
   },'mx-primary');
   function answer(value){
     if(q.answer!==undefined)return;
     q.answer=value;
     for(const [i,b] of [...answers.children].entries()){
       b.disabled=true;
       if(q.answers[i]===q.correct)b.dataset.result='correct';
       else if(q.answers[i]===value)b.dataset.result='wrong'
     }
     const good=value===q.correct;
     progress.children[index].className=good?'right':'wrong';
     feedback.append(el('strong',good?'Correct · '+q.correct:'The answer is '+q.correct+'.'));
     const caption=topic==='history'?events[q.event][0]+' · '+events[q.event][2]:
       name(q.id)+' · '+placesByCode[catalog[q.id].origin][0];
     feedback.append(el('small',caption));
     nav.append(next);next.focus({preventScroll:true});next.scrollIntoView({block:'nearest'})
   }
   for(const label of q.answers)answers.append(button(label,()=>answer(label)));
   panel.append(el('h2',q.prompt));
   if(topic==='history')panel.append(el('p',events[q.event][2]));
   panel.append(answers,feedback,nav);
   const left=el('div'),canvas=el('canvas'),status=el('small','Preparing model…');
   canvas.width=840;canvas.height=490;canvas.setAttribute('role','img');canvas.ariaLabel='Model to identify';
   const angles=el('div',null,'mq-angles');
   stage.append(canvas,status);left.append(stage,angles);grid.append(left,panel);
   enterView(caption,progress,grid);
   const ticket=serial;
   const live=()=>!disposed&&ticket===serial;
   const clue=el('details',null,'mq-clue');clue.append(el('summary','Text clue'));
   if(topic==='model'||topic==='flagship')left.append(clue);
   features().then(f=>{
     if(!live())return;
     const tip=f[q.id]?.title;
     clue.append(el('p',tip||'Origin · '+placesByCode[catalog[q.id].origin][0]));
     if(tip)canvas.ariaLabel='Exhibit clue · '+tip
   }).catch(()=>{if(live())clue.append(el('p','Origin · '+placesByCode[catalog[q.id].origin][0]))});
   getModel(q.id).then(model=>{
     if(!live())return;
     const [w,h,z]=model.extent;
     function draw(az,alt,b){
       const width=Math.abs(w*Math.cos(az))+Math.abs(z*Math.sin(az));
       const height=h*Math.cos(alt)+Math.sin(alt)*(w*Math.sin(az)+z*Math.cos(az));
       canvas.getContext('2d').clearRect(0,0,840,490);
       project(canvas,model,420,245,840,490,Math.min(754/width,422/height),az,alt,{tint:0xb3dce7,exposure:1.22});
       for(const item of angles.children)item.ariaPressed=String(b===item)
     }
     for(const [title,az,alt] of [['Angle',.46,.5],['Side',0,0],['Top',0,Math.PI/2]]){
       const b=button(title,()=>draw(az,alt,b));angles.append(b)
     }
     status.remove();angles.firstElementChild.click()
   }).catch(()=>{if(live()){if(topic==='model'||topic==='flagship'){stage.replaceChildren(el('small','Model unavailable. Try the text clue below.'));clue.open=true}else stage.replaceChildren(photo(q.id));angles.replaceChildren()}})
 }
 function finish(){
   const wins=run.filter(q=>q.answer===q.correct);
   stats.rounds++;stats.best=Math.max(stats.best,wins.length);
   stats.topics=[...new Set([...stats.topics,topic])];stats.known=[...new Set([...stats.known,...wins.map(q=>q.id)])];
   ctx.save('quiz',stats);
   const rows=el('div',null,'mq-review');
   for(const q of run){
     const visit=button('',()=>goto(q.id,'view'));
     const label=el('span');label.append(el('strong',name(q.id)),el('small',(q.answer===q.correct?'Correct':'Review')+' · '+(topic==='history'?q.correct+' · '+events[q.event][2]:placesByCode[catalog[q.id].origin][0])));
     visit.append(photo(q.id),label,el('b','View ›'));rows.append(visit)
   }
   enterView(el('h2',wins.length+' / 5 · '+topics[topic][0]),actions(button('Play again',()=>start(topic),'mx-primary'),button('Choose topic',menu),button('Passport',()=>open('passport'))),
     el('h3','Achievements'),badges(),el('h3','Explore these exhibits'),rows)
 }
 menu();
 return ()=>{disposed=true;serial++;app.remove()}
}
