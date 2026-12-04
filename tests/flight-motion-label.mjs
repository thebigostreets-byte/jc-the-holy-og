import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {flightLabelForMotion,flightPoseForMotion} from '../jc-character-pose.js';
const line=readFileSync('jc-map-game.js','utf8').split('\n').find(line=>line.includes('setTextIfChanged(stateLabel,'));assert(line);
for(const [height,horizontalSpeed,expected] of [[2000,0,'HOVER'],[2000,12,'CRUISE'],[6,180,'CRUISE']]){
 const pose=flightPoseForMotion({flying:true,height,horizontalSpeed});let actual;
 const context=vm.createContext({flying:true,flightHeight:height,flightPose:pose,braking:false,boost:false,drivingCar:false,teleportAim:false,flightLabelForMotion,stateLabel:{},setTextIfChanged:(_,text)=>{actual=text;}});
 vm.runInContext(line,context);assert.equal(actual,expected,'actual HUD uses movement rather than altitude');
}
for(const [pose,label] of [[15,'STRAFING'],[16,'STRAFING'],[17,'GLIDE'],[18,'ASCENDING'],[19,'DIVE'],[21,'BRAKING'],[22,'DESCENDING']])assert.equal(flightLabelForMotion({flying:true,pose,height:100}),label);
assert.equal(flightLabelForMotion({flying:false,height:2}),'LANDING');assert.equal(flightLabelForMotion({}),'GROUNDED');
assert.equal(flightLabelForMotion({flying:true,pose:20,braking:true,boosting:true}),'BRAKING');
console.log('PASS actual HUD: high-altitude hover, low-altitude cruise, climb/descent/bank/glide/dive, brake priority and landing');
