// Quiet ventilation and air movement. Generated noise, no recordings or music.
export function roomtone(button,level=()=>.4){
 let audio,source,gain;
 function close(){
   source?.stop();audio?.close().catch(()=>{});audio=null;source=null;
   button.ariaPressed='false';button.textContent='Ambience off'
 }
 close();
 button.onclick=async()=>{
   if(audio){close();return}
   try{
     audio=new AudioContext();const a=audio;await a.resume();if(a!==audio)return;
     const b=a.createBuffer(2,a.sampleRate*5,a.sampleRate);
     for(let j=0;j<2;j++){const data=b.getChannelData(j);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1}
     source=a.createBufferSource();source.buffer=b;source.loop=true;
     const air=a.createBiquadFilter();air.type='lowpass';air.frequency.value=530;air.Q.value=.4;
     gain=a.createGain();gain.gain.value=0;gain.gain.linearRampToValueAtTime(.21*level(),a.currentTime+1);
     source.connect(air).connect(gain).connect(a.destination);source.start();
     button.textContent='Ambience on';button.ariaPressed='true'
   }catch{close();button.textContent='Sound unavailable'}
 };
 const hide=()=>{if(document.hidden&&audio)close()};
 document.addEventListener('visibilitychange',hide);addEventListener('pagehide',close);
 const silence=()=>{close();button.onclick=null;document.removeEventListener('visibilitychange',hide);removeEventListener('pagehide',close)}
 silence.update=()=>{if(audio&&gain){gain.gain.cancelScheduledValues(audio.currentTime);gain.gain.setTargetAtTime(.21*level(),audio.currentTime,.08)}};
 return silence
}
