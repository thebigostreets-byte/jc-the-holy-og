const STORAGE_KEY='jc-npc-memory-v1';
const MAX_NPCS=625,MAX_ENTRIES=18,MAX_TEXT=220;
const SENSES=new Set(['sight','hearing','scent']);
const clone=value=>JSON.parse(JSON.stringify(value));
function cleanEntry(value){
  if(!value||typeof value!=='object')return null;
  const text=String(value.text||'').trim().slice(0,MAX_TEXT);
  if(!text)return null;
  const entry={key:String(value.key||'').slice(0,120),kind:String(value.kind||'event').slice(0,32),text,at:Number(value.at)||Date.now()};
  if(SENSES.has(value.sense))entry.sense=value.sense;
  if(value.eventType)entry.eventType=String(value.eventType).slice(0,48);
  if(typeof value.danger==='boolean')entry.danger=value.danger;
  if(value.prayerText)entry.prayerText=String(value.prayerText).replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,600);
  for(const key of ['eventId','actorIdentity','witnessType','sourceNpcId','sourceNpcName','requestId','requestType','requestTargetId','requestAction','requestStatus','requestObjective'])if(value[key]!=null)entry[key]=String(value[key]).slice(0,140);
  if(value.urgency!=null)entry.urgency=Math.max(0,Math.min(3,Number(value.urgency)||0));
  if(value.hearsayDepth!=null)entry.hearsayDepth=Math.max(0,Math.min(2,Math.trunc(Number(value.hearsayDepth)||0)));
  if(value.confidence!=null)entry.confidence=Math.max(0,Math.min(1,Number(value.confidence)||0));
  return entry;
}
function cleanRecord(value,id){
  if(!value||typeof value!=='object')return null;
  return {id,name:String(value.name||'').slice(0,80),faction:String(value.faction||'civilian').slice(0,24),appearance:String(value.appearance||'').slice(0,180),lastPlayerState:String(value.lastPlayerState||''),lastPlayerIdentity:String(value.lastPlayerIdentity||''),entries:(Array.isArray(value.entries)?value.entries:[]).map(cleanEntry).filter(Boolean).slice(-MAX_ENTRIES)};
}
export function createNpcMemoryStore(storage){
 if(storage===undefined)try{storage=globalThis.localStorage;}catch{storage=null;}

  let records=new Map(),dirty=false;
  try{
    const saved=JSON.parse(storage?.getItem(STORAGE_KEY)||'null');
    if(saved?.version===1&&saved.records&&typeof saved.records==='object'){
      records=new Map(Object.entries(saved.records).map(([id,value])=>[id,cleanRecord(value,id)]).filter(([,value])=>!!value).slice(-MAX_NPCS));
    }
  }catch{}
  function persist(){
    try{storage?.setItem(STORAGE_KEY,JSON.stringify({version:1,records:Object.fromEntries(records)}));}catch{}
  }
  function flush(){
    if(!dirty)return;
    persist();
    dirty=false;
  }
  function getOrCreate(npc){
    const id=String(npc?.id??'').slice(0,180);
    if(!id)return null;
    let record=records.get(id);
    if(!record)record={id,name:String(npc.name||'Unknown').slice(0,80),faction:String(npc.faction||'civilian').slice(0,24),appearance:'',lastPlayerState:'',entries:[]};
    record.name=String(npc.name||record.name||'Unknown').slice(0,80);
    record.faction=String(npc.faction||record.faction||'civilian').slice(0,24);
    records.delete(id);records.set(id,record);
    while(records.size>MAX_NPCS)records.delete(records.keys().next().value);
    return record;
  }
  function remember(npc,value,{once=false,dedupeMs=12000,deferPersist=false}={}){
    const record=getOrCreate(npc),entry=cleanEntry(value);
    if(!record||!entry)return null;
    const previous=record.entries.at(-1);
    if(entry.key&&once&&record.entries.some(item=>item.key===entry.key))return clone(record);
    if(entry.key&&previous?.key===entry.key&&entry.at-previous.at<dedupeMs){previous.at=entry.at;dirty=true;if(!deferPersist)flush();return clone(record);}
    record.entries.push(entry);record.entries=record.entries.slice(-MAX_ENTRIES);dirty=true;if(!deferPersist)flush();
    return clone(record);
  }
  function observe(npc,{identity='JC the Holy OG',appearance='',state='',at=Date.now(),deferPersist=false}={}){
    const record=getOrCreate(npc);
    if(!record)return null;
    const actor=String(identity||'JC the Holy OG').slice(0,40);
    if(appearance&&(appearance!==record.appearance||actor!==record.lastPlayerIdentity)){
      record.appearance=String(appearance).slice(0,180);
      remember(npc,{key:'jc:appearance:'+actor+':'+record.appearance,kind:'appearance',sense:'sight',text:`I saw ${actor}'s ${record.appearance}.`,at},{dedupeMs:30000,deferPersist:true});
    }
    if(state&&(state!==record.lastPlayerState||actor!==record.lastPlayerIdentity)){
      const label=String(state).slice(0,80);
      const movement=label==='grounded'?`standing on the ground`:label==='hovering'?`hovering above the street`:label==='descending'?`descend toward the street`:label==='hypersonic'?`accelerate into hypersonic flight`:`flying above the street`;
      remember(npc,{key:'jc:state:'+actor+':'+label,kind:'movement',sense:'sight',text:`I saw ${actor} ${movement}.`,at},{dedupeMs:30000,deferPersist:true});
      record.lastPlayerState=label;record.lastPlayerIdentity=actor;dirty=true;
    }
    if(!deferPersist)flush();
    return clone(record);
  }
  function get(id){const record=records.get(String(id??''));return record?clone(record):null;}
  function summary(id,limit=5){return (records.get(String(id??''))?.entries||[]).slice(-Math.max(0,Math.min(8,limit))).map(item=>item.text);}
  function clear(id){if(id!=null)records.delete(String(id));else records.clear();dirty=true;flush();}
  return {remember,observe,get,summary,clear,flush,get size(){return records.size;}};
}
export {STORAGE_KEY as NPC_MEMORY_STORAGE_KEY};
