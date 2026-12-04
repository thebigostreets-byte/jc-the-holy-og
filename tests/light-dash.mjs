import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {LIGHT_DASH,planLightDash,createLightDash,canLightDash} from '../light-dash.js';
const origin={x:0,y:30,z:0},direction={x:0,y:0,z:-1};
const base={origin,cameraOrigin:{x:0,y:32,z:6},cameraDirection:direction,groundAt:()=>0};
assert.equal(planLightDash({...base,cameraDirection:{x:NaN,y:0,z:0}}).ok,false);
assert.equal(planLightDash({...base,cameraDirection:{x:0,y:0,z:0}}).ok,false);
assert.equal(planLightDash({...base,origin:{x:0,y:0,z:0}}).ok,false);
assert.equal(canLightDash({playing:true,flying:false}),false);
const free=planLightDash(base);assert.ok(free.ok);assert.ok(free.distance<=600+1e-6);assert.ok(free.destination.z< -590);
const wall=planLightDash({...base,blockedAt:(x,y,z,r)=>Math.abs(z+30)<r+.01});assert.ok(wall.ok);assert.ok(wall.destination.z> -28.81);assert.equal(wall.stoppedBy,'obstacle');
const unready=planLightDash({...base,isReady:(x,z)=>z> -50});assert.equal(unready.stoppedBy,'area-not-ready');assert.ok(unready.destination.z> -50);
const hill=planLightDash({...base,groundAt:(x,z)=>z< -20?40:0});assert.equal(hill.stoppedBy,'terrain');assert.ok(hill.destination.z>=-20);
const ray=planLightDash({...base,raycast:()=>({point:{x:10,y:30,z:-40}})});assert.deepEqual(ray.destination,{x:10,y:30,z:-40});
const down=planLightDash({...base,aimPoint:{x:0,y:-40,z:-20}});assert.ok(down.destination.y>=LIGHT_DASH.clearance);assert.equal(down.stoppedBy,'terrain');
for(const fps of [30,60,120]){
 const scene=new THREE.Scene(),position=new THREE.Vector3(0,30,0),state={playing:true,flying:true};let arrivals=0;
 const dash=createLightDash({scene,getState:()=>state,getPosition:()=>position,getAim:()=>({cameraDirection:direction}),groundAt:()=>0,onArrive:p=>{position.copy(p);arrivals++;}});
 assert.ok(dash.start(0).ok);assert.equal(dash.root.visible,true);assert.equal(dash.charging,true);assert.equal(dash.start(10).reason,'cooldown');
 for(let now=0;now<1000;now+=1000/fps)dash.update(now);
 assert.equal(arrivals,1);assert.ok(position.z< -599);assert.equal(dash.root.visible,false);
 dash.dispose();assert.equal(scene.children.length,0);
}
for(const mutation of [{flying:false},{paused:true},{menuOpen:true},{conversationOpen:true},{driving:true},{skyView:true},{playing:false}]){
 const state={playing:true,flying:true};let arrived=false;
 const dash=createLightDash({getState:()=>state,getPosition:()=>origin,getAim:()=>({cameraDirection:direction}),onArrive:()=>arrived=true});
 assert.ok(dash.start(0).ok);Object.assign(state,mutation);dash.update(120);assert.equal(arrived,false);assert.equal(dash.charging,false);assert.equal(dash.root.visible,false);dash.dispose();
}
let barrier=false,arrived=null;
const changing=createLightDash({getState:()=>({playing:true,flying:true}),getPosition:()=>origin,getAim:()=>({cameraDirection:direction}),blockedAt:(x,y,z,r)=>barrier&&Math.abs(z+12)<r,onArrive:p=>arrived=p});
changing.start(0);barrier=true;changing.update(120);assert.ok(arrived.z> -10.81,'cover introduced during charge stops arrival');changing.dispose();
let staleArrival=false;
const stale=createLightDash({getState:()=>({playing:true,flying:true}),getPosition:()=>origin,getAim:()=>({cameraDirection:direction}),onArrive:()=>staleArrival=true});
stale.start(0);stale.update(1000);assert.equal(staleArrival,false);assert.equal(stale.charging,false);stale.dispose();
console.log('PASS white light dash: camera aim, thin walls/terrain/unloaded-area stops, dynamic cover, 30/60/120 FPS, flight/menu cancellation, stale-frame protection and cooldown');
