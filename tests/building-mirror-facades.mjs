import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {installBuildingMirrorFacades} from '../building-mirror-facades.js';
const dimensions=[];
globalThis.document={createElement(){const canvas={getContext(){return {createLinearGradient(){return {addColorStop(){}}},fillRect(){},save(){},restore(){},drawImage(){}}}};dimensions.push(canvas);return canvas;}};
globalThis.Image=class {set src(value){this.url=value;this.onload();}};
const material=new THREE.MeshStandardMaterial({roughness:.8,metalness:0,map:new THREE.Texture()});
material.name='tower_walls';
const roof=new THREE.MeshStandardMaterial({roughness:.9});roof.name='tower_roof';
function building(type,height){const b=new THREE.Group();b.userData={identity:{type},heightMetres:height};b.add(new THREE.Mesh(new THREE.BoxGeometry(),material),new THREE.Mesh(new THREE.BoxGeometry(),roof));return b;}
const tower=building('casino',65),ordinary=building('commercial',70),short=building('casino',12);
const studio={renderer:{capabilities:{isWebGL2:true}},mobileMap:true,buildings:new Map([['tower',tower],['ordinary',ordinary],['short',short]])};
const state=installBuildingMirrorFacades(studio),wall=tower.children[0];
assert(state.enabled);assert.equal(state.facades(),1);assert.equal(dimensions[0].width,256);
assert.notEqual(wall.material,material);assert.equal(wall.material.map,material.map);assert.equal(tower.children[1].material,roof);assert.equal(ordinary.children[0].material,material);assert.equal(short.children[0].material,material);
const streamed=building('casino',90);assert.equal(studio.buildings.set('streamed',streamed),studio.buildings);assert.equal(streamed.children[0].material.envMap,wall.material.envMap);assert.equal(state.facades(),2);
wall.material.metalness=0;wall.onBeforeRender();assert.equal(wall.material.metalness,.25);
assert.equal(installBuildingMirrorFacades(studio),state);assert.equal(dimensions.length,1);
const legacy=building('casino',90);const fallback=installBuildingMirrorFacades({renderer:{capabilities:{isWebGL2:false}},buildings:new Map([['legacy',legacy]])});assert.equal(fallback.enabled,false);assert.equal(legacy.children[0].material,material);
for(const key of ['vegasArchitecture','authoredLandmark','architecturalGlass']){const authored=building('casino',90),skin=material.clone();skin.userData[key]=true;authored.children[0].material=skin;studio.buildings.set(key,authored);assert.equal(authored.children[0].material,skin);assert.equal(skin.metalness,0,'authored stone/neon/glass material recipes stay intact');assert.equal(skin.roughness,.8);}
console.log('PASS: initial and streamed casino facades, shared reflection, photo/roof preservation, mobile budget and WebGL1 fallback');
