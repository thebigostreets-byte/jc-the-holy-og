import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from '../three.module.js';
import {decodeCityRoadCoverage,createCityRoadCoverage} from '../city-road-coverage.js';
const raw=gunzipSync(fs.readFileSync(new URL('../data/city-road-coverage-v1.bin.gz',import.meta.url)));
const {metadata,cells}=decodeCityRoadCoverage(raw);
assert.equal(metadata.tiles,1095);assert.equal(metadata.quads,490896);assert.equal(cells.reduce((n,c)=>n+c.positions.length/12,0),metadata.quads);
for(const cell of cells){assert(cell.positions.every(Number.isFinite));for(let i=0;i<cell.positions.length;i+=3)assert(cell.positions[i]>=-17500&&cell.positions[i]<=17500&&cell.positions[i+2]>=-17500&&cell.positions[i+2]<=17500);}
assert.throws(()=>decodeCityRoadCoverage(raw.subarray(0,raw.length-1)),/Incomplete|count mismatch/);
const game={scene:new THREE.Scene(),origin:metadata.origin,renderer:{isCPURenderer:true}};let yields=0;
const layer=await createCityRoadCoverage(game,{loadBytes:async()=>raw,yieldWork:async()=>{yields++;}});
assert.equal(layer.stats().triangles,metadata.quads*2);assert.equal(game.scene.children[0],layer.root);assert(layer.root.children.every(group=>group.userData.cpuRoadBounds&&group.children.every(mesh=>mesh.geometry.index.count/3<=128&&mesh.userData.persistentRoadSurface&&Number.isFinite(mesh.geometry.boundingSphere.radius))));
const count=layer.stats().meshes;layer.dispose();assert.equal(game.scene.children.length,0);
console.log(JSON.stringify({passed:true,sourceTiles:metadata.tiles,sourceRecords:metadata.sourceRecords,segments:metadata.sourceSegments,triangles:metadata.quads*2,meshes:count,yields,rawBytes:raw.length}));

const gpuGame={scene:new THREE.Scene(),origin:metadata.origin,renderer:{isCPURenderer:false}};const gpu=await createCityRoadCoverage(gpuGame,{loadBytes:async()=>raw,yieldWork:async()=>{}});assert(gpu.stats().meshes<=1225);assert.equal(gpu.stats().triangles,metadata.quads*2);console.log(JSON.stringify({gpuMeshes:gpu.stats().meshes,triangles:gpu.stats().triangles}));gpu.dispose();
