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
const storage='atlas.audio.levels.v7';
function levels(){
 try{return JSON.parse(localStorage.getItem(storage))||{}}catch{return {}}
}
export function soundstage(id='',group=''){
 let ac,master,bus,pan,filter,noise,rotor,score,music,running=false,voicing=false,disposed=false,active=false;
 let clock=0,speed=1,heading=0,distance=1,last=-1,revision=0;
 const saved=levels(),vol={music:.27,effects:.4,voice:1},loaded=new Map(),live=new Set();
 for(const k in vol)if(typeof saved[k]==='number')vol[k]=Math.min(1,Math.max(0,saved[k]));
 const list=samples[id]||ambient[group]||[];
 const scene=id==='x-04'?'space':id==='l-04'||id==='a-14'?'rotor':group;
 const message=document.createElement('span');message.className='v7-sound-note';message.setAttribute('role','status');
 const enabled={music:false,effects:false};
 function smooth(p,v,dt=.1){if(ac&&ac.state!=='closed')p.setTargetAtTime(v,ac.currentTime,dt)}
 function adjust(){
   if(bus)smooth(bus.gain,enabled.effects&&active&&running?vol.effects*(voicing?.28:.68)/Math.max(1,distance):0);
   if(music)smooth(music.gain,enabled.music&&active?vol.music*(voicing?.15:.52):0,.22);
 }
 function init(){
   if(!ac){
     ac=new AudioContext();master=ac.createDynamicsCompressor();master.connect(ac.destination);
     bus=ac.createGain();bus.gain.value=0;bus.connect(master);
     pan=ac.createStereoPanner();pan.connect(bus);
     music=ac.createGain();music.gain.value=0;music.connect(master);
   }
   active=!document.hidden;adjust();
   ac.resume().catch(()=>{if(!disposed)message.textContent='Enable sound in this browser to listen.'})
 }
 function loadEffects(){
   if(noise)return;
   const buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),v=buffer.getChannelData(0);
   for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1;
   noise=ac.createBufferSource();noise.buffer=buffer;noise.loop=true;
   filter=ac.createBiquadFilter();filter.type='lowpass';filter.Q.value=.38;
   const gain=ac.createGain();gain.gain.value=.48;
   noise.connect(filter).connect(gain).connect(pan);noise.start();
   if(scene==='rotor'||scene==='la'){
     rotor=ac.createOscillator();rotor.frequency.value=scene==='rotor'?17:36;
     const wobble=ac.createGain();wobble.gain.value=.27;
     rotor.connect(wobble).connect(gain.gain);rotor.start()
   }
   for(const [name,at] of list){
     fetch('/atlas/sfx/'+name+'.mp3').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
       .then(b=>!disposed&&ac.decodeAudioData(b)).then(sample=>{
         if(disposed||!sample)return;
         loaded.set(name,sample);
         if(running&&enabled.effects&&clock>=at)startSample(name,at)
       }).catch(()=>{if(!disposed)message.textContent='Using synthesized ambience. Some effects are unavailable.'})
   }
 }
 function startSample(name,at){
   const buffer=loaded.get(name),offset=Math.max(0,(clock-at)*16);
   if(!buffer||offset>=buffer.duration||[...live].some(q=>q.label===name))return;
   const src=ac.createBufferSource();src.buffer=buffer;src.playbackRate.value=speed;src.label=name;
   src.connect(pan);src.onended=()=>{live.delete(src);src.disconnect()};live.add(src);src.start(0,offset)
 }
 function stopSamples(){for(const src of live)src.stop();live.clear();last=-1}
 function sync(t,angle=0,zoom=1,rate=1){
   clock=t;heading=angle;distance=1/Math.max(.55,Math.min(1.5,zoom));
   if(rate!==speed){speed=rate;for(const s of live)s.playbackRate.value=rate}
   if(!enabled.effects||!filter||!active||!running)return;
   const sweep=(t-.5)*2,fly=scene==='ac'||scene==='dr';
   smooth(pan.pan,Math.max(-.82,Math.min(.82,Math.sin(angle)*.56+(fly?sweep*.28:0))),.055);
   const hz=scene==='space'?(t<.39?31:170+t*580):scene==='su'?152:scene==='sh'?450+Math.sin(12*t)*125:fly?310+880*Math.sin(t*Math.PI):scene==='rotor'?660:320;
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
       if(enabled.music){try{await score.play()}catch{if(n===revision)throw Error()}}else score.pause()
     }else if(enabled.effects){loadEffects();sync(clock,heading,1/distance,speed)}
     else stopSamples();
     adjust()
   }catch{enabled[key]=false;message.textContent='This channel needs an audio-capable browser and a connection.'}
 }
 function playback(on){running=on;if(!on)stopSamples();else if(active)sync(clock,heading,1/distance,speed);adjust()}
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
 const hide=()=>{if(document.hidden||disposed){active=false;stopSamples();adjust();score?.pause();enabled.music=enabled.effects=false;controls.forEach(f=>f());ac?.suspend().catch(()=>{})}};
 document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',hide);
 return {sync,playback,duck,sliders,button,hasScore:!!scorePath,get volume(){return vol.voice},get effectsLevel(){return vol.effects},destroy(){
   disposed=true;hide();document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',hide);
   if(score){score.removeAttribute('src');score.load()}loaded.clear();ac?.close().catch(()=>{})
 }}
}
export function ambientMusic(host){
 if(!scorePath)return;
 const mix=soundstage();host.append(mix.button('music'));return mix
}
