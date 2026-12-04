const ACTION_STATES=new Set(['REQUESTED','ACCEPTED','RUNNING','SUCCEEDED','FAILED','INTERRUPTED']);
const TERMINAL=new Set(['SUCCEEDED','FAILED','INTERRUPTED']);
const TRANSITIONS={REQUESTED:new Set(['ACCEPTED','FAILED','INTERRUPTED']),ACCEPTED:new Set(['RUNNING','FAILED','INTERRUPTED']),RUNNING:new Set(['SUCCEEDED','FAILED','INTERRUPTED'])};

/** Shared, bounded lifecycle for NPC and world actions. Handlers own physical effects. */
export function createGameActionSystem({maxHistory=160,onChange=()=>{}}={}){
 const handlers=new Map(),active=new Map(),history=[];let sequence=0,aiRequestCount=0;
 const snapshot=action=>({...action,payload:structuredClone(action.payload||{})});
 const publish=action=>{onChange(snapshot(action));};
 function transition(action,next,detail='',now=performance.now()){
  if(!ACTION_STATES.has(next)||!TRANSITIONS[action.state]?.has(next))return false;
  action.state=next;action.updatedAt=now;if(detail)action.detail=String(detail).slice(0,220);
  if(TERMINAL.has(next)){action.finishedAt=now;active.delete(action.id);history.push(snapshot(action));if(history.length>maxHistory)history.splice(0,history.length-maxHistory);}
  publish(action);return true;
 }
 function register(type,handler){if(!type||!handler||typeof handler.step!=='function')throw new TypeError('Action handler requires a step function');handlers.set(type,handler);return()=>handlers.delete(type);}
 function request({type,actor=null,actorId=actor?.id??null,targetId=null,payload={},timeoutMs=15000,now=performance.now(),source='simulation'}={}){
  const action={id:`act-${++sequence}`,type:String(type||'').toUpperCase(),actor,actorId:actorId==null?null:String(actorId),targetId:targetId==null?null:String(targetId),payload,state:'REQUESTED',requestedAt:now,updatedAt:now,deadline:now+Math.max(100,Math.min(120000,Number(timeoutMs)||15000)),source,detail:''};
  publish(action);
  if(!handlers.has(action.type)){action.state='FAILED';action.detail='No executor registered for this action';action.finishedAt=now;history.push(snapshot(action));if(history.length>maxHistory)history.splice(0,history.length-maxHistory);publish(action);return snapshot(action);}
  active.set(action.id,action);transition(action,'ACCEPTED','Executor accepted the action',now);transition(action,'RUNNING','Action is executing',now);
  if(source==='llm')aiRequestCount++;
  return snapshot(action);
 }
 function update(now=performance.now(),context={}){
  for(const action of [...active.values()]){
   if(active.get(action.id)!==action)continue;
   if(now>=action.deadline){try{handlers.get(action.type)?.cancel?.(action,'Action timed out',now);}catch{}transition(action,'FAILED','Action timed out',now);continue;}
   try{const result=handlers.get(action.type)?.step(action,now,context)||{};if(result.state&&result.state!=='RUNNING')transition(action,result.state,result.detail,now);else if(result.detail){action.detail=String(result.detail).slice(0,220);action.updatedAt=now;publish(action);}}
   catch(error){try{handlers.get(action.type)?.cancel?.(action,'Executor error',now);}catch{}transition(action,'FAILED',`Executor error: ${error?.message||'unknown failure'}`,now);}
  }
 }
 function interrupt(id,reason='Interrupted by a higher-priority event',now=performance.now()){
  const action=active.get(String(id));if(!action)return false;
  try{handlers.get(action.type)?.cancel?.(action,reason,now);}catch{}
  return transition(action,'INTERRUPTED',reason,now);
 }
 function interruptActor(actorId,reason,now=performance.now()){
  let count=0;for(const action of [...active.values()])if(action.actorId===String(actorId)&&interrupt(action.id,reason,now))count++;return count;
 }
 function get(id){const action=active.get(String(id))||history.find(item=>item.id===String(id));return action?snapshot(action):null;}
 return {register,request,update,interrupt,interruptActor,get,list:()=>[...active.values()].map(snapshot),recent:()=>history.map(snapshot),stats:()=>({active:active.size,aiRequestCount,byState:Object.fromEntries([...ACTION_STATES].map(state=>[state,[...active.values()].filter(a=>a.state===state).length]))})};
}

export {ACTION_STATES};
