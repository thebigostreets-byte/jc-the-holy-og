// Adapted from Guardian PR #20. Synchronous containment only; no state rollback.
export function createJCGuardian({clock=()=>Date.now(),report=()=>{},frameBudgetMs=1000/30,maxConsecutiveSlowFrames=15,maxRecentFailures=5,failureWindowMs=30000,cooldownMs=60000,maxSubsystems=32}={}) {
  const circuits=new Map(),incidents=[],metrics={frames:0,slowFrames:0,invalidPositions:0,recoveries:0};
  let slowStreak=0;
  function record(type,details={}) {
    const event={...details,type,at:clock()};incidents.push(event);
    if(incidents.length>200)incidents.shift();
    try{report(event);}catch{}
    return event;
  }
  function frame(ms) {
    if(!Number.isFinite(ms)||ms<0){record('invalid-frame',{ms});return {ok:false};}
    metrics.frames++;if(ms>frameBudgetMs){metrics.slowFrames++;slowStreak++;}else slowStreak=0;
    if(slowStreak===maxConsecutiveSlowFrames)record('sustained-slow-frames',{streak:slowStreak,ms});
    return {ok:slowStreak<maxConsecutiveSlowFrames,slowStreak};
  }
  function position(p,bounds) {
    if(!p||!['x','y','z'].every(k=>Number.isFinite(p[k]))){metrics.invalidPositions++;record('invalid-position');return false;}
    if(bounds&&['x','y','z'].some(k=>bounds[k]&&(p[k]<bounds[k][0]||p[k]>bounds[k][1]))){metrics.invalidPositions++;record('out-of-bounds-position');return false;}
    return true;
  }
  function recover(name,fallback,error) {
    try{metrics.recoveries++;return fallback(error);}catch(e){record('fallback-failure',{name,message:String(e?.message||e)});return undefined;}
  }
  function execute(name,action,fallback=()=>undefined) {
    const now=clock();let state=circuits.get(name);
    if(!state){
      if(circuits.size>=maxSubsystems){record('subsystem-limit',{name});return recover(name,fallback);}
      state={failures:[],openUntil:0};circuits.set(name,state);
    }
    if(now<state.openUntil)return recover(name,fallback);
    state.failures=state.failures.filter(t=>now-t<=failureWindowMs);
    try{return action();}catch(error){
      state.failures.push(now);
      if(state.failures.length>=maxRecentFailures){state.openUntil=now+cooldownMs;state.failures=[];record('circuit-open',{name,openUntil:state.openUntil});}
      record('subsystem-failure',{name,message:String(error?.message||error)});
      return recover(name,fallback,error);
    }
  }
  function reset(name){circuits.delete(name);record('circuit-reset',{name});}
  function snapshot(){return {metrics:{...metrics},slowStreak,incidents:incidents.map(e=>({...e})),circuits:[...circuits].map(([name,s])=>({name,openUntil:s.openUntil,failures:s.failures.length}))};}
  return {frame,position,execute,reset,record,snapshot};
}
