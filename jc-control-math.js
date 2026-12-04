// Frame-rate independent input response shared by desktop, touch and gamepad.
export function stickAxis(value,deadzone=.16){return Math.abs(value)<=deadzone?0:Math.sign(value)*Math.min(1,(Math.abs(value)-deadzone)/(1-deadzone));}
// Gentle progressive response keeps older N64 sticks precise near centre without losing full throw.
export function n64StickAxis(value,deadzone=.18){const linear=stickAxis(value,deadzone);return Math.sign(linear)*(.42*Math.abs(linear)+.58*Math.pow(Math.abs(linear),1.6));}
export function isN64Pad(pad){const id=String(pad?.id||'').toLowerCase();return /n64|nintendo 64/.test(id)||(!pad?.mapping&&pad?.axes?.length===2&&(pad?.buttons?.length||0)<=12);}
// Standard Gamepad API button indices. Keep these separate from the legacy N64 adapter map.
export const standardPadActions=[[0,'jump'],[1,'cast'],[2,'hypersonic'],[3,'car'],[4,'flight'],[5,'shield'],[8,'wheel'],[9,'pause']];
export const standardPadHolds=[[0,'Space'],[6,'Control'],[7,'Space']];
export function readN64Camera(pad){const b=pad?.buttons||[];if((pad?.axes?.length||0)>=4)return {x:n64StickAxis(pad.axes[2]||0),y:n64StickAxis(pad.axes[3]||0)};return {x:Number(!!b[3]?.pressed)-Number(!!b[2]?.pressed),y:Number(!!b[4]?.pressed)-Number(!!b[5]?.pressed)};}
export function advanceLook(yaw,pitch,x,y,dt){
  const step=Math.max(0,dt);
  return {yaw:yaw+x*1.8*step,pitch:Math.max(-.62,Math.min(.62,pitch-y*1.35*step))};
}
export function setFlightForward(target,yaw,pitch){
  const horizontal=Math.cos(pitch);
  target.set(Math.sin(yaw)*horizontal,Math.sin(pitch),-Math.cos(yaw)*horizontal);
  return target;
}
// Keep JC close in frame on foot and through every flight mode. Speed and
// altitude never widen the follow camera; only vehicle driving uses a longer boom.
export function flightCameraDistance({flying=false,shoulderView=false}={}){return flying&&shoulderView?3.8:6.8;}
export function flightCameraElevation(_distance,flying,shoulderView=false){return flying&&shoulderView?1.05:2.35;}
export function response(rate,dt){return 1-Math.exp(-rate*Math.max(0,dt));}
export function advanceGait(phase,speed,dt,sprint=false){
  const cadence=speed>.2?Math.min(sprint?14:10,Math.max(2.8,speed*(sprint?1.1:1.35))):0;
  return (phase+cadence*Math.min(.1,Math.max(0,dt)))%8;
}
export function advanceChain(previous,time){const count=previous.count&&time-previous.last<=12?Math.min(8,previous.count+1):1;return {count,last:time,points:previous.points+100*count};}


// A touchdown is neutral anywhere in the pad. Sliding then sets direction.
export function touchSlideAxis(dx,dy,travel,out){
  const scale=Math.max(1,travel,Math.hypot(dx,dy));
  out.x=dx/scale;
  out.y=dy/scale;
}

export function cameraClearance(previous,available,elapsedSeconds){
  if(available<=previous)return available;
  return previous+(available-previous)*response(8,Math.min(.1,elapsedSeconds));
}
