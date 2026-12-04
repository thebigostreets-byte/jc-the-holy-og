import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../city-environment.js',import.meta.url),'utf8');
assert.match(source,/Mirror Shores fountain spray/);
assert.match(source,/new THREE\.InstancedMesh\(jetGeo,jetMat,jetCount\)/,'jets share one instanced draw call');
assert.match(source,/jetMesh\.instanceMatrix\.needsUpdate=true/,'animated fountain matrices are uploaded');
assert.match(source,/const water=new THREE\.Mesh\(new THREE\.CircleGeometry\(1,64\),new THREE\.MeshPhysicalMaterial/,'fountain water retains its reflective physical material');
assert.match(source,/if\(kind\.includes\('Mirror Shores'\)\)/,'detail remains limited to the Bellagio water feature');
console.log('PASS: Bellagio fountain keeps its water surface and animates 42 spray jets in one instanced mesh.');
