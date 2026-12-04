import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createNpcSystem} from '../jc-npcs.js';

const scene=new THREE.Scene(),player={position:new THREE.Vector3(0,1.55,0)};
const system=createNpcSystem({scene,player,groundAt:()=>0,isSafe:()=>true,count:500});
try{
  for(const npc of system.npcs){npc.position.set(600,1.55,600);npc.target.copy(npc.position);npc.hasWeapon=false;}
  const suspect=system.npcs.find(npc=>npc.faction==='civilian'),officer=system.npcs.find(npc=>npc.faction==='authority');
  suspect.position.set(4,1.55,0);officer.position.set(18,1.55,0);suspect.hasWeapon=true;
  system.signal('npc-gunfire',suspect.position,35,{actorIdentity:suspect.name,influenceActor:false});
  assert.ok(suspect.wantedUntil>0,'witnessed civilian gunfire creates a pursuit event');
  assert.equal(suspect.pursuedBy,officer);
  assert.equal(suspect.state,'fear');assert.equal(officer.state,'respond');
  assert.match(suspect.currentActivity,/running from the police/);
  officer.position.set(5,1.55,0);
  system.update(.016,performance.now()+100);
  assert.equal(suspect.wantedUntil,0,'a nearby officer ends the pursuit through proximity');
  assert.equal(suspect.hasWeapon,false,'the apprehended suspect loses the weapon');
  assert.equal(officer.pursuing,null);
}finally{system.dispose();}
console.log('PASS: civilian gunfire starts a distinct police chase and proximity resolves it.');
