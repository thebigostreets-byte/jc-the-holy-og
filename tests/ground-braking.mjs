import assert from 'node:assert/strict';
import {accelerateVelocity,groundAcceleration} from '../realistic-motion.js';
for(const hz of [30,60,120]){
 const velocity={x:60,y:0,z:0},desired={x:0,y:0,z:0};let distance=0;
 for(let frame=0;frame<hz;frame++){
  accelerateVelocity(velocity,desired,4.8,24,groundAcceleration(velocity,desired,4.8),1/hz);
  distance+=velocity.x/hz;
 }
 assert.ok(distance<9,`super-run release stops within 9 m at ${hz} FPS, got ${distance}`);
 assert.ok(Math.abs(velocity.x)<.01,'released input settles to rest');
 const moving={x:60,y:0,z:0},forward={x:1,y:0,z:0};
 for(let i=0;i<hz/2;i++)accelerateVelocity(moving,forward,4.8,32,groundAcceleration(moving,forward,4.8),1/hz);
 assert.ok(moving.x<5,'releasing sprint returns promptly to walking speed');
}
assert.equal(groundAcceleration({x:0,z:0},{x:1,z:0},4.8),18,'normal walking acceleration remains gentle');
assert.equal(groundAcceleration({x:30,z:0},{x:-1,z:0},60,true),240,'reversal brakes before accelerating the other way');
console.log('PASS responsive super-run stopping, sprint release and reversal across 30/60/120 FPS');
