import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createNpcSystem} from '../jc-npcs.js';
import {createEmergencyDirector} from '../emergency-director.js';

const scene=new THREE.Scene(),player={position:new THREE.Vector3(0,0,0)},npcs=createNpcSystem({scene,player,groundAt:()=>0,isSafe:()=>true,isRoadway:()=>false,count:500});
const residents=npcs.npcs.filter(n=>n.faction==='civilian'),patient=residents[0],witness=residents[1];
for(const npc of npcs.npcs){npc.position.set(900,1.55,900);npc.target.copy(npc.position);npc.homePosition=null;npc.nextWander=Number.MAX_SAFE_INTEGER;npc.event=null;npc.emotionUntil=0;npc.task=null;npc.missionHeld=false;npc.prayerPending=false;npc.helpRequest=null;}
patient.position.set(2,1.55,0);patient.target.copy(patient.position);patient.homePosition={x:2,z:0};patient.state='idle';
witness.position.set(5,1.55,0);witness.target.copy(witness.position);witness.state='idle';
const fires=new Map(),fireSystem={ignite(id,position){const fire={id,position:new THREE.Vector3(position.x,position.y,position.z),state:'IGNITION',intensity:.35};fires.set(id,fire);return fire;},get(id){return fires.get(String(id))||null;},suppress(id,strength){const fire=fires.get(String(id));if(!fire)return null;fire.intensity=Math.max(0,fire.intensity-strength);if(!fire.intensity){fire.state='CONTAINMENT';fires.delete(String(id));}return {...fire,position:fire.position.clone()};}};
const callouts=[],director=createEmergencyDirector({fireSystem,npcs:npcs.npcs,getPlayerPosition:()=>player.position,autoStart:false,onHelpCallout:event=>callouts.push(event),onEvent:event=>{if(event.type==='building-fire')npcs.signal('building-fire',new THREE.Vector3(event.position.x,event.position.y,event.position.z),105,{actorIdentity:'uncontrolled fire',influenceActor:false});}});
const result=director.startFire({position:new THREE.Vector3(0,8,0),buildingId:'home-001',severity:'MAJOR',source:'city',now:1000});
assert.equal(result.ok,true);assert.equal(patient.trapped,true);assert.equal(patient.missionHeld,true);assert.equal(patient.helpRequest.type,'medical');assert.equal(callouts[0].npc,patient,'the trapped resident generates a concrete, trackable prayer');
const answered=npcs.answerPrayer(player.position,85,patient.id,'heal');
assert.equal(answered,patient,'JC Heal successfully resolves the exact trapped resident request');assert.equal(patient.trapped,false);assert.equal(patient.missionHeld,false);assert.equal(patient.health,100);assert.equal(patient.prayerPending,false);
assert.ok(patient.witnessMemory.entries.some(entry=>/JC healed me after I asked for help/.test(entry.text)),'the rescued resident remembers JC’s successful action');
assert.equal(director.suppressWithRain(player.position,220,2000),1,'JC rain physically suppresses the active fire');director.update(.016,2500,true);
assert.equal(result.incident.state,'RECOVERY','the fire and successful rescue close the emergency objective');
assert.equal(director.debugSnapshot().incidents[0].trappedCount,0,'debug state records that all occupants are safe');
director.dispose();npcs.dispose();console.log('PASS JC rescue integration: tracked occupant request, successful Heal, freed NPC, persistent memory, rain suppression and incident recovery.');
