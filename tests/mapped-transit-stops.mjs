import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from '../three.module.js';
import {addStreetDetail,loadStreetDetail} from '../mapped-street-detail.js';

const loadJSON=async name=>JSON.parse(await readFile(new URL('../'+name,import.meta.url),'utf8'));
const dataset=await loadJSON('data/transit-stops-v1.json');
const {manifest}=await loadJSON('city-manifest.json');
assert.equal(dataset.license,'ODbL-1.0');
assert.match(dataset.attribution,/OpenStreetMap contributors/);
assert.equal(dataset.snapshot,'2026-12-01T20:58:13+00:00');
const [minE,minN,maxE,maxN]=manifest.boundsEPSG32611;
const originE=(minE+maxE)/2,originN=(minN+maxN)/2;
const tiles=new Map(manifest.sections.map(section=>[section.id,section.bounds]));
const ids=new Set();
for(const [tile,stops] of Object.entries(dataset.tiles)){
 const [west,south,east,north]=tiles.get(tile);
 const column=Number(tile.slice(1,3)),row=Number(tile.slice(5,7));
 assert(column>=12&&column<=19&&row>=9&&row<=20);
 for(const [x,z,id,shelter,bench] of stops){
  assert(west<=originE+x&&originE+x<east&&south<=originN-z&&originN-z<north);
  assert.match(id,/^\d+$/);
  assert(!ids.has(id),'do not render the same source node twice');
  assert.equal(typeof shelter,'boolean');assert.equal(typeof bench,'boolean');
  ids.add(id);
 }
}
assert.equal(ids.size,654);

let transitFetches=0;
globalThis.fetch=async url=>{
 if(url==='./data/transit-stops-v1.json'){
  transitFetches+=1;
  return {ok:true,json:async()=>dataset};
 }
 return {ok:true,json:async()=>({lights:[[1,2]]})};
};
const [first,second]=await Promise.all([loadStreetDetail('C15_R14'),loadStreetDetail('C16_R15')]);
assert(transitFetches===1,'loading multiple streamed tiles shares a single dataset fetch');
assert.deepEqual(first.transitStops,dataset.tiles.C15_R14);
assert.deepEqual(second.transitStops,dataset.tiles.C16_R15);
assert.deepEqual(first.lights,[[1,2]],'existing fixture payload is preserved');
const transitOnly=await loadStreetDetail('C12_R10');
assert.deepEqual(transitOnly.transitStops,dataset.tiles.C12_R10,'boarding points load in tiles without other fixture data');

const root=new THREE.Group();
addStreetDetail(root,new THREE.Group(),{transitStops:[
 [40,70,'10',true,true],[48,80,'11',false,false],[50,85,'12',true,true],
]},(x,z)=>x===50?NaN:28+x/4,{nearestRoad:(x,z)=>({point:{x:x+8,z}})});
const get=kind=>root.getObjectByName('Mapped street fixtures · '+kind);
assert.equal(get('transit-sign').count,2,'one sign per stop with available terrain');
assert.equal(get('transit-shelter').count,1,'shelters require the source tag');
assert.equal(get('transit-bench').count,1,'benches require the source tag');
const matrix=new THREE.Matrix4(),position=new THREE.Vector3();
get('transit-sign').getMatrixAt(0,matrix);
position.setFromMatrixPosition(matrix);
assert(Math.abs(position.x-40)<1e-5&&Math.abs(position.y-40.42)<1e-5&&Math.abs(position.z-70)<1e-5);
assert(root.children.length<=6,'fixtures are batched by material rather than stop');
console.log('PASS: 654 unique mapped transit stops preserve section boundaries, source amenities and batched geometry.');
