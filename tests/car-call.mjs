import assert from 'node:assert/strict';
import {findCarArrival} from '../car-call.js';
const p={x:100,z:200};
const spot=findCarArrival(p,{groundAt:()=>130,isSafe:()=>true,isRoadway:(x,z)=>z>=216});assert.ok(spot.z>=216,'actual roadway is preferred to nearer off-road ground');assert.equal(spot.y,130);
const blocked=findCarArrival(p,{groundAt:()=>130,isSafe:()=>false,isRoadway:()=>true});assert.equal(blocked,null);
const noGround=findCarArrival(p,{groundAt:()=>NaN,isSafe:()=>true,isRoadway:()=>true});assert.equal(noGround,null);
const fallback=findCarArrival(p,{groundAt:()=>150,isSafe:()=>true,isRoadway:()=>false});assert.equal(Math.hypot(fallback.x-p.x,fallback.z-p.z),8);
console.log('PASS: car summons prefer mapped roads, reject buildings/invalid ground, and provide safe open parking.');
