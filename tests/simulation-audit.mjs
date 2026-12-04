import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createFireSystem} from '../fire-system.js';
import {createGameActionSystem} from '../game-action-system.js';
import {createEmergencyDirector} from '../emergency-director.js';

const ctx={createRadialGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},moveTo(){},quadraticCurveTo(){},closePath(){},fill(){}};
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
const fireSystem=createFireSystem(new THREE.Scene(),{capacity:4}),point=new THREE.Vector3();
const fire=fireSystem.ignite('suppression',point);
const before=[fire.intensity,fire.heat,fire.smoke,fire.suppression];
for(const invalid of [-1,-Infinity,NaN,Infinity]){fireSystem.suppress('suppression',invalid);assert.deepEqual([fire.intensity,fire.heat,fire.smoke,fire.suppression],before,'invalid suppressant cannot strengthen a fire or corrupt its state');}
const timed=fireSystem.ignite('invalid-duration',point,NaN);assert(Number.isFinite(timed.expires));fireSystem.update(timed.expires+1);assert.equal(fireSystem.get('invalid-duration'),null);
const actions=createGameActionSystem({maxHistory:3});
for(let i=0;i<1000;i++)actions.request({type:'UNKNOWN',now:i});
assert.equal(actions.recent().length,3);assert.equal(actions.stats().active,0);

const npc=(id,faction,x,health=100)=>({id,name:id,faction,health,position:new THREE.Vector3(x,1.55,0),target:new THREE.Vector3(x,1.55,0),state:'idle'});
const victim=npc('victim','civilian',1),witness=npc('witness','civilian',5),deadOfficer=npc('dead-officer','authority',6,0),officer=npc('officer','authority',10),deadWitness=npc('dead-witness','civilian',2,0);
victim.homePosition={x:1,z:0};deadWitness.homePosition={x:2,z:0};
const people=[victim,witness,deadWitness,deadOfficer,officer],statuses=[];
const director=createEmergencyDirector({fireSystem,npcs:people,autoStart:false,onStatus:s=>statuses.push(s)});
const result=director.startFire({position:point,severity:'MAJOR',source:'satan',now:1000});
assert(result.ok);assert.equal(result.incident.occupants[0],victim);assert(!deadWitness.missionHeld);
director.update(.016,1000);
assert.equal(result.incident.witnessId,witness.id);assert.equal(result.incident.responders.length,1);assert.equal(result.incident.responders[0].npc,officer);
assert.equal(victim.trapped,true);assert.equal(officer.emergencyRole,'FIRE RESPONSE');
director.dispose();
assert.equal(victim.trapped,false);assert.equal(victim.missionHeld,false);assert.equal(officer.emergencyRole,null);assert.equal(officer.task,null);assert.equal(witness.callingForIncident,undefined);
assert.equal(fireSystem.get(result.incident.fireId),null);assert.equal(director.actions.stats().active,0);assert.equal(statuses.at(-1),'');
fireSystem.dispose();delete globalThis.document;
console.log('PASS five simulation regressions: suppressant validation, finite fire lifetime, bounded unknown actions, living responders/witnesses, complete incident disposal');
