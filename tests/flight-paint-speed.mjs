import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {loadMaskedPoseSheets} from '../jc-masked-poses.js';
import {readFileSync} from 'node:fs';
import * as THREE from '../three.module.js';
import {manualFlightSpeed,flightControlTuning} from '../jc-flight-state.js';
import {accelerateVelocity} from '../realistic-motion.js';
import {createCharacter3D} from '../jc-character3d.js';
const source=readFileSync('jc-map-game.js','utf8');
const paint=source.slice(source.indexOf('function paintCharacterBody('),source.indexOf('\nlet poseBlend',source.indexOf('function paintCharacterBody(')));
const body=createCharacter3D({faction:'jc',player:true});
const require=createRequire(import.meta.url);globalThis.Image=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/@napi-rs/canvas').Image;
const frames={front:[],rear:[]},errors=[],textures=new Set();await loadMaskedPoseSheets((spec,items)=>{for(const frame of items)frames[spec.view][frame.index]=frame;textures.add(items[0].texture);},{cell:384,includeAuthored:false,kinds:['flight'],onError:e=>errors.push(e)});assert.deepEqual(errors,[]);assert.equal(textures.size,2,'startup loads only the front/rear flight atlases');
const context=vm.createContext({portrait:body,player:{position:new THREE.Vector3()},game:{camera:{position:new THREE.Vector3(0,3,-10)}},jcRigFrames:{},maskedPoseFrames:frames,satanMaskedPoseFrames:{},devilMode:false});vm.runInContext(paint,context);
for(const z of [-10,10]){context.game.camera.position.z=z;for(let index=14;index<=22;index++){body.userData.character.setPose(index,0,index===20?1200:0,0,true);assert.equal(context.paintCharacterBody(index),true,`approved flight atlas ${index} must paint the live body`);assert.equal(body.userData.surfaceMask.uniforms.jcPaintStrength.value,1);assert.equal(body.userData.surfaceMask.uniforms.jcPaintAtlas.value,frames[z<0?'rear':'front'][index].texture);}}
context.game.camera.position.set(0,3,-10);
body.rotation.y=Math.PI/2;
assert.equal(context.paintCharacterBody(20,'rear',-1),true);
assert.equal(body.userData.surfaceMask.uniforms.jcPaintStrength.value,1,'travel-aligned rear paint stays visible through a fast turn');
assert.equal(body.userData.surfaceMask.uniforms.jcPaintAtlas.value,frames.rear[20].texture);
body.userData.dispose();for(const texture of textures)texture.dispose();
const results=[];
for(const fps of [30,60,120])for(const limit of [1200,2400]){
 let speed=12;const v=new THREE.Vector3(),direction=new THREE.Vector3(0,0,-1),dt=1/fps;
 for(let i=0;i<fps*8;i++){speed=manualFlightSpeed(speed,{held:true,limit,dt});const tuning=flightControlTuning({velocity:v,desired:direction,boosting:true});accelerateVelocity(v,direction,speed,tuning.rate,tuning.acceleration,dt);}
 assert.equal(speed,limit);assert(v.length()>limit*.98,'real velocity solver reaches the selected faster speed');
 const straightSpeed=Math.round(v.length());const turn=new THREE.Vector3(1,0,0);for(let i=0;i<fps;i++){const t=flightControlTuning({velocity:v,desired:turn,boosting:true});accelerateVelocity(v,turn,limit,t.rate,t.acceleration,dt);}assert(v.x>limit*.95&&Math.abs(v.z)<limit*.02,'high-speed steering remains responsive');
 assert.equal(manualFlightSpeed(speed,{braking:true,limit,dt}),12);assert.equal(manualFlightSpeed(speed,{descending:true,limit,dt}),12);
 for(let i=0;i<fps*2;i++)speed=manualFlightSpeed(speed,{limit,dt});assert.equal(speed,12,'release settles to precision flight');
 results.push({fps,limit,speedAfterEightSeconds:straightSpeed,turnSpeed:Math.round(v.length())});
}
assert.match(source,/flightSpeedSelect.value='2400'/);assert.match(source,/flightCruiseSpeed=2400/);assert.match(source,/\[2400,'[^']+'\]/);
assert.doesNotMatch(source,/const boost =[^;]*grace > 0/,'manual throttle cannot cut out at zero grace');
console.log('PASS all nine front/rear flight paint frames and sustained 1200/2400 m/s flight, turning, brake, descent and release at 30/60/120 Hz');console.log(JSON.stringify(results));
