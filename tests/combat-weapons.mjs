import {sampleWeaponAimFrame} from '../jc-character-pose.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../three.module.js';
import {pickWeaponTarget,pickWeaponImpact} from '../mouse-game-controls.js';
import {isLiveWeaponTarget,writeWeaponTargetPoint} from '../weapon-aim.js';

const source=readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8');
const start=source.indexOf('function weaponAim('),end=source.indexOf('\nfunction updateSoulTakerRounds',start);
assert.ok(start>=0&&end>start,'combat weapon routines are available for regression coverage');

function makeContext({npcs=[],rayHits=[],buildingDamage=()=>({damaged:true,destroyed:false})}={}){
 const sceneObjects=[],feedback=[],damageCalls=[],poseCalls=[],castCalls=[];
 const ray={far:Infinity,set(){},intersectObjects(){return rayHits;}};
 const game={camera:{getWorldDirection(out){return out.set(0,0,-1);},getWorldPosition(out){return out.set(0,1.45,0);}},scene:{add(o){sceneObjects.push(o);},remove(o){const i=sceneObjects.indexOf(o);if(i>=0)sceneObjects.splice(i,1);}},buildings:new Map(),damageBuilding(...args){return buildingDamage(...args);}};
 const npcSystem={npcs,signal(){},applyDamage(npc,detail){damageCalls.push({npc,detail});npc.health=Math.max(0,(npc.health??100)-detail.damage);return {health:npc.health,downed:npc.health===0,demonReleased:false,applied:true};}};
 const context=vm.createContext({sampleWeaponAimFrame,window:{},poseIndex:0,rivalAgent:null,THREE,pickWeaponTarget,pickWeaponImpact,isLiveWeaponTarget,writeWeaponTargetPoint,playing:true,drivingCar:false,conversation:{isOpen:false},settingsPanel:{classList:{contains:()=>false}},wheel:{classList:{contains:()=>false}},weaponWheel:{classList:{contains:()=>false}},ray,game,player:{position:new THREE.Vector3()},lockedEnemy:null,npcSystem,devilMode:false,selectedWeapon:'sling',weaponSelect:{value:'sling'},weaponNextAt:0,weaponTracers:[],slingStones:[],soulTakerRounds:[],weaponAudio:{play(){return true;}},weaponProps:{attack(){},getMuzzleRay(){return null;}},performance:{now:()=>1000},showPose(){},showWeaponPose(id){poseCalls.push(id);},feedback(message){feedback.push(message);},ringAt(){},cinematicLook:{impact(){}},cast(id){castCalls.push(id);},sinCityBalance:{record(){}},soulTakerAmmo:8,soulTakerNext:0,raycaster:ray,damageWeaponNpc(npc,detail){damageCalls.push({npc,detail});return {applied:true,health:64,downed:false};},weaponDamageConfirmed:result=>!!result?.applied});
 const soulTakerStart=source.indexOf('function fireSoulTaker('),soulTakerEnd=source.indexOf('\nfunction weaponAim',soulTakerStart);
 vm.runInContext(source.slice(soulTakerStart,soulTakerEnd)+'\n'+source.slice(start,end),context);
 return {context,sceneObjects,feedback,damageCalls,poseCalls,castCalls,game,npcSystem};
}

const target={name:'aligned demon',faction:'demon',health:100,position:new THREE.Vector3(0,1.55,-5),collapse:null};
const sling=makeContext({npcs:[target]});
sling.context.fireSelectedWeapon();
assert.equal(sling.damageCalls.length,0,'sling damage waits until the stone reaches the ray-hit point');
assert.equal(sling.context.slingStones.length,1,'sling creates a visible projectile before applying damage');
assert.ok(sling.poseCalls.includes('sling'),'sling fires its matching weapon pose');
assert.match(sling.feedback.at(-1),/IN FLIGHT/);
const travelMs=sling.context.slingStones[0].duration;
sling.context.updateWeaponProjectiles(1000+travelMs-1);
assert.equal(sling.damageCalls.length,0,'no sling damage is applied before projectile impact');
sling.context.updateWeaponProjectiles(1000+travelMs+1);
assert.equal(sling.damageCalls.length,1,'sling applies damage at projectile impact');
assert.equal(sling.damageCalls[0].detail.eventType,'sling-stone-hit');
assert.equal(sling.damageCalls[0].detail.damage,22);
assert.equal(sling.context.slingStones.length,0,'impacted projectile is removed and disposed');

const rodTarget={name:'second demon',faction:'demon',health:100,position:new THREE.Vector3(0,1.55,-5),collapse:null};
const rod=makeContext({npcs:[rodTarget]});rod.context.selectedWeapon='rod';rod.context.fireSelectedWeapon();
assert.equal(rod.castCalls.length,0,'Rod of God does not trigger generic chain lightning');
assert.ok(rod.poseCalls.includes('rod'),'Rod of God fires its matching weapon pose');
assert.equal(rod.damageCalls.length,1,'Rod of God damages the NPC in its aim ray');
assert.equal(rod.damageCalls[0].detail.eventType,'rod-of-god-hit');
assert.equal(rod.damageCalls[0].detail.damage,55);

const structure={position:new THREE.Vector3(0,0,-5),visible:true,userData:{buildingId:'test-building'},getObjectById(id){return this.mesh?.id===id?this.mesh:null;}};
const face={id:7};structure.mesh=face;
let buildingHit=null;
const buildingRayHit={distance:5,point:new THREE.Vector3(0,1.45,-5),object:face};
const building=makeContext({rayHits:[buildingRayHit],buildingDamage(...args){buildingHit=args;return {damaged:true,destroyed:false,health:25};}});
building.game.buildings.set('test-building',structure);building.context.selectedWeapon='rod';building.context.fireSelectedWeapon();
assert.equal(building.damageCalls.length,0,'a building hit does not damage NPCs behind the structure');
assert.deepEqual(buildingHit,[structure,95,'explode'],'Rod of God damages only the ray-hit structure through the destruction API');
assert.match(building.feedback.at(-1),/STRUCTURE DAMAGED/);

const meleeVictim={name:'near demon',faction:'demon',health:100,position:new THREE.Vector3(0,1.55,-4),collapse:null};
const melee=makeContext({npcs:[meleeVictim]});melee.context.selectedWeapon='sword';melee.context.fireSelectedWeapon();
assert.equal(melee.damageCalls.length,1,'a sword damages an aligned target inside melee reach');
assert.equal(melee.damageCalls[0].detail.eventType,'melee-strike');
assert.equal(melee.damageCalls[0].detail.damage,35);

const distant={name:'distant demon',faction:'demon',health:100,position:new THREE.Vector3(0,1.55,-8),collapse:null};
const outOfRange=makeContext({npcs:[distant]});outOfRange.context.selectedWeapon='sword';outOfRange.context.fireSelectedWeapon();
assert.equal(outOfRange.damageCalls.length,0,'a sword cannot damage a target beyond its weapon range');
assert.match(outOfRange.feedback.at(-1),/OUT OF REACH/);

const blockedVictim={name:'covered demon',faction:'demon',health:100,position:new THREE.Vector3(0,1.55,-4),collapse:null};
const meleeBlocker={...structure,position:new THREE.Vector3(0,0,-2)};
const blockedMelee=makeContext({npcs:[blockedVictim],rayHits:[{distance:1.5,point:new THREE.Vector3(0,1.45,-1.5),object:face}]});
blockedMelee.game.buildings.set('test-building',meleeBlocker);blockedMelee.context.selectedWeapon='sword';blockedMelee.context.fireSelectedWeapon();
assert.equal(blockedMelee.damageCalls.length,0,'a nearby building blocks a sword strike against a target behind cover');

const unavailableVictim={name:'unavailable demon',faction:'demon',health:100,position:new THREE.Vector3(0,1.55,-4),collapse:null};
const noDamageApi=makeContext({npcs:[unavailableVictim]});noDamageApi.npcSystem.applyDamage=null;noDamageApi.context.selectedWeapon='sword';noDamageApi.context.fireSelectedWeapon();
assert.equal(unavailableVictim.health,100,'missing shared damage API fails closed without mutating NPC health');
assert.match(noDamageApi.feedback.at(-1),/NO LONGER VALID/,'missing damage API never reports a false hit');

const mover={name:'moving demon',faction:'demon',health:100,position:new THREE.Vector3(0,1.55,-5),collapse:null};
const miss=makeContext({npcs:[mover]});miss.context.fireSelectedWeapon();mover.position.x=10;
miss.context.updateWeaponProjectiles(3000);assert.equal(miss.damageCalls.length,0,'a sling target that moved away is not remotely damaged');assert.match(miss.feedback.at(-1),/MISS/);

let coverDamage=null,mark=null,report=null;
const cover=makeContext({rayHits:[buildingRayHit],buildingDamage(...args){coverDamage=args;return {damaged:true,destroyed:false,health:112,maxHealth:120};}});
cover.game.buildings.set('test-building',structure);cover.game.weaponImpacts={hit:detail=>mark=detail};cover.game.reportWeaponDamage=detail=>report=detail;
cover.context.selectedWeapon='sidearm';cover.context.fireSelectedWeapon();
assert.deepEqual(coverDamage,[structure,8,'explode'],'sidearm cover hit applies its bounded damage amount');
assert.equal(mark.building,structure,'damage mark attaches to the ray-hit structure');assert.equal(report.health,112,'HUD reports actual returned structure health');assert.equal(report.damage,8);
cover.game.damageBuilding=()=>({damaged:false});mark=null;report=null;cover.context.weaponNextAt=0;cover.context.fireSelectedWeapon();assert.equal(mark,null);assert.equal(report,null,'failed damage never creates a success report');assert.match(cover.feedback.at(-1),/BLOCKED BY COVER/);

const angelTarget={name:'angel combat target',faction:'angel',health:100,position:new THREE.Vector3(0,1.55,-5),collapse:null};
const soulTaker=makeContext({npcs:[angelTarget]});soulTaker.context.devilMode=true;soulTaker.context.selectedWeapon='sidearm';soulTaker.context.fireSelectedWeapon();
assert.equal(soulTaker.damageCalls.length,1,'Satan’s Soul-Taker hits a hostile angel in the aim line');assert.equal(soulTaker.damageCalls[0].detail.cause,'soul-taker');assert.equal(soulTaker.damageCalls[0].detail.actorIdentity,'Satan');assert.match(soulTaker.feedback.at(-1),/SOUL-TAKER .* HIT/);
const closeAngel={name:'near angel',faction:'angel',health:100,position:new THREE.Vector3(0,1.55,-2),collapse:null};
const pitchfork=makeContext({npcs:[closeAngel]});pitchfork.context.devilMode=true;pitchfork.context.selectedWeapon='pitchfork';pitchfork.context.fireSelectedWeapon();assert.ok(pitchfork.game.pendingPitchforkStrike,'Satan’s pitchfork starts a visible timed thrust');pitchfork.context.updateWeaponProjectiles(1300);assert.equal(pitchfork.damageCalls.length,1,'the timed pitchfork thrust hits an angel in melee range');assert.equal(pitchfork.damageCalls[0].detail.cause,'pitchfork');assert.match(pitchfork.feedback.at(-1),/INFERNAL PITCHFORK/);

console.log('PASS: JC ranged, melee and relic weapons plus Satan’s Soul-Taker and timed pitchfork resolve against valid targets and fail closed on invalid damage APIs.');
