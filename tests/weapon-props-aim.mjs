import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createWeaponProps,WEAPON_IDS} from '../volume-weapons.js';
const scene=new THREE.Scene(),player=new THREE.Group(),rig=new THREE.Group();scene.add(player);player.add(rig);player.position.set(649,132,-153);player.rotation.y=.81;rig.rotation.set(.12,-.9,0);
const props=createWeaponProps(rig);
for(const id of WEAPON_IDS){
 props.update(id,true,1000);
 for(const offset of [[.15,1.5,id==='pitchfork'?-2.3:-1.3],[10,4,-14],[-4,3,6],[.8,1.1,-2]]){
  const target=player.position.clone().add(new THREE.Vector3(...offset));props.aimAt(target);
  for(const now of [1000,1120]){
   if(now>1000){props.attack(1000);props.update(id,true,now,{aimPoint:target});}
   const ray=props.getMuzzleRay(),expected=target.clone().sub(ray.origin).normalize();assert.ok(ray.direction.dot(expected)>1-1e-8,`${id} exact muzzle aim ${offset} at${now}`);
   const form=rig.children[0].children.find(o=>o.name===`${id} 3D weapon`);assert.equal(form.scale.x,1,'equipped weapon stays fixed size');
   if(!['sling','ark'].includes(id)){const axis=new THREE.Vector3(0,id==='sidearm'?0:['pitchfork','rod'].includes(id)?1:-1,id==='sidearm'?1:0).transformDirection(form.matrixWorld);assert.ok(axis.dot(ray.direction)>1-1e-8,`${id} actual barrel/blade shares reported ray`);}
  }
 }
}
props.dispose();console.log('PASS exact real weapon axes at close/moving/elevated/behind targets and rotated parents, including recoil');
