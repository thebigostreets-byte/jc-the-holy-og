import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {atlasCellForFrame,createImageCutoutEngine,directionalFrame,lodBand} from '../image-cutout-engine.js';

assert.deepEqual(atlasCellForFrame(0,{columns:6,rows:6}),[0,5]);
assert.deepEqual(atlasCellForFrame(35,{columns:6,rows:6}),[5,0]);
assert.equal(directionalFrame(Math.PI/18,36),1,'a 10-degree turn selects the next one of 36 views');
assert.equal(directionalFrame(-Math.PI/18,36),35,'wrapped negative view maps to the final frame');
assert.equal(lodBand(20),'near');assert.equal(lodBand(100),'mid');assert.equal(lodBand(500),'far');assert.equal(lodBand(5000),'culled');

const scene=new THREE.Scene(),engine=createImageCutoutEngine({scene}),texture=new THREE.Texture();
const layer=engine.createLayer({id:'people',texture,columns:6,rows:6,capacity:2,width:1.4,height:2.8,name:'photographic people'});
engine.beginFrame();
assert.equal(engine.submit(layer,{position:new THREE.Vector3(0,0,0),cameraPosition:new THREE.Vector3(0,2,10),frame:7}),true);
assert.equal(engine.submit(layer,{position:new THREE.Vector3(1,0,0),cameraPosition:new THREE.Vector3(0,2,10),frame:8}),true);
assert.equal(engine.submit(layer,{position:new THREE.Vector3(2,0,0),cameraPosition:new THREE.Vector3(0,2,10),frame:9}),false,'capacity is bounded');
engine.flush();assert.equal(layer.batch.count,2);assert.equal(engine.stats().drawBatches,1);assert.equal(engine.stats().instances,2);
engine.beginFrame();engine.flush();assert.equal(layer.batch.count,0,'empty layer disappears without removing its simulation');
engine.dispose();assert.equal(scene.children.length,0);texture.dispose();
console.log('PASS: shared cutout engine handles atlas UVs, 10-degree views, bounded instancing, flush and cleanup.');
