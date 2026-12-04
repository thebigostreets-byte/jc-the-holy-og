import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createWeaponImpacts,createShotBroadphase} from '../weapon-impacts.js';
import {createWeaponProps} from '../volume-weapons.js';

const scene=new THREE.Scene(),building=new THREE.Group();scene.add(building);
const effects=createWeaponImpacts(scene,{mobile:true}),root=scene.children.find(o=>o.name==='bounded weapon impact marks and dust'),objectCount=root.children.length;
const point=new THREE.Vector3(10,130,-5),normal=new THREE.Vector3(0,0,1);
effects.hit({point,building,normal,confirmed:false,now:0});assert.equal(effects.stats().marks,0,'unconfirmed hits cannot leave damage marks');
for(let i=0;i<200;i++){effects.hit({point,building,normal,weapon:i%2?'rod':'sidearm',now:100});effects.trace(new THREE.Vector3(0,130,0),point,100,0xffdf8b);}
effects.update(120,.02);
assert.equal(root.children.length,objectCount,'200 impacts allocate no additional scene objects');
assert.deepEqual(effects.stats(),{marks:16,particles:64,tracers:8,capacity:16,particleCapacity:64});
const mark=root.children.find(o=>o.isMesh&&o.visible);assert.equal(mark.position.z,-4.955);assert.equal(mark.material.depthWrite,false,'marks do not obscure or z-fight with the facade');
const tracer=root.children.find(o=>o.isLine&&o.visible);assert.ok(tracer.geometry.getAttribute('position').getZ(1)<0,'tracer travels down its shot path');
effects.update(1100,.05);assert.equal(effects.stats().particles,0);assert.equal(effects.stats().tracers,0,'short-lived particles and tracers expire');
scene.remove(building);effects.update(900,.01);assert.equal(effects.stats().marks,0,'unloaded buildings release their marks');effects.dispose();assert.equal(root.parent,null);

const owner=new THREE.Group(),tile=new THREE.Group();tile.position.x=1000;tile.add(owner);scene.add(tile);
const box=new THREE.Box3(new THREE.Vector3(999,129,-10),new THREE.Vector3(1001,140,-8));
const query=createShotBroadphase(()=>[{box,ob:owner},{box,ob:owner}]);
assert.equal(query(new THREE.Vector3(1000,131,0),new THREE.Vector3(0,0,-1),20).length,1,'world collider is found across translated tile origins and deduplicated');
assert.equal(query(new THREE.Vector3(1000,131,0),new THREE.Vector3(0,0,1),20).length,0,'cover behind the barrel is excluded');
assert.equal(query(new THREE.Vector3(1000,131,0),new THREE.Vector3(0,0,-1),5).length,0,'cover beyond weapon range is excluded');

const gridBox=new THREE.Box3(new THREE.Vector3(63,0,-18),new THREE.Vector3(65,4,-16));gridBox.userData={owner};
const grid=new Map();for(const x of [0,1])for(const z of [-1,0])grid.set(`${x}:${z}`,[gridBox]);
const indexed=createShotBroadphase(()=>{throw Error('indexed shots must not iterate the whole city');},()=>grid,64);
assert.equal(indexed(new THREE.Vector3(64,2,0),new THREE.Vector3(0,0,-1),25).length,1,'indexed shots hit thin cover on a cell boundary');
assert.equal(indexed(new THREE.Vector3(64,2,0),new THREE.Vector3(0,0,1),25).length,0,'indexed shots reject cover behind the muzzle');
indexed(new THREE.Vector3(64,2,-17),new THREE.Vector3(0,0,-1),25);
assert.equal(indexed.originBlocker,owner,'indexed muzzle starts inside cover');

const parent=new THREE.Group(),props=createWeaponProps(parent),lightCount=()=>{let n=0;parent.traverse(o=>{if(o.isLight)n++;});return n;};
props.update('sidearm',true,0);const lights=lightCount();
for(const id of ['sidearm','rod','sword'])for(const visible of [true,false]){props.update(id,visible,100);assert.equal(lightCount(),lights,'firing poses and equipment changes keep light count stable');}
props.dispose();
console.log('PASS: 200 impact stress checks, fixed mobile object/particle/tracer caps, expiry/unload, translated-tile cover, no false marks, stable weapon light count.');
