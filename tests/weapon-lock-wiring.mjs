import {sampleWeaponAimFrame} from '../jc-character-pose.js';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import * as THREE from '../three.module.js';
import {createWeaponProps} from '../volume-weapons.js';
import {createShotBroadphase} from '../weapon-impacts.js';
import {pickWeaponTarget,pickWeaponImpact} from '../mouse-game-controls.js';
import {isLiveWeaponTarget,writeWeaponTargetPoint} from '../weapon-aim.js';
const source=readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8');
function fixture(){
 let clock=1000;const scene=new THREE.Scene(),player=new THREE.Group(),weaponRig=new THREE.Group(),camera=new THREE.PerspectiveCamera();scene.add(player,camera);player.add(weaponRig);camera.position.set(0,3,7);camera.lookAt(0,1.55,-10);scene.updateMatrixWorld(true);
 const target={name:'Angel',faction:'angel',health:100,position:new THREE.Vector3(0,1.55,-2.3)},damage=[],messages=[],traces=[],closed=()=>({classList:{contains:()=>false}});
 const game={scene,camera,buildings:new Map(),weaponImpacts:{trace:(from,to)=>traces.push({from:from.clone(),to:to.clone()}),hit(){},update(){}}};
 game.weaponColliderCandidates=createShotBroadphase(()=>[...game.buildings.values()].map(ob=>({ob,box:new THREE.Box3().setFromObject(ob)})));
 const props=createWeaponProps(weaponRig),context=vm.createContext({sampleWeaponAimFrame,window:{},poseIndex:39,rivalAgent:null,THREE,pickWeaponTarget,pickWeaponImpact,isLiveWeaponTarget,writeWeaponTargetPoint,game,player,weaponRig,weaponProps:props,lockedEnemy:target,mouseControls:{mode:'weapon'},weaponReticle:{classList:{toggle(){}}},npcSystem:{npcs:[target],signal(){},applyDamage(npc,detail){damage.push({npc,detail});npc.health-=detail.damage;return {health:npc.health,applied:true,downed:npc.health<=0};}},ray:new THREE.Raycaster(),selectedWeapon:'pitchfork',devilMode:true,playing:true,drivingCar:false,conversation:{isOpen:false},settingsPanel:closed(),wheel:closed(),weaponWheel:closed(),weaponNextAt:0,weaponAudio:{play(){}},performance:{now:()=>clock},showWeaponPose(){},feedback:m=>messages.push(m),weaponTracers:[],slingStones:[],ringAt(){},cinematicLook:{impact(){}},cast(){},sinCityBalance:{record(){}},weaponSelect:{value:'pitchfork'},soulTakerAmmo:8,soulTakerNext:0,soulTakerRounds:[]});
 const start=source.indexOf('function weaponAim(){');vm.runInContext(source.slice(start,source.indexOf('\nfunction updateSoulTakerRounds',start)),context);
 vm.runInContext(source.slice(source.indexOf('function fireSoulTaker(){'),start),context);
 const resolve=at=>{clock=at;context.resolvePendingPitchfork(at);};
 const wall=(point,size=.2)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(size,4,size),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));mesh.position.copy(point);mesh.userData.buildingId='wall';scene.add(mesh);scene.updateMatrixWorld(true);game.buildings.set('wall',mesh);return mesh;};
 return {context,props,scene,target,damage,messages,game,traces,resolve,wall,setClock:at=>clock=at};
}
const f=fixture();f.context.fireSelectedWeapon();assert.equal(f.damage.length,0,'windup cannot damage');assert.equal(f.game.pendingPitchforkStrike.at,1240);f.resolve(1239);assert.equal(f.damage.length,0,'no damage before contact');f.resolve(1240);assert.equal(f.damage.length,1);assert.equal(f.damage[0].detail.damage,42);assert.equal(f.damage[0].detail.actorIdentity,'Satan');assert.equal(f.damage[0].detail.eventType,'pitchfork-thrust');f.resolve(1300);assert.equal(f.damage.length,1,'contact applies once');
const autoAim=fixture();autoAim.context.lockedEnemy=null;const assistedAim=autoAim.context.weaponAim();assert.equal(autoAim.context.autoAimTarget,autoAim.target,'weapon mode gently snaps the crosshair aim to a hostile near screen center');assert.ok(assistedAim.direction.dot(autoAim.target.position.clone().sub(assistedAim.origin).normalize())>.999,'muzzle direction converges on the auto-aimed hostile');autoAim.target.position.set(18,1.55,-2.3);autoAim.context.weaponAim();assert.equal(autoAim.context.autoAimTarget,null,'auto aim does not snap to a hostile outside the reticle cone');
const mover=fixture();mover.context.fireSelectedWeapon();mover.target.position.set(5,1.55,-8);mover.resolve(1240);assert.equal(mover.damage.length,0,'moving beyond reach before contact misses');
const tracked=fixture();tracked.context.fireSelectedWeapon();tracked.target.position.set(.7,1.55,-2.2);tracked.resolve(1240);assert.equal(tracked.damage.length,1,'live target position within reach is re-aimed at contact');
const cover=fixture();cover.context.fireSelectedWeapon();cover.wall(new THREE.Vector3(0,1.5,-1),.9);cover.resolve(1240);assert.equal(cover.damage.length,0,'cover introduced between hand and target during windup blocks contact');
const dead=fixture();dead.context.fireSelectedWeapon();dead.target.health=0;dead.resolve(1240);assert.equal(dead.damage.length,0,'target killed during windup is invalid');
for(const [label,mutate] of [
 ['weapon change',f=>f.context.selectedWeapon='sidearm'],['faction change',f=>f.context.devilMode=false],['stop playing',f=>f.context.playing=false],['car entry',f=>f.context.drivingCar=true],['conversation',f=>f.context.conversation.isOpen=true],['settings',f=>f.context.settingsPanel.classList.contains=()=>true],['miracle wheel',f=>f.context.wheel.classList.contains=()=>true],['weapon wheel',f=>f.context.weaponWheel.classList.contains=()=>true],['sky view',f=>f.game.skyViewActive=true]
]){const x=fixture();x.context.fireSelectedWeapon();mutate(x);x.resolve(1240);assert.equal(x.damage.length,0,`${label} cancels contact`);assert.equal(x.game.pendingPitchforkStrike,null);}
const stale=fixture();stale.context.fireSelectedWeapon();stale.resolve(1601);assert.equal(stale.damage.length,0,'expired delayed contact never damages');
const forbidden=fixture();forbidden.context.devilMode=false;forbidden.context.fireSelectedWeapon();assert.equal(forbidden.game.pendingPitchforkStrike,undefined,'JC cannot queue pitchfork');
console.log('PASS actual delayed pitchfork: no early damage, 240ms exact contact, one hit, moving target/cover/death rechecks, faction/weapon/menu/car/sky cancellation and expiry');
// Production muzzle transforms under recoil and rotated parent.
for(const id of ['sidearm','pitchfork','rod','sword','peterSword','edenSword','sling','ark']){
 const root=new THREE.Group(),rig=new THREE.Group();root.add(rig);root.position.set(649,132,-153);root.rotation.y=.81;rig.rotation.set(.12,-.9,0);const props=createWeaponProps(rig);
 for(const offset of [[.15,1.5,-2.3],[10,4,-14],[-4,3,6]]){const point=root.position.clone().add(new THREE.Vector3(...offset));props.update(id,true,1000,{aimPoint:point});props.attack(1000);props.update(id,true,1120,{aimPoint:point});const ray=props.getMuzzleRay();assert.ok(ray.contact||ray.direction.dot(point.clone().sub(ray.origin).normalize())>1-1e-8,`${id} muzzle ray tracks exact point through recoil`);}
 props.dispose();
}
const shot=fixture();shot.context.selectedWeapon='sidearm';shot.context.fireSelectedWeapon();assert.equal(shot.damage[0]?.detail.damage,36,'Satan sidearm shared muzzle hit');assert.ok(shot.traces[0].from.distanceTo(shot.damage[0].detail.origin)<1e-9);assert.ok(shot.traces[0].to.distanceTo(shot.damage[0].detail.hitPoint)<1e-9,'tracer and damage share contact');
console.log('PASS all weapon transforms and production firearm tracer/damage parity');
const wired=fixture();wired.context.fireSelectedWeapon();wired.setClock(1240);wired.context.updateWeaponProjectiles(1240);assert.equal(wired.damage.length,1,'normal projectile update resolves pending contact');
const blur=fixture();blur.context.fireSelectedWeapon();Object.assign(blur.context,{holdWheelGesture:null,stopCarMotion(){},keys:new Set(['w']),padKeys:new Set(),analog:{x:0,y:0},touchStick:{x:0,y:0},touchLookStick:{x:0,y:0},hud:{querySelector:()=>({style:{}})}});
const resetStart=source.indexOf('function resetInput(');vm.runInContext(source.slice(resetStart,source.indexOf('\n',resetStart)),blur.context);blur.context.resetInput();assert.equal(blur.game.pendingPitchforkStrike,null,'input reset cancels queued contact');blur.resolve(1240);assert.equal(blur.damage.length,0);
console.log('PASS frame projectile-update contact hook and input-reset cancellation');
