import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {flightControlTuning,manualFlightSpeed} from '../jc-flight-state.js';
import {accelerateVelocity} from '../realistic-motion.js';

for(const fps of [15,20,30,60,120]){
 const dt=1/fps,velocity=new THREE.Vector3(0,0,-2400),desired=new THREE.Vector3(1,0,0);
 let speed=2400;
 for(let frame=0;frame<fps*2;frame++){
  speed=manualFlightSpeed(speed,{dt});
  const tuning=flightControlTuning({velocity,desired});
  accelerateVelocity(velocity,desired,speed,tuning.rate,tuning.acceleration,dt);
 }
 assert(velocity.z>-.5,'released throttle permits a high-speed turn without dragging past the target');
 assert(velocity.x>11&&velocity.x<13,'turn settles back to precision speed within two seconds');
}
assert.equal(flightControlTuning({velocity:new THREE.Vector3(0,0,-12),desired:new THREE.Vector3(1,0,0)}).acceleration,135,'precision flight keeps its established acceleration');
console.log('PASS high-speed release turns at 15/20/30/60/120 Hz, precision acceleration');

const distances=[];
for(const fps of [15,20,30,60,120]){
 const dt=1/fps,velocity=new THREE.Vector3(),desired=new THREE.Vector3(0,0,-1);
 let speed=12,distance=0;
 for(let frame=0;frame<fps*8;frame++){
  speed=manualFlightSpeed(speed,{held:true,dt});
  const tuning=flightControlTuning({velocity,desired,boosting:true});
  accelerateVelocity(velocity,desired,speed,tuning.rate,tuning.acceleration,dt);
  distance+=velocity.length()*dt;
 }
 assert.equal(speed,2400,'held throttle reaches the cap in eight wall-clock seconds');
 assert(velocity.length()>2399,'real velocity reaches hypersonic speed on low FPS devices');
 distances.push(distance);
}
assert(Math.max(...distances)/Math.min(...distances)<1.01,'low FPS covers the same flight distance within one percent');
console.log('PASS eight-second hypersonic acceleration and displacement at 15/20/30/60/120 FPS');
