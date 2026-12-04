import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import * as THREE from '../three.module.js';
import {COMBAT_EFFECTS,combatTargets} from '../combat-abilities.js';
const source=fs.readFileSync('jc-map-game.js','utf8'),fn=source.slice(source.indexOf('function applyCombatAbility('),source.indexOf('\nfunction cast('));
for(const applied of [false,true]){
 const npc={health:100,faction:'angel',position:new THREE.Vector3(1,0,0),target:new THREE.Vector3()};
 let rings=0,traces=0;
 const context={THREE,COMBAT_EFFECTS,combatTargets,performance:{now:()=>1},npcSystem:{npcs:[npc],applyDamage:()=>({applied}),pushNpc(){}},player:{position:new THREE.Vector3()},devilMode:true,lockedEnemy:null,grace:50,ringAt(){rings++;},traceWeaponShot(){traces++;}};
 vm.runInNewContext(fn+';result=applyCombatAbility("life-drain")',context);
 assert.equal(context.result,Number(applied));assert.equal(context.grace,applied?68:50);assert.equal(rings,Number(applied));assert.equal(traces,Number(applied));
}
console.log('PASS rejected power damage has no hit feedback, hit count or life-drain reward');
