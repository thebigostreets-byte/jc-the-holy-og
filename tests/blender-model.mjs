import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {brotliDecompressSync} from 'node:zlib';
import {buildFullWorldTile} from '../full-world-tile.js';
const source=brotliDecompressSync(readFileSync(new URL('../tiles/C15_R14.glb.br',import.meta.url)));
const model=brotliDecompressSync(readFileSync(new URL('../tiles/C15_R14-blender.glb.br',import.meta.url)));
const json=b=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
const a=json(source),b=json(model);
assert.deepEqual(b.nodes,a.nodes,'building IDs, collision bounds and transforms must survive Blender export');
assert.equal(b.asset.extras.blenderScene,'JC_Strip_Generated_Skin.blend');
assert.ok(b.images.some(i=>i.uri==='../assets/blender/resort-facade-v2.webp'));
const original=await buildFullWorldTile(source),exported=await buildFullWorldTile(model);
assert.equal(exported.sourceBuildings,616);assert.equal(exported.sourceBuildings,original.sourceBuildings);
assert.equal(exported.triangles,original.triangles);
let maxError=0;
for(const batch of original.batches){
 const result=exported.batches.find(x=>x.kind===batch.kind);assert.ok(result);
 assert.equal(result.indices.length,batch.indices.length);
 for(let i=0;i<batch.indices.length;i++)for(let k=0;k<3;k++){
  const error=Math.abs(batch.positions[batch.indices[i]*3+k]-result.positions[result.indices[i]*3+k]);
  maxError=Math.max(maxError,error);assert.ok(error<.001,'export must preserve coordinates within 1 mm');
 }
 assert.ok([...result.uvs].every(Number.isFinite));
}
assert.equal(exported.batches.find(x=>x.kind==='walls').roughness,.72);
console.log(`PASS: Blender tile retains ${exported.sourceBuildings} building identities/colliders, ${exported.triangles} total triangles, facade texture and finite UVs; max coordinate error ${maxError} m`);
