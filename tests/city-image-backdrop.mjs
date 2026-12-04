import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../three.module.js';
import {createCityImageBackdrop} from '../city-image-backdrop.js';
const loaded=new Map(),scene=new THREE.Scene();
const api=createCityImageBackdrop({scene,origin:[666449.782,4001061.814],bounds:[648949.782,3983561.814,683949.782,4018561.814],terrain:new Uint8Array(fs.readFileSync('data/city-terrain-v344.bin')),aerial:{tiles:[]},renderer:{},loaded,loadTexture:async()=>new THREE.Texture()});
await api.ready;assert(api.mesh.visible);assert.equal(scene.children.length,1);assert(api.mesh.geometry.attributes.position.array.every(Number.isFinite));
const shader={uniforms:{},vertexShader:THREE.ShaderLib.basic.vertexShader,fragmentShader:THREE.ShaderLib.basic.fragmentShader};api.mesh.material.onBeforeCompile(shader);
const coverage=shader.uniforms.jcCoverage.value.image.data;
loaded.set('C15_R14',{visible:true});api.update(200);assert(coverage[(14*35+15)*4]>0&&coverage[(14*35+15)*4]<255);
api.update(700);assert.equal(coverage[(14*35+15)*4],255);
loaded.get('C15_R14').visible=false;api.update(710);assert.equal(coverage[(14*35+15)*4],0,'hidden detail immediately restores its image');
loaded.get('C15_R14').visible=true;api.update(1200);assert.equal(coverage[(14*35+15)*4],255);
loaded.clear();api.update(1210);assert.equal(coverage[(14*35+15)*4],0);
api.dispose();assert.equal(scene.children.length,0);
console.log('PASS whole-map image terrain, progressive handoff and immediate restoration after tile eviction');

const manifest=JSON.parse(fs.readFileSync('city-manifest.json','utf8')).manifest;
const bounds=manifest.boundsEPSG32611;
const origin=[(bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2];
const terrain=new Uint8Array(fs.readFileSync('data/city-terrain-v344.bin'));
const aerial=JSON.parse(fs.readFileSync('data/aerial-terrain-v343.json','utf8'));
const sections=manifest.sections.filter(tile=>tile.column>=12&&tile.column<=19&&tile.row>=9&&tile.row<=20);
const route=['C15_R14','C17_R20','C17_R11','C14_R14','C13_R14'];
for(const isCPURenderer of [false,true]){
 const scene=new THREE.Scene(),loaded=new Map();
 let resolvePhoto;
 const photo=new Promise(resolve=>{resolvePhoto=resolve;});
 const corridor=createCityImageBackdrop({scene,origin,bounds,terrain,aerial,sections,renderer:{isCPURenderer},loaded,loadTexture:()=>photo});
 assert(corridor.mesh.visible,'solid ground is visible while aerial imagery is still downloading');
 for(const id of route){
  const tile=sections.find(section=>section.id===id);
  assert(Number.isFinite(corridor.sample((tile.bounds[0]+tile.bounds[2])/2-origin[0],origin[1]-(tile.bounds[1]+tile.bounds[3])/2)));
 }
 const westTile=sections.findIndex(section=>section.id==='C14_R14');
 const eastTile=sections.findIndex(section=>section.id==='C15_R14');
 const positions=(index)=>isCPURenderer
  ?corridor.mesh.children[index].geometry.attributes.position.array
  :corridor.mesh.geometry.attributes.position.array.subarray(index*75,(index+1)*75);
 const west=positions(westTile),east=positions(eastTile);
 for(let row=0;row<5;row++)assert.deepEqual(west.slice(row*15+12,row*15+15),east.slice(row*15,row*15+3),'neighboring meshes share the exact same seam heights');
 assert.equal((isCPURenderer?corridor.mesh.children.length:corridor.mesh.geometry.attributes.position.count/25),96);
 if(isCPURenderer){
  const tile=corridor.mesh.children[eastTile];
  loaded.set('C15_R14',{visible:false});corridor.update(20);assert(tile.visible,'CPU ground stays in place while detail prepares');
  loaded.get('C15_R14').visible=true;corridor.update(40);assert(!tile.visible);
  loaded.clear();corridor.update(60);assert(tile.visible,'CPU ground returns immediately after detail eviction');
 }
 const texture=new THREE.Texture();
 resolvePhoto(texture);
 await corridor.ready;
 assert.equal((isCPURenderer?corridor.mesh.children[westTile]:corridor.mesh).material.map,texture);
 corridor.dispose();
 assert.equal(scene.children.length,0);
}
console.log('PASS continuous release corridor ground on GPU and CPU, shared seam positions and solid fallback before imagery');
