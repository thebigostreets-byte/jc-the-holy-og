import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createAircraftRescue} from '../aircraft-rescue.js';

const scene=new THREE.Scene(),messages=[],airport={x:1200,y:0,z:-900};
const rescue=createAircraftRescue({scene,airport,random:()=>0,onStatus:text=>messages.push(text)});
for(let i=0;i<2401;i++)rescue.update(.1,new THREE.Vector3(-10000,0,-10000));
assert.equal(rescue.phase,'distress','a rare passenger-aircraft mayday appears after its quiet cooldown');
assert.equal(scene.children.length,1,'the inbound aircraft is a single lightweight scene object');
rescue.update(.1,rescue.position.clone());
assert.equal(rescue.active,false,'intercepting the distressed aircraft saves its crew');
assert.match(messages.at(-1),/CREW RESCUED/);

const second=createAircraftRescue({scene,airport,random:()=>0});
for(let i=0;i<2401+580;i++)second.update(.1,new THREE.Vector3(-10000,0,-10000));
assert.equal(second.phase,'crashed','an unattended rare aircraft reaches its crash window');
second.update(.1,second.position.clone());
assert.equal(second.active,false,'reaching the fresh wreck still rescues the crew');
rescue.dispose();second.dispose();
assert.equal(scene.children.length,0);console.log('PASS: rare aircraft distress, interception, crash window, survivor rescue and cleanup.');
