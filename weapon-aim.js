// NPC positions already include ground + 1.55 m (jc-npcs.js).
export const finiteWeaponVector=v=>!!v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z);
export function isLiveWeaponTarget(target){
 return !!target&&!target.collapse&&!target.disposed&&target.active!==false&&(target.health??100)>0&&finiteWeaponVector(target.position);
}
export function writeWeaponTargetPoint(target,out){
 if(!isLiveWeaponTarget(target))return false;
 out.x=target.position.x;out.y=target.position.y;out.z=target.position.z;return true;
}
// Caller-owned vectors avoid frame allocations. Cover resolution remains with
// the raycast caller; a locked target never grants a shot through an obstacle.
export function resolveWeaponAim({origin,cameraOrigin,cameraDirection,lockedEnemy=null,maxDistance=105,fallbackDistance=200},out){
 const start=finiteWeaponVector(origin)?origin:finiteWeaponVector(cameraOrigin)?cameraOrigin:null;
 out.origin.x=start?.x??0;out.origin.y=start?.y??0;out.origin.z=start?.z??0;
 const range=Number.isFinite(maxDistance)&&maxDistance>0?maxDistance:105;
 out.locked=writeWeaponTargetPoint(lockedEnemy,out.point)&&Math.hypot(out.point.x-out.origin.x,out.point.y-out.origin.y,out.point.z-out.origin.z)<=range;
 if(!out.locked){
  const camera=finiteWeaponVector(cameraOrigin)?cameraOrigin:out.origin;
  const valid=finiteWeaponVector(cameraDirection),length=valid?Math.hypot(cameraDirection.x,cameraDirection.y,cameraDirection.z):0;
  const distance=Number.isFinite(fallbackDistance)&&fallbackDistance>0?fallbackDistance:200;
  out.point.x=camera.x+(length>1e-8?cameraDirection.x/length:0)*distance;
  out.point.y=camera.y+(length>1e-8?cameraDirection.y/length:0)*distance;
  out.point.z=camera.z+(length>1e-8?cameraDirection.z/length:-1)*distance;
 }
 let x=out.point.x-out.origin.x,y=out.point.y-out.origin.y,z=out.point.z-out.origin.z,length=Math.hypot(x,y,z);
 if(length<1e-8){
  out.locked=false;const valid=finiteWeaponVector(cameraDirection);
  x=valid?cameraDirection.x:0;y=valid?cameraDirection.y:0;z=valid?cameraDirection.z:-1;length=Math.hypot(x,y,z);
  if(length<1e-8){x=0;y=0;z=-1;length=1;}
  out.point.x=out.origin.x+x/length*range;out.point.y=out.origin.y+y/length*range;out.point.z=out.origin.z+z/length*range;
 }
 out.direction.x=x/length;out.direction.y=y/length;out.direction.z=z/length;return out;
}
