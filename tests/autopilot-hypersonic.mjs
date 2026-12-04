import assert from 'node:assert/strict';
import {AUTOPILOT_HYPERSONIC_SPEED,autopilotSteering} from '../autopilot.js';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {flightSpeedForInput} from '../jc-character-pose.js';
const game=await readFile(new URL('../jc-map-game.js',import.meta.url),'utf8');
assert.equal(AUTOPILOT_HYPERSONIC_SPEED,1800,'autopilot uses a hypersonic 1,800 m/s cruise target');
const steering=autopilotSteering({x:0,z:0,target:{x:10000,z:0,ready:true},speed:AUTOPILOT_HYPERSONIC_SPEED,dt:1});
assert.equal(steering.x,1);assert.equal(steering.throttle,1,'long-distance destinations use full hypersonic throttle');
assert.match(game,/speed:AUTOPILOT_HYPERSONIC_SPEED,dt/,'autopilot steering plans around hypersonic cruise');
assert.ok(game.includes('autoHypersonic=!!(flying&&autopilotTarget)'), 'autopilot activates the flight speed mode while a destination is active');
// Exercise the live speed selection instead of pinning an obsolete manual-speed variable.
const speedSelection=game.match(/const inputStrength=[^;]+;/)?.[0];assert(speedSelection);
for(const autopilotTarget of [{x:10000,z:0},null]){
 const context=vm.createContext({desired:{length:()=>1},now:100,timeScaleUntil:0,flying:true,autopilotTarget,diving:false,flightCruiseSpeed:300,manualAirSpeed:75,sprint:false,drivingCar:false,braking:false,AUTOPILOT_HYPERSONIC_SPEED,flightSpeedForInput});
 assert.equal(vm.runInContext(speedSelection+'activeSpeed',context),autopilotTarget?1800:75,'autopilot speed is independent of the manual throttle setting');
}
const mobile=await readFile(new URL('../map-engine-mobile.js',import.meta.url),'utf8');
assert.ok(mobile.includes('roofTint=roofBase?{...roofBase,color:hellCityColor(id)}:null'), 'city roofs receive the same building color theme');
const proxy=await readFile(new URL('../city-proxy-tiles.js',import.meta.url),'utf8');
assert.ok(proxy.includes('color:hellCityColor(box.name)'), 'distant city roofs keep the Hell palette');
const reflect=await readFile(new URL('../live-scene-reflections.js',import.meta.url),'utf8');
assert.ok(reflect.includes("source:'live rendered scene'"), 'reflections come from the live six-face city capture');
console.log('PASS hypersonic autopilot cruises at 1,800 m/s with full long-range throttle and flight acceleration');
