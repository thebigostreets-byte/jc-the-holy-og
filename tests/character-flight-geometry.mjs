import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createCharacter3D} from '../jc-character3d.js';
for(const faction of ['jc','satan']){
 const body=createCharacter3D({faction,player:true}),api=body.userData.character;
 for(let index=0;index<55;index++){
  api.setPose(index,2,75,1000,index>=14&&index<=22);body.updateMatrixWorld(true);
  body.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),`${faction} pose ${index} has valid geometry`));
 }
 api.setPose(20,0,75,1000,true);body.updateMatrixWorld(true);
 if(faction==='jc'){
  for(const index of [15,16,20])for(const name of ['left shoulder','right shoulder']){
   api.setPose(index,0,75,1000,true);
   const axis=new THREE.Vector3(0,-1,0).applyQuaternion(body.getObjectByName(name).quaternion);
   assert.ok(axis.y>.99&&Math.abs(axis.x)<.1,'fast cruise extends each arm ahead along the body axis');
  }
 }
 const axis=new THREE.Vector3(0,1,0).applyQuaternion(body.quaternion);
 assert.ok(axis.distanceTo(new THREE.Vector3(0,0,faction==='jc'?1:-1))<1e-9,`${faction} cruises head first horizontally`);
 for(let frame=1;frame<=60;frame++)api.setPose(18,0,0,1000+frame*16,true);
 assert.equal(body.rotation.x,0);
 const torso=body.children[0];assert.equal(torso.rotation.x,0);assert.ok(Math.abs(torso.rotation.z)<.001,'ascent spine settles upright');
 for(const name of ['left shoulder','right shoulder']){const shoulder=body.getObjectByName(name),hand=body.getObjectByName(name==='left shoulder'?'left support grip':'right weapon grip');body.updateMatrixWorld(true);const a=new THREE.Vector3(),b=new THREE.Vector3();shoulder.getWorldPosition(a);hand.getWorldPosition(b);assert.ok(a.distanceTo(b)>.4,'ascent arms remain extended with finite articulated reach');}
 api.setPose(0,0,0,1000,false);assert.equal(body.rotation.x,0,'landing restores upright body');
 if(faction==='satan'){
  assert.ok(body.getObjectByName('Satan pointed black goatee'));
  assert.ok(body.getObjectByName('Satan black moustache'));
  assert.equal(body.getObjectByName('Satan black HELL YES ballcap crown'),undefined);
 }
 body.userData.dispose();
}
console.log('PASS: all 55 articulated poses for both factions, horizontal cruise, vertical ascent, landing and bald Satan goatee');
