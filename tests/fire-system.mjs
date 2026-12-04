import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createFireSystem} from '../fire-system.js';

const ctx={createRadialGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},moveTo(){},quadraticCurveTo(){},closePath(){},fill(){}};
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
const scene=new THREE.Scene(),fireSystem=createFireSystem(scene,{capacity:2}),position=new THREE.Vector3(10,4,8);
const fire=fireSystem.ignite('building-1',position,60000,{incidentId:'incident-1'});
assert.equal(fire.state,'IGNITION');const second=fireSystem.ignite('building-2',position.clone().add(new THREE.Vector3(3,0,0)),60000);assert.ok(second);assert.notEqual(fire.sprite.material,second.sprite.material,'each active fire has independent visible intensity');assert.equal(fireSystem.active().length,2);assert.equal(scene.children.length,2);
fireSystem.update(fire.createdAt+2000);assert.equal(fire.state,'GROWTH');assert.ok(fire.intensity>.28);assert.ok(fire.smoke>0);
const initial=fire.intensity;fireSystem.suppress('building-1',.1);assert.ok(fire.intensity<initial,'suppression reduces the simulated fire intensity');
fireSystem.suppress('building-1',1);assert.equal(fire.state,'CONTAINMENT');assert.equal(fireSystem.active().length,1);assert.equal(fireSystem.get('building-1'),null);
assert.equal(fireSystem.ignite('invalid',null),null,'invalid world coordinates are rejected');
const next=fireSystem.ignite('building-3',position,60000);assert.ok(next);assert.equal(fireSystem.ignite('building-4',position,60000),null,'capacity rejects excess flames instead of silently evicting an active incident');
fireSystem.dispose();assert.equal(scene.children.length,0);delete globalThis.document;
console.log('PASS fire lifecycle: growth, heat/smoke state, suppression, capacity limits and cleanup.');
