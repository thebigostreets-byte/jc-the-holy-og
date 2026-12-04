import assert from 'node:assert/strict';
import fs from 'node:fs';
import {brotliDecompressSync} from 'node:zlib';
import * as THREE from '../three.module.js';
import {buildFullWorldTile} from '../full-world-tile.js';
import {createFullWorldGeometry} from '../full-world-geometry.js';
import {createWorkBudget} from '../frame-work.js';

const manifest=JSON.parse(fs.readFileSync(new URL('../city-manifest.json',import.meta.url))).manifest;
const section=manifest.sections.find(section=>section.id==='C15_R14');
const raw=brotliDecompressSync(fs.readFileSync(new URL('../'+section.uri+'.br',import.meta.url)));
async function decodeWithItems(items){
 let yields=0;
 const packed=await buildFullWorldTile(raw,{yieldWork:createWorkBudget({items,milliseconds:4,now:()=>0,yieldTask:async()=>{yields++;}})});
 return {packed,yields};
}
const old=await decodeWithItems(4),current=await decodeWithItems(256);
assert.ok(current.yields<old.yields/30,'small primitives share work turns instead of scheduling a timer for every four primitives');
assert.equal(current.packed.sourceBuildings,616);assert.equal(current.packed.triangles,old.packed.triangles);
for(let i=0;i<old.packed.batches.length;i++)for(const key of ['positions','normals','uvs','colors','indices'])assert.deepEqual(current.packed.batches[i][key],old.packed.batches[i][key],'scheduling preserves every decoded source buffer');

const events=[],geometryRequests=[],imageRequests=[];
let taskYields=0;
const game={scene:new THREE.Scene(),origin:[manifest.boundsEPSG32611[0],manifest.boundsEPSG32611[1]],loaded:new Map(),mobileMap:false};
const layer=createFullWorldGeometry(game,{WorkerClass:null,loadGeometryBytes:async uri=>{geometryRequests.push(uri);return raw;},loadBytes:async uri=>{imageRequests.push(uri);throw Error('Unexpected default transport');},loadTexture:async()=>new THREE.Texture(),yieldTask:async()=>{taskYields++;},onProgress:event=>events.push(event)});
const result=await layer.load([section]);
assert.deepEqual(geometryRequests,[section.uri]);assert.deepEqual(imageRequests,[],'geometry has its own transport and injected texture loader remains separate');
assert.equal(result.decoderMode,'cooperative');assert.equal(result.completed,1);assert.equal(result.sourceBuildings,616);assert.equal(result.triangles,current.packed.triangles);
assert.ok(taskYields<old.yields/4,'actual no-worker loader uses the larger bounded primitive batches');
assert.ok(events.some(event=>event.phase==='download'&&event.completed===0));
assert.ok(events.some(event=>event.phase==='decode'&&event.completed===0));
assert.ok(events.some(event=>event.phase==='attach'&&event.completed===0));
assert.equal(events.at(-1).phase,'ready');assert.equal(events.at(-1).completed,1);
assert.ok(events.filter(event=>event.workCompleted!==undefined).every(event=>event.completed===0&&event.workCompleted<=event.workTotal),'worker or cooperative work cannot claim a tile is attached');
for(const name of ['downloadMs','decodeMs','attachMs','elapsedMs'])assert.ok(Number.isFinite(result.timings[name])&&result.timings[name]>=0);
layer.dispose();
const workerFallback=createFullWorldGeometry(game,{WorkerClass:class{postMessage(){queueMicrotask(()=>this.onerror?.());}terminate(){}},loadGeometryBytes:async()=>raw,loadBytes:async()=>{throw Error('Unexpected texture load');},loadTexture:async()=>new THREE.Texture(),yieldTask:async()=>{},onProgress:event=>events.push(event)});
const retried=await workerFallback.load([section]);
assert.equal(retried.completed,1);assert.equal(retried.decoderFallbacks,1);assert.match(retried.lastDecoderFailure,/worker unavailable/i);assert.equal(retried.triangles,current.packed.triangles,'a real worker startup error falls back without losing source geometry');
assert.equal(retried.decoderMode,'mixed');workerFallback.dispose();
console.log(JSON.stringify({result:'PASS',oldScheduledYields:old.yields,newScheduledYields:current.yields,actualFallbackYields:taskYields,sourceBuildings:result.sourceBuildings,triangles:result.triangles,decoderMode:result.decoderMode,timings:result.timings}));
