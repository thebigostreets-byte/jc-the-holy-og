import {sampleWeaponAimFrame} from '../jc-character-pose.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../three.module.js';
import {pickWeaponTarget,pickWeaponImpact} from '../mouse-game-controls.js';
import {isLiveWeaponTarget,writeWeaponTargetPoint} from '../weapon-aim.js';

const source=readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8');
const start=source.indexOf('function weaponAim(){'),end=source.indexOf('\nfunction updateSoulTakerRounds',start);
assert.ok(start>=0&&end>start,'weapon firing routines are available for regression coverage');
const sceneObjects=[],messages=[];let ammoUses=0,attacks=0,poses=0;
const camera={getWorldDirection(target){return target.set(0,0,-1);}};
const context=vm.createContext({sampleWeaponAimFrame,window:{},poseIndex:39,
 THREE,pickWeaponTarget,pickWeaponImpact,isLiveWeaponTarget,writeWeaponTargetPoint,playing:true,drivingCar:false,conversation:{isOpen:false},settingsPanel:{classList:{contains:()=>false}},wheel:{classList:{contains:()=>false}},weaponWheel:{classList:{contains:()=>false}},ray:new THREE.Raycaster(),game:{camera,scene:{add(object){sceneObjects.push(object);},remove(object){const i=sceneObjects.indexOf(object);if(i>=0)sceneObjects.splice(i,1);}}},
 player:{position:new THREE.Vector3(0,0,0)},lockedEnemy:null,rivalAgent:null,devilMode:false,
 selectedWeapon:'sidearm',weaponNextAt:0,weaponShotTarget:null,weaponTracers:[],slingStones:[],weaponAudio:{play(){return true;}},
 npcSystem:{npcs:[],signal(){},applyDamage(npc,{damage}){npc.health=Math.max(0,(npc.health??100)-damage);return {health:npc.health,downed:npc.health===0,applied:true};}},
 weaponProps:{attack(){attacks++;}},pickups:{use(){ammoUses++;throw new Error('sidearm firing must not require a pickup or ammo use');}},
 performance:{now:()=>1000},showPose(){poses++;},showWeaponPose(){poses++;},feedback(message){messages.push(message);}
});
vm.runInContext(source.slice(start,end),context);
context.fireSelectedWeapon();
assert.equal(ammoUses,0,'sidearm firing does not require pickup ammo');
assert.equal(context.weaponTracers.length,1,'unlocked sidearm draws a forward shot tracer');
assert.match(messages.at(-1),/FIRED/,'an unlocked shot does not report that a lock is required');

context.weaponNextAt=0;context.selectedWeapon='sling';context.fireSelectedWeapon();
assert.equal(context.slingStones.length,1,'David’s sling launches a visible stone without a lock');
assert.match(messages.at(-1),/STONE FIRED/);

context.weaponNextAt=0;context.selectedWeapon='sword';context.fireSelectedWeapon();
assert.match(messages.at(-1),/SWING/,'an unlocked sword still performs its attack animation');
assert.ok(poses>=3&&attacks>=3,'weapon props animate every unlocked attack');

context.weaponNextAt=0;context.selectedWeapon='edenSword';
const demon={name:'test demon',faction:'demon',health:100,position:new THREE.Vector3(0,1,-4),collapse:false};
context.npcSystem.npcs=[demon];context.fireSelectedWeapon();
assert.equal(demon.health,48,'aligned hostile receives the Sword of Eden melee damage');
assert.ok(context.weaponTracers.at(-1).shot.geometry.attributes.position.array[5]<0,'sidearm tracer follows the actual forward barrel ray');
const pedestrian={name:'pedestrian',position:new THREE.Vector3(0,1,-2),health:100};
const behind={name:'hostile behind pedestrian',position:new THREE.Vector3(0,1,-4),health:100};
assert.equal(pickWeaponImpact({candidates:[behind,pedestrian],origin:new THREE.Vector3(0,1.45,0),direction:new THREE.Vector3(0,0,-1)})?.npc,pedestrian,'nearest character crossed by the barrel line receives the shot');
assert.equal(pickWeaponImpact({candidates:[behind],origin:new THREE.Vector3(0,1.45,0),direction:new THREE.Vector3(0,0,-1)})?.npc,behind,'a clear line can hit a target');
assert.equal(pickWeaponImpact({candidates:[behind],origin:new THREE.Vector3(0,1.45,0),direction:new THREE.Vector3(1,0,0)}),null,'a target outside the barrel line is not hit');
console.log('PASS: default left-click sidearm fires without lock or ammo, and sling/sword actions hit aligned hostiles.');
