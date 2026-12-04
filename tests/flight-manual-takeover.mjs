import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../three.module.js';
import {manualFlightVerticalSpeed} from '../jc-flight-state.js';
const source=readFileSync('jc-map-game.js','utf8');
const movementStart=source.indexOf('    if(flying&&!autopilotTarget){');
const movementEnd=source.indexOf('    moveSafely(',movementStart);
const movement=source.slice(movementStart,movementEnd);
// Exercise the actual movement path; helper-only tests missed this conflict.
const opposing=vm.createContext({THREE,manualFlightVerticalSpeed,flightHeight:100,flying:true,autopilotTarget:null,velocity:new THREE.Vector3(42,-16,-30),hypersonic:false,glide:true,diving:true,braking:false,riseHeld:true,dropHeld:true});
vm.runInContext(movement,opposing);
assert.equal(opposing.velocity.y,0,'opposed vertical controls must hold altitude');
assert.equal(opposing.velocity.x,42,'opposed vertical controls must preserve horizontal steering');
assert.equal(opposing.velocity.z,-30);
assert.equal(opposing.diving,false);assert.equal(opposing.glide,false);
for(const height of [0,2,100,2000])assert.equal(manualFlightVerticalSpeed(height,{rising:true,descending:true}),0);
const declaration=source.match(/const manualFlightInput=[^;]+;/)?.[0];assert(declaration);
for(const input of [
 {throttleHeld:true,braking:false,riseHeld:false,dropHeld:false},
 {throttleHeld:false,braking:true,riseHeld:false,dropHeld:false},
 {throttleHeld:false,braking:false,riseHeld:true,dropHeld:true},
 {throttleHeld:false,braking:false,riseHeld:false,dropHeld:true}
]){
 const context=vm.createContext({desired:new THREE.Vector3(),...input});
 assert.equal(vm.runInContext(declaration+'manualFlightInput',context),true,'direct flight commands immediately take over from autopilot');
}
const neutral=vm.createContext({desired:new THREE.Vector3(),throttleHeld:false,braking:false,riseHeld:false,dropHeld:false});
assert.equal(vm.runInContext(declaration+'manualFlightInput',neutral),false,'neutral controls leave autopilot running');
console.log('PASS actual manual flight path: opposed ascent/descent holds altitude and preserves steering; throttle, brake, descent and opposing controls take over autopilot');
const takeoverStart=source.indexOf('  const manualFlightInput=');
const takeoverEnd=source.indexOf('  const inputStrength=',takeoverStart);
let aborts=0;
for(const input of [
 {throttleHeld:true,boost:true,riseHeld:false,dropHeld:false,braking:false},
 {throttleHeld:false,boost:false,riseHeld:false,dropHeld:false,braking:true},
 {throttleHeld:false,boost:false,riseHeld:true,dropHeld:true,braking:false}
]){
 const context=vm.createContext({THREE,desired:new THREE.Vector3(),flightForward:new THREE.Vector3(0,0,-1),flying:true,autopilotTarget:{label:'Downtown'},window:{},abortAutopilotLanding(){aborts++;},feedback(){},...input});
 vm.runInContext(source.slice(takeoverStart,takeoverEnd),context);
 assert.equal(context.autopilotTarget,null,'actual autopilot branch releases control');
 if(input.boost)assert.equal(context.desired.z,-1,'held throttle applies forward thrust in the same frame as takeover');
}
assert.equal(aborts,3);
console.log('PASS actual autopilot branch cancels landing preparation and gives held throttle forward thrust in the same frame');
