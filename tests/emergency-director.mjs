import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createEmergencyDirector} from '../emergency-director.js';

const liveFires=new Map(),fireSystem={
 ignite(id,position,duration,metadata){const fire={id,position:new THREE.Vector3(position.x,position.y,position.z),expires:duration,intensity:.30,state:'IGNITION',metadata};liveFires.set(id,fire);return fire;},
 suppress(id,strength){const fire=liveFires.get(String(id));if(!fire)return null;fire.intensity=Math.max(0,fire.intensity-strength);if(fire.intensity===0){fire.state='CONTAINMENT';liveFires.delete(String(id));}return {...fire,position:fire.position.clone()};},
 get(id){return liveFires.get(String(id))||null;},
};
const vector=(x,z)=>new THREE.Vector3(x,1.55,z);
const resident={id:'resident-1',name:'Mara',faction:'civilian',position:vector(2,0),target:vector(2,0),homePosition:{x:2,z:0},currentActivity:'',state:'idle'};
const witness={id:'resident-2',name:'Dante',faction:'civilian',position:vector(5,0),target:vector(5,0),currentActivity:'',state:'idle'};
const firefighter={id:'authority-1',name:'Officer Rivera',faction:'authority',position:vector(32,0),target:vector(32,0),task:null,state:'idle',missionHeld:false,currentActivity:''};
const medic={id:'authority-2',name:'EMT Cole',faction:'authority',position:vector(46,0),target:vector(46,0),task:null,state:'idle',missionHeld:false,currentActivity:''};
firefighter.task={kind:'respond',phase:'travel',label:'responding to fire'};
const status=[],outcomes=[],callouts=[],director=createEmergencyDirector({fireSystem,npcs:[resident,witness,firefighter,medic],getPlayerPosition:()=>vector(0,0),autoStart:false,onStatus:text=>status.push(text),onOutcome:event=>outcomes.push(event),onHelpCallout:event=>callouts.push(event)});
const started=director.startFire({position:new THREE.Vector3(0,140,0),buildingId:'casino-001',severity:'MODERATE',source:'satan',now:1000});
assert.equal(started.ok,true);const incident=started.incident;assert.equal(incident.state,'DETECTION');
assert.equal(incident.occupants[0],resident,'a resident at a nearby home can become a trapped fire occupant');assert.equal(resident.trapped,true);assert.equal(resident.missionHeld,true);assert.equal(resident.prayerPending,true);assert.equal(resident.helpRequest.type,'medical');assert.equal(callouts.length,1);
assert.match(witness.currentActivity,/reporting a fire/,'a nearby witness receives a concrete reporting action');
director.update(.016,1000,true);
assert.equal(incident.calledAt,1000,'the witness call creates a persisted incident dispatch');
assert.equal(incident.state,'RESPONSE');assert.equal(incident.responders.length,2,'moderate incident assigns distinct physical responder units');
assert.equal(firefighter.task.kind,'emergency-response');assert.equal(firefighter.currentActivity.includes('responding to'),true);
director.update(.016,1050,false);assert.equal(incident.responders[0].status,'EN_ROUTE','paused gameplay freezes action progress');
firefighter.position.set(firefighter.target.x,1.55,firefighter.target.z);medic.position.set(medic.target.x,1.55,medic.target.z);
director.update(.08,1100,true);
assert.equal(incident.responders[0].status,'ON_SCENE');assert.equal(incident.responders[1].status,'ON_SCENE');
assert.equal(incident.responders[0].npc.task.phase,'on-scene');
for(let now=1200;now<9000&&incident.state!=='RECOVERY';now+=500)director.update(.5,now,true);
assert.equal(incident.state,'RECOVERY','fire suppression and scene response resolve rather than remaining active');
assert.equal(fireSystem.get(incident.fireId),null,'resolved fire is removed from the live fire layer');assert.equal(resident.trapped,false,'EMS reaches and frees the occupant after suppression');assert.equal(resident.missionHeld,false);assert.ok(resident.health>=82);
for(let now=9000;now<16000&&incident.responders.some(unit=>unit.status!=='RESOLVED');now+=500)director.update(.5,now,true);
assert.ok(incident.responders.every(unit=>unit.status==='RESOLVED'));
director.update(.016,22000,true);
assert.equal(director.active().length,0,'resolved incident releases actors and cleans its active record');
assert.equal(director.history().length,1);assert.equal(director.history()[0].outcome,'fire-contained');
assert.ok(outcomes.some(event=>event.result==='ignited'&&event.source==='satan'));
assert.equal(director.debugSnapshot().actionStats.active,0);assert.ok(status.some(value=>value.includes('DISPATCH')));assert.ok(status.some(value=>value.includes('TRAPPED')));
director.dispose();
console.log('PASS emergency vertical slice: witness call, dispatch, physical NPC response, suppression, recovery, cleanup and debug state.');
