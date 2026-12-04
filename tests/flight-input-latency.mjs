import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../three.module.js';
import {createNpcSystem} from '../jc-npcs.js';

const callbacks=[],originalFrame=globalThis.requestAnimationFrame;
globalThis.requestAnimationFrame=callback=>{callbacks.push(callback);return callbacks.length;};
let sightChecks=0;
const scene=new THREE.Scene(),player={position:new THREE.Vector3(0,1.55,0)};
const system=createNpcSystem({scene,player,groundAt:()=>0,isSafe:()=>true,
  canSee:()=>{sightChecks++;return true;},count:500});
try{
  const witnesses=system.npcs.slice(0,12);
  for(const [index,npc] of witnesses.entries())npc.position.set(index+1,1.55,0);
  system.signalDeferred('flight',player.position,14);
  assert.equal(sightChecks,0,'Fly input does no synchronous sight searches');
  assert.equal(witnesses[0].memory?.type,undefined,'crowd reaction waits until the next frame');
  assert.equal(callbacks.length,1,'a single crowd job is queued');
  let frames=0;
  while(callbacks.length){
    assert.ok(++frames<30,'crowd job finishes in bounded frames');
    const prior=sightChecks;callbacks.shift()();
    assert.ok(sightChecks-prior<=3,'each frame checks at most three visible witnesses');
  }
  assert.equal(witnesses.length,12);
  for(const npc of witnesses){
    assert.equal(npc.memory?.type,'flight','every nearby witness reacts');
    assert.ok(npc.witnessMemory.entries.some(entry=>entry.text.includes('take flight')),'reaction is remembered');
  }
  const game=fs.readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8');
  assert.match(game,/npcSystem\.signalDeferred\(id,witnessPosition,witnessRadius\)/,'Fly uses the deferred crowd path');
  system.signal('judgment-storm',player.position,14);
  assert.equal(witnesses[0].memory.type,'judgment-storm','combat still reacts synchronously');
}finally{system.dispose();globalThis.requestAnimationFrame=originalFrame;}
console.log('PASS: Fly responds before crowd search, witnesses react over bounded frames, combat stays immediate.');
