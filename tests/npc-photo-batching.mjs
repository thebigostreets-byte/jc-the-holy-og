import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {configureNpcAtlasMaterial,createNpcAtlasBatch,rebuildNpcPhotoBatches,npcAtlasFrame,npcSpriteAssets,npcSpriteVariant} from '../jc-npcs.js';
import {avatarFor} from '../npc-avatars.js';

const idleMaterial=configureNpcAtlasMaterial(new THREE.MeshBasicMaterial({map:new THREE.Texture()}),4,4);
const shader={vertexShader:'#include <common>\n#include <uv_vertex>'};
idleMaterial.onBeforeCompile(shader);
assert.match(shader.vertexShader,/attribute vec2 jcAtlasCell/,'atlas cell is supplied per NPC instance');
assert.match(shader.vertexShader,/vMapUv = \(vMapUv \+ jcAtlasCell\) \/ vec2\(4\.0, 4\.0\)/,'shader selects one identity cell without multiplying draw batches');

const walkMaterial=new THREE.MeshBasicMaterial({map:new THREE.Texture()});
const idle=createNpcAtlasBatch({texture:idleMaterial.map,material:idleMaterial,columns:4,rows:4,capacity:12,name:'idle'});
const walk=createNpcAtlasBatch({texture:walkMaterial.map,material:walkMaterial,columns:4,rows:8,directions:1,gaitFrames:2,capacity:12,name:'walk'});
const sprite=rotation=>({rotation:{y:rotation}});
const npcs=[
  {faction:'civilian',spriteVariant:2,moving:false,gait:0,sprite:sprite(0),position:new THREE.Vector3(0,1.55,0)},
  {faction:'authority',spriteVariant:3,moving:true,gait:1,sprite:sprite(0),position:new THREE.Vector3(2,1.55,0)}
];
const counts=rebuildNpcPhotoBatches({npcs,batches:[idle,walk],cameraPosition:new THREE.Vector3(0,2,10)});
assert.deepEqual([...counts],[1,1],'idle and walking NPCs use exactly two photo draw batches');
assert.deepEqual(Array.from(idle.geometry.getAttribute('jcAtlasCell').array.slice(0,2)),[0,1],'idle civilian selects its stable identity cell');
assert.deepEqual(Array.from(walk.geometry.getAttribute('jcAtlasCell').array.slice(0,2)),[1,4],'walking authority selects its faction, identity and gait cell');
assert.equal(idle.count,1);assert.equal(walk.count,1);

assert.deepEqual(npcSpriteAssets.civilian.length,8);assert.deepEqual(npcSpriteAssets.authority.length,8);
assert.equal(npcSpriteVariant('civilian',avatarFor('civilian','female',0)),0,'dialogue and world crowd share the same selected identity');
assert.equal(npcSpriteVariant('authority',avatarFor('authority','male',0)),0,'responder identity maps to the correct crowd atlas cell');
assert.equal(npcAtlasFrame('civilian',0),0);assert.equal(npcAtlasFrame('civilian',3),12);
assert.equal(npcAtlasFrame('authority',2),9);assert.equal(npcAtlasFrame('angel',3),14);
assert.equal(npcAtlasFrame('demon',1,{moving:true,gaitFrame:1}),39);
const identities=Object.entries(npcSpriteAssets).flatMap(([faction,assets])=>assets.map((_,variant)=>({faction,variant})));
assert.equal(new Set(identities.map(({faction,variant})=>npcAtlasFrame(faction,variant))).size,24,'idle atlas assigns one unique cell to every faction identity');
assert.equal(new Set(identities.flatMap(({faction,variant})=>Array.from({length:4},(_,gaitFrame)=>npcAtlasFrame(faction,variant,{moving:true,gaitFrame})))).size,96,'walk atlas assigns unique faction, identity and stride cells');

idle.geometry.dispose();walk.geometry.dispose();idleMaterial.map.dispose();walkMaterial.map.dispose();idleMaterial.dispose();walkMaterial.dispose();
console.log('PASS: 24 distinct NPC identities and four walk frames collapse into two atlas-instanced photo batches.');
