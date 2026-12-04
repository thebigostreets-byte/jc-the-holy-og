// Browser standard mapping: DualSense, DualShock and Xbox-compatible controllers.
export function radialStick(x=0,y=0,deadzone=.16,out={x:0,y:0}) {
 const length=Math.hypot(x,y),scale=length>deadzone?Math.min(1,(length-deadzone)/(1-deadzone))/length:0;
 out.x=x*scale;out.y=y*scale;return out;
}
export function createStandardController(){
 const blocked=new Uint8Array(18),held=new Uint8Array(18),previous=new Uint8Array(18),pressed=new Uint8Array(18),released=new Uint8Array(18);
 const state={connected:false,move:{x:0,y:0},look:{x:0,y:0},held,pressed,released,gas:0,brake:0,menuX:0,menuY:0};
 let identity='',oldX=0,oldY=0,suspended=false,blockMove=false,blockLook=false;
 return {state,suspend(){suspended=true;for(const values of [held,previous,pressed,released])values.fill(0);state.gas=state.brake=state.move.x=state.move.y=state.look.x=state.look.y=state.menuX=state.menuY=0;},poll(pad){
  const next=pad?`${pad.index}:${pad.id}`:'';const changed=next!==identity||suspended;suspended=false;identity=next;state.connected=!!pad;
  for(let i=0;i<18;i++){const b=pad?.buttons?.[i],down=!!(b&&(b.pressed||b.value>.55));const active=down||((i===6||i===7)&&(b?.value||0)>.1);if(changed)blocked[i]=active?1:0;if(!active)blocked[i]=0;held[i]=down&&!blocked[i]?1:0;pressed[i]=held[i]&&!previous[i]&&!changed?1:0;released[i]=!held[i]&&previous[i]&&!changed?1:0;previous[i]=held[i];}
  radialStick(pad?.axes?.[0],pad?.axes?.[1],.16,state.move);radialStick(pad?.axes?.[2],pad?.axes?.[3],.12,state.look);
  if(changed){blockMove=!!(state.move.x||state.move.y);blockLook=!!(state.look.x||state.look.y);}
  if(!state.move.x&&!state.move.y)blockMove=false;if(!state.look.x&&!state.look.y)blockLook=false;
  if(blockMove)state.move.x=state.move.y=0;if(blockLook)state.look.x=state.look.y=0;
  state.gas=pad?Math.max(0,Math.min(1,blocked[7]?0:(pad.buttons?.[7]?.value??held[7]))):0;state.brake=pad?Math.max(0,Math.min(1,blocked[6]?0:(pad.buttons?.[6]?.value??held[6]))):0;
  const x=Math.abs(state.move.x)>.6?Math.sign(state.move.x):0,y=Math.abs(state.move.y)>.6?Math.sign(state.move.y):0;
  state.menuX=!changed&&x&&x!==oldX?x:0;state.menuY=!changed&&y&&y!==oldY?y:0;oldX=x;oldY=y;
  return state;
 }};
}
export function controllerDrive(input,heading,vx,vz,dt,out){
 const along=vx*Math.sin(heading)-vz*Math.cos(heading);
 out.heading=heading+input.move.x*Math.min(1,Math.hypot(vx,vz)/4)*dt*1.8*(along<-.1?-1:1);
 out.braking=!!input.held[2]||(input.brake>.1&&along>1);
 out.throttle=out.braking?0:input.gas-input.brake;
 return out;
}
