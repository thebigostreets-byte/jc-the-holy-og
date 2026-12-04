// Bounded, prioritized tile-byte scheduler. Demand loads always jump ahead of
// speculation; route changes cancel stale network work and stale buffers.
export function predictTravel(current,previous,elapsed,lookAhead=.85){
  if(!previous||!Number.isFinite(elapsed)||elapsed<=0)return {...current};
  const dx=current.x-previous.x,dz=current.z-previous.z;
  if(!Number.isFinite(dx)||!Number.isFinite(dz))return {...current};
  const seconds=elapsed/1000,speed=Math.hypot(dx,dz)/seconds,scale=speed>2000?2000/speed:1;
  return {x:current.x+dx/seconds*scale*lookAhead,z:current.z+dz/seconds*scale*lookAhead};
}

export function createPrefetchCache(load,{maxBytes=8*1024*1024,maxEntries=2,maxConcurrent=1,maxQueued=64}={}){
  const cache=new Map(),pending=new Map(),queue=[];let used=0,generation=0,active=0,hits=0,serial=0,plan=new Map();
  function forget(key){const value=cache.get(key);if(value){used-=value.byteLength;cache.delete(key);}}
  function retain(key,value){
    if(value.byteLength>maxBytes||maxEntries<1)return;
    forget(key);while(cache.size>=maxEntries||used+value.byteLength>maxBytes)forget(cache.keys().next().value);
    cache.set(key,value);used+=value.byteLength;
  }
  function effectivePriority(entry){return !entry.warm?-1e9:plan.has(entry.key)?plan.get(entry.key):entry.priority;}
  function pump(){
    queue.sort((a,b)=>effectivePriority(a)-effectivePriority(b)||a.order-b.order);
    while(active<maxConcurrent&&queue.length){
      const entry=queue.shift();if(entry.cancelled||pending.get(entry.key)!==entry)continue;
      entry.started=true;active++;
      Promise.resolve().then(()=>load(entry.key,entry.controller.signal)).then(value=>{
        if(entry.epoch===generation&&entry.warm&&!entry.controller.signal.aborted)retain(entry.key,value);
        entry.resolve(value);
      },error=>entry.reject(error)).finally(()=>{
        active--;if(pending.get(entry.key)===entry)pending.delete(entry.key);pump();
      });
    }
  }
  function cancel(entry,reason='stale prefetch'){
    if(!entry||entry.cancelled)return;entry.cancelled=true;entry.warm=false;
    const index=queue.indexOf(entry);if(index>=0){queue.splice(index,1);if(pending.get(entry.key)===entry)pending.delete(entry.key);entry.reject(new Error(reason));}
    else if(entry.started)entry.controller.abort(reason);
  }
  function preemptSpeculation(entry){
    if(entry.warm||entry.started||active<maxConcurrent)return;
    const speculative=[...pending.values()].filter(item=>item!==entry&&item.started&&item.warm&&!item.cancelled).sort((a,b)=>effectivePriority(b)-effectivePriority(a));
    if(speculative.length)cancel(speculative[0],'preempted by requested tile');
  }
  function enqueue(key,warm,priority){
    let entry=pending.get(key);
    if(entry&&(entry.cancelled||entry.controller.signal.aborted)){if(pending.get(key)===entry)pending.delete(key);entry=null;}
    if(entry){if(!warm){entry.warm=false;entry.priority=-1e9;}else entry.priority=Math.min(entry.priority,priority);preemptSpeculation(entry);pump();return entry;}
    let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
    entry={key,warm,priority,order:serial++,epoch:generation,controller:new AbortController(),promise,resolve,reject,started:false,cancelled:false};
    pending.set(key,entry);queue.push(entry);
    // Never make an interactive tile wait behind speculative route traffic.
    preemptSpeculation(entry);
    pump();return entry;
  }
  async function get(key){
    if(cache.has(key)){const value=cache.get(key);forget(key);hits++;return value;}
    return enqueue(key,false,0).promise;
  }
  async function prefetch(key,priority=1000){
    if(cache.has(key)||pending.has(key)||queue.length>=maxQueued)return false;
    try{await enqueue(key,true,priority).promise;return true;}catch{return false;}
  }
  function setPlan(keys,cancelStaleDemand=false){
    const next=new Map();for(const item of keys||[]){const key=typeof item==='string'?item:item.key;if(key&&!next.has(key))next.set(key,next.size);}
    plan=next;
    for(const entry of [...pending.values()]){
      const obsoleteDemand=typeof cancelStaleDemand==='function'?cancelStaleDemand(entry.key):cancelStaleDemand&&!plan.has(entry.key);
      if(entry.warm?!plan.has(entry.key):obsoleteDemand)cancel(entry);
    }
    // Evict route data promptly when the camera turns or teleports.
    for(const key of [...cache.keys()])if(plan.size&&!plan.has(key))forget(key);
    pump();
  }
  function clear(){generation++;for(const entry of [...pending.values()])cancel(entry,'stream reset');queue.length=0;pending.clear();cache.clear();plan.clear();used=0;}
  return {get,prefetch,setPlan,clear,has:key=>cache.has(key)||pending.has(key),stats:()=>({bytes:used,entries:cache.size,pending:pending.size,queued:queue.length,active,hits,planned:plan.size,maxBytes,maxEntries,maxConcurrent,maxQueued})};
}

export function corridorPoints(current,ahead,spacing=700){
 const dx=ahead.x-current.x,dz=ahead.z-current.z,length=Math.hypot(dx,dz);
 if(!Number.isFinite(length)||length<1)return [];
 const count=Math.min(64,Math.ceil(length/spacing));
 return Array.from({length:count},(_,i)=>{const d=Math.min(length,(i+1)*spacing);return {x:current.x+dx/length*d,z:current.z+dz/length*d};});
}

export function prioritizedTilePlan(sections,centerId,aheadIds=[],radius=1,limit=64,{fast=false}={}){
 const center=sections.find(s=>s.id===centerId);if(!center)return [];
 const scores=new Map();
 for(const section of sections){const dx=Math.abs(section.column-center.column),dz=Math.abs(section.row-center.row);if(dx<=radius&&dz<=radius)scores.set(section.id,dx+dz+(fast&&(dx||dz)?10:0));}
 aheadIds.forEach((id,index)=>{if(id!==centerId&&(!scores.has(id)||fast))scores.set(id,(fast?1:radius+1)+index*.01);});
 return [...scores].sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0])).slice(0,limit).map(([id])=>id);
}

export function bufferHorizonSeconds(speed,boosting=false){
 if(boosting||speed>=250)return 24;
 if(speed>=45)return 22;
 if(speed>=12)return 32;
 if(speed>=1.5)return 55;
 return 3;
}

// During a high-altitude autopilot leg, the compact city remains visible while
// bytes for the landing tile and route are fetched. Detailed attachment waits
// for the explicit landing request so passing tiles cannot cancel it repeatedly.
export function autopilotStreamPolicy({destination=null,altitude=0,constrained=false}={}){
 return {destination:typeof destination==='string'&&destination?destination:null,deferPassingDetail:!!destination&&Number.isFinite(altitude)&&altitude>=300,landingRadius:constrained?0:1};
}
export function prioritizeFlightDestination(destination,aheadIds=[]){
 const result=[],seen=new Set();for(const id of [destination,...aheadIds])if(id&&!seen.has(id)){seen.add(id);result.push(id);}return result;
}

// This budget holds compressed transport bytes, not decoded meshes or GPU assets.
export function cityBufferProfile({mobile=false,lowGpu=false,memory=0,connection={}}={}){
 const constrained=memory>0&&memory<=2;
 const mb=constrained?12:mobile?(memory>=4?24:16):lowGpu?(memory>=4?32:16):memory>=8?128:64;
 const reduced=connection.saveData||['slow-2g','2g'].includes(connection.effectiveType);
 return {maxBytes:mb*1024*1024,maxEntries:mobile?96:lowGpu?128:256,maxConcurrent:reduced?1:mobile||lowGpu?2:memory>=8?6:4,maxQueued:mobile?16:lowGpu?32:64,depth:reduced?0:mobile?20:lowGpu?24:64,planLimit:mobile?32:lowGpu?64:160,transport:'compressed',decode:'on demand'};
}
