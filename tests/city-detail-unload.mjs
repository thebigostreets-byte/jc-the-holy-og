import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createCityEnvironment} from '../city-environment.js';

globalThis.window=new EventTarget();
globalThis.fetch=async url=>new Response(String(url).endsWith('/mapped-recreation-v1.json')?'{"tiles":{}}':'[]');
const game={loaded:new Map(),scene:new THREE.Scene(),origin:[666449,3996061],roads:{sample:()=>0}};
const city=createCityEnvironment(game,{mobile:true});
const tile=new THREE.Group(),id='C15_R14';
let staleUpdates=0;
try{
 for(let pass=0;pass<10;pass++){
  game.loaded.set(id,tile);
  await city.sync();
  const jets=game.scene.getObjectByName('Mirror Shores fountain spray');
  assert.equal(jets.count,42);
  const version=jets.instanceMatrix.version;
  city.update(1000);
  assert.equal(jets.instanceMatrix.version,version+1);
  jets.parent.userData.animate=()=>staleUpdates++;
  game.loaded.delete(id);
  await city.sync();
  city.update(2000);
  assert.equal(game.scene.children.length,0);
  assert.equal(staleUpdates,0);
 }
 let release;
 globalThis.fetch=()=>new Promise(resolve=>{release=resolve;});
 game.loaded.set(id,new THREE.Group());
 const loading=city.sync();
 city.dispose();
 release(new Response('[]'));
 await loading;
 assert.equal(game.scene.children.length,0);
 console.log('PASS: ten fountain revisits, zero unloaded animation updates, late response discarded');
}finally{city.dispose();}
