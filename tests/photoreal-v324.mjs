import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import * as THREE from '../three.module.js';
import {buildingSurface} from '../physical-building-materials.js';
const skins=Array.from({length:6},()=>new THREE.Texture());
for(const height of [3,10,18,45,100]){
 const surface=buildingSurface('ordinary-commercial-'+height,height,skins,skins,{category:'commercial'},{cityFacades:skins},'default',{width:50,depth:50});
 assert(skins.includes(surface.map));assert(surface.imageMask);assert.equal(surface.kind,'photo city elevation');
}
assert(readFileSync('building-skin-library.js','utf8').includes('city-photo-elevations-v324.webp'));
assert(readFileSync('whole-city.js','utf8').includes('whole-city-building-atlas-v324.webp'));
for(const file of ['city-photo-elevations-v324.webp','whole-city-building-atlas-v324.webp']){
 const data=readFileSync('facades/'+file);assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');assert(statSync('facades/'+file).size<600000);
}
console.log('PASS photoreal city assets: near and far wiring, commercial height coverage, geometry masks, compressed texture budget.');
