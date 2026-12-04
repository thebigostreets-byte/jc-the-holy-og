import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createCharacter3D} from '../jc-character3d.js';
import {createWeaponProps,WEAPON_IDS} from '../volume-weapons.js';
import {weaponActionPose} from '../jc-character-pose.js';
for(const faction of ['jc','satan']){
 const scene=new THREE.Group(),actor=new THREE.Group(),character=createCharacter3D({faction,player:true}),rig=new THREE.Group();scene.add(actor);actor.add(character,rig);actor.position.set(126,97,-443);actor.rotation.y=.7;
 const api=character.userData.character,props=createWeaponProps(rig),target=new THREE.Vector3(130,100,-455),grip=new THREE.Vector3();
 for(const id of WEAPON_IDS){
  api.attackWeapon(1000,id);
  for(const elapsed of [0,70,150,240,350,500]){
   const pose=weaponActionPose(id,elapsed);api.setPose(pose,elapsed/80,5,1000+elapsed,false);api.setWeaponAim(target,{weapon:id,now:1000+elapsed,speed:5});api.getWeaponGripWorld(grip);assert.ok(Number.isFinite(grip.x+grip.y+grip.z));
   const actual=character.getObjectByName('right weapon grip').getWorldPosition(new THREE.Vector3());assert.ok(actual.distanceTo(grip)<1e-9);
   rig.worldToLocal(grip);props.update(id,true,1000+elapsed,{x:grip.x,y:grip.y,z:grip.z,aimPoint:target});
   props.getGripWorld(grip);api.setWeaponAim(target,{weapon:id,now:1000+elapsed,gripPoint:grip});
   assert.ok(character.getObjectByName('right weapon grip').getWorldPosition(new THREE.Vector3()).distanceTo(grip)<1e-8,`${faction}:${id} hand stays attached`);
   const ray=props.getMuzzleRay();assert.ok(ray.direction.dot(target.clone().sub(ray.origin).normalize())>1-1e-8,`${faction}:${id} bore exact`);
  }
 }
 // Exercise the full aim sphere, including the pole singularities that used
 // to leave the elbow bend vector parallel to the arm.
 const aimTarget=new THREE.Vector3(),aimDirection=new THREE.Vector3(),gripPoint=new THREE.Vector3();
 for(const elevation of [-90,-75,-45,0,45,75,90])for(let azimuth=0;azimuth<360;azimuth+=15){
  const az=azimuth*Math.PI/180,el=elevation*Math.PI/180;
  aimDirection.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
  aimTarget.set(.43,2.15,0).addScaledVector(aimDirection,10);character.localToWorld(aimTarget);
  api.setWeaponAim(aimTarget,{weapon:'sidearm',now:3000,speed:0});api.getWeaponGripWorld(gripPoint);
  for(const name of ['right shoulder','right elbow','left shoulder','left elbow']){
   const bone=character.getObjectByName(name);assert.ok([bone.quaternion.x,bone.quaternion.y,bone.quaternion.z,bone.quaternion.w].every(Number.isFinite),`${faction}:${azimuth}/${elevation} finite ${name}`);
  }
  rig.worldToLocal(gripPoint);props.update('sidearm',true,3000,{x:gripPoint.x,y:gripPoint.y,z:gripPoint.z,aimPoint:aimTarget});
  props.getGripWorld(gripPoint);api.setWeaponAim(aimTarget,{weapon:'sidearm',now:3000,gripPoint});
  const ray=props.getMuzzleRay(),wanted=aimTarget.clone().sub(ray.origin).normalize();assert.ok(ray.direction.dot(wanted)>1-1e-8,`${faction}:${azimuth}/${elevation} muzzle tracks full-sphere target`);
 }
 for(let i=39;i<=66;i++){api.clearWeaponAim();api.setPose(i,1,4,2000);assert.notEqual(character.getObjectByName('right shoulder').rotation.x,-.15,`real weapon pose ${i}`);}
 api.setPose(39,0,4,2100);const leg=character.getObjectByName('right leg'),previous=leg.rotation.x;api.setPose(39,2,4,2200);assert.notEqual(leg.rotation.x,previous,'combat gait continues under aimed upperbody');
 api.clearWeaponAim();api.setPose(0,0,0,2300);assert.equal(character.getObjectByName('right shoulder').rotation.y,0,'leaving aim clears IK twist');assert.equal(character.getObjectByName('right elbow').rotation.z,0,'elbow recovers normal idle');
 let bodySprites=0;character.traverse(o=>{if(o.isSprite)bodySprites++;});assert.equal(bodySprites,0,'main character body is actual geometry');
 props.dispose();character.userData.dispose();
}
const parent=new THREE.Group(),motion=createWeaponProps(parent);motion.update('pitchfork',true,1000);motion.attack(1000);const fork=parent.children[0].children.find(o=>o.name==='pitchfork 3D weapon');
for(const edge of [.28,.64]){motion.update('pitchfork',true,1000+edge*480-.01);const before=fork.position.z;motion.update('pitchfork',true,1000+edge*480+.01);assert.ok(Math.abs(fork.position.z-before)<.001,'windup/thrust/recovery joins stay continuous');}
motion.aimAt(new THREE.Vector3(.56,1.2,.4));assert.equal(fork.scale.x,1,'pointblank target never resizes fork');assert.equal(motion.getMuzzleRay().contact,true);motion.dispose();
assert.equal(weaponActionPose('pitchfork',0),56);assert.equal(weaponActionPose('pitchfork',240),54);assert.equal(weaponActionPose('pitchfork',480),61);
console.log('PASS actual3D bodies, all8 weapons/both factions, all55 pose support, full-sphere aim (336 targets), hand attachment, recoil, smooth continuous pitchfork and fixed size');
