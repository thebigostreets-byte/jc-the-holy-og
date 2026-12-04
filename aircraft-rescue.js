import * as THREE from './three.module.js';

// Rare, bounded aircraft emergencies: one small shared-material model and no
// per-frame allocations. Players can intercept the aircraft or reach it just
// after impact to save its crew.
export function createAircraftRescue({scene,airport,onStatus=()=>{},random=Math.random}={}){
 let elapsed=0,nextCheck=240,incident=null,disposed=false;
 const geometry={body:new THREE.CylinderGeometry(.46,.72,18,8),wing:new THREE.BoxGeometry(3.2,.24,24),tail:new THREE.BoxGeometry(2.8,.2,7),fin:new THREE.BoxGeometry(.2,3,3.4),mark:new THREE.BoxGeometry(1,.4,3.5),smoke:new THREE.ConeGeometry(1.1,4,7)};
 const materials={body:new THREE.MeshStandardMaterial({color:0xbcc9d3,metalness:.35,roughness:.58}),mark:new THREE.MeshStandardMaterial({color:0xc93c31,emissive:0x40100b,emissiveIntensity:.4}),smoke:new THREE.MeshBasicMaterial({color:0x272b30,transparent:true,opacity:.72})};
 function makePlane(){
  const root=new THREE.Group();root.name='Rare distressed passenger aircraft';
  const add=(name,g,m,p,r)=>{const mesh=new THREE.Mesh(g,m);mesh.name=name;mesh.position.set(...p);if(r)mesh.rotation.set(...r);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);return mesh;};
  add('aircraft fuselage',geometry.body,materials.body,[0,0,0],[0,0,Math.PI/2]);
  add('aircraft wings',geometry.wing,materials.body,[0,-.15,0]);
  add('aircraft tailplane',geometry.tail,materials.body,[-8,.5,0]);
  add('aircraft tail fin',geometry.fin,materials.body,[-7,1.5,0]);
  add('distress tail marking',geometry.mark,materials.mark,[-7,2,0]);
  const smoke=add('distress smoke',geometry.smoke,materials.smoke,[-4,-3,0],[Math.PI,0,0]);smoke.scale.set(1,3,1);
  return root;
 }
 function start(){
  const from={x:airport.x-720,z:airport.z-420,y:airport.y+520},to={x:airport.x,z:airport.z,y:airport.y+12};
  const plane=makePlane();plane.position.set(from.x,from.y,from.z);scene.add(plane);
  incident={plane,from,to,age:0,phase:'distress',crashAt:58,cleanupAt:0};onStatus('RARE MAYDAY · passenger aircraft inbound near Harry Reid Airport · intercept it to save the crew');
 }
 function finish(saved){if(!incident)return;scene.remove(incident.plane);incident=null;onStatus(saved?'AIRCRAFT CREW RESCUED · rare airport emergency complete':'');}
 function update(dt,player){
  if(disposed)return;
  elapsed+=Math.max(0,Math.min(.1,Number(dt)||0));
  if(!incident&&elapsed>=nextCheck){nextCheck=elapsed+60;if(random()<.025)start();}
  if(!incident)return;
  const event=incident;event.age+=Math.max(0,Math.min(.1,Number(dt)||0));
  const progress=Math.min(1,event.age/event.crashAt),ease=progress*progress*(3-2*progress);
  event.plane.position.set(THREE.MathUtils.lerp(event.from.x,event.to.x,ease),THREE.MathUtils.lerp(event.from.y,event.to.y,ease),THREE.MathUtils.lerp(event.from.z,event.to.z,ease));
  event.plane.rotation.z=-.15-.28*progress;event.plane.rotation.x=Math.sin(event.age*2.4)*.045;
  if(progress>=1&&event.phase==='distress'){event.phase='crashed';event.cleanupAt=event.age+90;event.plane.rotation.z=-.05;onStatus('AIRCRAFT DOWN · crew still waiting · reach the wreck within 90 seconds to rescue them');}
  if(player&&event.plane.position.distanceTo(player)<(event.phase==='crashed'?58:42)){finish(true);return;}
  if(event.phase==='crashed'&&event.age>=event.cleanupAt)finish(false);
 }
 return {update,get active(){return !!incident;},get phase(){return incident?.phase||'idle';},get position(){return incident?.plane.position||null;},dispose(){disposed=true;if(incident)scene.remove(incident.plane);for(const value of Object.values(geometry))value.dispose();for(const value of Object.values(materials))value.dispose();incident=null;}};
}
