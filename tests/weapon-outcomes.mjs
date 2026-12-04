import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {WEAPON_IDS} from '../volume-weapons.js';
import {createWeaponImpacts,WEAPON_IMPACT_PROFILES,weaponImpactProfile,inferWeaponImpactSurface} from '../weapon-impacts.js';
import {createGunshotAudio,WEAPON_AUDIO_PROFILES} from '../weapon-audio.js';
assert.equal(weaponImpactProfile('rod-of-god'),WEAPON_IMPACT_PROFILES.rod,'NPC Rod of God damage uses the heavy rod effect');
assert.equal(weaponImpactProfile('soulTaker'),WEAPON_IMPACT_PROFILES['soul-taker']);
for(const id of [...WEAPON_IDS,'soul-taker']){
 assert(WEAPON_AUDIO_PROFILES[id],id+' has its own activation sound');const profile=weaponImpactProfile(id),scene=new THREE.Scene(),building=new THREE.Group();scene.add(building);const effects=createWeaponImpacts(scene,{mobile:true}),root=scene.children.find(child=>child.name==='bounded weapon impact marks and dust'),count=root.children.length;
 effects.hit({point:new THREE.Vector3(1,2,3),normal:new THREE.Vector3(0,0,1),building,weapon:id,now:100});effects.update(100,.01);assert.equal(effects.stats().particles,profile.particles);const mark=root.children.find(child=>child.isMesh&&child.visible);assert.equal(mark.scale.x,profile.mark*profile.aspect);assert.equal(mark.scale.y,profile.mark);
 for(let i=0;i<200;i++)effects.hit({point:new THREE.Vector3(1,2,3),building,weapon:id,now:100});assert.equal(root.children.length,count);assert(effects.stats().particles<=64);effects.update(1600,.05);assert.equal(effects.stats().particles,0);effects.dispose();
}
for(const [label,surface]of [['clear window glass','glass'],['polished bronze panels','metal'],['timber facade','wood'],['brick concrete walls','stone']]){
 const building=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());building.material.name=label;assert.equal(inferWeaponImpactSurface({building}),surface);
}
assert.equal(inferWeaponImpactSurface({}), 'body');assert.equal(inferWeaponImpactSurface({surface:'wood'}),'wood');
const scene=new THREE.Scene(),effects=createWeaponImpacts(scene,{mobile:true});effects.hit({point:new THREE.Vector3(NaN,0,0)});assert.equal(effects.stats().particles,0,'invalid impact points cannot contaminate pooled particle buffers');effects.hit({point:new THREE.Vector3(0,0,0),confirmed:false});assert.equal(effects.stats().particles,0);effects.dispose();
const sources=[],allNodes=[],parameter={setValueAtTime(){},exponentialRampToValueAtTime(){}},node=()=>{const value={gain:{...parameter},frequency:{...parameter},Q:{...parameter},connect(){},disconnect(){value.disconnected=true;},start(){},stop(){value.stopped=true;}};allNodes.push(value);return value;};
const context={state:'running',currentTime:1,sampleRate:1000,destination:{},createGain:node,createBiquadFilter:node,createBufferSource(){const value=node();sources.push(value);return value;},createOscillator(){const value=node();sources.push(value);return value;},createBuffer(_channels,length){return {getChannelData:()=>new Float32Array(length)};},close(){}};
const audio=createGunshotAudio(()=>context);for(let i=0;i<200;i++)assert(audio.play(WEAPON_IDS[i%WEAPON_IDS.length]));assert.equal(audio.stats().voices,12,'rapid attacks retain at most twelve audio voices');assert(sources.some(value=>value.disconnected),'older voices stop and release their nodes');for(const surface of ['body','stone','metal','wood','glass'])assert(audio.impact(surface));audio.dispose();assert.equal(audio.stats().voices,0);assert(allNodes.every(value=>value.disconnected),'dispose releases every audio node');
console.log('PASS all weapon outcomes and aliases, weapon-specific scar shapes/debris, surface response, fixed effect pools, invalid-hit rejection and twelve-voice audio cap.');
