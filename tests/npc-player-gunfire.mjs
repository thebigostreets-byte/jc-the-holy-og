import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createNpcSystem} from '../jc-npcs.js';

function setup(){
 const player={position:new THREE.Vector3(0,1.55,0)},hits=[];
 const system=createNpcSystem({scene:new THREE.Scene(),player,groundAt:()=>0,isSafe:()=>true,count:500,onPlayerHit:event=>hits.push(event)});
 for(const npc of system.npcs){npc.position.set(800,1.55,800);npc.target.copy(npc.position);npc.hasWeapon=false;npc.nextWander=Infinity;}
 const victim=system.npcs.find(npc=>npc.faction==='civilian'),witness=system.npcs.find(npc=>npc.faction==='civilian'&&npc!==victim),officer=system.npcs.find(npc=>npc.faction==='authority');
 victim.position.set(3,1.55,0);victim.target.copy(victim.position);witness.position.set(5,1.55,0);witness.target.copy(witness.position);
 officer.position.set(16,1.55,0);officer.target.copy(officer.position);officer.hasWeapon=true;
 return {player,hits,system,victim,officer};
}

const encounter=setup();
try{
 const {player,hits,system,victim,officer}=encounter;
 system.applyDamage(victim,{origin:player.position,hitPoint:victim.position,damage:5,actorIdentity:'JC the Holy OG',cause:'sidearm'});
 assert.ok(system.wantedLevel()>0,'witnessed player violence activates the existing wanted system');
 const now=performance.now()+12000;
 system.update(.016,now);assert.equal(officer.playerPursuit,true,'an armed nearby officer joins the player pursuit');
 system.update(.016,now+1600);assert.equal(hits.length,0,'incoming fire travels visibly before applying damage');
 system.update(.5,now+2100);assert.equal(hits.length,1,'a pursuing officer can hit the player with a bounded projectile');
 assert.equal(hits[0].shooter,officer);assert.equal(hits[0].damage,14);assert.equal(hits[0].weapon,'police-sidearm');
}finally{encounter.system.dispose();}

let visible=true;const blocked=setup();
try{
 blocked.system.dispose();
 const player=blocked.player,hits=blocked.hits;
 const system=createNpcSystem({scene:new THREE.Scene(),player,groundAt:()=>0,isSafe:()=>true,count:500,canSee:()=>visible,onPlayerHit:event=>hits.push(event)});
 for(const npc of system.npcs){npc.position.set(800,1.55,800);npc.target.copy(npc.position);npc.hasWeapon=false;npc.nextWander=Infinity;}
 const victim=system.npcs.find(npc=>npc.faction==='civilian'),witness=system.npcs.find(npc=>npc.faction==='civilian'&&npc!==victim),officer=system.npcs.find(npc=>npc.faction==='authority');
 victim.position.set(3,1.55,0);witness.position.set(5,1.55,0);officer.position.set(16,1.55,0);officer.hasWeapon=true;
 system.applyDamage(victim,{origin:player.position,hitPoint:victim.position,damage:5,actorIdentity:'JC the Holy OG',cause:'sidearm'});
 visible=false;const now=performance.now()+20000;system.update(.016,now);system.update(.016,now+1600);system.update(.5,now+2100);
 assert.equal(hits.length,0,'police cannot fire through blocked line of sight');
}finally{blocked.system.dispose();}

console.log('PASS: wanted-level police return fire travels as a projectile, damages the player once, and respects line of sight.');
