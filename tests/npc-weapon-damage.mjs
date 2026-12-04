import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createNpcSystem} from '../jc-npcs.js';

const player={position:new THREE.Vector3()},scene=new THREE.Scene();
const deaths=[];const system=createNpcSystem({scene,player,groundAt:()=>0,isSafe:()=>true,count:180,onDeath:event=>deaths.push(event)});
const victim=system.npcs.find(npc=>npc.faction==='civilian');
const witness=system.npcs.find(npc=>npc!==victim&&npc.faction==='civilian');
victim.position.set(0,1.55,0);victim.target.copy(victim.position);victim.health=50;victim.possessed=true;
witness.position.set(3,1.55,0);witness.target.copy(witness.position);

const sling=system.applyDamage(victim,{origin:new THREE.Vector3(-2,1.55,0),hitPoint:victim.position.clone(),damage:22,actorIdentity:'JC the Holy OG',cause:'sling',eventType:'sling-hit',signalRadius:12});
assert.deepEqual({health:sling.health,downed:sling.downed,demonReleased:sling.demonReleased},{health:28,downed:false,demonReleased:false},'sling applies one nonlethal damage event');
assert.equal(victim.event.type,'sling-hit','the target keeps the weapon-specific reaction event');
assert.equal(victim.state,'fear','a surviving civilian reacts to the impact');
assert.ok(witness.witnessMemory.entries.some(entry=>entry.text.includes('sling hit')),'nearby witnesses remember the sling hit');
assert.equal(victim.possessed,true,'nonlethal damage does not prematurely release possession');

const rod=system.applyDamage(victim,{origin:new THREE.Vector3(-2,1.55,0),hitPoint:victim.position.clone(),damage:28,actorIdentity:'JC the Holy OG',cause:'rod-of-god',eventType:'rod-of-god-hit',signalRadius:12});
assert.deepEqual({health:rod.health,downed:rod.downed,demonReleased:rod.demonReleased},{health:0,downed:true,demonReleased:true},'lethal weapon damage downs the target and releases its demon once');
assert.equal(victim.collapse.fate,'death','lethal weapon hits enter the bounded death state');
assert.equal(deaths.length,1,'one death is recorded for one victim');
assert.equal(deaths[0].victim.name,victim.name);
assert.equal(victim.event.type,'rod-of-god-hit','the lethal impact keeps its own reaction event');
assert.equal(system.applyDamage(victim,{damage:90,cause:'sword',eventType:'sword-hit'}),null,'downed NPCs cannot take duplicate damage');
assert.equal(victim.health,0,'repeated hits cannot alter downed health');
assert.equal(victim.possessed,false,'a second hit cannot repeat possession release');

const started=victim.collapse.start;
for(let t=100;t<=4600;t+=100)system.update(.1,started+t);
assert.equal(victim.collapse,null,'the death presentation resolves after a bounded interval');
assert.equal(victim.health,100,'a new NPC can replace the dead NPC in the fixed pool');
assert.notEqual(victim.id,deaths[0].victim.id,'a dead NPC is never revived under the same identity');
assert.equal(deaths.length,1,'recycling does not duplicate the death event');
system.dispose();
console.log('PASS: sling and Rod of God damage, witness reactions, one-time demon release, duplicate-hit guard, and fixed-pool replacement.');
