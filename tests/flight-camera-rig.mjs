import assert from 'node:assert/strict';
import {flightCameraDistance,flightCameraElevation,cameraClearance,touchSlideAxis} from '../jc-control-math.js';

assert.equal(flightCameraDistance({flying:false,height:900,speed:500}),6.8,'grounded camera remains close');
const hover=flightCameraDistance({flying:true,height:0,speed:0});
const ascent=flightCameraDistance({flying:true,height:107,speed:0});
const cruise=flightCameraDistance({flying:true,height:107,speed:270});
const boosted=flightCameraDistance({flying:true,height:2000,speed:900,boosting:true});
for(const [phase,distance] of Object.entries({hover,ascent,cruise,boosted}))
  assert.equal(distance,6.8,`${phase} keeps the same close distance as the grounded camera`);
assert.equal(flightCameraElevation(6.8,true),2.35,'flight uses the grounded camera elevation');
assert.equal(flightCameraElevation(6.8,false),2.35,'ground camera keeps its normal height');
for(const speed of [0,32,2400]){
 assert.equal(flightCameraDistance({flying:true,shoulderView:true,speed}),3.8);
}
assert.equal(flightCameraElevation(3.8,true,true),1.05);
assert.equal(flightCameraDistance({flying:false,shoulderView:true}),6.8);
console.log('PASS: camera framing stays close throughout hover, ascent, cruise and boost.');

assert.equal(cameraClearance(1,.3,.016),.3);
assert(cameraClearance(.3,1,.016)>.3 && cameraClearance(.3,1,.016)<1);
assert.equal(cameraClearance(.8,.4,1),.4);
const axes={};
touchSlideAxis(0,0,30,axes);assert.deepEqual(axes,{x:0,y:0});
touchSlideAxis(15,-15,30,axes);assert.deepEqual(axes,{x:.5,y:-.5});
touchSlideAxis(60,80,30,axes);assert.equal(Math.hypot(axes.x,axes.y),1);
