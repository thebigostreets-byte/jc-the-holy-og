import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {weaponAimFrames,sampleWeaponAimFrame} from '../jc-character-pose.js';
import {createWeaponProps,WEAPON_IDS} from '../volume-weapons.js';
import {createCharacter3D} from '../jc-character3d.js';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
assert.equal(weaponAimFrames.length,100);
const parent=new THREE.Group(),props=createWeaponProps(parent);
let checks=0;
for(const weapon of WEAPON_IDS)for(let frame=0;frame<100;frame++)for(const fraction of [0,.5,.999]){
 const yaw=(frame+fraction)*Math.PI*2/100;
 const sample=sampleWeaponAimFrame(Math.sin(yaw),-Math.cos(yaw));
 assert.ok(Math.abs(Math.sin(sample.yaw)-Math.sin(yaw))<1e-12);
 assert.ok(Math.abs(Math.cos(sample.yaw)-Math.cos(yaw))<1e-12);
 for(const elevation of [-1,0,1]){
  parent.rotation.y=Math.PI+sample.yaw;
  const target=new THREE.Vector3(Math.sin(yaw)*20,2+elevation*12,-Math.cos(yaw)*20);
  props.update(weapon,true,1000,{aimPoint:target});props.attack(1000);
  props.update(weapon,true,1080,{aimPoint:target});
  const ray=props.getMuzzleRay(),expected=target.clone().sub(ray.origin).normalize();
  assert.ok(ray.direction.dot(expected)>1-1e-8,`${weapon} frame ${frame}+${fraction}, elevation ${elevation}`);
  checks++;
 }
}
const before=sampleWeaponAimFrame(-1e-8,-1),after=sampleWeaponAimFrame(1e-8,-1);
assert.equal(before.index,99);assert.equal(before.next,0);assert.equal(after.index,0);
props.dispose();
console.log(`PASS 100 directional frames, interpolation/seam, ${checks} weapon/recoil/elevation alignments`);
// Execute the presentation function itself: a previously visible baked-gun
// sprite must give way to the live articulated body and muzzle on this frame.
const source=readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8');
const scene=new THREE.Scene(),player=new THREE.Group(),portrait=createCharacter3D({player:true}),rig=new THREE.Group(),avatar=new THREE.Sprite();
scene.add(player);player.add(portrait,rig,avatar);
const weaponProps=createWeaponProps(rig),context=vm.createContext({THREE,player,portrait,weaponRig:rig,realisticAvatar:avatar,weaponProps,sampleWeaponAimFrame,drivingCar:false,velocity:new THREE.Vector3(),selectedWeapon:'sidearm',devilMode:false,poseIndex:39,poseBlend:{reset(){}},window:{}});
const start=source.indexOf('function syncWeaponPresentation('),end=source.indexOf('\nfunction aimedWeaponEnemy',start);
vm.runInContext(source.slice(start,end),context);
for(let i=0;i<100;i++){
 avatar.visible=true;portrait.visible=false;
 const angle=i*Math.PI*2/100,target=new THREE.Vector3(Math.sin(angle)*20,4,-Math.cos(angle)*20);
 context.syncWeaponPresentation(1000,target);
 assert.equal(avatar.visible,false);assert.equal(portrait.visible,true);assert.equal(rig.children[0].visible,true);
 assert.equal(context.window.JC_ACTIVE_POSE.aimFrameCount,100);
 const ray=weaponProps.getMuzzleRay();assert.ok(ray.direction.dot(target.clone().sub(ray.origin).normalize())>1-1e-8);
 const hand=portrait.getObjectByName('right weapon grip').getWorldPosition(new THREE.Vector3());
 assert.ok(hand.distanceTo(weaponProps.getGripWorld())<1e-8,'visible hand follows actual muzzle mount');
}
weaponProps.dispose();portrait.userData.dispose();
console.log('PASS live presentation: baked sprite hidden, body/weapon visible, hand and firing ray agree at all 100 angles');
