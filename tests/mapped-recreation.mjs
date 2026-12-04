import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../three.module.js';
import { addMappedRecreation } from '../mapped-recreation.js';

const source = JSON.parse(await readFile(new URL('../data/mapped-recreation-v1.json', import.meta.url), 'utf8'));
assert.equal(source.crs, 'EPSG:32611');
assert.equal(source.license, 'ODbL-1.0');
assert.match(source.courtSource, /nevada-261201\.osm\.pbf$/);

const corridor = { park: new Set(), basketball: new Set() };
const corridorTiles = new Set();
let sharedPark;
for (const [tile, features] of Object.entries(source.tiles)) {
  const [col, row] = tile.match(/\d+/g).map(Number);
  const west = -17500 + col * 1000;
  const east = west + 1000;
  const south = 17500 - row * 1000;
  const north = south - 1000;
  const inCorridor = col >= 12 && col <= 19 && row >= 9 && row <= 20;
  if (inCorridor) {
    corridorTiles.add(tile);
  }
  for (const feature of features) {
    if (inCorridor) {
      corridor[feature.kind].add(feature.sourceId);
    }
    if (feature.name === 'Charlie Frias Park' && tile === 'C12_R13') {
      sharedPark = feature.sourceId;
    }
    for (const polygon of feature.polygons) {
      for (const ring of polygon) {
        assert.deepEqual(ring[0], ring.at(-1));
        for (const [x, z] of ring) {
          assert(x >= west && x <= east && z >= north && z <= south, `Footprint escaped ${tile}`);
        }
      }
    }
  }
}
assert.equal(corridorTiles.size, 32);
assert.equal(corridor.park.size, 35);
assert.equal(corridor.basketball.size, 31);
assert(sharedPark, 'the in-boundary portion of Charlie Frias Park remains present');
assert(source.tiles.C11_R13.some((feature) => feature.sourceId === sharedPark));

const near = new THREE.Group();
const sample = (x, z) => 60 + (x + z) * 0.01;
const rectangle = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d], [a, b]];
addMappedRecreation(near, [
  { kind: 'park', polygons: [[rectangle(0, 0, 60, 50), rectangle(10, 10, 20, 20)]] },
  { kind: 'basketball', polygons: [[rectangle(80, 0, 108, 16)]] },
], sample);
near.updateMatrixWorld(true);
const hit = (x, z) => new THREE.Raycaster(
  new THREE.Vector3(x, 120, z),
  new THREE.Vector3(0, -1, 0),
).intersectObject(near, true)[0];
assert(Math.abs(hit(5, 5).point.y - (sample(5, 5) + 0.045)) < 0.001);
assert.equal(hit(15, 15), undefined, 'a mapped footprint hole remains visible');
assert(Math.abs(hit(93, 6).point.y - (sample(93, 6) + 0.1)) < 0.001);
assert.equal(near.children.length, 3, 'parks, court surfaces and paint each use one batch');
assert(near.children.some((mesh) => mesh.name === 'Authored basketball court markings'));

const software = new THREE.Group();
addMappedRecreation(software, [{ kind: 'park', polygons: [[rectangle(0, 0, 800, 800)]] }], sample, { software: true });
assert(software.children.length > 1);
assert(software.children.every((mesh) => mesh.geometry.attributes.position.count <= 384));
console.log('PASS: 35 actual parks, 31 mapped basketball courts, preserved boundaries and holes, terrain drape and CPU mesh budgets');
