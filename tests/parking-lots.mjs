import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from '../three.module.js';
import {buildParkingGeometry,buildParkingGarageGeometry} from '../city-roads.js';

const manifest=JSON.parse(readFileSync('data/parking-network.json','utf8'));
assert.equal(manifest.crs,'EPSG:32611');assert.equal(manifest.tilesWithParking,manifest.tiles.length);
assert.match(manifest.openStreetMapAttribution,/OpenStreetMap contributors/);assert.match(manifest.cityLasVegasSource,/City of Las Vegas GIS/);
const files=readdirSync('data/parking-lots').filter(file=>file.endsWith('.json.gz'));
assert.equal(files.length,manifest.tilesWithParking);
let count=0;
for(const file of files){const rows=JSON.parse(gunzipSync(readFileSync(`data/parking-lots/${file}`)).toString());for(const area of rows){count++;assert.ok(area.rings.length);for(const ring of area.rings){assert.deepEqual(ring[0],ring.at(-1));for(const [x,y]of ring)assert.ok(Number.isFinite(x)&&Number.isFinite(y));}}}
assert.equal(count,manifest.areaCount);

const garageFiles=readdirSync('data/parking-garages').filter(file=>file.endsWith('.json.gz'));
assert.equal(garageFiles.length,manifest.garageTiles.length);
let garageCount=0;
for(const file of garageFiles){const rows=JSON.parse(gunzipSync(readFileSync(`data/parking-garages/${file}`)).toString());for(const garage of rows){garageCount++;assert.ok(garage.levels>=2&&garage.levels<=12);assert.ok(garage.rings[0].length>=4);}}
assert.equal(garageCount,manifest.garageCount);

// Parking geometry follows terrain and writes only finite vertices.
const square=[[[-8,-8],[8,-8],[8,8],[-8,8],[-8,-8]],[[-2,-2],[-2,2],[2,2],[2,-2],[-2,-2]]];
const terrain=(x,z)=>.03*x+.02*z,geometry=await buildParkingGeometry([{rings:square}],terrain,{maxEdge:10,yieldEvery:0});
assert.ok(geometry.areas===1&&geometry.positions.length>0);assert.equal(geometry.positions.length%9,0);assert.equal(geometry.positions.length/3,geometry.uv.length/2);
for(let i=0;i<geometry.positions.length;i+=3){const x=geometry.positions[i],y=geometry.positions[i+1],z=geometry.positions[i+2];assert.ok(Number.isFinite(x+y+z));assert.ok(Math.abs(y-(terrain(x,z)+.12))<1e-4);}
const a=new THREE.Vector3().fromArray(geometry.positions,0),b=new THREE.Vector3().fromArray(geometry.positions,3),c=new THREE.Vector3().fromArray(geometry.positions,6);
assert.ok(new THREE.Vector3().crossVectors(b.sub(a),c.sub(a)).y>0,'parking pavement faces upward');
for(let i=0;i<geometry.positions.length;i+=9){const x=(geometry.positions[i]+geometry.positions[i+3]+geometry.positions[i+6])/3,z=(geometry.positions[i+2]+geometry.positions[i+5]+geometry.positions[i+8])/3;assert.ok(!(Math.abs(x)<2&&Math.abs(z)<2),'parking polygon hole remains cut out');}
const lot=[{rings:[[[-70,-38],[70,-38],[70,38],[-70,38],[-70,-38]]]}],marked=await buildParkingGeometry(lot,terrain,{yieldEvery:0});
assert.ok(marked.markPositions.length>0,'large surface parking gets visible painted stall dividers');
assert.equal(marked.markPositions.length%9,0);assert.ok([...marked.markPositions].every(Number.isFinite));
const garage=await buildParkingGarageGeometry([{levels:3,rings:square}],terrain,{yieldEvery:0});
assert.equal(garage.garages,1);assert.ok(garage.deckPositions.length>0&&garage.columnPositions.length>0&&garage.trimPositions.length>0);
assert.equal(garage.deckPositions.length%9,0);assert.equal(garage.columnPositions.length%9,0);assert.equal(garage.trimPositions.length%9,0);
assert.ok([...garage.deckPositions,...garage.columnPositions,...garage.trimPositions].every(Number.isFinite));
assert.ok(Math.max(...garage.deckPositions.filter((_,i)=>i%3===1))>9,'garage decks rise for multiple floors');
console.log(`Parking checks passed: ${count} lots and ${garageCount} garages stream by map tile, with terrain-draped pavement, stall paint, and multilevel garage geometry.`);
