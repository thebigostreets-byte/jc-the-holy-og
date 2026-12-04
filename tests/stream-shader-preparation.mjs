import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {Group,PerspectiveCamera,PointLight,Scene} from '../three.module.js';
import {prepareStreamedShaders} from '../stream-shader-preparation.js';

const group=new Group(),camera=new PerspectiveCamera(),scene=new Scene();
for(let i=0;i<616;i++)group.add(new Group());
scene.add(group);const children=[...group.children];
let compiled=0,yields=0;
const renderer={compileAsync(batch,view,lights){
 assert.equal(view,camera);assert.equal(lights,scene);
 assert(batch.children.length<=4);compiled++;
 for(const child of batch.children)assert.equal(child.parent,group,'preparation never reparents live buildings');
}};
assert.equal(await prepareStreamedShaders({group,renderer,camera,scene,yieldTask:async()=>{yields++;}}),true);
assert.equal(compiled,154);assert.equal(yields,154);assert.deepEqual(group.children,children);

for(const key of ['isCPURenderer','isSoftwareRenderer']){
 let cpuYields=0;
 assert.equal(await prepareStreamedShaders({group,renderer:{[key]:true,compileAsync(){throw Error('Software path attempted GPU compilation');}},camera,scene,yieldTask:async()=>{cpuYields++;}}),true);
 assert.equal(cpuYields,0,'CPU-mode streaming does not schedule one timer per GPU batch');
 assert.equal(await prepareStreamedShaders({group,renderer:{[key]:true},camera,scene,isCurrent:()=>false}),false,'CPU mode still rejects obsolete work');
}
let current=true,cancelledCompiles=0,cancelledYields=0;
assert.equal(await prepareStreamedShaders({group,camera,scene,isCurrent:()=>current,renderer:{compileAsync(){cancelledCompiles++;current=false;}},yieldTask:async()=>{cancelledYields++;}}),false);
assert.equal(cancelledCompiles,1);assert.equal(cancelledYields,0);
assert.deepEqual(group.children,children);

const lossCanvas = new EventTarget();
let lost = false;
let interruptedCompiles = 0;
const lossRenderer = {
  domElement: lossCanvas,
  getContext: () => ({isContextLost: () => lost}),
  compileAsync() {
    interruptedCompiles++;
    queueMicrotask(() => {
      lost = true;
      lossCanvas.dispatchEvent(new Event('webglcontextlost'));
    });
    return new Promise(() => {});
  },
};
await assert.rejects(
  prepareStreamedShaders({group, renderer: lossRenderer, camera, scene}),
  /Graphics context lost/,
);
await assert.rejects(
  prepareStreamedShaders({group, renderer: lossRenderer, camera, scene}),
  /Graphics context lost/,
);
assert.equal(interruptedCompiles, 1, 'a lost context never starts another batch');

let timedCompiles = 0;
const stalledRenderer = {
  compileAsync() {
    timedCompiles++;
    return new Promise(() => {});
  },
};
await assert.rejects(
  prepareStreamedShaders({group, renderer: stalledRenderer, camera, scene, batchTimeoutMs: 10}),
  /District shader preparation timed out/,
);
assert.equal(timedCompiles, 1, 'a timed-out batch does not start another one');
assert.deepEqual(group.children, children);
// Execute the shipped renderer's compile/compileAsync and substitute only its
// GL state. Count real scene walks and compare the chosen lights per batch.
const source = readFileSync(new URL('../three.module.js', import.meta.url), 'utf8');
const start = source.indexOf('this.compile = function (');
const end = source.indexOf('// Animation Loop', start);
assert(start >= 0 && end > start);
const lightFrames = [], shadowFrames = [];
let frameLights, frameShadows;
const state = {
  init() { frameLights = []; frameShadows = []; },
  pushLight(light) { frameLights.push(light); },
  pushShadow(light) { frameShadows.push(light); },
  setupLights() { lightFrames.push(frameLights); shadowFrames.push(frameShadows); },
};
const vendorRenderer = {};
vm.runInNewContext('(function(){' + source.slice(start, end) + '})', {
  currentRenderState: null, renderStates: {get: () => state}, renderStateStack: [],
  _this: {}, extensions: {get: () => ({})}, setTimeout,
}).call(vendorRenderer);

const city = new Scene(), district = new Group(), anchor = new Group();
const sun = new PointLight(), doorway = new PointLight(), offLayer = new PointLight();
sun.castShadow = true;
offLayer.layers.set(3);
anchor.add(doorway);
city.add(anchor, sun, offLayer, district);
for (let i = 0; i < 1000; i++) city.add(new Group());
for (let i = 0; i < 616; i++) district.add(new Group());
district.visible = false;
let fullWalks = 0, fullVisits = 0, visibleVisits = 0;
const traverse = city.traverse.bind(city), traverseVisible = city.traverseVisible.bind(city);
city.traverse = callback => { fullWalks++; traverse(object => { fullVisits++; callback(object); }); };
city.traverseVisible = callback => traverseVisible(object => { visibleVisits++; callback(object); });
const runDistrict = yieldTask => prepareStreamedShaders({group: district, scene: city, camera, renderer: vendorRenderer, yieldTask});

for (let i = 0; i < 154; i++) await vendorRenderer.compileAsync(new Group(), camera, city);
const baselineVisits = visibleVisits;
assert.equal(baselineVisits, 154 * 1005);
lightFrames.length = shadowFrames.length = 0;
await runDistrict(async () => {});
assert.equal(fullWalks, 1);
assert.equal(fullVisits, 1622);
assert.equal(visibleVisits, baselineVisits);
assert.equal(lightFrames.length, 154);
assert(lightFrames.every(frame => frame.length === 2 && frame[0] === doorway && frame[1] === sun));
assert(shadowFrames.every(frame => frame.length === 1 && frame[0] === sun));

const transient = new PointLight();
let completed = 0;
lightFrames.length = shadowFrames.length = 0;
await runDistrict(async () => {
  switch (++completed) {
    case 1: anchor.visible = false; break;
    case 2: anchor.visible = true; doorway.layers.set(2); break;
    case 3: camera.layers.enable(2); doorway.castShadow = true; break;
    case 4: anchor.remove(doorway); anchor.add(transient); break;
    case 5: anchor.visible = false; city.add(transient); break;
  }
});
assert.equal(fullWalks, 4, 'one initial walk per district, then rescans only after topology edits');
assert.deepEqual(lightFrames.slice(0,6), [
  [doorway, sun], [sun], [sun], [doorway, sun], [transient, sun], [sun, transient],
]);
assert.deepEqual(shadowFrames[3], [doorway, sun]);
console.log(`PASS actual Three compile fixture: 154 batches, ${baselineVisits} ordinary target-node visits vs 1622 cached, with live visibility/layers/shadows and add/remove/reparent.`);
console.log('PASS 616-building shader fixture: bounded GPU batches, no CPU compilation, obsolete work, context loss, and deadline recovery.');
