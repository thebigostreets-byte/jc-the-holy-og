// Short procedural weapon sounds; create the context only after player input.
export const WEAPON_AUDIO_PROFILES=Object.freeze(Object.fromEntries(Object.entries({
 sidearm:[.16,.14,1050,145,48],'soul-taker':[.19,.2,710,105,32],rod:[.13,.22,1900,290,65],sling:[.075,.11,650,180,80],blade:[.085,.13,1450,205,95],
 sword:[.085,.16,1700,230,105],peterSword:[.07,.11,2200,280,130],edenSword:[.11,.24,2700,440,165],pitchfork:[.1,.18,980,160,70],ark:[.1,.42,1500,330,220]
}).map(([id,profile])=>[id,Object.freeze(profile)])));
export function createGunshotAudio(createContext=()=>{
 const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
 return Audio?new Audio():null;
}){
 let context=null,noiseBuffer=null;const voices=new Set(),maxVoices=12;
 function begin(){context ||= createContext();if(!context)return false;if(context.state==='suspended')context.resume()?.catch?.(()=>{});return true;}
 function retain(nodes,sources){
  const release=()=>{if(!voices.delete(release))return;for(const source of sources){source.onended=null;try{source.stop();}catch{}}for(const node of nodes)try{node.disconnect?.();}catch{}};
  while(voices.size>=maxVoices)voices.values().next().value();voices.add(release);sources[0].onended=release;
 }
 function noise(){
   if(noiseBuffer)return noiseBuffer;
   const length=Math.ceil(context.sampleRate*.22);noiseBuffer=context.createBuffer(1,length,context.sampleRate);
   const data=noiseBuffer.getChannelData(0);for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/length,2);
   return noiseBuffer;
 }
 function play(kind='sidearm'){
  try{
   if(!begin())return false;
   const [volume,duration,brightness,bassStart,bassEnd]=WEAPON_AUDIO_PROFILES[kind]||WEAPON_AUDIO_PROFILES.sidearm;
   const now=context.currentTime,master=context.createGain();master.gain.setValueAtTime(volume,now);master.gain.exponentialRampToValueAtTime(.001,now+duration);master.connect(context.destination);
   const hiss=context.createBufferSource(),filter=context.createBiquadFilter(),noiseGain=context.createGain();hiss.buffer=noise();filter.type='bandpass';filter.frequency.setValueAtTime(brightness,now);filter.Q.setValueAtTime(.72,now);noiseGain.gain.setValueAtTime(.72,now);noiseGain.gain.exponentialRampToValueAtTime(.001,now+duration*.85);hiss.connect(filter);filter.connect(noiseGain);noiseGain.connect(master);hiss.start(now);hiss.stop(now+duration);
   const thump=context.createOscillator(),thumpGain=context.createGain();thump.type=kind==='ark'||kind==='edenSword'?'triangle':'sine';thump.frequency.setValueAtTime(bassStart,now);thump.frequency.exponentialRampToValueAtTime(bassEnd,now+duration*.8);thumpGain.gain.setValueAtTime(.45,now);thumpGain.gain.exponentialRampToValueAtTime(.001,now+duration*.82);thump.connect(thumpGain);thumpGain.connect(master);thump.start(now);thump.stop(now+duration);
   retain([master,hiss,filter,noiseGain,thump,thumpGain],[hiss,thump]);return true;
  }catch{return false;}
 }
 function impact(kind='body'){
  try{
   if(!begin())return false;
   const profiles={body:[.09,115,52,.105,'sine'],metal:[.18,950,340,.075,'triangle'],stone:[.11,175,65,.09,'triangle'],wood:[.13,280,105,.08,'triangle'],glass:[.23,2100,760,.055,'sine']};
   const [duration,start,end,volume,wave]=profiles[kind]||profiles.body,now=context.currentTime;
   const tone=context.createOscillator(),gain=context.createGain();tone.type=wave;
   tone.frequency.setValueAtTime(start,now);tone.frequency.exponentialRampToValueAtTime(end,now+duration);
   gain.gain.setValueAtTime(volume,now);gain.gain.exponentialRampToValueAtTime(.001,now+duration);
   tone.connect(gain);gain.connect(context.destination);tone.start(now);tone.stop(now+duration);retain([tone,gain],[tone]);return true;
  }catch{return false;}
 }
 function dispose(){for(const release of [...voices])release();try{context?.close?.()?.catch?.(()=>{});}catch{}context=null;noiseBuffer=null;}
 return {play,impact,stats:()=>({voices:voices.size,capacity:maxVoices}),dispose};
}
