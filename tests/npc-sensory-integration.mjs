import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createNpcSystem} from '../jc-npcs.js';

const scene=new THREE.Scene();
const player={position:new THREE.Vector3()};
const values=new Map();
const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
Object.defineProperty(globalThis,'localStorage',{
  configurable:true,
  value:{getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)}
});
let visible=false,sources=[];
const options={
  scene,player,groundAt:()=>0,isSafe:()=>true,canSee:()=>visible,count:34,
  getScentSources:()=>sources
};
let system;
try{
  system=createNpcSystem(options);
  const npc=system.npcs[0];
  for(const [index,person] of system.npcs.entries()){
    person.position.set(2+index*.1,1.55,0);
    person.target.copy(person.position);
    person.health=100;
    person.courage=0;
  }
  const busy=system.npcs[1];
  const previousTask={kind:'drive',phase:'driving'};
  busy.task=previousTask;
  busy.inVehicle=true;
  const far=system.npcs.at(-1);
  far.position.set(180,1.55,0);
  far.target.copy(far.position);

  system.signal('heal',player.position,95);
  assert.equal(npc.witnessMemory,null,'a blocked peaceful visual event does not create a memory');
  const actor=system.npcs[30];
  const officer=system.npcs[28];
  officer.faction='authority';
  actor.hasWeapon=true;
  actor.position.set(0,1.55,0);
  actor.target.copy(actor.position);
  const witnessed=system.signal('npc-gunfire',actor.position,90,{actorIdentity:actor.name});
  assert.equal(witnessed.length,0);
  const heard=npc.witnessMemory.entries.at(-1);
  assert.equal(heard.sense,'hearing');
  assert.equal(heard.eventType,'npc-gunfire');
  assert.equal(heard.actorIdentity,undefined);
  assert.match(heard.text,/I heard gunfire nearby/);
  assert.equal(actor.wantedUntil??0,0,'unidentified sound cannot start a targeted pursuit even with a nearby officer');
  assert.equal(officer.pursuing??null,null);
  assert.equal(npc.task.kind,'evacuate');
  assert.equal(busy.task,previousTask,'ambient reactions cannot cancel a vehicle trip');
  assert.equal(far.witnessMemory,null,'sound has finite range');
  assert.equal(system.npcs.filter(person=>person.witnessMemory?.entries.some(entry=>entry.sense==='hearing')).length,24);
  assert.equal(system.npcs.filter(person=>person.task?.kind==='evacuate').length,6);
  assert.equal(npc.lifeMemory?.influence?.jesus??0,0);
  assert.equal(values.has('jc-npc-memory-v1'),false,'ambient memory does not serialize per witness');

  busy.task=null;
  busy.inVehicle=false;
  const started=performance.now();
  sources=[{id:'strip-test',position:player.position,smoke:.8,createdAt:started}];
  system.update(0,started);
  assert.equal(npc.currentScent.text,'smoke nearby');
  assert.equal(npc.witnessMemory.entries.at(-1).sense,'scent');
  assert.equal(far.currentScent??null,null);
  system.update(0,started+711);
  assert.equal(npc.witnessMemory.entries.filter(entry=>entry.sense==='scent').length,1);
  sources=[];
  system.update(0,started+1422);
  assert.equal(npc.currentScent,null,'extinguishing removes active scent by the next scan');
  assert.ok(npc.witnessMemory.entries.some(entry=>entry.sense==='scent'),'the historical smoke memory remains');

  visible=true;
  system.signal('heal',player.position,95);
  const sight=npc.witnessMemory.entries.at(-1);
  assert.equal(sight.sense,'sight');
  assert.equal(sight.actorIdentity,'JC the Holy OG');
  system.dispose();
  system=createNpcSystem(options);
  assert.ok(system.npcs[0].witnessMemory.entries.some(entry=>entry.sense==='scent'),'bounded batched evidence persists on disposal');
}finally{
  system?.dispose();
  if(original)Object.defineProperty(globalThis,'localStorage',original);
  else delete globalThis.localStorage;
}

console.log('PASS: sensory provenance, occlusion, sound reaction caps, temporary smoke and durable evidence.');
