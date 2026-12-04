import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {AIRPORT_MOVEMENT_AREA} from '../data/airport-movement-area-v1.js';
import {createAirportWorld} from '../airport-world.js';

const area=AIRPORT_MOVEMENT_AREA,[west,south,east,north]=area.tile.bounds;
assert.equal(area.tile.id,'C17_R11');
assert.equal(area.source.provider,'OpenStreetMap');
assert.equal(area.source.license,'ODbL 1.0');
assert.ok(area.taxiways.length>=10,'airport tile has mapped taxiway centerlines');
assert.ok(area.aprons.length>0,'airport tile includes mapped apron polygons');
for(const apron of area.aprons)assert.ok(apron.id,'each mapped apron retains its OSM way or relation ID');
for(const path of area.taxiways){
  assert.ok(path.id,'each taxiway retains its OSM way ID');
  assert.ok(path.width>=12&&path.width<=45,'taxiway widths stay within the authored safety range');
  for(const [x,y] of path.points)assert.ok(x>=west&&x<=east&&y>=south&&y<=north,'taxiway data stays inside the existing airport tile');
}
const anchor=[(west+east)/2,(south+north)/2],scene=new THREE.Scene();
const airport=createAirportWorld({scene,x:0,z:0,y:0,origin:anchor,worldBounds:[-500,-500,500,500]});
const movementMeshes=airport.root.children.filter(mesh=>mesh.userData?.surface==='mapped-airport-movement-area');
assert.ok(movementMeshes.some(mesh=>mesh.name.includes('taxiways')),'taxiway pavement is rendered');
assert.ok(movementMeshes.some(mesh=>mesh.name.includes('aprons')),'apron pavement is rendered');
assert.ok(movementMeshes.some(mesh=>mesh.name.includes('centerlines')),'taxiway centerlines are rendered');
for(const mesh of airport.root.children){
  const attribute=mesh.geometry?.getAttribute('position');if(!attribute)continue;
  for(let i=0;i<attribute.count;i++){
    assert.ok(attribute.getX(i)>=-500.02&&attribute.getX(i)<=500.02,'airport surfaces respect the current playable west/east tile bounds');
    assert.ok(attribute.getZ(i)>=-500.02&&attribute.getZ(i)<=500.02,'airport surfaces respect the current playable north/south tile bounds');
  }
}
const path=area.taxiways[0].points[Math.floor(area.taxiways[0].points.length/2)];
const localX=path[0]-anchor[0],localZ=anchor[1]-path[1];
assert.ok(Number.isFinite(airport.sample(localX,localZ)),'mapped taxiway terrain remains grounded against the shipped airport terrain');
airport.dispose();
console.log(`PASS: ${area.taxiways.length} mapped taxiway paths and ${area.aprons.length} apron polygons render and clip to the unchanged C17_R11 bounds.`);
