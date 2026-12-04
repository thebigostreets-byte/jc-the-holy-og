export const CHECKPOINT_KEY='jc-release-checkpoint-v1';
export const CHECKPOINT_BACKUP=CHECKPOINT_KEY+'-backup';
const finite=(v,min,max,fallback)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback;
export function validateCheckpoint(value){
 if(!value||value.version!==1||!value.position||!['jc','satan'].includes(value.faction))return null;
 const {x,y,z}=value.position;
 if(![x,y,z].every(Number.isFinite)||Math.abs(x)>17490||Math.abs(z)>17490||y< -1000||y>100000)return null;
 return {version:1,savedAt:finite(value.savedAt,0,8640000000000000,0),faction:value.faction,
  position:{x,y,z},grace:finite(value.grace,0,100,100),day:value.day!==false,
  ability:typeof value.ability==='string'?value.ability.slice(0,64):'light-pulse',
  lights:Array.isArray(value.lights)?[...new Set(value.lights.filter(n=>Number.isInteger(n)&&n>=0&&n<8))]:[],
  runTime:finite(value.runTime,0,604800,0),flying:!!value.flying,
  heading:finite(value.heading,-Math.PI*100,Math.PI*100,0)};
}
function browserStorage(){try{return globalThis.localStorage;}catch{return null;}}
export function* checkpointCandidates(storage=browserStorage()){
 for(const key of [CHECKPOINT_KEY,CHECKPOINT_BACKUP]){
  try{const data=validateCheckpoint(JSON.parse(storage?.getItem(key)||'null'));if(data)yield {data,recovered:key===CHECKPOINT_BACKUP};}catch{}
 }
}
export function readCheckpoint(storage=browserStorage()){
 return checkpointCandidates(storage).next().value??null;
}
export function writeCheckpoint(value,storage=browserStorage()){
 const data=validateCheckpoint({...value,version:1,savedAt:Date.now()});
 if(!data)return {ok:false,reason:'Checkpoint contains an invalid position.'};
 try{
  const old=storage?.getItem(CHECKPOINT_KEY);
  if(!storage)return {ok:false,reason:'Browser storage is unavailable.'};
  if(old){
   try{
    const previous=validateCheckpoint(JSON.parse(old));
    if(previous){
     // Blur, visibility and pagehide can capture the same gameplay state.
     if(JSON.stringify({...data,savedAt:previous.savedAt})===JSON.stringify(previous))return {ok:true,data:previous};
     storage.setItem(CHECKPOINT_BACKUP,old);
    }
   }catch{}
  }
  const encoded=JSON.stringify(data);storage.setItem(CHECKPOINT_KEY,encoded);
  if(storage.getItem(CHECKPOINT_KEY)!==encoded)throw Error('Storage did not retain the save.');
  return {ok:true,data};
 }catch{return {ok:false,reason:'Could not save. Browser storage may be full or disabled.'};}
}
export function releasePauseState({menu=false,help=false,photo=false,hidden=false,blurred=false}={}){return menu||help||photo||hidden||blurred;}
