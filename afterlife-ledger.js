import * as THREE from './three.module.js';
const KEY='jc-afterlife-v1';
const nonnegative=value=>Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.trunc(Number(value)||0)));

// Counters represent the full queue. Only a small recent ledger is retained;
// no mesh or per-soul array grows with the number of deaths.
export function createAfterlifeLedger(storage){
 if(storage===undefined)try{storage=globalThis.localStorage;}catch{storage=null;}

 let saved=null;try{saved=JSON.parse(storage?.getItem(KEY)||'null');}catch{}
 const state={deaths:nonnegative(saved?.deaths),deductions:nonnegative(saved?.deductions),waitingHeaven:nonnegative(saved?.waitingHeaven),waitingHell:nonnegative(saved?.waitingHell),admitted:nonnegative(saved?.admitted),redeemed:nonnegative(saved?.redeemed),gateOpen:false,recent:Array.isArray(saved?.recent)?saved.recent.slice(-40):[]};
 function persist(){try{storage?.setItem(KEY,JSON.stringify({...state,gateOpen:false}));}catch{}}
 function read(){return {...state,recent:[...state.recent]};}
 function recordDeath({victim={},killer='unknown'}={}){
  const alignment=victim.faction==='demon'||victim.allegiance==='satanic'?'hell':'heaven';
  const deduction=alignment==='heaven'?5:2;
  state.deaths++;state.deductions+=deduction;
  if(alignment==='heaven'){
   if(state.gateOpen)state.admitted++;else state.waitingHeaven++;
  }else state.waitingHell++;
  state.recent.push({name:String(victim.name||'Unknown soul').slice(0,60),alignment,killer:String(killer).slice(0,60),deduction,at:Date.now()});
  if(state.recent.length>40)state.recent.shift();persist();return {alignment,deduction,...read()};
 }
 function openGate(){state.gateOpen=true;const admitted=state.waitingHeaven;state.admitted+=admitted;state.waitingHeaven=0;persist();return {admitted,...read()};}
 function closeGate(){state.gateOpen=false;persist();return read();}
 function redeemSoul(){if(!state.waitingHell)return null;state.waitingHell--;state.redeemed++;if(state.gateOpen)state.admitted++;else state.waitingHeaven++;persist();return read();}
 return {recordDeath,openGate,closeGate,redeemSoul,read};
}

export function createHeavenGateVisual(scene,groundAt){
 const group=new THREE.Group();group.name='Heaven Gate · bounded visible souls';group.visible=false;scene.add(group);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(2.3,.14,10,40),new THREE.MeshStandardMaterial({color:0xffd67b,emissive:0xffb547,emissiveIntensity:.75,metalness:.65,roughness:.28}));ring.position.y=2.5;group.add(ring);
 const geometry=new THREE.SphereGeometry(.14,6,6),material=new THREE.MeshBasicMaterial({color:0xc7d7ff,transparent:true,opacity:.74,depthWrite:false});
 const souls=new THREE.InstancedMesh(geometry,material,12),dummy=new THREE.Object3D();souls.count=0;group.add(souls);
 return {
  show(position){group.position.set(position.x,groundAt(position.x,position.z),position.z);group.visible=true;},
  hide(){group.visible=false;},
  update(now,pending){if(!group.visible)return;ring.rotation.z=Math.sin(now*.0006)*.035;souls.count=Math.min(12,Math.max(0,pending));for(let i=0;i<souls.count;i++){const angle=i*2.3999632297+now*.00025,radius=.8+(i%4)*.25;dummy.position.set(Math.cos(angle)*radius,1+Math.sin(now*.001+i)*.3+(i%4)*.43,Math.sin(angle)*radius);dummy.scale.setScalar(1);dummy.updateMatrix();souls.setMatrixAt(i,dummy.matrix);}if(souls.count)souls.instanceMatrix.needsUpdate=true;},
  dispose(){scene.remove(group);ring.geometry.dispose();ring.material.dispose();geometry.dispose();material.dispose();}
 };
}
