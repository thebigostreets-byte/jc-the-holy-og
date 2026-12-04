import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {performance} from 'node:perf_hooks';
import * as THREE from '../three.module.js';
import {createTileProxy,createTileProxyAsync} from '../city-proxy-tiles.js';
const metadata=JSON.parse(gunzipSync(fs.readFileSync('data/whole-city-identities-v1.json.gz'))),section={id:'whole-city',bounds:metadata.origin,column:0,row:0};
const photos=Array.from({length:8},()=>new THREE.Texture()),physical=Array.from({length:6},()=>new THREE.Texture());
const skins={photos,physical,generated:{},atlas:null,identities:JSON.parse(fs.readFileSync('data/building-identities.json')).buildings};
const args=[THREE,section,metadata.origin,{nodes:metadata.nodes},skins],start=performance.now(),sync=createTileProxy(...args),syncMs=performance.now()-start;
let slices=0,maxSliceMs=0,last=performance.now();globalThis.scheduler={yield:async()=>{slices++;maxSliceMs=Math.max(maxSliceMs,performance.now()-last);await new Promise(resolve=>setImmediate(resolve));last=performance.now();}};
const asyncStart=performance.now(),asyncRoot=await createTileProxyAsync(...args);maxSliceMs=Math.max(maxSliceMs,performance.now()-last);const asyncMs=performance.now()-asyncStart;delete globalThis.scheduler;
assert(slices>50,'actual full-map construction yields many separate tasks');assert.equal(asyncRoot.children.length,sync.children.length);for(let i=0;i<2;i++){assert.deepEqual(asyncRoot.children[i].instanceMatrix.array,sync.children[i].instanceMatrix.array);assert.deepEqual(asyncRoot.children[i].geometry.getAttribute('jcSkinRect').array,sync.children[i].geometry.getAttribute('jcSkinRect').array);}
for(const root of [sync,asyncRoot])for(const mesh of root.children){mesh.geometry.dispose();mesh.material.dispose();}
console.log(JSON.stringify({workload:'32,998 actual city representatives; Node CPU, no GPU or browser',monolithicMs:+syncMs.toFixed(2),cooperativeTotalMs:+asyncMs.toFixed(2),largestCooperativeSliceMs:+maxSliceMs.toFixed(2),yieldedTasks:slices,matchingGeometry:true}));
