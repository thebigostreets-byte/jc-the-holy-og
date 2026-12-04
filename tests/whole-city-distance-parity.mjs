import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from '../three.module.js';
import {createMatchedWholeCity} from '../whole-city-matched.js';
import {buildingSurface} from '../physical-building-materials.js';
import {stripCorridorAt} from '../strip-corridor-v290.js';
const photos=Array.from({length:6},()=>new THREE.Texture()),physical=Array.from({length:6},()=>new THREE.Texture());
const generated={homes:Array.from({length:4},()=>new THREE.Texture()),bronze:new THREE.Texture(),roof:new THREE.Texture(),flatRoof:new THREE.Texture(),casino:new THREE.Texture(),cityFacades:Array.from({length:8},()=>new THREE.Texture())};generated.stripFacades=photos;generated.stripPaintedFacades=photos;generated.stripVariantFacades=photos;
const maps=[...generated.cityFacades,...photos,...physical,...generated.homes,generated.bronze,generated.roof,generated.flatRoof,generated.casino];
const atlas={map:new THREE.Texture(),rects:new Map(maps.map((m,i)=>[m,[i/100,0,.01,1]]))};
const identities=JSON.parse(fs.readFileSync('data/building-identities.json')).buildings,skins={photos,physical,generated,atlas,identities};
const meta=JSON.parse(gunzipSync(fs.readFileSync('data/whole-city-identities-v1.json.gz')));
const load=async path=>new Uint8Array(gunzipSync(fs.readFileSync(path)));
for(const lowGpu of [false,true]){
 const game={scene:new THREE.Scene(),loaded:new Map(),edits:new Map(),proxyCoverage:()=>[],loadWholeCitySkins:async()=>skins,lowGpu};
 const layer=await createMatchedWholeCity(game,load),root=game.scene.children[0],walls=root.children[0];assert.equal(root.children.length,2);assert.equal(walls.count,lowGpu?6000:32998);assert.equal(walls.material.map,atlas.map);
 layer.setWholeCityEnabled(false);layer.update(0,true);assert.equal(root.visible,true);assert.equal(layer.wholeCityEnabled,false);layer.update(1,false);assert.equal(root.visible,false,'matched city restores streamed mode on descent before coverage throttle expires');layer.setWholeCityEnabled(true);
 const byId=new Map(meta.nodes.map(n=>[n.extras.buildingId,n]));
 for(let i=0;i<walls.count;i++){
  const n=byId.get(walls.userData.buildingIds[i]),c=n.extras.collider,t=n.translation,strip=stripCorridorAt(meta.origin[0]+t[0]+(c.min[0]+c.max[0])/2,meta.origin[1]-t[2]-(c.min[2]+c.max[2])/2),shape={width:Math.max(.8,c.max[0]-c.min[0]),depth:Math.max(.8,c.max[2]-c.min[2]),height:Math.max(1.4,c.max[1]-c.min[1]),stripTile:!!strip,stripStyle:strip?.style};
  const recipe=buildingSurface(n.extras.buildingId,n.extras.heightMetres||c.max[1]-c.min[1],photos,physical,identities[n.extras.buildingId],generated,n.extras.neighborhood,shape);
  assert.equal(walls.userData.skinKeys[i],recipe.skinKey);
  const rect=atlas.rects.get(recipe.map)||[0,0,0,0],a=walls.geometry.getAttribute('jcSkinRect');for(let j=0;j<4;j++)assert(Math.abs(a.array[i*4+j]-rect[j])<1e-6);
 }
 game.loaded.set('C15_R14',{});layer.setWholeCityEnabled(true);game.skyViewActive=true;layer.update(1);const coverage=walls.geometry.getAttribute('jcCityCoverage').array;assert(lowGpu?coverage.every(v=>v===1):coverage.some(v=>v===0),'low-GPU retains missing detail; full-detail hides overview overlaps');
 if(lowGpu){game.visibleDetailIds=new Set([walls.userData.buildingIds[0]]);layer.update(300);assert.equal(coverage[0],0);assert.equal(coverage[1],1);game.visibleDetailIds.clear();}game.loaded.clear();layer.update(800);assert(coverage.every(v=>v===1),'unloaded tiles restore distant coverage');
 const shader={vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};walls.material.onBeforeCompile(shader);assert(shader.vertexShader.includes('transformed *= jcCityCoverage'));assert(shader.fragmentShader.includes('jcSkinUv'));
 layer.dispose();assert.equal(game.scene.children.length,0);assert.equal(layer.stats().drawBatches,2);
}
console.log('PASS: all 32,998 distant identities and 6,000 low-GPU representatives use near-building textures in two draws; coverage transitions preserve sky/whole modes');
