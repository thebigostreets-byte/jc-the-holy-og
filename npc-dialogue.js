import {replyOfflineNpcDialogue} from './npc-local-dialogue.js?v=378-detailed-prayers';
import {npcMindSnapshot} from './npc-mind.js';
const ENDPOINT = '/api/npc-chat';
let sessionApiKey='';
const CP1252_BYTES=new Map([[0x20ac,0x80],[0x201a,0x82],[0x0192,0x83],[0x201e,0x84],[0x2026,0x85],[0x2020,0x86],[0x2021,0x87],[0x02c6,0x88],[0x2030,0x89],[0x0160,0x8a],[0x2039,0x8b],[0x0152,0x8c],[0x017d,0x8e],[0x2018,0x91],[0x2019,0x92],[0x201c,0x93],[0x201d,0x94],[0x2022,0x95],[0x2013,0x96],[0x2014,0x97],[0x02dc,0x98],[0x2122,0x99],[0x0161,0x9a],[0x203a,0x9b],[0x0153,0x9c],[0x017e,0x9e],[0x0178,0x9f]]);
export function readableText(value){
  let text=String(value||'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim();
  if(/[ÃÂâ]/.test(text))try{
    const bytes=[];
    for(const char of text){const code=char.codePointAt(0),byte=code<=255?code:CP1252_BYTES.get(code);if(byte===undefined)throw Error('not legacy encoded');bytes.push(byte);}
    const repaired=new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(bytes));
    const markers=source=>(source.match(/(?:Ã.|Â.|â[\u0080-\u00bf])/g)||[]).length;
    if(repaired&&markers(repaired)<markers(text))text=repaired;
  }catch{}
  return text.replace(/\s+/g,' ').slice(0,1200);
}
export function setNpcApiKey(value){sessionApiKey=String(value||'').trim().slice(0,512);return sessionApiKey.length>0;}
export function clearNpcApiKey(){sessionApiKey='';}

export async function requestNpcTranscription(blob){
  if(!blob?.size)throw new Error('No audio was recorded. Tap the microphone and try again.');
  if(blob.size>18*1024*1024)throw new Error('That recording is too long. Try a shorter message.');
  const form=new FormData();form.append('audio',blob,`npc-message.${blob.type.includes('mp4')?'mp4':blob.type.includes('ogg')?'ogg':'webm'}`);if(sessionApiKey)form.append('apiKey',sessionApiKey);
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(new DOMException('Transcription timed out','TimeoutError')),30000);
  try{const response=await fetch('/api/npc-transcribe',{method:'POST',mode:'same-origin',credentials:'same-origin',body:form,signal:controller.signal});
  const data=await response.json().catch(()=>null);if(!response.ok)throw new Error(data?.error||'Groq Whisper could not transcribe that recording. Try again.');
  if(typeof data?.text!=='string'||!data.text.trim())throw new Error('Whisper did not hear a clear message. Try again.');return readableText(data.text);
  }finally{clearTimeout(timer);}
}

export async function requestNpcDialogue(npc, history, {message = '', greeting = false, signal: callerSignal} = {}) {
  const controller = new AbortController(), abort = () => controller.abort();
  if (callerSignal?.aborted) controller.abort();
  callerSignal?.addEventListener('abort',abort,{once:true});
  const timer = setTimeout(abort,22000);
  const mind = npcMindSnapshot(npc);
  const witnessMemories = (npc.witnessMemory?.entries || []).slice(-6).map(item => ({
    text: item.text,
    sense: item.sense,
    secondhand: item.witnessType === 'hearsay' || item.kind === 'rumor' || Number(item.hearsayDepth) > 0,
  }));
  const observedPlayer = npc.observedPlayer || null;
  try {
    if(callerSignal?.aborted)throw new DOMException('The dialogue request was cancelled.','AbortError');
    const response = await fetch(ENDPOINT,{
      method:'POST',mode:'same-origin',credentials:'same-origin',headers:{'content-type':'application/json'},signal:controller.signal,
      body:JSON.stringify({npc:{gender:npc.gender,allegiance:npc.allegiance,alignmentScore:npc.alignmentScore,id:npc.id,possessed:npc.possessed===true,personality:npc.personality,mind,witnessMemories,observedPlayer,occupation:npc.occupation,decision:npc.decision,currentActivity:npc.task?.label||npc.currentActivity||'',vehicleActionAvailable:!!npc.vehicle?.type&&npc.vehicle.type!=='walk'&&!npc.inVehicle&&!npc.collapse&&!npc.missionHeld&&!npc.gatherTask&&!npc.prayerPending,helpRequest:npc.helpRequest?{type:npc.helpRequest.type,action:npc.helpRequest.action,objective:npc.helpRequest.objective,text:npc.helpRequest.text,prayerText:npc.helpRequest.prayerText,urgency:npc.helpRequest.urgency}:null,memories:npc.lifeMemory?.memories,trust:npc.lifeMemory?.trust,openness:npc.openness,skepticism:npc.skepticism,curiosity:npc.curiosityScore,gameBelief:npc.gameBelief,simulationBeliefStage:npc.simulationBeliefStage,name:npc.name,faction:npc.faction,state:npc.state || 'calm',household:{type:npc.householdType,role:npc.householdRole,surname:npc.householdSurname,age:npc.age,homeStyle:npc.homeStyle,neighborhood:npc.neighborhood,members:(npc.householdMembers||[]).slice(0,3)},schedule:npc.schedule,vehicle:npc.vehicle,finances:npc.finances,favoriteLocation:npc.favoriteLocation,friends:(npc.friends||[]).slice(0,3),recentEvent:npc.event?.type || npc.memory?.type || ''},history:history.slice(-8),message,greeting,...(sessionApiKey?{apiKey:sessionApiKey}:{})}),
    });
    let data;
    try {data = await response.json();} catch {throw new Error('NPC dialogue returned an unreadable response. Your message is saved.');}
    if (!response.ok) {const error = new Error(data?.error || `NPC dialogue failed (${response.status}).`);error.code = data?.code || 'dialogue_failed';error.retryAfter = Number(data?.retryAfter) || 0;throw error;}
    if (typeof data?.reply !== 'string' || !data.reply.trim()) throw new Error('NPC dialogue returned an empty reply. Your message is saved.');
    const reply=readableText(data.reply);
    if(!reply)throw new Error('NPC dialogue returned an unreadable reply. Your message is saved; try again.');
    const result={reply,actionIntent:['get_in_car'].includes(data.actionIntent)&&npc.vehicle?.type&&npc.vehicle.type!=='walk'?data.actionIntent:'none',truthStatus:['truth','lie','unknown'].includes(data.truthStatus)?data.truthStatus:'unknown'};
    return result;
  } catch (error) {
    if (callerSignal?.aborted) throw error;
    return replyOfflineNpcDialogue(npc,message,{greeting,mind});
  } finally {clearTimeout(timer);callerSignal?.removeEventListener('abort',abort);}
}
