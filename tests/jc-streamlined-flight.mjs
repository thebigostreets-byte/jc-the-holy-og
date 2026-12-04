import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createCharacter3D} from '../jc-character3d.js';
const body=createCharacter3D({faction:'jc',player:true}),api=body.userData.character;
for(const pose of [14,18,20]){
 api.setPose(pose,0,pose===20?180:0,1000,true);
 for(const name of ['left shoulder','right shoulder']){
  const axis=new THREE.Vector3(0,-1,0).applyQuaternion(body.getObjectByName(name).quaternion);
  assert(Math.abs(axis.x)<.5,`pose ${pose}: arms stay near the body instead of a T-pose`);
  assert(pose===20?axis.y>.95:axis.y<-.85,`pose ${pose}: cruise reaches forward, hover/ascent arms rest down`);
 }
}
api.setPose(20,0,180,1000,true);body.updateMatrixWorld(true);
for(const name of ['left shoulder','right shoulder']){
 const arm=body.getObjectByName(name);assert.equal(arm.children.find(node=>node.isGroup).rotation.x,0,'fast-flight elbows stay straight');
}
body.userData.dispose();console.log('PASS JC relaxed hover/ascent, narrow head-first fast-flight reach and straight elbows');
