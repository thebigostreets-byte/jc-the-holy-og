import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../three.module.js';
import {createMiracleEffects} from '../jc-miracle-effects.js';
import {COMBAT_EFFECTS,combatTargets,DARK_ABILITIES} from '../combat-abilities.js';
import {transitionFlight} from '../jc-flight-state.js';

const scene=new THREE.Scene(),fx=createMiracleEffects(scene,true,()=>0),point=new THREE.Vector3();
for(let i=0;i<200;i++){fx.ring(point,0xffffff,40);fx.beam(point,new THREE.Vector3(10,20,0));}
assert.deepEqual(fx.stats(),{rings:18,beams:8,sprites:0,rainDrawCalls:0},'repeated casts stay inside the mobile effect budget');
fx.rainAt(point);fx.rainAt(point);assert.equal(fx.stats().rainDrawCalls,1,'repeated rain reuses one instanced mesh');
fx.update(200);assert.ok(scene.children.some(m=>m.visible));
fx.update(4000);assert.ok(scene.children.every(m=>!m.visible),'all effects expire even after a delayed frame');
let cleaned=0;for(let i=0;i<20;i++)fx.sprite(new THREE.Sprite(new THREE.SpriteMaterial()),()=>cleaned++);
assert.equal(fx.stats().sprites,6);assert.equal(cleaned,14);
fx.clear();assert.equal(cleaned,20);fx.dispose();assert.equal(scene.children.length,0,'effect resources detach cleanly');

const source=fs.readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8');
const camera=new THREE.PerspectiveCamera(62,1,.1,1000);camera.position.set(0,20,20);camera.lookAt(0,0,0);camera.updateMatrixWorld();
const aim=vm.createContext({THREE,playing:true,teleportAim:true,teleportTarget:null,teleportMarker:null,terrainY:0,flightHeight:0,flying:false,player:{position:point},ray:new THREE.Raycaster(),game:{camera,scene:new THREE.Scene(),renderer:{domElement:{getBoundingClientRect:()=>({left:0,top:0,width:400,height:400})}}},clearSpot:(x,z)=>[x,z],groundAt:()=>0,clearTeleportMarker(){},feedback(){}});
vm.runInContext(source.slice(source.indexOf('function chooseTeleportPoint('),source.indexOf('function resetInput(')),aim);
aim.chooseTeleportPoint(200,200);assert.ok(aim.teleportTarget instanceof THREE.Vector3);assert.ok(Number.isFinite(aim.teleportTarget.x));assert.equal(aim.teleportAim,false,'one tap locks a valid teleport destination');

const catalog=source.slice(source.indexOf('const abilities = ['),source.indexOf('const signatureAbilityIds'));
const objects=Array.from({length:8},(_,i)=>{const ob=new THREE.Group();ob.userData={buildingId:`test-${i}`,heightMetres:20};ob.position.x=i*10;return ob;});
let targets=[],destroyed=[],beams=0,blockedDash=false,flight={flying:true,hypersonic:true,height:100};const dashPlayer={position:new THREE.Vector3()};
const state=vm.createContext({THREE,COMBAT_EFFECTS,combatTargets,DARK_ABILITIES,applyCombatAbility:()=>0,rivalAgent:null,lockedEnemy:null,devilMode:false,performance:{now:()=>1000},playing:true,settingsPanel:{classList:{contains:()=>false}},conversation:{isOpen:false},wheel:{classList:{contains:()=>false}},grace:100,cooldowns:new Map(),teleportTarget:null,lockedBuilding:null,lockedPerson:null,flying:false,diving:false,dashCooldown:0,pulseCooldown:0,phaseUntil:0,selectedAbility:'heavenly-spear',miraclePose:{},runActive:false,runFinished:false,castingUntil:0,timeScaleUntil:0,graceLabel:{},player:dashPlayer,desired:new THREE.Vector3(),forward:new THREE.Vector3(0,0,-1),velocity:new THREE.Vector3(),game:{buildings:new Map(objects.map(o=>[o.userData.buildingId,o])),destroy:(ob,mode)=>destroyed.push([ob,mode])},buildingLabel:ob=>ob.userData.buildingId||'building',nearbyBuildings:(radius,count)=>targets.slice(0,count),nearbyRuins:()=>null,feedback(){},showPose(){},spawnMiracleSprite(){},npcSystem:{npcs:[],signal(){},answerPrayer(position){return {name:'Test neighbor',position:position.clone()};},population:{remember(){},influence(){}},ruinLives(){return 1;}},prayerTarget:{request:{action:'intercede'},npc:{id:'test'},target:{position:dashPlayer.position}},prayerWaypoint:{style:{}},prayerCard:{hidden:false},sinCityBalance:{record(){}},cityMissions:{usePower(){}},cinematicLook:{impact(){}},beamTo(){beams++;},ringAt(){},refreshFootprints(){},clearTeleportMarker(){},moveSouls(){},moveSafely(x,z){if(blockedDash)return 0;dashPlayer.position.x+=x;dashPlayer.position.z+=z;return Math.hypot(x,z);},setFlight(action){flight=transitionFlight(flight,action);}});
const dashCode=source.slice(source.indexOf('function dash('),source.indexOf('function beginDive('));
const castStart=source.indexOf('function cast('),castEnd=source.indexOf('\nlet wheelPage',castStart);
state.drivingCar=false;
state.cityMissions.canUsePower=()=>true;
vm.runInContext(dashCode+'\n'+catalog+'\n'+source.slice(castStart,castEnd),state);
state.activeMiracles=()=>[...vm.runInContext('abilities',state),{id:'soul-corruption',name:'Soul Corruption',cost:8,cooldown:4},{id:'ruin-lives',name:'Ruin Lives',cost:32,cooldown:7}];
for(const id of ['heavenly-spear','judgment-storm','telekinesis','crumble','rebuild','lightning','chain-light','divine-beam','skydive','beam-down']){state.cast(id);assert.equal(state.grace,100,`${id}: unsuccessful cast does not spend grace`);assert.equal(state.cooldowns.size,0);}
// Targetless, mismatched, distant and conversation-only prayer attempts are free.
state.prayerTarget=null;state.grace=100;state.cooldowns.clear();state.cast('answer-prayer');assert.equal(state.grace,100);assert.equal(state.cooldowns.size,0);
state.prayerTarget={request:{action:'intercede'},npc:{id:'test'},target:{position:new THREE.Vector3(111,0,0)}};dashPlayer.position.set(0,0,0);state.cast('answer-prayer');assert.equal(state.grace,100);assert.equal(state.cooldowns.size,0);
state.prayerTarget={request:{action:'intercede'},npc:{id:'test'},target:{position:dashPlayer.position,health:100,state:'idle'}};state.cast('answer-prayer');assert.equal(state.grace,100);assert.equal(state.cooldowns.size,0);
state.prayerTarget={request:{action:'talk'},npc:{id:'test',name:'Test neighbor'},target:{position:dashPlayer.position}};state.cast('answer-prayer');assert.equal(state.grace,100);assert.equal(state.cooldowns.size,0);
state.prayerTarget={request:{action:'intercede'},npc:{id:'test'},target:{position:dashPlayer.position}};
state.grace=100;state.cooldowns.clear();state.cast('soul-corruption');assert.equal(state.grace,100,'a corruption miss costs no Grace');assert.equal(state.cooldowns.size,0,'a corruption miss starts no cooldown');
const civilian={id:'neighbor',name:'Neighbor',faction:'civilian',position:new THREE.Vector3(12,0,0),state:'idle'};state.npcSystem.npcs=[civilian];state.cast('soul-corruption');assert.equal(state.grace,92,'a successful corruption pays its listed cost');assert.ok(state.cooldowns.has('soul-corruption'),'a successful corruption starts its cooldown');
state.npcSystem.npcs=[];state.grace=100;state.cooldowns.clear();state.cast('ruin-lives');assert.equal(state.grace,100,'Ruin Lives miss costs no Grace');assert.equal(state.cooldowns.size,0,'Ruin Lives miss starts no cooldown');
state.npcSystem.npcs=[civilian];state.grace=100;state.cast('ruin-lives');assert.equal(state.grace,68,'a successful Ruin Lives cast pays its listed cost');assert.ok(state.cooldowns.has('ruin-lives'),'a successful Ruin Lives cast starts its cooldown');
// A dash blocked by a wall must not spend Grace or start either cooldown.
blockedDash=true;state.grace=100;state.cooldowns.clear();dashPlayer.position.set(0,0,0);state.cast('dash');assert.equal(state.grace,100);assert.equal(state.cooldowns.size,0);assert.equal(state.dashCooldown,0);
blockedDash=false;state.grace=100;dashPlayer.position.set(0,0,0);state.cast('dash');assert.ok(state.grace<100);assert.ok(state.cooldowns.has('dash'));assert.ok(state.dashCooldown>0);
state.grace=100;state.cooldowns.clear();state.dashCooldown=0;targets=objects;state.cast('judgment-storm');assert.equal(destroyed.length,3,'storm destroys at most three buildings');assert.equal(beams,3);assert.equal(state.grace,52);state.cast('judgment-storm');assert.equal(destroyed.length,3,'cooldown blocks repeat destruction');
state.grace=100;state.cast('heavenly-spear');assert.equal(destroyed.at(-1)[1],'explode');assert.equal(state.grace,62);
state.grace=100;state.cast('sonic-boom');assert.equal(flight.hypersonic,true,'Sonic Boom preserves boost instead of toggling it off');
assert.match(source,/if \(e\.code === 'KeyT' && !e\.repeat\) \{cast\(devilMode\?'portal':'teleport'\);\}/,'keyboard selects the Devil portal or JC teleport by player form');
assert.match(source,/hud\.querySelector\('\[data-action="teleport"\]'\)\.onclick=\(\)=>\{cast\(devilMode\?'portal':'teleport'\);\}/,'mobile portal action commits a destination through the active faction travel move');
console.log('PASS: bounded effects, rain instancing, cleanup, teleport selection, rejected casts, storm limits, cooldowns and Sonic Boom state.');

// Every catalog entry executes in a valid world, with enough grace and a fresh cooldown.
let abilityCount=0;
Object.assign(state,{flying:true,diving:false,dashCooldown:0,pulseCooldown:0,spawnPoint:new THREE.Vector3(),teleportTarget:new THREE.Vector3(2,0,2),openSpace:()=>true,blockedAt:()=>false,nearbyRuins:()=>objects[0],setTimeout:fn=>{fn();return 1;},teleport(){},beamDown(){},beginDive(){},pulse(){},redeem(){return true;},rainEffect(){},sunriseUntil:0,shieldUntil:0,sanctuaryUntil:0,graceSurgeUntil:0,stasisUntil:0,revealUntil:0,redeemedBuildings:new Set(),prayerTarget:null,prayerWaypoint:{style:{display:'none'}},sinCityBalance:{record(){}}});
state.cinematicLook.setSunrise=()=>{};state.game.rebuild=()=>{};
state.catalogIds=vm.runInContext('abilities.map(a=>a.id)',state);
for(const id of state.catalogIds){state.grace=100;state.cooldowns.clear();state.teleportTarget=new THREE.Vector3(2,0,2);state.dashCooldown=0;dashPlayer.position.set(0,0,0);if(id==='answer-prayer')state.prayerTarget={request:{action:'intercede'},npc:{id:'test'},target:{position:dashPlayer.position,health:40,state:'injured'}};state.cast(id);assert.ok(state.cooldowns.has(id),`${id}: valid cast enters cooldown`);assert.ok(Number.isFinite(state.grace),`${id}: grace remains finite`);abilityCount++;}
assert.equal(abilityCount,44);
console.log('PASS: all 44 ability handlers execute with valid targets and maintain finite grace.');
state.JC_RELEASE_PAUSED=true;state.grace=100;state.cooldowns.clear();dashPlayer.position.set(0,0,0);
state.cast('flight');state.cast('heavenly-spear');state.dash();
assert.equal(state.grace,100,'pause blocks direct miracle and dash actions');assert.equal(state.cooldowns.size,0);assert.equal(dashPlayer.position.length(),0);
state.JC_RELEASE_PAUSED=false;

const darkStart=source.indexOf('const evilMiracles='),darkEnd=source.indexOf('\nfunction activeMiracles',darkStart);
vm.runInContext(source.slice(darkStart,darkEnd),state);
state.clearSpot=(x,z)=>[x,z];state.groundAt=()=>0;state.flightHeight=0;state.devilMode=true;state.activeMiracles=()=>vm.runInContext('evilMiracles',state);state.emergencyDirector={startFire:()=>({ok:true})};
const darkCivilian={id:'dark-neighbor',name:'Dark Neighbor',faction:'civilian',position:new THREE.Vector3(12,0,0),state:'idle',health:100};state.npcSystem.npcs=[darkCivilian,{id:'angel',name:'Angel',faction:'angel',health:100,position:new THREE.Vector3(10,0,0)}];
state.moveSouls=()=>{};state.electricCharge=0;state.lockedBuilding=null;state.lockedPerson=null;
let darkAbilityCount=0;
for(const {id} of state.activeMiracles()){
 state.grace=100;state.cooldowns.clear();state.teleportTarget=new THREE.Vector3(2,0,2);state.dashCooldown=0;state.pulseCooldown=0;state.flying=true;state.diving=false;state.lockedPerson=null;state.lockedBuilding=null;state.electricCharge=0;dashPlayer.position.set(0,0,0);
 state.cast(id);assert.ok(state.cooldowns.has(id),`${id}: Satan's valid cast enters cooldown`);assert.ok(Number.isFinite(state.grace),`${id}: Satan's cast keeps Grace finite`);darkAbilityCount++;
}
assert.equal(darkAbilityCount,29,'every Satan ability is exercised with nearby hostile, civilian and building targets');
console.log(`PASS: all ${darkAbilityCount} Satan ability handlers execute with valid targets and finite Grace.`);
