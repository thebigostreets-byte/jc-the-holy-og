import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../three.module.js';
import {NPC_POWERS,npcIndividual,grantNpcPower,chooseNpcPower,applyNpcPower} from '../npc-empowerment.js';
import {COMBAT_EFFECTS,combatTargets,DARK_ABILITIES} from '../combat-abilities.js';
import {createAirportWorld} from '../airport-world.js';
import {autopilotSteering} from '../autopilot.js';
import {createNpcSystem} from '../jc-npcs.js';
const make=(id,faction,x,health=100)=>({id,name:`Resident ${id}`,faction,health,state:'fear',position:new THREE.Vector3(x,1.55,0),target:new THREE.Vector3(60,1.55,0),moving:true});
const caster=make(1,'civilian',0),patient=make(2,'civilian',4,30),enemy=make(3,'demon',7);
for(const id of Object.keys(NPC_POWERS)){patient.state='fear';patient.shieldUntil=0;caster.powers=[];caster.powerCooldowns={};assert.ok(grantNpcPower(caster,id));assert.ok(grantNpcPower(caster,id));assert.equal(caster.powers.length,1);const choice=chooseNpcPower(caster,[patient,enemy,caster],1000);assert.equal(choice?.id,id);let damage=0,pushed=0,effects=0;applyNpcPower(caster,choice,1000,{damage:()=>damage++,push:()=>pushed++,effect:()=>effects++});assert.equal(effects,1);assert.equal(chooseNpcPower(caster,[patient,enemy,caster],1001),null,'cooldown prevents repeat cast');if(id==='heal')assert.equal(patient.health,62);if(id==='shield')assert.equal(patient.shieldUntil,7000);if(id==='fire'||id==='lightning')assert.equal(damage,1);if(id==='repel')assert.equal(pushed,1);assert.ok(grantNpcPower(caster,id,false));assert.deepEqual(caster.powers,[]);}
assert.equal(grantNpcPower(caster,'invalid'),false);assert.equal(chooseNpcPower({...caster,powers:['fire'],powerCooldowns:{}},[enemy],1000,()=>false),null,'line of sight required');
assert.ok(new Set(Array.from({length:100},(_,id)=>npcIndividual({id}).kind)).size===8,'stable varied individual roles');assert.deepEqual(npcIndividual({id:42}),npcIndividual({id:42}));
for(const spec of Object.values(COMBAT_EFFECTS)){assert.ok(combatTargets([enemy,patient],caster.position,'jesus',spec).every(n=>n.faction==='demon'));assert.ok(combatTargets([enemy,patient],caster.position,'satan',spec).every(n=>n.faction==='angel'));}
const main=fs.readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8');const catalog=main.slice(main.indexOf('const abilities = ['),main.indexOf('const signatureAbilityIds'));const ids=[...catalog.matchAll(/\['[^']+','([^']+)'/g)].map(m=>m[1]);assert.equal(ids.length,44);for(const id of [...ids,...DARK_ABILITIES.map(a=>a.id)])assert.ok(main.includes(`case '${id}':`),`ability ${id} has an executable handler`);
const scene=new THREE.Scene();
const origin=[666449.782,4001061.814],airportX=0,airportZ=6000;
const localAirportHeight=138;
const airport=createAirportWorld({scene,x:airportX,z:airportZ,y:localAirportHeight,origin});
assert.deepEqual(airport.surfaces.map(surface=>surface.names),[['08L','26R'],['08R','26L'],['01L','19R'],['01R','19L']]);
assert.deepEqual(airport.surfaces.map(surface=>surface.lengthFeet),[14835,10526,9770,9769]);
assert.equal(airport.sample(9999,9999),null);
assert.equal(airport.colliders.length,0,'invented airport buildings do not obstruct the real runways');
assert.ok(airport.root.children.some(object=>object.name.includes('threshold')));
scene.updateMatrixWorld(true);
for(const surface of airport.surfaces){
  assert.equal(surface.width,45.72);
  assert(Math.abs(surface.length-surface.lengthFeet*.3048)<3);
  assert(surface.end.x>surface.start.x);
  if(surface.names[0].startsWith('01'))assert(surface.end.z<surface.start.z-2600);
  const [outsideX,outsideZ]=surface.point(surface.length*.62,surface.width/2+4);
  assert.equal(surface.sample(outsideX,outsideZ),null);
  for(const fraction of [.1,.51,.9]){
    const [x,z]=surface.point(surface.length*fraction,4.2);
    const worldX=airportX+x,worldZ=airportZ+z;
    const ray=new THREE.Raycaster(new THREE.Vector3(worldX,300,worldZ),new THREE.Vector3(0,-1,0));
    const meshes=airport.root.children.filter(object=>object.name.startsWith('Concrete runway'));
    const [hit]=ray.intersectObjects(meshes);
    assert(hit,'runway pavement faces upward and has no gaps');
    assert(Math.abs(hit.point.y-airport.sample(worldX,worldZ))<.0001,'the sampled runway surface matches its geometry');
  }
}
airport.dispose();
assert.equal(scene.children.length,0);
const bounded=createAirportWorld({
  scene,x:airportX,z:airportZ,y:localAirportHeight,origin,worldBounds:[-5500,-3500,2500,8500],
});
const [eastWest]=bounded.surfaces;
assert(eastWest.end.x>2500,'official runway coordinates survive the playable area crop');
const [insideX,insideZ]=eastWest.point(eastWest.length-250,0);
assert(Number.isFinite(bounded.sample(insideX,airportZ+insideZ)));
const [hiddenX,hiddenZ]=eastWest.point(eastWest.length-10,0);
assert.equal(bounded.sample(hiddenX,airportZ+hiddenZ),null,'the cropped runway cannot affect gameplay outside the map');
const visibleBounds=new THREE.Box3().setFromObject(bounded.root,true);
assert(Math.abs(visibleBounds.max.x-2500)<.001,'runway pavement and paint stop at the map boundary');
bounded.dispose();
assert.equal(autopilotSteering({x:0,z:0,target:{x:100,z:0,ready:false},speed:75,dt:.04}).hold,true);assert.equal(autopilotSteering({x:0,z:0,target:{x:10,z:0,ready:true},speed:75,dt:.04}).arrived,true);assert.equal(autopilotSteering({x:0,z:0,target:{x:100,z:0,ready:true},speed:75,dt:.04,manual:true}).cancel,true);
let x=0,z=0;const target={x:5000,z:1300,ready:true};for(let i=0;i<15000;i++){const step=autopilotSteering({x,z,target,speed:1800,dt:.045});if(step.arrived)break;x+=step.x*step.throttle*1800*.045;z+=step.z*step.throttle*1800*.045;}assert.ok(Math.hypot(target.x-x,target.z-z)<18,'boost-speed steering converges without overshooting');
const system=createNpcSystem({scene,player:{position:new THREE.Vector3()},groundAt:()=>0,isSafe:()=>true,count:180});const npc=system.npcs.find(n=>n.faction==='civilian');assert.ok(system.grantAbility(npc,'shield'));npc.shieldUntil=performance.now()+6000;const before=npc.health;system.applyDamage(npc,{damage:40,actorIdentity:'demon'});assert.equal(npc.health,before-6,'protection reduces actual incoming damage');system.dispose();
console.log('PASS six usable NPC powers, cooldown/LOS/teams, eight individual roles, 56 ability handlers, four mapped terrain-following runways, boost autopilot convergence and real shield damage.');
