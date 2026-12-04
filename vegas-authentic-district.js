import * as THREE from './three.module.js';
import {createStripPhotorealMaterials,attachStripMetricAttributes} from './strip-photoreal-materials.js';
import {createPalmFrondGeometry,setPalmFrondTransform} from './strip-palm-fronds.js';
import {createVegasAuthenticPlan} from './vegas-authentic-plan.js';
import {createVegasCollisionIndex} from './vegas-authentic-collision.js';
import {containsAuthenticVegas,hasVegasPlanSourceReplacement} from './vegas-authentic-coverage.js';

export function createAuthenticVegasDistrict(game){
 const plan=createVegasAuthenticPlan(),root=new THREE.Group();root.name='Las Vegas — authored landmark district';game.scene.add(root);
 const materials=new Map(),geometries=new Map(),properties=[],hiddenIds=new Set(),previousVisibility=new Map(),collision=createVegasCollisionIndex(plan),colliders=collision.colliders;
 const matrix=new THREE.Matrix4(),dummy=new THREE.Object3D(),up=new THREE.Vector3(0,1,0);
 let instances=0,triangles=0,next=0,disposed=false,ready=false,lastRevision=-1,lastSize=-1;
 const surfaceLibrary=createStripPhotorealMaterials(game,plan.materials);
 root.visible=false;surfaceLibrary.ready.then(()=>{if(disposed)return;ready=true;root.visible=true;game.authenticVegasReplacementReady=true;if(globalThis.window)globalThis.window.JC_AUTHENTIC_VEGAS_READY=true;replaceSource();globalThis.window?.dispatchEvent?.(new Event('jc-landmark-replacements'));});
 const material=(key,shape)=>{const m=surfaceLibrary.material(key,{frond:shape==='frond'});materials.set(key+':'+shape,m);return m;};
 function geometry(shape){
  if(!geometries.has(shape)){
   // Resort plans use spheres heavily for foliage and small ornaments. A 12x8
   // mesh keeps their silhouettes smooth at gameplay distance while cutting
   // their repeated triangle cost by about 75% versus the former 24x16 mesh.
   const g=shape==='box'?new THREE.BoxGeometry(1,1,1):shape==='sphere'?new THREE.SphereGeometry(1,12,8):shape==='torus'?null:shape==='pyramid'?new THREE.ConeGeometry(Math.SQRT1_2,1,4):shape==='cone'?new THREE.ConeGeometry(1,1,12):new THREE.CylinderGeometry(1,1,1,8);
   if(g)geometries.set(shape,g);return g;
  }return geometries.get(shape);
 }
 for(const property of plan.properties){
  const group=new THREE.Group();group.name=property.name;group.position.fromArray(property.position);group.rotation.y=property.rotation;group.userData.authenticVegas=true;root.add(group);
  const buckets=new Map();
  for(const part of property.parts){
   const fine=part.s==='frond'?true:part.s==='box'?Math.min(...part.d)<.6:part.s==='beam'?part.d[3]<.3:part.s==='sphere'?Math.max(...part.d)<4:part.s==='torus'?part.d[1]<.3:part.d[0]<.3;
   const key=[part.s,part.m,Number(fine),...(part.s==='torus'?part.d:part.s==='taper'?[part.d[2]/part.d[0]]:[])].join(':');if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(part);
  }
  for(const [key,parts]of buckets){
   const first=parts[0],s=first.s;
   const baseGeom=s==='frond'?(geometries.get('frond')||(()=>{const g=createPalmFrondGeometry();geometries.set('frond',g);return g;})()):s==='torus'?new THREE.TorusGeometry(first.d[0],first.d[1],5,64):s==='taper'?new THREE.CylinderGeometry(first.d[2]/first.d[0],1,1,10):geometry(s);
   const geom=baseGeom.clone();if(s!=='frond')attachStripMetricAttributes(geom,parts,s);
   const mesh=new THREE.InstancedMesh(geom,material(first.m,s),parts.length);mesh.name=`${property.name} / ${first.m} / ${s}`;mesh.userData.authenticVegas=true;mesh.userData.vegasFineDetail=key.split(':')[2]==='1';
   for(let i=0;i<parts.length;i++){
    const part=parts[i],d=part.d;dummy.position.fromArray(part.p);dummy.rotation.set(...part.r);dummy.scale.set(1,1,1);
    if(s==='frond'){setPalmFrondTransform(dummy,part);mesh.setMatrixAt(i,dummy.matrix);continue;}
    if(s==='box'||s==='sphere'||s==='pyramid')dummy.scale.fromArray(d);
    else if(s==='torus')dummy.scale.set(1,1,1);
    else if(s==='beam'){const end=new THREE.Vector3(d[0],d[1],d[2]),start=new THREE.Vector3(...part.p),direction=end.clone().sub(start);dummy.position.copy(start).add(end).multiplyScalar(.5);dummy.quaternion.setFromUnitVectors(up,direction.normalize());dummy.scale.set(d[3],d[4],d[3]);}
    else dummy.scale.set(d[0],d[1],d[0]);
    dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   }
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.computeBoundingBox();mesh.castShadow=!mesh.userData.vegasFineDetail;mesh.receiveShadow=true;group.add(mesh);instances+=parts.length;triangles+=(geom.index?.count||geom.getAttribute('position').count)/3*parts.length;
  }
  group.updateWorldMatrix(true,true);const bounds=new THREE.Box3().setFromObject(group),fineDetails=group.children.filter(mesh=>mesh.userData.vegasFineDetail).map(mesh=>({mesh,bounds:new THREE.Box3().setFromObject(mesh)}));properties.push({group,property,bounds,fineDetails});

 }
 // Signs remain small texture planes; the buildings and details are geometry.
 const signs=[];
 if(typeof document!=='undefined')for(const s of plan.signs){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;const c=canvas.getContext('2d');c.clearRect(0,0,1024,128);c.fillStyle='#efdfb3';c.textAlign='center';c.textBaseline='middle';c.font=`${s.font==='script'?'italic ':''}bold 76px ${s.font==='serif'?'Georgia':'Arial'}`;c.fillText(s.text,512,64,1000);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshStandardMaterial({map:texture,transparent:true,alphaTest:.05,side:THREE.DoubleSide,emissive:0xffe0a0,emissiveMap:texture,emissiveIntensity:.05,roughness:.65});m.userData={customTexture:true,vegasArchitecture:true,jcNightIntensity:1.2,jcDayIntensity:.05};
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(s.w,s.h),m);mesh.position.fromArray(s.p);mesh.rotation.y=s.rotation;properties[s.property].group.add(mesh);signs.push(mesh);
 }
 const contains=containsAuthenticVegas;
 const sphereGroup=properties.find(({property})=>property.key==='sphere')?.group;
 function replaceSource(){
  if(!ready)return;
  const revision=game.tileRevision?.()??0;if(lastRevision===revision&&lastSize===game.buildings.size)return;lastRevision=revision;lastSize=game.buildings.size;let changed=false;
  for(const [id,ob]of game.buildings){if(!hasVegasPlanSourceReplacement(id)||ob.userData.vegasResort||ob.userData.authoredLandmark)continue;if(!hiddenIds.has(id))previousVisibility.set(id,ob.visible);ob.visible=false;ob.userData.authenticReplaced=true;ob.userData.vegasReplacedFootprint=true;ob.userData.vegasAuthoredPlanReplacement=true;if(!hiddenIds.has(id))changed=true;hiddenIds.add(id);}
  if(changed)globalThis.window?.dispatchEvent?.(new Event('jc-landmark-replacements'));
 }
 replaceSource();
 function setNight(active){for(const m of materials.values())m.emissiveIntensity=active?m.userData.jcNightIntensity:0;for(const mesh of signs)mesh.material.emissiveIntensity=active?1.2:.05;}
 const api={root,plan,contains,colliders,setNight,hasVisibleSphere:()=>!!(ready&&root.visible&&root.parent&&sphereGroup?.visible),surfaceLibrary,ready:surfaceLibrary.ready,update(now){if(disposed||now<next)return;next=now+500;surfaceLibrary.update(now);replaceSource();for(const {group,bounds,fineDetails}of properties){const distance=bounds.distanceToPoint(game.camera.position);group.visible=distance<6500||!!game.skyViewActive;const detailDistance=game.lowGpu?300:game.mobileMap?900:2400;for(const mesh of group.children)if(!mesh.userData.vegasFineDetail)mesh.visible=true;for(const detail of fineDetails)detail.mesh.visible=detail.bounds.distanceToPoint(game.camera.position)<detailDistance;}},blockedAt(x,y,z,r=1.2){return collision.blockedAt(x,y,z,r);},stats:()=>({properties:plan.properties.length-1,physicalParts:instances,triangles:Math.round(triangles),drawBatches:root.children.reduce((n,g)=>n+g.children.length,0),replacedSourceBuildings:hiddenIds.size,coverage:'34 authored resorts: Mandalay Bay to The STRAT',representation:plan.note,surfaces:surfaceLibrary.stats()}),dispose(){disposed=true;game.authenticVegasReplacementReady=false;if(globalThis.window)globalThis.window.JC_AUTHENTIC_VEGAS_READY=false;for(const [id,wasVisible]of previousVisibility){const ob=game.buildings.get(id);if(!ob?.userData.vegasAuthoredPlanReplacement)continue;ob.visible=wasVisible;delete ob.userData.authenticReplaced;delete ob.userData.vegasReplacedFootprint;delete ob.userData.vegasAuthoredPlanReplacement;}globalThis.window?.dispatchEvent?.(new Event('jc-landmark-replacements'));root.removeFromParent();const gs=new Set(),ms=new Set();root.traverse(mesh=>{if(mesh.geometry)gs.add(mesh.geometry);for(const m of Array.isArray(mesh.material)?mesh.material:mesh.material?[mesh.material]:[])ms.add(m);});for(const g of new Set([...gs,...geometries.values()]))g.dispose();for(const m of ms)if(!m.userData.stripPhotorealSurface){m.map?.dispose();m.dispose();}surfaceLibrary.dispose();}};
 return api;
}
