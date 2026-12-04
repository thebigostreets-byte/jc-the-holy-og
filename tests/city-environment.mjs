import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {cityFeatureAnchors,projectToUTM11,cityTileAt,addRoadsidePalms} from '../city-environment.js';
const sphere=projectToUTM11(cityFeatureAnchors.sphere.lon,cityFeatureAnchors.sphere.lat);
assert.ok(Math.abs(sphere[0]-665403)<2&&Math.abs(sphere[1]-3998956)<2,'Sphere anchor projects into the Strip map CRS');
assert.equal(cityTileAt(cityFeatureAnchors.sphere.lon,cityFeatureAnchors.sphere.lat),'C16_R15');
assert.equal(cityTileAt(cityFeatureAnchors.bellagio.lon,cityFeatureAnchors.bellagio.lat),'C15_R14');
for(const feature of Object.values(cityFeatureAnchors)){
 const [e,n]=projectToUTM11(feature.lon,feature.lat);
 assert.ok(e>=648949.782&&e<=683949.782&&n>=3983561.814&&n<=4018561.814,'landmark falls inside the streamed city extent');
}
const e0=666449.782,n0=3996061.814,loadedTile=new THREE.Group(),roots=new THREE.Group();
loadedTile.userData._roadRecords=[{id:7,kind:'MAJOR STREET',points:[[e0-150,n0],[e0+150,n0]]}];
const game={origin:[e0,n0],roads:{sample:()=>0}};
const trees=addRoadsidePalms(game,loadedTile,roots,'C17_R12',true);
assert.ok(trees>=4&&trees<=35,'mobile roadside landscaping produces a bounded number of palms');
assert.equal(roots.children.length,2,'palms use shared instanced trunk and canopy meshes');
for(const mesh of roots.children){assert.ok(mesh.isInstancedMesh);for(const value of mesh.instanceMatrix.array)assert.ok(Number.isFinite(value));}
console.log('Environment checks passed: Sphere and Strip water anchors are projected into the correct 1 km streamed tiles.');
