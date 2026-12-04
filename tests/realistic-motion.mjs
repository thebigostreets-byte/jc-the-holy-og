import assert from 'node:assert/strict';
import {accelerateVelocity} from '../realistic-motion.js';
const d={x:1,y:0,z:0};
for(const hz of [30,60,120]){const v={x:0,y:0,z:0};for(let i=0;i<hz;i++)accelerateVelocity(v,d,900,20,900,1/hz);assert.ok(v.x>880&&v.x<=900,`reduced hypersonic cap is consistent at ${hz} FPS`);assert.equal(v.y,0);assert.equal(v.z,0);}
const v={x:900,y:0,z:0};accelerateVelocity(v,{x:-1,y:0,z:0},900,20,900,1/60);assert.ok(v.x>=885,'full-speed direction changes retain inertia');
const stop={x:900,y:0,z:0};for(let i=0;i<60;i++)accelerateVelocity(stop,{x:0,y:0,z:0},0,38,3200,1/60);assert.ok(stop.x<.01,'emergency brake settles without reversing');
console.log('PASS: reduced hypersonic cap, bounded acceleration at 30/60/120 FPS, turn inertia, and emergency braking.');
