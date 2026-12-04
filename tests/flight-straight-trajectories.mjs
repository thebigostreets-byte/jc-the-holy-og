import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../three.module.js';
import {alignFlightVelocity,flightHeightAboveTerrain} from '../jc-flight-state.js';
import {accelerateVelocity} from '../realistic-motion.js';
import {setFlightForward} from '../jc-control-math.js';
import {flightPoseForMotion} from '../jc-character-pose.js';

for(const faction of ['jesus','satan']){
  for(const fps of [30,60,120]){
    const velocity=new THREE.Vector3(75,20,-120),desired=new THREE.Vector3(0,1,0),position=new THREE.Vector3(41,200,-32);
    for(let i=0;i<fps;i++){
      alignFlightVelocity(velocity,desired);
      accelerateVelocity(velocity,desired,75,28,110,1/fps);
      position.addScaledVector(velocity,1/fps);
    }
    assert.equal(position.x,41,`${faction}: vertical ascent cancels prior sideways momentum`);
    assert.equal(position.z,-32,`${faction}: vertical ascent cancels forward momentum`);
    assert.ok(position.y>200);
    assert.equal(flightPoseForMotion({flying:true,rising:true}),18);
    setFlightForward(desired,.7,0);
    let height=200,terrain=0;
    for(let i=0;i<fps;i++){
      alignFlightVelocity(velocity,desired);
      accelerateVelocity(velocity,desired,75,28,110,1/fps);
      assert.equal(velocity.y,0,'level thrust cancels residual ascent');
      height+=velocity.y/fps;
      const nextTerrain=40*Math.sin(i/fps*Math.PI*2);
      height=flightHeightAboveTerrain(height,terrain,nextTerrain);terrain=nextTerrain;
      assert.ok(Math.abs(height+terrain-200)<1e-9,'world altitude stays level across terrain');
    }
    desired.set(0,Number(true)-Number(true),0);
    alignFlightVelocity(velocity,desired);
    assert.equal(velocity.y,0,'opposed vertical controls cancel motion');
    assert.equal(flightPoseForMotion({flying:true,rising:desired.y>1e-8,descending:desired.y<-1e-8}),14,'opposed controls do not select ascent');
  }
}
assert.equal(flightHeightAboveTerrain(20,0,30),0,'rising terrain cannot produce negative ground clearance');
const source=readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8');
assert.match(source,/if\(flying\)alignFlightVelocity\(velocity,desired,\{diving,gliding:glide\}\)/);
assert.match(source,/flightHeight=flightHeightAboveTerrain\(flightHeight,terrainY,nextTerrain\)/);
const selectors=source.slice(source.indexOf('  const riseInput='),source.indexOf('  const flightPose='));
for(const [horizontalSpeed,riseHeld,dropHeld,y,expected] of [[12,false,false,.2,14],[0,false,false,0,14],[12,true,false,1,18],[12,false,true,-1,22]]){
 const pose=vm.runInNewContext(selectors+'flightPoseForMotion({flying,horizontalSpeed,rising:riseInput,descending:dropInput})',
  {flightPoseForMotion,flying:true,horizontalSpeed,riseHeld,dropHeld,desired:{y}});
 assert.equal(pose,expected);
}
console.log('PASS both factions: straight ascent, level world altitude, opposed vertical controls at 30/60/120 FPS');
