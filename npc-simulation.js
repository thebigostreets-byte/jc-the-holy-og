const MOBILE=!!globalThis.matchMedia?.('(pointer: coarse)').matches;
const NEAR_RADIUS_SQUARED=55*55;
const MID_RADIUS_SQUARED=180*180;
const FAR_RADIUS_SQUARED=420*420;
const GOLDEN_ANGLE=2.3999632297;

// Search several bearings around the player so a tile edge or dense block does
// not make a resident retry the same unavailable location forever. Prefer the
// side away from the camera, but retain a safe visible fallback when necessary.
export function findNpcRelocationSpot({slot,player,attempt=0,cameraPosition=null,canRelocate,isSafe,isRoadway}) {
  const unit=Math.floor(Math.max(0,Number(slot)||0)/3),member=Math.max(0,Number(slot)||0)%3;
  const trial=Math.max(0,Math.floor(Number(attempt)||0))%4096;
  const fx=player.x-(cameraPosition?.x??player.x),fz=player.z-(cameraPosition?.z??player.z),forwardLength=Math.hypot(fx,fz);
  let fallback=null,closeFallback=null;
  for(let index=0;index<16;index++){
    const step=trial*16+index,angle=(unit+step)*GOLDEN_ANGLE,radius=65+((unit+step*3)%7)*15;
    const x=player.x+Math.cos(angle)*radius,z=player.z+Math.sin(angle)*radius;
    if(!canRelocate(x,z)||isRoadway(x,z)||!isSafe(x,z,2))continue;
    const side=member===0?0:member===1?2:-2,px=x+Math.cos(angle+Math.PI/2)*side,pz=z+Math.sin(angle+Math.PI/2)*side;
    if(!canRelocate(px,pz)||isRoadway(px,pz)||!isSafe(px,pz,2))continue;
    const spot={x,z,px,pz};
    if(forwardLength<1||(x-player.x)*fx+(z-player.z)*fz<=radius*forwardLength*.3)return spot;
    // If all safe spots are in front of the camera, use a more distant one to
    // make the appearance less abrupt than spawning beside the player.
    if(radius>=110)fallback ||= spot;
    else closeFallback ||= spot;
  }
  // Do not leave a tightly constrained neighborhood empty forever.
  return fallback||(trial>=2?closeFallback:null);
}

function interactionTargetIds(npcs){
  const targets=new Set();
  for(const npc of npcs){
    const request=npc.prayerPending&&npc.helpRequest?.status!=='resolved'?npc.helpRequest:null;
    if(request?.targetId!=null)targets.add(String(request.targetId));
    if(npc.task?.targetId!=null)targets.add(String(npc.task.targetId));
  }
  return targets;
}

// An NPC may be the subject of another resident's request or assistance task
// without carrying a flag on their own record. Keep both ends together.
export function isNpcInteractionTarget(npcs,npc){
  if(npc.id==null)return false;
  const id=String(npc.id);
  return npcs.some(other=>(other.prayerPending&&other.helpRequest?.status!=='resolved'&&other.helpRequest?.targetId!=null&&String(other.helpRequest.targetId)===id)||(other.task?.targetId!=null&&String(other.task.targetId)===id));
}

export function npcCanRelocate(npc,player,now,interactionTargets=null){
  const dx=npc.position.x-player.x,dz=npc.position.z-player.z,task=npc.task?.kind;
  return dx*dx+dz*dz>350*350&&!!npc.sprite&&!npc.collapse&&!npc.missionHeld&&!npc.prayerPending&&!npc.gatherTask&&!npc.inVehicle&&!npc.playerPursuit&&!npc.pursuedBy&&!npc.pursuing&&!npc.emergencyRole&&!(npc.id!=null&&interactionTargets?.has(String(npc.id)))&&now>=(npc.emotionUntil||0)&&now>=(npc.socialReservedUntil||0)&&(!task||['work','rest','explore'].includes(task));
}

// A finite simulation follows the player between neighborhoods. Pick only a
// couple of off-screen, unoccupied residents per update when the visible area
// is underpopulated; active requests and emergency interactions stay put.
export function selectNpcRelocations(npcs,player,now,cursor=0,{mobile=false,airborne=false}={}) {
  const empty={candidates:new Set(),cursor};
  if(airborne||!npcs.length)return empty;
  let nearby=0;
  for(const npc of npcs){const dx=npc.position.x-player.x,dz=npc.position.z-player.z;if(npc.sprite&&!npc.collapse&&dx*dx+dz*dz<200*200)nearby++;}
  const limit=Math.min(2,Math.max(0,Math.min(npcs.length,mobile?18:48)-nearby));
  if(!limit)return empty;
  const candidates=new Set(),interactionTargets=interactionTargetIds(npcs);let checked=0;
  while(checked<npcs.length&&candidates.size<limit){
    const npc=npcs[(cursor+checked)%npcs.length];checked++;
    if(npcCanRelocate(npc,player,now,interactionTargets))candidates.add(npc);
  }
  return {candidates,cursor:(cursor+checked)%npcs.length};
}
export function shouldUpdateNpc(npc,now,distanceSquared) {
  const urgent=!!(npc.event&&now<npc.emotionUntil||npc.collapse||npc.prayerPending||npc.missionHeld||npc.emergencyRole||npc.task?.kind==='emergency-response');
  if(urgent)return true;
  const interval=distanceSquared<=NEAR_RADIUS_SQUARED?0:distanceSquared<=MID_RADIUS_SQUARED?(MOBILE?160:120):distanceSquared<=FAR_RADIUS_SQUARED?(MOBILE?600:420):(MOBILE?900:420);
  if(interval&&now<(npc.nextCoarseUpdate||0))return false;
  if(interval)npc.nextCoarseUpdate=now+interval;
  return true;
}
export function npcStepSeconds(npc,now) {
  const elapsed=Math.min(.5,Math.max(.008,(now-(npc.lastSimulationAt??now-80))/1000));
  npc.lastSimulationAt=now;
  return elapsed;
}
