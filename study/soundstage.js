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
// The user's existing score stays on one uninterrupted media element.
// Only playback gain, room acoustics and local exhibition effects change.
const arrivals={
 'a-10':[['runup',0],['bay_doors',.13],['hyd',.32],['lift',.51],['touchdown',.94]],
 'a-02':[['hangar_door',.013],['bomber_takeoff',.27],['hyd',.45],['jet_flyby',.75]],
 'l-04':[['heli',0],['hyd',.22],['lift',.57]],
 'x-04':[['bay_doors',.12],['hyd',.69],['touchdown',.94]],
 's-05':[['ship_speed',0],['hyd',.04],['cat_launch',.42],['jet_flyby',.73]],
 // Use the collection's own effects. Offsets follow the normalized
 // feature choreography rather than a second wall-clock timer.
 'a-07':[['hyd',.06],['jet_takeoff',.44]],
 'a-12':[['runup',0],['lift',.27]],
 'a-13':[['runup',0]],
 'a-14':[['heli',0],['hyd',.69],['jet_flyby',.83]],
 'a-23':[['jet_flyby',.73]],
 'c-02':[['ship_speed',0],['hyd',.2]],
 'p-18':[['ship_speed',0],['cat_launch',.33],['jet_flyby',.75]],
 'p-32':[['runup',0],['hyd',.35]],
 's-12':[['ship_speed',0],['hyd',.14],['winch',.49]],
 's-13':[],
 'x-01':[['jet_flyby',.49]],
 'x-03':[['ship_speed',0]]
};
const bump=(u,c,w)=>Math.exp(-(((u-c)/w)**2));
function intensity(id,t){
 switch(id){
 case 'a-10':return .75*bump(t,.57,.26)+.5*bump(t,.92,.045);
 case 'a-02':return .77*bump(t,.29,.13)+.62*bump(t,.75,.18);
 case 'l-04':return .95*bump(t,.55,.26);
 case 's-05':return .5*bump(t,.29,.12)+.88*bump(t,.78,.14);
 case 'x-04':return .75*bump(t,.15,.078)+bump(t,.46,.15)+.72*bump(t,.94,.05);
 default:return .7*bump(t,.55,.25)
 }
}
const ambient={ac:[['jet_flyby',.38]],dr:[['runup',.06]],sh:[['ship_speed',0]],su:[['sub_dive',.12]],la:[['hyd',.29]],so:[],el:[]};
const spaceFor=(id,group)=>id==='x-04'?'space':id==='x-03'?'sh':id==='x-01'?'ac':
 id==='a-13'?'prop':id==='l-04'||id==='a-14'?'rotor':group;
const ramp=(t,a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
// Project each emitter into listener space before the shared distance
// filter and room return. The moving aircraft can cross the deck while
// the ship and camera remain almost stationary.
function bearing(name,id,t,at,angle,opening){
 const side=Math.cos(angle),along=Math.sin(angle);
 const age=Math.max(0,t-at)*(opening?24:16);
 if(name==='jet_flyby'||name==='bomber_takeoff'){
   const u=Math.tanh((age-(id==='s-05'?.93:1.5))*.94);
   return u*(.73*side+.15*along)
 }
 if(name==='cat_launch')return Math.min(.68,(t-at-.17)*2.24)*side;
 if(id==='s-12'&&(name==='hyd'||name==='winch'))return side*(name==='hyd'?.48:-.48);
 if(name==='hyd'&&(id==='a-07'||id==='p-32'))return .42*along;
 if(name==='ship_speed'||name==='sub_dive')return -.28*side;
 if(name==='heli')return .28*along*Math.cos(t*16.5)+side*.26*ramp(t,.22,.78);
 if(name==='touchdown')return .13*side;
 if(name==='lift'&&id==='a-10')return (.19-.46*bump(t,.66,.18))*side;
 if(name==='runup')return -.41*side;
 if(name==='hangar_door')return -.49*along;
 if(name==='bay_doors'||name==='hyd')return .18*side;
 return 0
}
const storage='atlas.audio.levels.v7';
function levels(){
 try{return JSON.parse(localStorage.getItem(storage))||{}}catch{return {}}
}
export function soundstage(id='',group=''){
 let ac,master,bus,pan,filter,noise,rotor,score,music,running=false,voicing=false,disposed=false,active=false;
 let direct,reflection,echo,air,wobble,bed,fadeTimer,paused=false,requests;
 let horizon,diffuse,returnTone,farWall,wallTone;
 let clock=0,speed=1,heading=0,distance=1,last=-1,revision=0;
 let exhibit=id,exhibitGroup=group,intro=false,weather='auto',shower,detail,windBand;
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
   if(music){
     // Cross a chapter on one continuous score. Open a little space for
     // a close flyby, then bring the music back up as its tail recedes.
     const seam=bump(clock,0,.075)+bump(clock,1,.075);
     const level=!running||!exhibit?1:(intro?.76:.88)+(intro?.42:.23)*intensity(exhibit,clock)+.085*seam;
     const headroom=enabled.effects?1-.15*vol.effects*intensity(exhibit,clock):1;
     smooth(music.gain,enabled.music&&active&&!paused?vol.music*(voicing?.15:.52*level*headroom):0,voicing?.065:.16)
   }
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
     const wall=wallTone=ac.createBiquadFilter();wall.type='lowpass';wall.frequency.value=1550;
     direct.connect(wall).connect(delay).connect(reflection).connect(echo).connect(bus);
     air=ac.createStereoPanner();air.connect(bus);
     // A second, darker reflection behind the listener gives the hangar
     // depth. No feedback loop and no extra audio assets.
     const late=ac.createDelay(.24);late.delayTime.value=.137;
     farWall=ac.createGain();farWall.gain.value=0;
     const rear=ac.createBiquadFilter();rear.type='lowpass';rear.frequency.value=880;
     wall.connect(late).connect(rear).connect(farWall).connect(bus);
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
   rotor.connect(wobble).connect(bed.gain);rotor.start();
   // The narrow air band adds moving detail above the low rumble without
   // changing engine recordings. It shares the effects mute and voice duck.
   windBand=ac.createBiquadFilter();windBand.type='bandpass';windBand.Q.value=1.22;
   detail=ac.createGain();detail.gain.value=0;
   noise.connect(windBand).connect(detail).connect(air);
   // Diffuse air, surf and water pressure arrive at a different angle
   // from the foreground effects. This path also respects the effects bus.
   const spread=ac.createDelay(.07);spread.delayTime.value=.023;
   horizon=ac.createStereoPanner();diffuse=ac.createGain();diffuse.gain.value=0;
   returnTone=ac.createBiquadFilter();returnTone.type='bandpass';returnTone.Q.value=.68;
   noise.connect(spread).connect(returnTone).connect(diffuse).connect(horizon).connect(bus);
   // Short random tap envelopes filtered as rain. All data stays in memory.
   const taps=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),drops=taps.getChannelData(0);
   for(let j=0;j<2000;j++){
     const start=Math.floor(Math.random()*(drops.length-ac.sampleRate*.025));
     const n=Math.floor((.003+.019*Math.random())*ac.sampleRate),a=.022+.18*Math.random()**4;
     for(let i=0;i<n;i++)drops[start+i]+=a*(Math.random()*2-1)*(1-i/n)**3
   }
   const rain=ac.createBufferSource(),high=ac.createBiquadFilter();
   rain.buffer=taps;rain.loop=true;high.type='highpass';high.frequency.value=1400;
   shower=ac.createGain();shower.gain.value=0;
   rain.connect(high).connect(shower).connect(air);rain.start()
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
   const buffer=loaded.get(name),offset=Math.max(0,(clock-at)*(intro?24:16));
   if(!buffer||offset>=buffer.duration||[...live].some(q=>q.label===name))return;
   const src=ac.createBufferSource();src.buffer=buffer;src.playbackRate.value=speed;src.label=name;
   const envelope=src.envelope=ac.createGain();envelope.gain.value=0;
   envelope.gain.linearRampToValueAtTime(1,ac.currentTime+.035);
   const emitter=src.emitter=ac.createStereoPanner();src.cue=at;
   emitter.pan.value=bearing(name,exhibit,clock,at,heading,intro);
   src.connect(envelope).connect(emitter).connect(direct);
   src.onended=()=>{live.delete(src);src.disconnect();envelope.disconnect();emitter.disconnect()};
   live.add(src);src.start(0,offset)
 }
 function stopSamples(){
   for(const src of live){smooth(src.envelope.gain,0,.02);src.stop(ac.currentTime+.095)}
   live.clear();last=-1
 }
 function changeScene(key,category){
   requests?.abort();requests=null;stopSamples();loaded.clear();
   exhibit=key;exhibitGroup=category;intro=false;weather='auto';
   list=samples[key]||ambient[category]||[];scene=spaceFor(key,category);clock=0;
   if(enabled.effects)loadEffects()
 }
 function sync(t,angle=0,zoom=1,rate=1,opening=intro,conditions=weather){
   const title=!!opening;
   if(title!==intro){
     intro=title;requests?.abort();requests=null;loaded.clear();stopSamples();
     list=(intro&&arrivals[exhibit])||samples[exhibit]||ambient[exhibitGroup]||[];
     if(enabled.effects)loadEffects()
   }
   weather=conditions||'auto';
   clock=t;heading=angle;distance=1/Math.max(.55,Math.min(1.5,zoom));
   if(rate!==speed){speed=rate;for(const s of live)s.playbackRate.value=rate}
   if(!enabled.effects||!filter||!active||!running){
     if(enabled.music&&running&&active)adjust();
     return
   }
   const sweep=(t-.5)*2,fly=scene==='ac'||scene==='dr',wind=Math.sin(t*Math.PI);
   const dry=scene==='space'||scene==='su',sea=scene==='sh';
   // Use the same envelopes as the illustrations. The runway return
   // grows as the nozzle descends. Forward flight shifts rotor energy
   // toward the nose, while the low surf return follows the ship's roll.
   const hover=exhibit==='a-10'?ramp(t,.48,.65)*(intro?1-ramp(t,.94,1):1):0;
   const ground=hover*(intro?ramp(t,.58,.94):1-ramp(t,.56,.86));
   const conversion=scene==='rotor'?ramp(t,.22,.78):0;
   // The SPRINT stops turning its rotors before the blades fold. The
   // tiltrotor stays powered. Match their different motion through a
   // quiet amplitude modulation of the existing noise bed.
   const stop=exhibit==='a-14'?ramp(t,.025,.69):0;
   const prop=scene==='prop';
   const roll=sea?.5*Math.sin(12.4*t)+.22*Math.sin(19.2*t+.55):0;
   const lateral=fly?sweep*.33:sea?.16*roll:scene==='rotor'?.21*conversion:0;
   const position=Math.max(-.84,Math.min(.84,Math.sin(angle)*.52+lateral));
   smooth(pan.pan,position,.055);smooth(reflection.pan,-position*.76-.17*ground*Math.cos(angle),.12);
   const enclosed=intro&&exhibit==='a-02'&&t<.27;
   const interior=enclosed?Math.min(1,(.27-t)/.115):scene==='so'||scene==='ms'?.56:0;
   const tide=.5+.5*Math.cos(12.4*t+.31*Math.sin(6.8*t));
   const rain=weather==='rain'&&scene!=='su'&&(scene!=='space'||t>.685);
   const impact=intensity(exhibit,t),mist=weather==='mist';
   smooth(wallTone.frequency,scene==='su'?540:sea?1030+580*tide:interior?1210:1530+1350*ground);
   smooth(echo.gain,interior?.09+.21*interior:dry?.012:sea?.07:fly?.085+.14*ground:.145);
   smooth(farWall.gain,.107*interior,.15);
   smooth(horizon.pan,-.56*Math.cos(angle-.8*Math.sin(7*t))+.3*roll-.14*hover,.13);
   smooth(returnTone.frequency,scene==='su'?132+81*tide:sea?810+1700*tide:scene==='rotor'?240+120*wind:590+690*impact);
   const broad=scene==='space'&&t<.39?0:sea?.041+.073*tide:scene==='su'?.122:scene==='rotor'?.086-.031*conversion:rain?.061:.021;
   smooth(diffuse.gain,(broad+.052*hover+.039*ground)*(1-.19*interior),.16);
   for(const src of live)smooth(src.emitter.pan,bearing(src.label,exhibit,t,src.cue,angle,intro),.061);
   smooth(shower.gain,rain?(enclosed?.24:.85):0,.17);
   const airTone=sea?1550:scene==='su'?380:scene==='space'?690:scene==='rotor'?1040:fly?1720:720;
   smooth(windBand.frequency,airTone*(.7+.7*impact+.11*Math.sin(7*t)));
   const space=scene==='space'&&t<.32;
   smooth(detail.gain,space?0:(rain?.09:.014)+impact*(intro?.11:.061),.09);
   smooth(air.pan,Math.sin(12*t-angle)*.15-position*.2+(.19+.21*hover)*Math.cos(angle)-.19*roll,.13);
   smooth(direct.frequency,Math.min(19000,(scene==='su'?1450:enclosed?5300:mist?9500:18000)/(distance*distance)));
   const hz=scene==='space'?(t<.39?31:180+900*wind):scene==='su'?152:sea?450+Math.sin(12*t)*125:fly?310+880*wind:scene==='rotor'?660:320;
   smooth(wobble.gain,scene==='rotor'?(.25-.068*conversion)*(1-stop):prop?.13:scene==='la'?.14:sea?.052:.077*ground);
   const cadence=scene==='rotor'?(15+6*wind)*(1-stop):prop?23+2*Math.cos(9*t):sea?.26:hover?8+9*hover:36;
   smooth(rotor.frequency,cadence*speed);
   smooth(bed.gain,scene==='space'&&t<.39?0:dry?.22:sea?.51:.37);
   smooth(filter.frequency,hz*(mist?.78:1)*(intro?.86+impact*.39:1));adjust();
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
