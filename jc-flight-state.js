// Keep flight modes mutually consistent as the player switches abilities.
export function transitionFlight(state, action) {
  const current = {
    flying: false, hypersonic: false, glide: false, diving: false,
    height: 0, descending: 0, ...state
  };
  switch (action) {
    case 'takeoff':
      return {...current, flying:true, hypersonic:false, glide:false, diving:false, height:Math.max(6,current.height), descending:0};
    case 'boost': {
      const start = current.flying ? current : transitionFlight(current,'takeoff');
      return {...start, hypersonic:!current.hypersonic, glide:false, diving:false, height:Math.max(18,start.height), descending:0};
    }
    case 'surge': {
      const start=current.flying?current:transitionFlight(current,'takeoff');
      return {...start,hypersonic:true,glide:false,diving:false,height:Math.max(18,start.height),descending:0};
    }
    case 'hover':
      return {...current, flying:true, hypersonic:false, glide:false, diving:false, height:current.flying?Math.max(5,current.height):5, descending:0};
    case 'leap':
      return {...current, flying:true, hypersonic:false, glide:false, diving:false, height:current.height+14, descending:0};
    case 'glide': {
      const start = current.flying ? current : transitionFlight(current,'takeoff');
      return {...start, hypersonic:false, glide:!current.glide, diving:false, height:Math.max(8,start.height), descending:0};
    }
    case 'sky-lift':
      return {...current, flying:true, hypersonic:false, glide:false, diving:false, height:current.height+28, descending:0};
    case 'dive':
      return current.flying ? {...current, hypersonic:false, glide:false, diving:true, descending:2} : current;
    case 'land':
      return {...current, flying:false, hypersonic:false, glide:false, diving:false, descending:1};
    case 'touchdown':
    case 'recall':
      return {...current, flying:false, hypersonic:false, glide:false, diving:false, height:0, descending:0};
    case 'impact':
      return {...current, flying:false, hypersonic:false, glide:false, diving:false, height:0, descending:0};
    default:
      return current;
  }
}

export function shouldTouchDown(flying,previousHeight,height,verticalVelocity){return flying&&previousHeight>0&&height===0&&verticalVelocity<=0;}

// Explicit vertical travel and level travel should not inherit drift on the
// other axis from the preceding manoeuvre.
export function alignFlightVelocity(velocity,desired,{diving=false,gliding=false}={}){
  const horizontal=desired.x*desired.x+desired.z*desired.z;
  if(horizontal<1e-8&&Math.abs(desired.y)>1e-8){velocity.x=0;velocity.z=0;}
  if(Math.abs(desired.y)<1e-8&&!diving&&!gliding)velocity.y=0;
  return velocity;
}

export function flightHeightAboveTerrain(height,previousTerrain,nextTerrain){
  return Math.max(0,previousTerrain+height-nextTerrain);
}

// Cruise turns retain a little momentum, while braking remains decisive. All
// rates are per second, consumed by the existing exponential velocity solver.
export function flightControlTuning({velocity,desired,boosting=false,braking=false,gliding=false}={}){
  const speed=Math.hypot(velocity?.x||0,velocity?.y||0,velocity?.z||0);
  const input=Math.hypot(desired?.x||0,desired?.y||0,desired?.z||0);
  if(braking)return {rate:12,acceleration:Math.max(180,speed*3.5)};
  if(input<.01)return {rate:gliding?2.2:7,acceleration:gliding?45:Math.max(110,speed*2.2)};
  return {rate:boosting?5.5:gliding?4.5:8,acceleration:boosting?Math.max(420,speed*3):gliding?75:Math.max(135,speed*3)};
}

// Body orientation follows actual travel, not simply the held key. This avoids
// a horizontal Superman pose at standstill and banks into an ongoing turn.
export function flightAttitude({velocity,yaw=0,lateral=0,braking=false,diving=false,gliding=false}={},out={}){
  const x=velocity?.x||0,y=velocity?.y||0,z=velocity?.z||0;
  const horizontal=Math.hypot(x,z),speed=Math.hypot(horizontal,y);
  const blend=Math.max(0,Math.min(1,(speed-5)/24));
  const eased=blend*blend*(3-2*blend);
  // Local +Y runs head-to-toe. Pitch JC toward velocity: level flight points
  // the head along -Z, while a vertical climb keeps the body upright.
  out.pitch=diving?-Math.PI:braking?Math.min(.4,horizontal/180):-Math.atan2(horizontal,y)*eased;
  if(!diving&&horizontal<.1&&y>=0)out.pitch=0;
  const direction=horizontal>.2?Math.atan2(x,-z):yaw;
  const turn=Math.atan2(Math.sin(yaw-direction),Math.cos(yaw-direction));
  out.bank=braking?0:Math.max(-.52,Math.min(.52,-lateral*.26-turn*.36))*eased;
  out.heading=direction;
  out.knee=braking?.62:diving?.15:gliding?.12:.06+Math.max(0,1-eased)*.12;
  return out;
}

// Held throttle ramps up; release and braking return to precision flight.
export function manualFlightSpeed(previous,{held=false,braking=false,descending=false,limit=2400,dt=0}={}){
 const base=12,cap=Math.max(base,Math.min(2400,limit));
 if(braking||descending)return base;
 const target=held?cap:base,rate=held?120+Math.min(360,Math.max(0,previous-base)*1.5):Math.max(120,previous*4),step=rate*Math.min(.1,Math.max(0,dt));
 return Math.max(base,Math.min(cap,previous+Math.max(-step,Math.min(step,target-previous))));
}

// Descent accelerates with clearance and slows near touchdown. Braking holds
// altitude even if the player is still holding a climb or descend trigger.
export function manualFlightVerticalSpeed(height,{rising=false,descending=false,braking=false}={}){
 if(braking||rising===descending)return 0;
 const clearance=Math.max(0,Number(height)||0);
 if(descending)return -Math.min(24,3+clearance*.22);
 if(rising)return Math.min(22,8+clearance*.18);
 return 0;
}
