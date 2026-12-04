import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../three.module.js';

const source=readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8');
const car={position:new THREE.Vector3(),userData:{hoverHeight:0},visible:true};
const player={position:new THREE.Vector3(),visible:false},avatar={visible:false},velocity=new THREE.Vector3(60,0,12);
let blocked=(x)=>x>1&&x<5,feedbackText='';
const context=vm.createContext({THREE,jcCar:car,player,drivingCar:true,realisticAvatar:avatar,flightHeight:0,flying:false,velocity,stopCarMotion:()=>velocity.set(0,0,0),hud:{classList:{add(){},remove(){},toggle(){}}},groundAt:()=>7,blockedAt:(x,y,z)=>blocked(x),game:{traffic:{vehicleAt:()=>null}},yaw:0,devilMode:false,feedback:text=>feedbackText=text,performance:{now:()=>1000},terrainY:0,lastGround:0});
const start=source.indexOf('function toggleCar('),end=source.indexOf('\nfunction cameraBoom(',start);
assert.ok(start>=0&&end>start);vm.runInContext(source.slice(start,end),context);
context.toggleCar();assert.equal(context.drivingCar,false);assert.ok(context.player.position.x<0,'blocked side selects the opposite clear exit');assert.equal(context.player.position.y,7,'exit follows sampled terrain');assert.equal(context.velocity.length(),0,'walking does not inherit vehicle momentum');assert.ok(context.player.visible&&!context.realisticAvatar.visible,'the 3D player appears while its fallback avatar stays hidden');
context.drivingCar=true;context.player.position.set(0,0,0);context.velocity.set(10,0,0);blocked=()=>true;context.toggleCar();assert.equal(context.drivingCar,true,'player remains seated if every exit is blocked');assert.match(feedbackText,/NO CLEAR SPACE/);assert.equal(context.velocity.x,10);
console.log('PASS: safe car exits, terrain grounding, velocity reset, and blocked-exit recovery.');
