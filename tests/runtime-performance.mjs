import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createRuntimePerformance,setMaterialMap} from '../runtime-performance.js';
const metrics=createRuntimePerformance(4);metrics.markFlight(10);for(let i=0;i<20;i++)metrics.record(16*i,i);const snapshot=metrics.snapshot();assert.equal(snapshot.samples,4);assert.equal(snapshot.cpuMaxMs,19);assert.equal(snapshot.flightWorstCpuMs,19);assert.equal(snapshot.browserGpuMeasured,false);
const material=new THREE.SpriteMaterial({map:new THREE.Texture()}),next=new THREE.Texture();const version=material.version;assert(setMaterialMap(material,next));assert.equal(material.version,version,'same map shader layout does not recompile for every pose');assert.equal(setMaterialMap(material,next),false);setMaterialMap(material,null);assert.equal(material.version,version+1,'removing a map invalidates shader defines');
console.log('PASS bounded CPU/flight timing and map swaps without redundant material invalidation');
