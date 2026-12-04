import * as THREE from './three.module.js';

// A finite set of mesh batches feeds the street-level sun depth map. Instanced
// architecture counts as a batch, while its full triangle cost still counts.
export function createCityContactShadows(game,{mapSize=game.graphicsQuality==='hd'?2048:1024,radius=135,maxCasters=72,maxTriangles=180000,maxAuthoredGroups=4,maxFrondCasters=4,maxInstancesPerBatch=2400,interval=220}={}){
 const {scene,renderer}=game,disabled=reason=>({update(){},stats:()=>({enabled:false,casters:0,reason}),dispose(){}});
 if(renderer.isCPURenderer||game.lowGpu||game.mobileMap||!renderer.shadowMap)return disabled('Reduced graphics profile');
 const sun=scene.children.find(o=>o.isDirectionalLight);if(!sun)return disabled('No directional sunlight');
 scene.updateMatrixWorld(true);sun.target.updateMatrixWorld(true);
 const previous={enabled:renderer.shadowMap.enabled,type:renderer.shadowMap.type,autoUpdate:renderer.shadowMap.autoUpdate,needsUpdate:renderer.shadowMap.needsUpdate,castShadow:sun.castShadow,position:sun.position.clone(),target:sun.target};
 previous.shadow={camera:sun.shadow.camera.clone(),mapSize:sun.shadow.mapSize.clone(),bias:sun.shadow.bias,normalBias:sun.shadow.normalBias,radius:sun.shadow.radius,autoUpdate:sun.shadow.autoUpdate,needsUpdate:sun.shadow.needsUpdate,map:sun.shadow.map};
 const target=new THREE.Object3D(),direction=sun.getWorldPosition(new THREE.Vector3()).sub(sun.target.getWorldPosition(new THREE.Vector3())),center=new THREE.Vector3(),last=new THREE.Vector3(Infinity,Infinity,Infinity),sphere=new THREE.Sphere();
 if(direction.lengthSq()<1e-9)direction.set(-.25,1,.35);direction.normalize();
 const originalCasters=new Map(),originalReceivers=new Map(),active=new Set(),lastStates=new Map(),boundStamps=new WeakMap();
 let next=0,scans=0,disposed=false,lastLighting='',lastRevision,knownRoot,estimatedTriangles=0,authoredBatches=0,frondBatches=0,instancedBatches=0,authoredGroups=0,rejectedOversize=0;
 target.name='Local sun shadow target';scene.add(target);sun.target=target;sun.castShadow=true;sun.shadow.map=null;sun.shadow.mapSize.set(mapSize,mapSize);sun.shadow.bias=-.00012;sun.shadow.normalBias=.08;sun.shadow.radius=2;
 Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:1,far:1600});sun.shadow.camera.updateProjectionMatrix();sun.shadow.autoUpdate=false;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const materialsOf=mesh=>Array.isArray(mesh.material)?mesh.material:[mesh.material];
 function authoredGroup(mesh){for(let p=mesh.parent;p;p=p.parent)if(p.userData.authenticVegas)return p;return mesh.userData.authenticVegas?mesh:null;}
 function isBuilding(mesh){for(let p=mesh;p;p=p.parent)if(p.userData.vegasResort||p.userData.buildingId)return true;return false;}
 function visible(mesh){for(let p=mesh;p;p=p.parent)if(!p.visible)return false;return true;}
 function stamp(mesh){return [mesh.geometry.uuid,mesh.geometry.getAttribute('position')?.version||0,mesh.isInstancedMesh?mesh.instanceMatrix.version:0,mesh.isInstancedMesh?mesh.count:1].join(':');}
 function distanceTo(mesh){
  const key=stamp(mesh);
  if(mesh.isInstancedMesh){if(!mesh.boundingSphere||boundStamps.get(mesh)!==key)mesh.computeBoundingSphere();sphere.copy(mesh.boundingSphere);}
  else{if(!mesh.geometry.boundingSphere||boundStamps.get(mesh)!==key)mesh.geometry.computeBoundingSphere();sphere.copy(mesh.geometry.boundingSphere);}
  boundStamps.set(mesh,key);sphere.applyMatrix4(mesh.matrixWorld);return Math.max(0,center.distanceTo(sphere.center)-sphere.radius);
 }
 function materialStamp(mesh){return materialsOf(mesh).map(m=>m?[m.uuid,m.version,m.visible,m.transparent,m.opacity,m.side,m.alphaTest,m.map?.uuid,m.map?.version,m.alphaMap?.uuid,m.alphaMap?.version,m.displacementMap?.uuid,m.displacementMap?.version].join(':'):'none').join('|');}
 function invalidate(){next=-Infinity;}
 const events=globalThis.window;for(const event of ['jc-tiles-loaded','jc-roads-loaded','jc-landmark-replacements'])events?.addEventListener?.(event,invalidate);
 function update(now=0){
  if(disposed)return;const revision=game.tileRevision?.(),root=game.authenticDistrict?.root;
  if(revision!==lastRevision||root!==knownRoot){next=-Infinity;knownRoot=root;}
  if(now<next)return;next=now+interval;center.copy(game.controls?.target||game.camera.position);
  const rows=[],present=new Set(),receivers=new Set(),groupDistance=new Map();scene.updateMatrixWorld(true);rejectedOversize=0;
  scene.traverse(mesh=>{
   if(!mesh.isMesh||!mesh.geometry)return;
   const materials=materialsOf(mesh),group=authoredGroup(mesh);
   // Instanced far-city proxies retain their prior receiver settings. Authored
   // architecture and ordinary physical meshes can receive the local map.
   if((!mesh.isInstancedMesh||group)&&materials.some(m=>m?.isMeshStandardMaterial||m?.isMeshPhysicalMaterial)){
    receivers.add(mesh);if(!originalReceivers.has(mesh))originalReceivers.set(mesh,mesh.receiveShadow);mesh.receiveShadow=true;
   }
   const building=isBuilding(mesh),managed=group||building||mesh.castShadow||originalCasters.has(mesh);if(!managed)return;
   present.add(mesh);if(!originalCasters.has(mesh))originalCasters.set(mesh,mesh.castShadow);mesh.castShadow=false;
   const cutout=/\/ frond$/.test(mesh.name)||materials.some(m=>m?.userData?.foliage||m?.alphaTest>.1&&m.side===THREE.DoubleSide);
   const sign=mesh.userData.vegasSign||mesh.geometry.type==='PlaneGeometry'&&materials.some(m=>m?.transparent&&m.alphaTest>0);
   if(sign||!visible(mesh)||materials.some(m=>m?.userData?.architecturalGlass)||materials.every(m=>!m||m.visible===false||m.transparent&&m.opacity<.5&&m.alphaTest<=0))return;
   if(group&&mesh.userData.vegasFineDetail&&!cutout)return;
   if(cutout&&!materials.some(m=>m?.alphaTest>0&&(m.map||m.alphaMap)))return;
   const instances=mesh.isInstancedMesh?mesh.count:1,triangles=Math.ceil((mesh.geometry.index?.count||mesh.geometry.getAttribute('position')?.count||0)/3*instances);
   if(instances>maxInstancesPerBatch||triangles>maxTriangles){rejectedOversize++;return;}
   const distance=distanceTo(mesh);if(distance>(cutout?Math.min(radius,100):radius*1.7))return;
   if(group)groupDistance.set(group,Math.min(groupDistance.get(group)??Infinity,distance));rows.push({mesh,group,distance,triangles,cutout});
  });
  // Restore objects as soon as streaming removes them, so retained references
  // do not accumulate and detached assets do not keep controller-owned flags.
  let removedActive=false;for(const [mesh,value]of originalCasters)if(!present.has(mesh)){if(active.has(mesh))removedActive=true;mesh.castShadow=value;originalCasters.delete(mesh);active.delete(mesh);lastStates.delete(mesh);}
  for(const [mesh,value]of originalReceivers)if(!receivers.has(mesh)){mesh.receiveShadow=value;originalReceivers.delete(mesh);}
  const allowedGroups=new Set([...groupDistance].sort((a,b)=>a[1]-b[1]).slice(0,maxAuthoredGroups).map(([group])=>group));
  rows.sort((a,b)=>Number(b.cutout)-Number(a.cutout)||a.distance-b.distance||a.triangles-b.triangles);
  const chosen=[],groups=new Set();let triangles=0,fronds=0;
  if(sun.visible&&sun.intensity>.005)for(const row of rows){
   if(chosen.length>=maxCasters)break;if(row.group&&!allowedGroups.has(row.group)||row.cutout&&fronds>=maxFrondCasters||triangles+row.triangles>maxTriangles)continue;
   chosen.push(row);triangles+=row.triangles;if(row.cutout)fronds++;if(row.group)groups.add(row.group);
  }
  let changed=removedActive||chosen.length!==active.size||chosen.some(row=>!active.has(row.mesh));active.clear();
  for(const {mesh}of chosen){
   mesh.castShadow=true;active.add(mesh);const key=stamp(mesh)+':'+materialStamp(mesh),prior=lastStates.get(mesh);
   if(!prior||prior.key!==key||!prior.matrix.equals(mesh.matrixWorld))changed=true;
   if(prior){prior.key=key;prior.matrix.copy(mesh.matrixWorld);}else lastStates.set(mesh,{key,matrix:mesh.matrixWorld.clone()});
  }
  for(const mesh of lastStates.keys())if(!active.has(mesh))lastStates.delete(mesh);
  estimatedTriangles=triangles;authoredGroups=groups.size;frondBatches=fronds;authoredBatches=chosen.filter(row=>row.group).length;instancedBatches=chosen.filter(row=>row.mesh.isInstancedMesh).length;
  const moved=center.distanceToSquared(last)>.25,lighting=sun.color.getHex()+':'+sun.intensity+':'+sun.visible;
  target.position.copy(center);target.updateMatrixWorld(true);sun.position.copy(center).addScaledVector(direction,700);sun.updateMatrixWorld(true);sun.castShadow=sun.visible&&sun.intensity>.005;
  if(moved||changed||lastLighting!==lighting||revision!==lastRevision){renderer.shadowMap.needsUpdate=true;sun.shadow.needsUpdate=true;last.copy(center);lastLighting=lighting;lastRevision=revision;}scans++;
 }
 update();
 return {update,sun,stats:()=>({enabled:true,casters:active.size,maxCasters,triangles:estimatedTriangles,maxTriangles,authoredBatches,authoredGroups,maxAuthoredGroups,frondBatches,maxFrondCasters,instancedBatches,maxInstancesPerBatch,rejectedOversize,mapSize,radius,scans,source:'bounded sun depth map; native instancing and alpha-tested foliage'}),dispose(){
  if(disposed)return;disposed=true;for(const event of ['jc-tiles-loaded','jc-roads-loaded','jc-landmark-replacements'])events?.removeEventListener?.(event,invalidate);
  for(const [mesh,value]of originalCasters)mesh.castShadow=value;for(const [mesh,value]of originalReceivers)mesh.receiveShadow=value;
  renderer.shadowMap.enabled=previous.enabled;renderer.shadowMap.type=previous.type;renderer.shadowMap.autoUpdate=previous.autoUpdate;renderer.shadowMap.needsUpdate=previous.needsUpdate;
  sun.castShadow=previous.castShadow;sun.position.copy(previous.position);sun.target=previous.target;target.removeFromParent();if(sun.shadow.map!==previous.shadow.map)sun.shadow.map?.dispose();sun.shadow.map=previous.shadow.map;
  sun.shadow.camera.copy(previous.shadow.camera);sun.shadow.mapSize.copy(previous.shadow.mapSize);for(const key of ['bias','normalBias','radius','autoUpdate','needsUpdate'])sun.shadow[key]=previous.shadow[key];
  originalCasters.clear();originalReceivers.clear();lastStates.clear();active.clear();
 }};
}
