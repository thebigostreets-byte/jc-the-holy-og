import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createNpcSystem} from '../jc-npcs.js';

let visible=true;const reports=[],changes=[],player={position:new THREE.Vector3(0,1.55,0)};
const system=createNpcSystem({scene:new THREE.Scene(),player,groundAt:()=>0,isSafe:()=>true,count:500,
 canSee:()=>visible,onReport:text=>reports.push(text),onWantedChange:event=>changes.push(event)});
try{
 for(const npc of system.npcs){npc.position.set(800,1.55,800);npc.target.copy(npc.position);npc.hasWeapon=false;npc.task=null;npc.nextWander=Infinity;}
 const victim=system.npcs.find(n=>n.faction==='civilian'),witness=system.npcs.find(n=>n!==victim&&n.faction==='civilian'),officers=system.npcs.filter(n=>n.faction==='authority'),officer=officers[0];
 victim.position.set(5,1.55,0);victim.target.copy(victim.position);witness.position.set(9,1.55,0);witness.target.copy(witness.position);officers.slice(0,5).forEach((cop,i)=>{cop.position.set(30+i*5,1.55,0);cop.target.copy(cop.position);});
 const hit=system.applyDamage(victim,{origin:player.position,hitPoint:victim.position,actorIdentity:'JC the Holy OG',cause:'sidearm',damage:25,signalRadius:42});
 assert.equal(hit.applied,true);assert.equal(system.wantedLevel(),2,'a witnessed weapon attack produces two stars');
 system.update(.016,performance.now()+1000);
 assert.equal(officer.playerPursuit,true,'nearby authority joins the chase');assert.ok(officer.target.distanceTo(player.position)<.1,'the officer tracks the player position');
 assert.equal(officers.filter(cop=>cop.playerPursuit).length,2,'two stars dispatch two nearby officers');
 assert.equal(officer.task,null,'the crime-scene response task cannot override a live pursuit');
 assert.deepEqual(system.wantedInfo(),{stars:2,officerSight:true},'the HUD can distinguish a live sighting from a search');
 assert.match(reports.at(-1),/POLICE RESPONSE/);assert.equal(changes.at(-1).stars,2);
 player.position.x=80;system.update(.016,performance.now()+2200);
 assert.equal(officers.filter(cop=>cop.playerPursuit).length,2,'the response keeps its two-officer strength as units reposition');
 assert.ok(officers.filter(cop=>cop.playerPursuit).every(cop=>cop.target.distanceTo(player.position)<.1),'the officers keep tracking the moving player');
 const lastSeen=player.position.clone(),deadline=changes.at(-1).expiresAt;visible=false;player.position.x=150;system.update(.016,deadline-1);assert.equal(system.wantedLevel(),2,'the search remains active until its cooldown ends');
 assert.ok(officers.filter(cop=>cop.playerPursuit).every(cop=>cop.target.distanceTo(lastSeen)<.1),'officers search the last location instead of tracking through walls');assert.deepEqual(system.wantedInfo(),{stars:2,officerSight:false},'the HUD reports when the units lose sight');
 system.update(.016,deadline+1);assert.equal(system.wantedLevel(),0,'breaking sight and waiting clears the wanted level');assert.deepEqual(system.wantedInfo(),{stars:0,officerSight:false},'the wanted display clears with the pursuit');
 assert.equal(officer.playerPursuit,false,'officers leave the search and resume their normal activity');assert.equal(changes.at(-1).cleared,true);
 const cleanVictim=system.npcs.find(n=>n.faction==='civilian'&&n!==victim&&n!==witness);cleanVictim.position.set(5,1.55,0);cleanVictim.target.copy(cleanVictim.position);
 system.applyDamage(cleanVictim,{origin:player.position,hitPoint:cleanVictim.position,actorIdentity:'unrelated NPC',cause:'sidearm',damage:20});
 assert.equal(system.wantedLevel(),0,'non-player actors never create player wanted status');
 const isolatedVictim=system.npcs.find(n=>n.faction==='civilian'&&n!==victim&&n!==witness&&n!==cleanVictim);
 for(const npc of system.npcs)if(npc!==isolatedVictim){npc.position.set(800,1.55,800);npc.target.copy(npc.position);}
 isolatedVictim.position.set(5,1.55,0);isolatedVictim.target.copy(isolatedVictim.position);
 system.applyDamage(isolatedVictim,{origin:player.position,hitPoint:isolatedVictim.position,actorIdentity:'JC the Holy OG',cause:'sidearm',damage:120,signalRadius:42});
 assert.equal(system.wantedLevel(),0,'a dead isolated victim cannot report a fatal attack');
}finally{system.dispose();}
console.log('PASS GTA-style witnessed assault, moving police pursuit, search cooldown, stealth kill and actor isolation');
