import * as THREE from './three.module.js';

export const LIGHT_DASH=Object.freeze({range:600,chargeMs:110,trailMs:240,cooldownMs:950,clearance:1.5,radius:1.2,sampleStep:.5,minDistance:3});
const finite=v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z);
const copy=v=>({x:v.x,y:v.y,z:v.z});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

// All positions are world-space feet positions, except the camera's aim point.
// Sampling uses the same expanded player collider as normal flight, so even a
// thin wall cannot fall between samples. Terrain and unloaded areas stop travel.
export function planLightDash({origin,cameraOrigin=origin,cameraDirection,aimPoint=null,raycast=null,groundAt=()=>0,blockedAt=()=>false,isReady=()=>true,range=LIGHT_DASH.range,clearance=LIGHT_DASH.clearance,radius=LIGHT_DASH.radius,sampleStep=LIGHT_DASH.sampleStep}={}){
 if(!finite(origin))return {ok:false,reason:'invalid-origin'};
 range=Number.isFinite(range)?Math.max(3,Math.min(2000,range)):LIGHT_DASH.range;
 clearance=Number.isFinite(clearance)?Math.max(.1,clearance):LIGHT_DASH.clearance;
 radius=Number.isFinite(radius)?Math.max(.1,radius):LIGHT_DASH.radius;
 const step=Math.max(.1,Math.min(radius*.5,Number.isFinite(sampleStep)?sampleStep:LIGHT_DASH.sampleStep));
 let point=finite(aimPoint)?copy(aimPoint):null;
 if(!point){
  if(!finite(cameraOrigin)||!finite(cameraDirection))return {ok:false,reason:'invalid-aim'};
  const length=Math.hypot(cameraDirection.x,cameraDirection.y,cameraDirection.z);
  if(length<1e-8)return {ok:false,reason:'invalid-aim'};
  const dir={x:cameraDirection.x/length,y:cameraDirection.y/length,z:cameraDirection.z/length};
  const hit=raycast?.(cameraOrigin,dir,range);
  point=finite(hit?.point)?copy(hit.point):{x:cameraOrigin.x+dir.x*range,y:cameraOrigin.y+dir.y*range,z:cameraOrigin.z+dir.z*range};
 }
 const delta={x:point.x-origin.x,y:point.y-origin.y,z:point.z-origin.z},length=Math.hypot(delta.x,delta.y,delta.z);
 if(length<LIGHT_DASH.minDistance)return {ok:false,reason:'too-close'};
 const travel=Math.min(range,length),steps=Math.ceil(travel/step),direction={x:delta.x/length,y:delta.y/length,z:delta.z/length};
 const safe=p=>{
  if(!isReady(p.x,p.z))return 'area-not-ready';
  const ground=groundAt(p.x,p.z);
  if(!Number.isFinite(ground)||p.y<ground+clearance)return 'terrain';
  return blockedAt(p.x,p.y,p.z,radius)?'obstacle':null;
 };
 const originReason=safe(origin);if(originReason)return {ok:false,reason:originReason};
 let destination=copy(origin),stoppedBy=null;
 for(let i=1;i<=steps;i++){
  const d=travel*i/steps,p={x:origin.x+direction.x*d,y:origin.y+direction.y*d,z:origin.z+direction.z*d};
  stoppedBy=safe(p);if(stoppedBy)break;destination=p;
 }
 const travelled=distance(origin,destination);
 if(travelled<LIGHT_DASH.minDistance)return {ok:false,reason:stoppedBy||'too-close'};
 // The visible beam ends at the safe travel endpoint when clearance truncates
 // the route. This avoids promising a destination beyond an intervening wall.
 const beamPoint=stoppedBy||length>range?{x:destination.x,y:destination.y+1.8,z:destination.z}:copy(point);
 return {ok:true,origin:copy(origin),destination,aimPoint:point,beamPoint,direction,distance:travelled,stoppedBy};
}

export function canLightDash(state){return !!state?.playing&&!!state.flying&&!state.driving&&!state.paused&&!state.menuOpen&&!state.conversationOpen&&!state.skyView;}

// The owner keeps flightHeight/terrainY and camera state consistent in onArrive.
// Call update every playable frame and cancel from input-reset/pause hooks.
export function createLightDash({scene=null,getState,getPosition,getAim,groundAt,blockedAt,isReady,raycast,onStart=()=>{},onArrive=()=>{},onCancel=()=>{},range=LIGHT_DASH.range}={}){
 let active=null,nextAt=0,disposed=false,trailUntil=0;
 const root=new THREE.Group();root.name='White light-speed flight beam';root.visible=false;
 const coreMaterial=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:1,toneMapped:false,depthWrite:false});
 const glowMaterial=new THREE.MeshBasicMaterial({color:0xeaf7ff,transparent:true,opacity:.22,toneMapped:false,depthWrite:false,blending:THREE.AdditiveBlending});
 const geometry=new THREE.CylinderGeometry(1,1,1,8,1,true),core=new THREE.Mesh(geometry,coreMaterial),glow=new THREE.Mesh(geometry,glowMaterial);
 const endpoint=new THREE.Mesh(new THREE.SphereGeometry(.5,12,8),coreMaterial);root.add(core,glow,endpoint);scene?.add(root);
 const from=new THREE.Vector3(),to=new THREE.Vector3(),axis=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
 function draw(plan){
  from.set(plan.origin.x,plan.origin.y+2.2,plan.origin.z);to.set(plan.beamPoint.x,plan.beamPoint.y,plan.beamPoint.z);axis.copy(to).sub(from);
  for(const [mesh,width] of [[core,.055],[glow,.2]]){mesh.position.copy(from).add(to).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(up,axis.clone().normalize());mesh.scale.set(width,axis.length(),width);}
  endpoint.position.copy(to);root.visible=true;coreMaterial.opacity=1;glowMaterial.opacity=.22;
 }
 function cancel(reason='cancelled'){
  const hadActive=!!active;active=null;trailUntil=0;root.visible=false;if(hadActive)onCancel(reason);return hadActive;
 }
 function plan(aimPoint=null){const aim=getAim?.()||{};return planLightDash({origin:getPosition?.(),...aim,aimPoint:aimPoint||aim.aimPoint,groundAt,blockedAt,isReady,raycast,range});}
 const api={
  root,
  get charging(){return !!active;},
  get cooldownUntil(){return nextAt;},
  start(now=performance.now()){
   if(disposed||!Number.isFinite(now))return {ok:false,reason:'unavailable'};
   if(!canLightDash(getState?.()))return {ok:false,reason:'flight-only'};
   if(active||now<nextAt)return {ok:false,reason:'cooldown',remainingMs:Math.max(0,nextAt-now)};
   const route=plan();if(!route.ok)return route;
   active={route,started:now};nextAt=now+LIGHT_DASH.cooldownMs;draw(route);onStart(route);return route;
  },
  update(now=performance.now()){
   if(disposed)return null;
   if(active){
    if(!canLightDash(getState?.())){cancel('flight-interrupted');return null;}
    const elapsed=now-active.started;
    if(!Number.isFinite(elapsed)||elapsed<0||elapsed>750){cancel('stale-frame');return null;}
    if(elapsed<LIGHT_DASH.chargeMs){glowMaterial.opacity=.15+.3*elapsed/LIGHT_DASH.chargeMs;return {phase:'charging',route:active.route};}
    // Cover may move or load during the charge. Recheck from the current player
    // position and stop on its near side instead of reusing a stale safe point.
    const route=plan(active.route.aimPoint);active=null;
    if(!route.ok){root.visible=false;onCancel(route.reason);return null;}
    draw(route);trailUntil=now+LIGHT_DASH.trailMs;onArrive(route.destination,route);return {phase:'arrived',route};
   }
   if(root.visible){const fraction=Math.max(0,(trailUntil-now)/LIGHT_DASH.trailMs);coreMaterial.opacity=fraction;glowMaterial.opacity=.22*fraction;root.visible=fraction>0;}
   return null;
  },
  cancel,
  dispose(){cancel('disposed');disposed=true;root.removeFromParent();geometry.dispose();endpoint.geometry.dispose();coreMaterial.dispose();glowMaterial.dispose();}
 };
 return api;
}
