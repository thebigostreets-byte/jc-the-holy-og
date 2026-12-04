export function selectFlightPose({ diving = false, braking = false, rising = false, descending = false, gliding = false, lateral = 0, boosting = false, fast = false, horizontalSpeed = 0 } = {}) {
  // Explicit maneuvers take priority over the speed gate. Braking zeroes
  // velocity before pose selection, so checking speed first hides the brake.
  if (braking) return 21;
  if (diving) return 19;
  if (rising) return 18;
  if (descending) return 22;
  if (gliding) return 17;
  if (lateral < -0.25) return 15;
  if (lateral > 0.25) return 16;
  return fast||horizontalSpeed>=24?20:14;
}

export function flightPoseForMotion({flying,height=0,descendingMode=false,...controls}={}){
  if(!flying&&height<=0)return null;
  return selectFlightPose({...controls,descending:controls.descending||(!flying&&descendingMode)});
}

// HUD describes the selected movement pose, independent of world altitude.
export function flightLabelForMotion({flying=false,height=0,pose=null,braking=false,boosting=false}={}){
 if(braking)return 'BRAKING';
 if(!flying)return height>0?'LANDING':'GROUNDED';
 if(pose===19)return 'DIVE';
 if(boosting)return 'ACCELERATING';
 return ({14:'HOVER',15:'STRAFING',16:'STRAFING',17:'GLIDE',18:'ASCENDING',20:'CRUISE',21:'BRAKING',22:'DESCENDING'})[pose]||'HOVER';
}

export function flightSpeedForInput(inputStrength,boost=false,braking=false,baseSpeed=boost?900:75){
  if(braking)return 0;
  const throttle=Math.max(0,Math.min(1,Number(inputStrength)||0));
  return baseSpeed*Math.max(boost?.28:.22,throttle);
}

export function selectGroundPose(horizontalSpeed, stepPhase, sprinting = false) {
  if (horizontalSpeed <= 0.2) return 0;
  const frames = sprinting ? [31,32,33,34,35,36,37,38] : [23,24,25,26,27,28,29,30];
  return frames[((Math.floor(Number(stepPhase)||0)%frames.length)+frames.length)%frames.length];
}

export const miraclePose = {
  flight:14,hypersonic:20,teleport:8,portal:8,'soul-corruption':9,'beam-down':8,dash:15,hover:14,leap:18,glide:17,'sky-lift':22,skydive:19,'phase-step':8,recall:8,'time-step':8,
  'light-pulse':5,'divine-beam':13,'chain-light':5,'radiance-nova':13,shield:3,heal:2,cleanse:2,reveal:4,sunrise:13,sanctuary:3,restore:2,'grace-surge':1,shockwave:11,
  rain:7,lightning:5,telekinesis:11,crumble:10,rebuild:4,bless:3,exorcise:13,stasis:11,vortex:5,repel:11,attract:4,'slow-time':8,'redemption-wave':12,
  'heavenly-spear':6,'judgment-storm':13,singularity:5,'sonic-boom':20,'answer-prayer':1,'ruin-lives':10
};

// A complete directional pose cycle, sampled every 3.6 degrees. Interpolate
// through the wrap rather than rounding the barrel to a nearby frame.
export const weaponAimFrames=Object.freeze(Array.from({length:100},(_,index)=>Object.freeze({index,yaw:index*Math.PI*2/100})));
export function sampleWeaponAimFrame(x,z){
 const turn=Math.PI*2,yaw=((Math.atan2(x,-z)%turn)+turn)%turn,phase=yaw/turn*weaponAimFrames.length;
 const index=Math.floor(phase)%100,next=(index+1)%100,blend=phase-Math.floor(phase);
 const start=weaponAimFrames[index].yaw,end=next===0?turn:weaponAimFrames[next].yaw;
 return {index,next,blend,yaw:start+(end-start)*blend};
}
export const weaponPose = Object.freeze({sidearm:39,sling:45,sword:43,peterSword:47,edenSword:49,rod:41,ark:51,pitchfork:53});
export function weaponActionPose(id,elapsed=0){
 // Rig poses run alongside the existing hand IK and locomotion.
 if(id==='sidearm')return elapsed<55?39:elapsed<125?40:elapsed<200?59:61;
 if(id==='pitchfork')return elapsed<90?56:elapsed<210?53:elapsed<340?54:elapsed<430?60:61;
 if(id==='sling')return elapsed<100?45:elapsed<180?56:elapsed<285?46:elapsed<370?60:61;
 const base=weaponPose[id]??39,windup=id==='ark'?140:125;
 return elapsed<windup?base:elapsed<windup+110?base+1:elapsed<windup+210?60:61;
}
export function resolvePoseVisual(frames,legacy,index,view,idle,rig={}){
 if(rig[view]?.[index]?.source==='gmail-reference')return {frame:rig[view][index],source:'gmail-reference',index,view};
 const rear=legacy[index];
 if(view==='rear'&&rear?.source==='real-life')return {frame:rear,source:'real-life',index,view};
 if((view==='left'||view==='right')&&rig[view]?.[index])return {frame:rig[view][index],source:'rig',index,view};
 const frame=frames[view]?.[index];
 if(frame)return {frame,source:'atlas',index,view};
 if(rig[view]?.[index])return {frame:rig[view][index],source:'rig',index,view};
 if(index===0&&idle)return {frame:{texture:idle,aspect:.75,height:3.4},source:'idle',index,view};
 if(rear&&view==='rear')return {frame:rear,source:rear.source||'legacy',index,view};
 return null;
}
// Hand positions in the existing padded action atlas (bottom-left UV basis).
// These anchors place equipment at the visible hand, not at a fixed hip offset.
export function poseWeaponAnchor(index,view='rear'){
 const anchors={0:[.67,.43],2:[.79,.79],3:[.83,.46],5:[.87,.87],6:[.77,.92],39:[.73,.66],40:[.73,.66],41:[.73,.53],42:[.77,.65],43:[.72,.48],44:[.76,.58],45:[.73,.49],46:[.75,.72],47:[.72,.47],48:[.76,.57],49:[.72,.48],50:[.76,.58],51:[.71,.49],52:[.72,.55],53:[.73,.63],54:[.73,.63],55:[.73,.64],56:[.74,.69],57:[.77,.66],58:[.75,.61],59:[.72,.65],60:[.72,.59],61:[.69,.49]};
 let [x,y]=anchors[index]||[.68,.46];
 // The weapon stays in the right hand while the grounded walk/run atlas cycles.
 // Track its small wrist swing instead of pinning it to one static hip point.
 if(index>=23&&index<=38){
  const phase=(index-(index>=31?31:23))/8*Math.PI*2;
  const sprint=index>=31?1:.68;
  x=.68+.035*sprint*Math.sin(phase);
  y=.44+.025*sprint*Math.cos(phase);
 }
 return {x:(view==='front'?1-x:x)-.5,y};
}
