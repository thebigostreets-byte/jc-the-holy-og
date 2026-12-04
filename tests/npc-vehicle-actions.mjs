import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createNpcSystem} from '../jc-npcs.js';

const scene=new THREE.Scene(),player={position:new THREE.Vector3()},system=createNpcSystem({scene,player,groundAt:()=>0,isSafe:()=>true,isRoadway:()=>false,count:500});
const driver=system.npcs.find(n=>n.faction==='civilian'&&n.vehicle?.type!=='walk');assert.ok(driver,'test NPC has a car');
const now=performance.now();driver.position.set(3,1.55,3);driver.target.copy(driver.position);driver.nextWander=now+60000;driver.event=null;driver.emotionUntil=0;driver.task=null;
assert.equal(system.startVehicleTrip(driver),true,'a free NPC with a car accepts the action');assert.equal(driver.task.kind,'get_in_car');assert.match(driver.currentActivity,/walking to their/);
driver.position.copy(driver.target);system.update(.016,now+100);assert.equal(driver.task.phase,'board','the NPC reaches the driver door');
system.update(.016,now+1000);assert.equal(driver.task.phase,'drive');assert.equal(driver.inVehicle,true);assert.equal(driver.sprite.visible,false,'the NPC sits inside the moving car');
const model=driver.task.vehicleModel,startX=model.position.x;system.update(.016,now+5000);assert.notEqual(model.position.x,startX,'the car moves through the neighborhood');
system.update(.016,now+9000);assert.equal(driver.task,null,'the trip finishes cleanly');assert.equal(driver.inVehicle,false);assert.equal(driver.sprite.visible,true,'the NPC returns after the drive');assert.ok(driver.witnessMemory.entries.some(entry=>/drove my/.test(entry.text)),'the completed action becomes a grounded memory');
system.dispose();console.log('PASS: NPC car intent walks to a visible vehicle, boards, drives, and records completion.');
