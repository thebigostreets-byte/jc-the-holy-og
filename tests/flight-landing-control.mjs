import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../three.module.js';
import {manualFlightVerticalSpeed} from '../jc-flight-state.js';
const source=readFileSync('jc-map-game.js','utf8');
const start=source.indexOf('    if(flying&&!autopilotTarget){');
const end=source.indexOf('    moveSafely(',start);
assert.ok(start>0&&end>start);
for(const control of [{braking:true,dropHeld:false,riseHeld:false},{braking:false,dropHeld:true,riseHeld:false},{braking:true,dropHeld:true,riseHeld:false}]){
 const c=vm.createContext({THREE,manualFlightVerticalSpeed,flightHeight:30,flying:true,autopilotTarget:null,velocity:new THREE.Vector3(600,-50,-400),hypersonic:true,glide:true,diving:true,...control});
 vm.runInContext(source.slice(start,end),c);
 assert.equal(c.velocity.x,0,'brake/descent cancels lateral momentum');assert.equal(c.velocity.z,0);
 if(control.braking)assert.equal(c.velocity.y,0,'braking stops vertical travel');
 else if(control.dropHeld)assert.equal(c.velocity.y,manualFlightVerticalSpeed(30,{descending:true}),'descent uses clearance-based landing speed');
 assert.equal(c.diving,false);assert.equal(c.glide,false);
}
console.log('PASS actual flight movement path cancels drift on brake/descent and gives all-axis braking priority over descent');
