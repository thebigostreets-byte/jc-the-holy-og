import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createMiracleEffects} from '../jc-miracle-effects.js';
import {createWeaponProps,WEAPON_IDS} from '../volume-weapons.js';
const scene=new THREE.Scene(),fx=createMiracleEffects(scene,true,()=>0),point=new THREE.Vector3();
for(let i=0;i<200;i++){fx.ring(point,0xffffff,40);fx.beam(point,new THREE.Vector3(10,20,0));}
assert.deepEqual(fx.stats(),{rings:18,beams:8,sprites:0,rainDrawCalls:0});fx.update(200);assert(scene.children.some(o=>o.visible));fx.update(4000);assert(scene.children.every(o=>!o.visible));fx.dispose();assert.equal(scene.children.length,0);
const parent=new THREE.Group(),rig=createWeaponProps(parent);for(const id of WEAPON_IDS){rig.update(id,true,0);const form=parent.children[0].children.find(o=>o.name===`${id} 3D weapon`);assert(form.visible);assert(form.children[0].visible,'3D geometry remains available');}
let metal=0;parent.traverse(o=>{if(o.material?.isMeshStandardMaterial&&o.material.metalness>.7)metal++;});assert(metal>20);rig.dispose();assert.equal(parent.children.length,0);
console.log('PASS 200 repeated casts remain bounded, clock-driven expiry/disposal, eight physical weapons and reflective metal surfaces');
