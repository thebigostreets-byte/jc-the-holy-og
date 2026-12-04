import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {flightControlTuning,flightAttitude,alignFlightVelocity,manualFlightSpeed,manualFlightVerticalSpeed} from '../jc-flight-state.js';
import {accelerateVelocity} from '../realistic-motion.js';
import {createCharacter3D} from '../jc-character3d.js';

const outcomes=[];
for(const fps of [30,60,120]){
 const velocity=new THREE.Vector3(),desired=new THREE.Vector3(0,0,-1),dt=1/fps;
 for(let i=0;i<fps;i++){
  const tuning=flightControlTuning({velocity,desired});
  accelerateVelocity(velocity,desired,75,tuning.rate,tuning.acceleration,dt);
 }
 assert.ok(velocity.z<-72&&velocity.z>-75,'cruise builds smoothly to speed');
 const previous=velocity.clone();desired.set(1,0,0);
 const turning=flightControlTuning({velocity,desired});accelerateVelocity(velocity,desired,75,turning.rate,turning.acceleration,dt);
 assert.ok(velocity.z<0&&velocity.x>0,'turn retains forward momentum and responds immediately');
 assert.ok(velocity.distanceTo(previous)<=turning.acceleration*dt+1e-8,'bounded acceleration');
 for(let i=0;i<fps;i++){
  const tuning=flightControlTuning({velocity,desired,braking:true});accelerateVelocity(velocity,desired,0,tuning.rate,tuning.acceleration,dt);
 }
 assert.ok(velocity.length()<.02,'airbrake settles to hover within one second');
 outcomes.push(velocity.length());
 desired.set(0,1,0);velocity.set(50,5,-40);alignFlightVelocity(velocity,desired);assert.equal(velocity.x,0);assert.equal(velocity.z,0);
}
assert.ok(Math.max(...outcomes)-Math.min(...outcomes)<.02,'stable outcomes across display rates');
const hover=flightAttitude({velocity:new THREE.Vector3()}),cruise=flightAttitude({velocity:new THREE.Vector3(0,0,-75)}),rise=flightAttitude({velocity:new THREE.Vector3(0,75,0)}),dive=flightAttitude({velocity:new THREE.Vector3(0,-110,0),diving:true});
assert.equal(hover.pitch,0);assert.equal(rise.pitch,0);assert.equal(cruise.pitch,-Math.PI/2);assert.equal(dive.pitch,-Math.PI);
const bank=flightAttitude({velocity:new THREE.Vector3(0,0,-75),yaw:.6,lateral:.6});assert.ok(bank.bank<0&&bank.bank>=-.52);
const brake=flightAttitude({velocity:new THREE.Vector3(0,0,-75),braking:true});assert.ok(brake.pitch<.5&&brake.knee>.5);
for(const faction of ['jc','satan']){
 const body=createCharacter3D({faction,player:true}),api=body.userData.character;
 api.setPose(14,0,0,0,true);
 for(let pose=14;pose<=22;pose++){
  api.setPose(pose,0,pose===20?75:0,pose*16,true);body.updateMatrixWorld(true);
  const leftShoulder=new THREE.Vector3(),leftHand=new THREE.Vector3(),rightShoulder=new THREE.Vector3(),rightHand=new THREE.Vector3();
  body.getObjectByName('left shoulder').getWorldPosition(leftShoulder);body.getObjectByName('left support grip').getWorldPosition(leftHand);
  body.getObjectByName('right shoulder').getWorldPosition(rightShoulder);body.getObjectByName('right weapon grip').getWorldPosition(rightHand);
  if(faction==='jc'&&pose===20){
   assert(Math.abs(leftShoulder.x-leftHand.x)<.2,'JC fast cruise keeps the left arm streamlined');
   assert(Math.abs(rightHand.x-rightShoulder.x)<.2,'JC fast cruise keeps the right arm streamlined');
  }else{
   assert.ok(leftShoulder.x-leftHand.x>.2,`${faction} flight pose ${pose}: left arm has clearance`);
   assert.ok(rightHand.x-rightShoulder.x>.2,`${faction} flight pose ${pose}: right arm has clearance`);
  }
 }
 for(let pose=0;pose<67;pose++){api.setPose(pose,pose%8,pose>=23&&pose<=38?6:0,pose*16,pose>=14&&pose<=22);body.updateMatrixWorld(true);body.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),`${faction} pose ${pose}: finite transforms`));}
 for(let i=0;i<60;i++){api.setPose(20,0,75,i*1000/60,true);api.setFlightMotion({flying:true,dt:1/60,velocity:new THREE.Vector3(0,0,-75),yaw:0,lateral:.5});}
 assert.ok(Math.abs(body.rotation.x-(faction==='jc'?1:-1)*Math.PI/2)<.001);assert.ok(body.rotation.z<-.1);
 const headward=new THREE.Vector3(0,1,0).applyEuler(body.rotation);assert.ok(headward.z<-.99,'straight cruise points JC head-first along the flight path');
 for(let i=0;i<60;i++){api.setPose(20,0,75,3000+i*1000/60,true);api.setFlightMotion({flying:true,dt:1/60,velocity:new THREE.Vector3(75,0,0),yaw:0,lateral:1});}assert.ok(new THREE.Vector3(0,1,0).applyEuler(body.rotation).x>.95,'the character leads head-first along sideways velocity');
 body.updateMatrixWorld(true);body.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
 api.setPose(0,0,0,2000,false);api.setFlightMotion({flying:false});assert.equal(body.rotation.x,0);assert.equal(body.getObjectByName('right leg').rotation.z,0);
 if(faction==='jc'){assert.ok(body.getObjectByName('JC folded down hood'));assert.ok(body.getObjectByName('JC long wavy hair'));assert.ok(body.getObjectByName('JC hoodie drawstring'));assert.ok(body.getObjectByName('JC gold necklace'));const hair=body.getObjectByName('JC long wavy hair'),cord=body.getObjectByName('JC hoodie drawstring'),hairBefore=hair.rotation.toArray().join(','),cordBefore=cord.rotation.toArray().join(',');api.setPose(20,0,1200,5000,true);assert.notEqual(hair.rotation.toArray().join(','),hairBefore,'hair responds to high-speed airflow');assert.notEqual(cord.rotation.toArray().join(','),cordBefore,'hoodie drawstrings respond to high-speed airflow');}
 else assert.equal(body.getObjectByName('JC folded down hood'),undefined);
 body.userData.dispose();
}
console.log('PASS cruise/turn/brake at 30/60/120 FPS, hover/climb/dive/bank attitudes, smooth rig motion, landing reset and reference costume');

for(const fps of [30,60,120]){
 let speed=12;
 for(let i=0;i<fps;i++)speed=manualFlightSpeed(speed,{held:true,dt:1/fps});
 assert.ok(speed>200&&speed<400,'one second hold builds speed progressively below maximum');
 for(let i=0;i<fps*7;i++)speed=manualFlightSpeed(speed,{held:true,dt:1/fps});
 assert.ok(Math.abs(speed-2400)<1e-8,'manual throttle stays below selected cruise cap');
 assert.equal(manualFlightSpeed(speed,{braking:true}),12);
 assert.equal(manualFlightSpeed(speed,{descending:true}),12);
 for(let i=0;i<fps*2;i++)speed=manualFlightSpeed(speed,{dt:1/fps});
 assert.equal(speed,12,'release returns to precision speed within two seconds');
}
console.log('PASS held throttle ramp, release, brake and descent reset at 30/60/120 Hz');

for(const fps of [30,60,120]){
 let speed=12;for(let i=0;i<fps*8;i++)speed=manualFlightSpeed(speed,{held:true,limit:300,dt:1/fps});assert.equal(speed,300);
 let height=120;for(let i=0;i<fps*60&&height>0;i++)height=Math.max(0,height+manualFlightVerticalSpeed(height,{descending:true})/fps);assert.equal(height,0,'held descent reaches touchdown');
 assert.equal(manualFlightVerticalSpeed(100,{rising:true,descending:true,braking:true}),0,'airbrake overrides both vertical triggers');
 assert(Math.abs(manualFlightVerticalSpeed(2,{descending:true}))<4,'descent slows near the ground');
}
console.log('PASS selected 300 m/s precision cap, clearance-based descent, soft approach and all-axis brake priority');

// Reachability is only useful when the articulated model actually differs.
for(const faction of ['jc','satan']){
 const body=createCharacter3D({faction,player:true}),api=body.userData.character,signatures=new Set();
 for(let index=14;index<=22;index++){
  api.setPose(index,0,index===20?75:3,0,true);
  api.setFlightMotion({flying:true,velocity:new THREE.Vector3(0,index===18?8:index===22?-3:0,index===20?-75:-3),braking:index===21,diving:index===19,gliding:index===17,lateral:index===15?-1:index===16?1:0,dt:1/60});
  const rotations=['left shoulder','right shoulder','right leg'].map(name=>body.getObjectByName(name).rotation.toArray().slice(0,3));
  signatures.add(JSON.stringify(rotations));
 }
 assert.equal(signatures.size,9,`${faction}: each flight pose has a distinct articulated limb configuration`);
 api.setPose(21,0,0,0,false);const rightLeg=body.getObjectByName('right leg'),knee=rightLeg.children.find(node=>node.isGroup);
 assert(knee.rotation.x>.5,'touchdown absorbs contact through the knees');
 api.setPose(0,0,0,0,false);assert.equal(knee.rotation.x,0,'standing clears the landing crouch');
 body.userData.dispose();
}
console.log('PASS distinct articulated flight limbs for JC/Satan, touchdown absorption and standing reset');
