import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createNpcSystem} from '../jc-npcs.js';
import {createCityTraffic} from '../city-traffic.js';

function mappedPhotoBatches(root){
  return root.children.filter(child=>
    child.isInstancedMesh&&
    child.geometry?.type==='PlaneGeometry'&&
    child.material?.map
  );
}

function findVehicle(traffic){
  for(let x=-8;x<=108;x+=.5){
    for(const z of [-2.5,2.5]){
      const vehicle=traffic.vehicleAt(x,z,.3);
      if(vehicle)return vehicle;
    }
  }
  return null;
}

test('the 500-person photo crowd uses two atlas draw batches without removing movement',()=>{
  const scene=new THREE.Scene(),player={position:new THREE.Vector3()};
  const system=createNpcSystem({
    scene,
    player,
    camera:{position:new THREE.Vector3(0,3,10)},
    groundAt:()=>0,
    isSafe:()=>true,
    count:500
  });
  try{
    const root=scene.children.find(child=>/crowd/i.test(child.name));
    assert.ok(root,'the photographic crowd root is attached to the scene');
    const photoBatches=mappedPhotoBatches(root);
    assert.equal(photoBatches.length,2,'idle and walking people share exactly two atlas draw batches');
    assert.ok(photoBatches.every(mesh=>mesh.instanceMatrix),'both photographic batches remain instanced');

    const npc=system.npcs.find(person=>person.faction==='civilian');
    npc.position.set(0,1.55,0);npc.target.set(8,1.55,0);npc.state='wander';npc.nextWander=10000;
    const before=npc.position.x;
    system.update(.016,0);
    assert.ok(npc.position.x>before,'batch consolidation does not stop NPC locomotion');
    assert.ok(npc.gait>0&&npc.moving,'walk state still advances after the renderer optimization');

    console.log(JSON.stringify({metric:'npc-photo-batches',people:system.npcs.length,drawBatches:photoBatches.length,target:2}));
  }finally{system.dispose();}
});

test('far traffic collapses to one photo batch while simulation and collision keep advancing',()=>{
  const handlers=new Map();
  globalThis.window={addEventListener:(name,fn)=>handlers.set(name,fn),removeEventListener:name=>handlers.delete(name)};
  const game={
    scene:new THREE.Scene(),
    camera:{position:new THREE.Vector3(10000,20,10000)},
    renderer:{capabilities:{getMaxAnisotropy:()=>2}},
    origin:[0,0],
    loaded:new Set(['far-tile']),
    roads:{sample:()=>0}
  };
  const traffic=createCityTraffic(game);
  try{
    handlers.get('jc-roads-loaded')({detail:{tile:'far-tile',records:[{kind:'MAJOR STREET',points:[[0,0],[100,0]]}]}});
    traffic.update(.08);
    const group=game.scene.children.find(child=>/traffic/i.test(child.name));
    assert.ok(group,'traffic tile is attached to the scene');
    const photoMeshes=group.children.filter(mesh=>mesh.isInstancedMesh&&(mesh.userData?.photoAtlas?.kind==='vehicle'||/photo|atlas/i.test(mesh.name)));
    assert.equal(photoMeshes.length,1,'a distant traffic tile owns one photographic atlas batch');
    const visibleInstanced=group.children.filter(mesh=>mesh.isInstancedMesh&&mesh.visible!==false&&mesh.count>0);
    assert.deepEqual(visibleInstanced,photoMeshes,'distant traffic renders only the photo batch');

    const before=findVehicle(traffic);
    assert.ok(before,'far traffic still registers in collision queries');
    traffic.update(.08);
    const after=findVehicle(traffic);
    assert.ok(after,'vehicle collision state remains available after another simulation step');
    assert.ok(Math.hypot(after.x-before.x,after.z-before.z)>.01,'far photo cars keep moving in the simulation');

    console.log(JSON.stringify({metric:'far-traffic-photo-batches',vehicles:traffic.stats().vehicles,visibleDrawBatches:visibleInstanced.length,target:1}));
  }finally{
    traffic.dispose();
    delete globalThis.window;
  }
});
