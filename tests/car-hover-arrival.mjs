import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../three.module.js';
const source=fs.readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8'),start=source.indexOf('function callCar(){'),end=source.indexOf('function toggleCar(){',start);
for(const hz of [30,60,120]){
 const car={position:new THREE.Vector3(3000,130,0),rotation:{y:0},userData:{}},player={position:new THREE.Vector3(0,230,0)};
 const ctx=vm.createContext({THREE,jcCar:car,player,drivingCar:false,carApproach:null,yaw:0,feedback(){},groundAt:()=>130,blockedAt:()=>false});vm.runInContext(source.slice(start,end),ctx);ctx.callCar();assert.equal(car.position.x,3000,'calling never teleports the car');ctx.updateCarApproach(1/hz);assert.ok(car.position.y>130,'car lifts into hover');for(let i=0;i<hz*40;i++)ctx.updateCarApproach(1/hz);assert.equal(ctx.carApproach,null);assert.ok(car.position.distanceTo(new THREE.Vector3(5,230,0))<.2);assert.equal(car.userData.hoverHeight,100,'aerial arrival stays at JC height');
}
console.log('PASS: car travels visibly, brakes, settles beside airborne JC and preserves hover height at 30/60/120 FPS.');
