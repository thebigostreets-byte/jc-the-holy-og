import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createCityProxyLayer} from '../city-proxy-tiles.js';
import * as THREE from '../three.module.js';
const index=JSON.parse(readFileSync(new URL('../data/city-masks/index.json',import.meta.url)));
const manifest=JSON.parse(readFileSync(new URL('../city-manifest.json',import.meta.url))).manifest;
const {CITY_PLAY_ZONES,cityPlayZoneTiles}=await import('../city-play-zones.js');
for(const section of cityPlayZoneTiles(CITY_PLAY_ZONES.releaseCorridor,manifest.sections))assert(index.tiles.includes(section.id),section.id);
assert.equal(new Set(index.tiles).size,index.tiles.length);
let buildings=0,bytes=0;
for(const id of index.tiles){
 const compressed=readFileSync(new URL(`../data/city-masks/${id}.json.gz`,import.meta.url));
 const tile=JSON.parse(gunzipSync(compressed));
 assert.equal(tile.id,id);assert.equal(tile.v,1);
 buildings+=tile.m.length;bytes+=compressed.length;
 for(const record of tile.m)assert.ok(record.slice(1).every(Number.isFinite));
}
assert.equal(buildings,index.buildings);
const scene=new THREE.Scene();let glbCalls=0;
const layer=createCityProxyLayer({scene,sections:[{id:'test',bounds:[0,0,1000,1000],column:0,row:0}],origin:[0,0],loadTile:()=>{glbCalls++;throw Error('GLB should not load');},loadMask:async()=>({v:1,m:[['building',0,0,0,0,0,0,10,10,10,10]]})});
await layer.sync(['test']);assert.equal(glbCalls,0);assert.equal(layer.stats().tiles,1);
layer.setDetailed(['test']);assert.equal(scene.children[0].visible,false);
layer.setDetailed([]);assert.equal(scene.children[0].visible,true);layer.dispose();
console.log(JSON.stringify({tiles:index.tiles.length,buildings,compressedBytes:bytes,glbCalls,hideRestore:'passed'}));
