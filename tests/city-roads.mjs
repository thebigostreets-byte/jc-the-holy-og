import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from '../three.module.js';
import {terrainSampler,buildRoadGeometry,roadWidth,createRoadNetwork,isPointWithinRoadway} from '../city-roads.js';
const mainStreet={x1:0,z1:0,x2:100,z2:0,width:18};assert.equal(isPointWithinRoadway(mainStreet,50,0),true,'road centre is excluded from pedestrian space');assert.equal(isPointWithinRoadway(mainStreet,50,11),false,'pedestrian sidewalk beyond the carriageway remains walkable');assert.equal(isPointWithinRoadway(mainStreet,50,30),false,'distant parcels are not mistaken for street');
const group=new THREE.Group();group.position.set(100,0,100);
const ground=new THREE.Group();ground.name='ground_inferred';group.add(ground);
const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,50,10,0,0,20,-50,50,60,-50],3));
ground.add(new THREE.Mesh(geometry,new THREE.MeshBasicMaterial()));
const sample=terrainSampler(group);
assert.equal(sample(100,100),0);assert.equal(sample(125,100),5);assert.equal(sample(100,75),10);
assert.equal(sample(125,75),15,'samples the actual diagonal, not a bilinear replacement');
assert.equal(sample(137.5,62.5),37.5);assert.ok(Number.isNaN(sample(151,100)));
const rows=[{id:1,name:'Test',kind:'COLLECTOR',points:[[105,-90],[145,-90]]}];
const result=await buildRoadGeometry(rows,sample,{origin:[0,0],yieldEvery:0});
assert.ok(result.layers[0].positions.length>0);
for(const layer of result.layers)for(const value of layer.positions)assert.ok(Number.isFinite(value));
assert.equal(result.layers[0].positions.length/3,result.layers[0].uv.length/2);
assert.equal(roadWidth('INTERSTATE'),13);assert.equal(roadWidth('LOCAL'),8);
const normal=new THREE.Vector3().crossVectors(new THREE.Vector3().fromArray(result.layers[0].positions,3).sub(new THREE.Vector3().fromArray(result.layers[0].positions)),new THREE.Vector3().fromArray(result.layers[0].positions,6).sub(new THREE.Vector3().fromArray(result.layers[0].positions)));
assert.ok(normal.y>0,'road triangles face upward');
const dir=new URL('../data/roads/',import.meta.url);let records=0;
for(const file of readdirSync(dir).filter(x=>x.endsWith('.json.gz'))){
 const [c,r]=file.match(/\d+/g).map(Number),data=JSON.parse(gunzipSync(readFileSync(new URL(file,dir))).toString());
 for(const road of data){records++;assert.notEqual(road.kind,'RAILROAD');assert.ok(road.points.length>=2);for(const [x,y]of road.points){assert.ok(x>=648949.782+c*1000-.02&&x<=648949.782+(c+1)*1000+.02);assert.ok(y>=3983561.814+r*1000-.02&&y<=3983561.814+(r+1)*1000+.02);}}
}
assert.ok(records>90000);
const ids=JSON.parse(readFileSync(new URL('../data/building-identities.json',import.meta.url),'utf8'));
assert.equal(Object.keys(ids.buildings).length,131);assert.ok(Object.values(ids.buildings).every(x=>x.name&&x.match==='point inside source roof footprint'));
// Streaming keeps only current terrain sections and disposes their buffers.
const original={fetch:globalThis.fetch,setInterval:globalThis.setInterval,clearInterval:globalThis.clearInterval,window:globalThis.window};
let finish;globalThis.fetch=()=>new Promise(resolve=>{finish=()=>resolve({ok:true,arrayBuffer:async()=>new TextEncoder().encode(JSON.stringify(rows)).buffer});});globalThis.setInterval=()=>1;globalThis.clearInterval=()=>{};globalThis.window={addEventListener(){},removeEventListener(){}};
const game={scene:new THREE.Scene(),loaded:new Map([['C00_R00',group]]),origin:[0,0]};
const network=createRoadNetwork(game);network.dispose();finish();await new Promise(resolve=>setTimeout(resolve,10));assert.equal(game.scene.children.length,0,'late road downloads cannot restore disposed scene meshes');
Object.assign(globalThis,original);
console.log(`Road checks passed: ${records} clipped paths, triangle elevations, upward faces, finite geometry, source identities, and late-load cleanup.`);
