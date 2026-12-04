import {finiteWeaponVector,isLiveWeaponTarget} from './weapon-aim.js';

export function createMouseGameplayControls({onModeChange=()=>{},onPreset=()=>{},onFire=()=>{},onTarget=()=>{},onAbilityStep=()=>{}}={}){
 let mode='weapon',mostRecentPreset=0;
 function activatePreset(index){if(!Number.isInteger(index)||index<0||index>3)return false;mostRecentPreset=index;onPreset(index);return true;}
 function handleButton(button){
  if(button===1){mode=mode==='ability'?'weapon':'ability';onModeChange(mode);return 'mode';}
  if(mode==='ability'){
   if(button===0)return activatePreset(0)?'preset':null;
   if(button===2)return activatePreset(1)?'preset':null;
   return null;
  }
  if(button===0){onFire();return 'fire';}
  if(button===2){onTarget();return 'target';}
  return null;
 }
 function handleWheel(deltaY){if(mode!=='ability'||!Number.isFinite(deltaY)||deltaY===0)return false;onAbilityStep(mostRecentPreset,deltaY>0?1:-1);return true;}
 return {handleButton,handleWheel,activatePreset,get mode(){return mode;},get mostRecentPresetIndex(){return mostRecentPreset;}};
}

// A lock is preferred, but weapon fire can still acquire a hostile in the
// camera's forward cone. Returning null means the weapon should fire freely.
export function pickWeaponTarget({lockedEnemy=null,candidates=[],hostileFaction,origin,direction,maxDistance=105,minAlignment=.88}={}){
 if(!finiteWeaponVector(origin)||!finiteWeaponVector(direction)||!Number.isFinite(maxDistance)||maxDistance<=0)return null;
 const valid=enemy=>isLiveWeaponTarget(enemy)&&enemy.faction===hostileFaction;
 if(valid(lockedEnemy)&&Math.hypot(lockedEnemy.position.x-origin.x,lockedEnemy.position.y-origin.y,lockedEnemy.position.z-origin.z)<=maxDistance)return lockedEnemy;
 const length=Math.hypot(direction?.x||0,direction?.y||0,direction?.z||0)||1,forward={x:direction.x/length,y:direction.y/length,z:direction.z/length};
 let best=null,bestScore=Infinity;
 for(const enemy of candidates){
  if(!valid(enemy))continue;
  const dx=enemy.position.x-origin.x,dy=enemy.position.y-origin.y,dz=enemy.position.z-origin.z,distance=Math.hypot(dx,dy,dz);
  if(distance>maxDistance||distance<.01)continue;
  const alignment=(dx*forward.x+dy*forward.y+dz*forward.z)/distance;
  if(alignment<minAlignment)continue;
  const score=distance+(1-alignment)*140;
  if(score<bestScore){best=enemy;bestScore=score;}
 }
 return best;
}

// Resolve a hit only when the ray crosses the NPC's simple torso collision
// sphere. The closest along-ray hit wins, so a nearer pedestrian blocks a
// farther target instead of bullets snapping to whichever hostile is nearest.
export function pickWeaponImpact({candidates=[],origin,direction,maxDistance=105,radius=.62}={}){
 if(!finiteWeaponVector(origin)||!finiteWeaponVector(direction)||!Number.isFinite(maxDistance)||maxDistance<=0)return null;
 const length=Math.hypot(direction.x||0,direction.y||0,direction.z||0);if(length<1e-6)return null;
 const dx=direction.x/length,dy=direction.y/length,dz=direction.z/length;
 let best=null,bestAlong=Infinity;
 for(const npc of candidates){
  if(!isLiveWeaponTarget(npc))continue;
  const cx=npc.position.x-origin.x,cy=npc.position.y-origin.y,cz=npc.position.z-origin.z;
  const along=cx*dx+cy*dy+cz*dz;
  const px=cx-dx*along,py=cy-dy*along,pz=cz-dz*along;
  const requestedRadius=Number(npc.hitRadius);
  const hitRadius=Number.isFinite(requestedRadius)&&requestedRadius>0?requestedRadius:radius;
  const perpendicular=px*px+py*py+pz*pz;
  if(perpendicular>hitRadius*hitRadius)continue;
  const halfChord=Math.sqrt(Math.max(0,hitRadius*hitRadius-perpendicular));
  if(along+halfChord<0)continue;
  const entry=Math.max(0,along-halfChord);
  if(entry>maxDistance||entry>=bestAlong)continue;
  bestAlong=entry;best={npc,distance:entry,point:{x:origin.x+dx*entry,y:origin.y+dy*entry,z:origin.z+dz*entry}};
 }
 return best;
}
