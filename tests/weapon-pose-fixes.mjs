import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import * as THREE from '../three.module.js';
import {createWeaponProps,WEAPON_GRIP_POINT_Y} from '../volume-weapons.js';
import {poseWeaponAnchor,weaponActionPose} from '../jc-character-pose.js';

const source=await readFile(new URL('../volume-weapons.js',import.meta.url),'utf8');
assert.match(source,/art\[id\]=mesh;fallbacks\[id\]\.visible=false/,'loaded photo cutout replaces the rough fallback silhouette');
const parent=new THREE.Group(),props=createWeaponProps(parent),mounted={};
for(const id of Object.keys(WEAPON_GRIP_POINT_Y)){
  props.update(id,true,1000,{x:.2,y:1.5});
  const form=parent.children[0].children.find(child=>child.name===`${id} 3D weapon`);
  assert.ok(form,`${id} model exists`);
  const grip=new THREE.Vector3(0,WEAPON_GRIP_POINT_Y[id],0).applyQuaternion(form.quaternion).add(form.position);
  assert.ok(grip.length()<1e-9,`${id} transformed grip meets hand`);
  mounted[id]=form;
}
const rodFallback=mounted.rod.children[0],rodShaft=rodFallback.children.find(mesh=>mesh.isMesh&&mesh.geometry.type==='TubeGeometry');
rodShaft.geometry.computeBoundingBox();
assert.ok(rodShaft.geometry.boundingBox.min.y<WEAPON_GRIP_POINT_Y.rod&&rodShaft.geometry.boundingBox.max.y>WEAPON_GRIP_POINT_Y.rod,'Rod of God shaft crosses the hand pivot and extends both above and below the grip');
const slingFallback=mounted.sling.children[0],slingCord=slingFallback.children.find(mesh=>mesh.isMesh&&mesh.geometry.type==='TubeGeometry');
slingCord.geometry.computeBoundingBox();
assert.ok(Math.abs(slingCord.geometry.boundingBox.max.y+mounted.sling.position.y)<.03,'David sling cord terminates at the hand pivot while pouch hangs below it');

assert.equal(weaponActionPose('rod',109),41);assert.equal(weaponActionPose('rod',110),42,'rod action advances from ready pose to release');
assert.equal(weaponActionPose('sling',179),45);assert.equal(weaponActionPose('sling',180),46,'sling action advances from windup to release');
for(const pose of [0,23,24,30,31,32,38]){
  const rear=poseWeaponAnchor(pose,'rear'),front=poseWeaponAnchor(pose,'front');
  assert.ok(rear.x>0&&front.x<0&&Math.abs(rear.x+front.x)<1e-9,`pose ${pose} mirrors the right-hand anchor for front/rear camera views`);
  assert.ok(rear.y>0&&rear.y<1,`pose ${pose} keeps the grip within the character silhouette`);
}
assert.notDeepEqual(poseWeaponAnchor(23),poseWeaponAnchor(27),'walk-cycle hand anchor follows the wrist swing');
for(const view of ['front','rear'])for(const slot of [41,42,45,46]){
  const image=new URL(`../character-art/jc-ready-${view}-weapon-192-v3.webp`,import.meta.url);
  const info=await stat(image);assert.ok(info.size>20_000,`${view} weapon pose atlas is present`);
}
props.dispose();assert.equal(parent.children.length,0,'weapon pose rig disposes cleanly');
console.log('PASS: rod/sling grip pivots, non-overlapping photo skins, hand anchors, action timing, and front/rear authored weapon atlases');
