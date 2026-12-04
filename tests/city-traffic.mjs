import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createCityTraffic,shouldUseTrafficPhotoLod,trafficPhotoViewIndex} from '../city-traffic.js';
import {createVehicleModelKit} from '../vehicle-model.js';
import {createCPURenderer} from '../cpu-renderer.js';

test('CPU startup skips WebGL traffic preparation and retains live traffic',async()=>{
  const handlers=new Map();
  globalThis.window={addEventListener:(name,fn)=>handlers.set(name,fn),removeEventListener:name=>handlers.delete(name)};
  const renderer=createCPURenderer(THREE,{style:{},getContext:()=>({})});
  renderer.compileAsync=()=>{throw Error('CPU mode must not compile traffic shaders');};
  const game={renderer,camera:new THREE.PerspectiveCamera(),scene:new THREE.Scene(),origin:[0,0],loaded:new Set(['tile-a']),roads:{sample:()=>0}};
  const traffic=createCityTraffic(game);
  try{
    assert.equal(await traffic.prepareShaders(),false);
    assert.equal(await traffic.prepareShaders(),false,'repeated preparation remains safe');
    handlers.get('jc-roads-loaded')({detail:{tile:'tile-a',records:[{kind:'MAJOR STREET',points:[[0,0],[100,0]]}]}});
    traffic.update(.08);assert.equal(traffic.stats().vehicles,2);
    assert.ok(traffic.vehicleAt(1,-2.5),'CPU cars retain their interactive positions');
  }finally{traffic.dispose();renderer.dispose();delete globalThis.window;}
});

test('traffic bodies support shared photo-finish maps while retaining per-car tint',()=>{
  const kit=createVehicleModelKit();
  try{
    assert.ok(kit.materials.body.isMeshPhysicalMaterial,'vehicle finish uses clearcoat-capable body material');
    assert.ok(kit.materials.body.clearcoat>.5,'clearcoat makes the mapped finish read as automotive paint');
    assert.ok(kit.geometries.body.getAttribute('uv')?.count>0,'body profile has UVs for the shared photo finish');
  }finally{kit.dispose();}
});

test('photographic traffic LOD uses stable eight-direction atlas cells',()=>{
  assert.equal(trafficPhotoViewIndex(0,10,0),0,'camera in front selects front photograph');
  assert.equal(trafficPhotoViewIndex(0,0,-10),2,'camera on vehicle right selects right photograph');
  assert.equal(trafficPhotoViewIndex(0,-10,0),4,'camera behind selects rear photograph');
  assert.equal(trafficPhotoViewIndex(0,0,10),6,'camera on vehicle left selects left photograph');
});

test('photographic traffic LOD has hysteresis and a safe missing-image fallback',()=>{
  assert.equal(shouldUseTrafficPhotoLod(false,120,true),true,'far car enters photo LOD');
  assert.equal(shouldUseTrafficPhotoLod(true,80,true),true,'photo car stays photographic near the entry boundary');
  assert.equal(shouldUseTrafficPhotoLod(true,60,true),false,'approaching car returns to detailed geometry');
  assert.equal(shouldUseTrafficPhotoLod(false,500,false),false,'missing atlas always retains detailed geometry');
});

test('city traffic can create and update vehicles for a loaded road tile',()=>{
  const handlers=new Map();
  globalThis.window={addEventListener:(name,fn)=>handlers.set(name,fn),removeEventListener:name=>handlers.delete(name)};
  const game={scene:new THREE.Scene(),origin:[0,0],loaded:new Set(['tile-a']),roads:{sample:()=>0}};
  const traffic=createCityTraffic(game);
  try{
    handlers.get('jc-roads-loaded')({detail:{tile:'tile-a',records:[{kind:'MAJOR STREET',points:[[0,0],[100,0]]}]}});
    assert.equal(traffic.stats().vehicles,2);
    assert.doesNotThrow(()=>traffic.update(.08));
    const car=traffic.vehicleAt(1,-2.5);assert.ok(car);assert.equal(car.width,2);assert.equal(car.length,4.5);assert.equal(car.direction,1);assert.ok(Math.abs(car.yaw)<.01,'car front points along the road tangent');
    const group=game.scene.children[0];assert.ok(group.children.some(mesh=>mesh.name==='traffic tires'&&mesh.count===8),'traffic uses four visible instanced tires per vehicle');
    assert.ok(group.children.some(mesh=>mesh.userData.photoAtlas&&mesh.name.includes('photographic atlas')),'traffic tile includes one marked photo-atlas LOD batch');
    assert.ok(group.children.some(mesh=>mesh.name==='traffic cabin'),'traffic has a separate profiled cabin');
    assert.ok(group.children.some(mesh=>mesh.name==='traffic glass'),'traffic uses separate window glazing');
    assert.ok(group.children.some(mesh=>mesh.name==='traffic headlamps')&&group.children.some(mesh=>mesh.name==='traffic tailLamps'),'front and rear vehicle lights are separate');
    const opposite=traffic.vehicleAt(72,2.5);assert.ok(opposite&&Math.abs(Math.abs(opposite.yaw)-Math.PI)<.02,'opposing lane traffic faces against the road direction');
    for(let i=0;i<500;i++)traffic.update(.05);assert.equal(traffic.stats().vehicles,2,'vehicles remain on their source road when reaching its open endpoint');
  }finally{
    traffic.dispose();
    delete globalThis.window;
  }
});
