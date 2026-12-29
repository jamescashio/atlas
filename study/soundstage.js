// Atlas soundstage. No playback or downloads until a visitor chooses a channel.
const scorePath='/atlas/sfx/atlas-midnight-watch.mp3';
const samples={
 'a-10':[['runup',0],['bay_doors',.13],['hyd',.32],['lift',.51]],
 'a-02':[['bomber_takeoff',0],['hyd',.25],['jet_flyby',.66]],
 'l-04':[['heli',0],['hyd',.22],['lift',.56]],
 'x-04':[['bay_doors',.68],['touchdown',.93]],
 's-05':[['ship_speed',0],['cat_launch',.42],['jet_flyby',.68]],
 'a-01':[['runup',0],['jet_flyby',.51]],
 'p-32':[['hyd',.21],['winch',.48]],'a-14':[['heli',0],['hyd',.53]]
};
const ambient={ac:[['jet_flyby',.38]],dr:[['runup',.06]],sh:[['ship_speed',0]],su:[['sub_dive',.12]],la:[['hyd',.29]],so:[],el:[]};
const spaceFor=(id,group)=>id==='x-04'?'space':id==='l-04'||id==='a-14'?'rotor':group;
const storage='atlas.audio.levels.v7';
function levels(){
 try{return JSON.parse(localStorage.getItem(storage))||{}}catch{return {}}
}
export function soundstage(id='',group=''){
 let ac,master,bus,pan,filter,noise,rotor,score,music,running=false,voicing=false,disposed=false,active=false;
 let direct,reflection,echo,air,wobble,bed,fadeTimer,paused=false,requests;
 let clock=0,speed=1,heading=0,distance=1,last=-1,revision=0;
 const saved=levels(),vol={music:.27,effects:.4,voice:1},loaded=new Map(),live=new Set();
 for(const k in vol)if(typeof saved[k]==='number')vol[k]=Math.min(1,Math.max(0,saved[k]));
 let list=samples[id]||ambient[group]||[],scene=spaceFor(id,group);
 const message=document.createElement('span');message.className='v7-sound-note';message.setAttribute('role','status');
 const enabled={music:false,effects:false};
 function smooth(p,v,dt=.1){
   if(ac&&ac.state!=='closed'){p.cancelScheduledValues(ac.currentTime);p.setTargetAtTime(v,ac.currentTime,dt)}
 }
 function adjust(){
   if(bus)smooth(bus.gain,enabled.effects&&active&&running?vol.effects*(voicing?.28:.68)/Math.max(1,distance):0);
   if(music)smooth(music.gain,enabled.music&&active&&!paused?vol.music*(voicing?.15:.52):0,voicing?.065:.16);
 }
 function init(){
   if(!ac){
     ac=new AudioContext();master=ac.createDynamicsCompressor();master.connect(ac.destination);
     bus=ac.createGain();bus.gain.value=0;bus.connect(master);
     // Direct sound follows the exhibit. A quieter, delayed return arrives
     // from the other side of the room. The score bypasses both paths.
     direct=ac.createBiquadFilter();direct.type='lowpass';direct.Q.value=.4;
     pan=ac.createStereoPanner();direct.connect(pan).connect(bus);
     reflection=ac.createStereoPanner();echo=ac.createGain();echo.gain.value=0;
     const delay=ac.createDelay(.2);delay.delayTime.value=.071;
     const wall=ac.createBiquadFilter();wall.type='lowpass';wall.frequency.value=1550;
     direct.connect(wall).connect(delay).connect(reflection).connect(echo).connect(bus);
     air=ac.createStereoPanner();air.connect(bus);
     music=ac.createGain();music.gain.value=0;music.connect(master);
   }
   active=!document.hidden;adjust();
   ac.resume().catch(()=>{if(!disposed)message.textContent='Enable sound in this browser to listen.'})
 }
 function ambience(){
   if(noise)return;
   const buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),v=buffer.getChannelData(0);
   for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1;
   noise=ac.createBufferSource();noise.buffer=buffer;noise.loop=true;
   filter=ac.createBiquadFilter();filter.type='lowpass';filter.Q.value=.38;
   bed=ac.createGain();bed.gain.value=.32;
   noise.connect(filter).connect(bed).connect(air);noise.start();
   rotor=ac.createOscillator();rotor.frequency.value=17;
   wobble=ac.createGain();wobble.gain.value=0;
   rotor.connect(wobble).connect(bed.gain);rotor.start()
 }
 function loadEffects(){
   ambience();
   if(requests)return;
   requests=new AbortController();const {signal}=requests;
   for(const [name,at] of list){
     fetch('/atlas/sfx/'+name+'.mp3',{signal}).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
       .then(b=>!disposed&&!signal.aborted&&ac.decodeAudioData(b)).then(sample=>{
         if(disposed||signal.aborted||!sample)return;
         loaded.set(name,sample);
         if(running&&enabled.effects&&clock>=at)startSample(name,at)
       }).catch(()=>{if(!disposed&&!signal.aborted)message.textContent='Using synthesized ambience. Some effects are unavailable.'})
   }
 }
 function startSample(name,at){
   const buffer=loaded.get(name),offset=Math.max(0,(clock-at)*16);
   if(!buffer||offset>=buffer.duration||[...live].some(q=>q.label===name))return;
   const src=ac.createBufferSource();src.buffer=buffer;src.playbackRate.value=speed;src.label=name;
   const envelope=src.envelope=ac.createGain();envelope.gain.value=0;
   envelope.gain.linearRampToValueAtTime(1,ac.currentTime+.035);
   src.connect(envelope).connect(direct);src.onended=()=>{live.delete(src);src.disconnect();envelope.disconnect()};live.add(src);src.start(0,offset)
 }
 function stopSamples(){
   for(const src of live){smooth(src.envelope.gain,0,.02);src.stop(ac.currentTime+.095)}
   live.clear();last=-1
 }
 function changeScene(key,category){
   requests?.abort();requests=null;stopSamples();loaded.clear();
   list=samples[key]||ambient[category]||[];scene=spaceFor(key,category);clock=0;
   if(enabled.effects)loadEffects()
 }
 function sync(t,angle=0,zoom=1,rate=1){
   clock=t;heading=angle;distance=1/Math.max(.55,Math.min(1.5,zoom));
   if(rate!==speed){speed=rate;for(const s of live)s.playbackRate.value=rate}
   if(!enabled.effects||!filter||!active||!running)return;
   const sweep=(t-.5)*2,fly=scene==='ac'||scene==='dr',wind=Math.sin(t*Math.PI);
   const dry=scene==='space'||scene==='su',sea=scene==='sh';
   const position=Math.max(-.84,Math.min(.84,Math.sin(angle)*.52+(fly?sweep*.33:sea?Math.max(0,t-.38)*.9:0)));
   smooth(pan.pan,position,.055);smooth(reflection.pan,-position*.85,.12);
   smooth(echo.gain,dry?.012:sea?.07:fly?.085:.145);
   smooth(air.pan,Math.sin(12*t-angle)*.13-position*.2);
   smooth(direct.frequency,Math.min(19000,(scene==='su'?1450:18000)/(distance*distance)));
   const hz=scene==='space'?(t<.39?31:180+900*wind):scene==='su'?152:sea?450+Math.sin(12*t)*125:fly?310+880*wind:scene==='rotor'?660:320;
   smooth(wobble.gain,scene==='rotor'?.25:scene==='la'?.14:sea?.052:0);
   smooth(rotor.frequency,scene==='rotor'?15+6*wind:sea?.26:36);
   smooth(bed.gain,scene==='space'&&t<.39?0:dry?.22:sea?.51:.37);
   smooth(filter.frequency,hz);adjust();
   if(last>t||Math.abs(last-t)>.07)stopSamples();
   for(const [name,at] of list)if(last<at&&t>=at)startSample(name,at);
   last=t
 }
 async function toggle(key){
   if(disposed||!window.AudioContext){message.textContent='Audio is unavailable here.';return}
   try{
     init();enabled[key]=!enabled[key];message.textContent='';
     if(key==='music'){
       if(!score){
         score=new Audio(scorePath);score.loop=true;score.preload='none';ac.createMediaElementSource(score).connect(music)
       }
       const n=++revision;
       clearTimeout(fadeTimer);
       if(enabled.music&&!paused){try{await score.play()}catch{if(n===revision)throw Error()}}
       else fadeTimer=setTimeout(()=>score.pause(),450)
     }else if(enabled.effects){loadEffects();sync(clock,heading,1/distance,speed)}
     else stopSamples();
     adjust()
   }catch{enabled[key]=false;message.textContent='This channel needs an audio-capable browser and a connection.'}
 }
 function playback(on){running=on;if(!on)stopSamples();else if(active)sync(clock,heading,1/distance,speed);adjust()}
 function hold(value){
   paused=!!value;adjust();
   if(!score||!enabled.music)return;
   clearTimeout(fadeTimer);
   const n=++revision;
   if(paused)fadeTimer=setTimeout(()=>score.pause(),450);
   else if(active&&score.paused)score.play().catch(()=>{
     if(n!==revision||disposed)return;
     enabled.music=false;controls.forEach(f=>f());message.textContent='Music unavailable. Reconnect and try again.'
   })
 }
 function duck(value){voicing=!!value;adjust()}
 const controls=[];
 function button(key){
   const b=document.createElement('button');b.type='button';b.className='v7-channel';
   const draw=()=>{b.textContent=(key==='music'?'Music':'Effects')+(enabled[key]?' on':' off');b.ariaPressed=String(enabled[key])};
   b.onclick=async()=>{await toggle(key);draw()};
   controls.push(draw);draw();return b
 }
 function sliders(host,onVoice){
   for(const [key,name] of [['effects','Effects'],['music','Music'],['voice','Narration']]){
     if(key==='music'&&!scorePath)continue;
     const label=document.createElement('label'),bar=document.createElement('input');
     label.textContent=name;bar.type='range';bar.min=0;bar.max=100;bar.value=vol[key]*100;
     bar.oninput=()=>{vol[key]=+bar.value/100;adjust();try{localStorage.setItem(storage,JSON.stringify(vol))}catch{}};
     if(key==='voice')bar.onchange=onVoice;
     label.append(bar);host.append(label)
   }
   host.append(message)
 }
 const hide=()=>{if(document.hidden||disposed){revision++;active=false;stopSamples();adjust();score?.pause();enabled.music=enabled.effects=false;controls.forEach(f=>f());ac?.suspend().catch(()=>{})}};
 document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',hide);
 return {sync,playback,hold,changeScene,duck,sliders,button,hasScore:!!scorePath,get volume(){return vol.voice},get effectsLevel(){return vol.effects},destroy(){
   disposed=true;clearTimeout(fadeTimer);requests?.abort();hide();document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',hide);
   if(score){score.removeAttribute('src');score.load()}loaded.clear();ac?.close().catch(()=>{})
 }}
}
export function ambientMusic(host){
 if(!scorePath)return;
 const mix=soundstage();host.append(mix.button('music'));return mix
}
