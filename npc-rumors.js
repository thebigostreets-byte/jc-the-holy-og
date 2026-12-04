const MAX_AGE_MS=5*60*1000;
function relationFactor(source,target){
 if(source.householdId&&source.householdId===target.householdId)return 1;
 if((source.friends||[]).some(person=>person.name===target.name))return .86;
 if(source.neighborhood&&source.neighborhood===target.neighborhood)return .66;
 return .48;
}

/** Turn one recent, witnessed fact into a bounded, attributable piece of hearsay. */
export function createNpcRumor(source,target,{now=Date.now(),maxAgeMs=MAX_AGE_MS}={}){
 if(!source||!target||String(source.id)===String(target.id))return null;
 if(!source.position||!target.position||source.position.distanceToSquared(target.position)>144)return null;
 const factor=relationFactor(source,target);
 if(factor<.6)return null;
 const entries=source.witnessMemory?.entries||[];
 for(let i=entries.length-1;i>=0;i--){
  const fact=entries[i],depth=Math.max(0,Math.trunc(Number(fact.hearsayDepth)||0));
  if(!['event','rumor'].includes(fact.kind)||!fact.eventId||!fact.text||now-Number(fact.at)>maxAgeMs||now<Number(fact.at)||depth>=2)continue;
  if((target.witnessMemory?.entries||[]).some(item=>item.eventId===fact.eventId))return null;
  const nextDepth=depth+1,confidence=Math.max(.22,Math.min(.92,(Number(fact.confidence)||1)*factor*.78));
  const context={};
  if(typeof fact.danger==='boolean')context.danger=fact.danger;
  if(typeof fact.eventType==='string')context.eventType=fact.eventType;
  return {...context,key:`rumor:${fact.eventId}`,kind:'rumor',eventId:fact.eventId,actorIdentity:fact.actorIdentity||'an unknown person',witnessType:'hearsay',sourceNpcId:String(source.id),sourceNpcName:String(source.name||'Someone').slice(0,80),hearsayDepth:nextDepth,confidence,at:now,text:`${source.name||'Someone'} told me: ${fact.text}`.slice(0,220)};
 }
 return null;
}

export {MAX_AGE_MS as NPC_RUMOR_MAX_AGE_MS};
