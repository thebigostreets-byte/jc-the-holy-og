import {createWorkBudget} from './frame-work.js';

// Pick a clear vertical descent path, preferring mapped pavement around the
// chosen destination. A clear ground footprint alone can still have a roof or
// other collision volume above it.
function* landingSearch({x,z,height,altitude,groundAt,isOpen,blockedAt,isRoadway,maxRadius=136}){
 const candidates=[[x,z]];
 for(let radius=8;radius<=maxRadius;radius+=8)for(let i=0;i<16;i++){
  const angle=i*Math.PI/8;candidates.push([x+Math.cos(angle)*radius,z+Math.sin(angle)*radius]);
 }
 for(const requireRoad of isRoadway?[true,false]:[false])for(const [px,pz]of candidates){
  yield;
  if(requireRoad&&!isRoadway(px,pz)||!isOpen(px,pz,4))continue;
  const ground=groundAt(px,pz);if(!Number.isFinite(ground))continue;
  if(Number.isFinite(altitude)&&ground>altitude)continue;
  const top=Math.max(0,Number.isFinite(altitude)?altitude-ground:Number(height)||0);let clear=true;
  // Player collision height is 3.6 m, so 3 m samples overlap throughout
  // the descent and catch thin overhead obstacles as well as tall buildings.
  let samples=0;
  for(let h=0;h<=top;h+=3){if(blockedAt(px,ground+h,pz,2)){clear=false;break;}if(++samples%8===0)yield;}
  if(clear&&!blockedAt(px,ground+top,pz,2))return {x:px,z:pz,ground};
 }
 return null;
}

export function findLandingSpot(options){const search=landingSearch(options);let step;do{step=search.next();}while(!step.done);return step.value;}

// Identical candidate order and collision checks, cooperatively split across
// tasks so a long search cannot monopolize a flight frame.
export async function findLandingSpotAsync(options,{signal,now,yieldTask,milliseconds=3,items=4}={}){
 const checkpoint=createWorkBudget({milliseconds,items,...(now?{now}:{}),...(yieldTask?{yieldTask}:{})}),search=landingSearch(options);
 const check=()=>{if(signal?.aborted){if(signal.reason instanceof Error)throw signal.reason;const error=new Error('Landing search cancelled');error.name='AbortError';throw error;}};
 for(;;){check();const step=search.next();if(step.done)return step.value;await checkpoint();check();}
}
