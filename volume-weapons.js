import * as THREE from './three.module.js';
import {surfaceMaterial} from './volume-surfaces.js';
import {loadPremiumSurfaceTextures,applyPremiumWeaponSurface} from './premium-surfaces.js';

// Local Y coordinate where the character's fingers close around each prop.
// The rig root is placed at that hand point; keeping geometry around a generic
// center made the long rod float through the hand and left the sling hanging
// from its pouch instead of its cords.
export const WEAPON_GRIP_POINT_Y=Object.freeze({
  sidearm:-.15,rod:.25,sword:.64,sling:.49,peterSword:.48,edenSword:.48,ark:-.06,pitchfork:-.30
});

// Cutout maps are intentionally loaded on first selection. The simple, real
// geometry below is immediately usable while the photoreal skin downloads.
const SKINS={
  pitchfork:{src:null,height:2.3,material:8},
  rod:{src:'./weapon-art/rod.webp',height:1.85,material:6},
  sword:{src:'./weapon-art/divine-sword.webp',height:1.62,material:7},
  sidearm:{src:null,height:.5,material:8},
  ark:{src:'./weapon-art/ark-relic.webp',height:.72,material:7},
  sling:{src:'./weapon-art/david-sling.webp',height:1.06,material:6},
  peterSword:{src:'./weapon-art/peter-short-sword.webp',height:1.25,material:8},
  edenSword:{src:'./weapon-art/sword-of-eden.webp',height:1.68,material:7}
};

export const WEAPON_IDS=Object.freeze(Object.keys(SKINS));


export const WEAPON_SURFACE_REGIONS=Object.freeze(['steel','gold','wood','infernal']);
const weaponSurfaceTasks=new Map();
// Authoring provides four photographic materials. Crop them into independent
// padded images once; their mipmaps can never sample a neighboring atlas cell.
export function loadWeaponSurfaceTextures({url='./weapon-art/weapon-materials-v2.webp',cell=globalThis.JC_LOW_GPU||globalThis.matchMedia?.('(pointer:coarse)').matches?256:512}={}){
 cell=cell<=256?256:512;const key=url+':'+cell;if(weaponSurfaceTasks.has(key))return weaponSurfaceTasks.get(key);
 const task=new Promise((resolve,reject)=>{
  const image=new Image(),timer=setTimeout(()=>{image.onload=image.onerror=null;reject(Error('Weapon material atlas timed out'));},12000);
  image.onerror=()=>{clearTimeout(timer);reject(Error('Weapon material atlas unavailable'));};
  image.onload=()=>{clearTimeout(timer);const maps=[];try{
   if(image.width<64||image.height<64||image.width%2||image.height%2)throw Error('Invalid weapon material atlas dimensions');
   for(let i=0;i<4;i++){
    const width=image.width/2,height=image.height/2,gutter=Math.max(2,Math.min(width,height)*.025),canvas=document.createElement('canvas');canvas.width=canvas.height=cell;
    const context=canvas.getContext('2d');if(!context)throw Error('Weapon material canvas unavailable');
    context.drawImage(image,i%2*width+gutter,Math.floor(i/2)*height+gutter,width-2*gutter,height-2*gutter,0,0,cell,cell);
    const map=new THREE.CanvasTexture(canvas);map.name='Weapon '+WEAPON_SURFACE_REGIONS[i];map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=cell===256?1:4;map.userData.weaponSurface=WEAPON_SURFACE_REGIONS[i];maps.push(map);
   }resolve(maps);
  }catch(error){maps.forEach(map=>map.dispose());reject(error);}};image.src=url;
 });weaponSurfaceTasks.set(key,task);task.catch(()=>weaponSurfaceTasks.delete(key));return task;
}
export function applyWeaponSurfaceMaps(materials,maps){
 if(!Array.isArray(maps)||maps.length!==4||maps.some(map=>!map?.isTexture))throw Error('Four valid weapon material maps are required.');
 const recipes={steel:{roughness:.3,metalness:.88,bumpScale:.0006},gold:{roughness:.24,metalness:.92,bumpScale:.0005},wood:{roughness:.78,metalness:.02,bumpScale:.0018},infernal:{roughness:.34,metalness:.84,bumpScale:.0008}};
 WEAPON_SURFACE_REGIONS.forEach((region,index)=>{const material=materials[region];if(!material)return;applyPremiumWeaponSurface(material,maps[index],recipes[region]);material.userData.weaponSurface=region;});return materials;
}

export function createWeaponProps(parent,{faction='jc',loadSurfaces=null,lightScene=null}={}){
 const root=new THREE.Group();root.name='bevelled PBR weapon models';root.position.set(.56,1.13,.17);parent.add(root);
 let disposed=false;
 // Light visibility changes alter NUM_POINT_LIGHTS in every city material.
 // Retain these two slots in the scene, copying the hidden weapon's transform
 // and returning zero intensity whenever its model/character is hidden.
 const lightHolder=new THREE.Object3D();lightHolder.name='Pooled weapon lighting';lightHolder.matrixAutoUpdate=false;
 function sceneForLights(){if(lightScene)return lightScene;for(let object=parent;object;object=object.parent)if(object.isScene)return object;return null;}
 function attachLights(){const scene=sceneForLights();if(scene&&lightHolder.parent!==scene)scene.add(lightHolder);else if(!lightHolder.parent)root.add(lightHolder);}
 const updateLightWorld=lightHolder.updateMatrixWorld;
 lightHolder.updateMatrixWorld=function(force){
  if(this.parent&&this.parent!==root){root.updateWorldMatrix(true,false);this.parent.updateWorldMatrix(true,false);this.matrix.copy(this.parent.matrixWorld).invert().multiply(root.matrixWorld);this.matrixWorldNeedsUpdate=true;}
  return updateLightWorld.call(this,force);
 };
 function gateLight(light){let intensity=light.intensity;Object.defineProperty(light,'intensity',{enumerable:true,configurable:true,get(){let connected=false;for(let object=root;object;object=object.parent){if(!object.visible)return 0;if(object===lightHolder.parent)connected=true;}return disposed||!connected?0:intensity;},set(value){intensity=value;}});lightHolder.add(light);return light;}
 const energyGlow=gateLight(new THREE.PointLight(0xffc95d,0,2.5,2));energyGlow.name='intermittent weapon glow';energyGlow.position.set(0,0,.24);attachLights();
 const materials={wood:surfaceMaterial(6,0xffffff,{pbr:true}),gold:surfaceMaterial(7,0xffe2a0,{pbr:true}),steel:surfaceMaterial(8,0xb6bec6,{pbr:true}),infernal:surfaceMaterial(8,0x8d2530,{pbr:true}),polymer:new THREE.MeshStandardMaterial({color:0x181b1e,roughness:.82,metalness:0})};
 const surfacesReady=loadSurfaces||globalThis.document?Promise.resolve().then(()=>loadSurfaces?loadSurfaces():loadWeaponSurfaceTextures()).then(maps=>{if(disposed)return false;applyWeaponSurfaceMaps(materials,maps);root.userData.weaponSurfacesReady=true;return true;}).catch(async error=>{
  if(disposed||!globalThis.document)return false;
  console.warn('Weapon material fallback',error.message);try{const maps=await loadPremiumSurfaceTextures();if(disposed)return false;applyPremiumWeaponSurface(materials.gold,maps[3]);applyPremiumWeaponSurface(materials.steel,maps[1]);applyPremiumWeaponSurface(materials.polymer,maps[2],{roughness:.82,metalness:0,bumpScale:.001});root.userData.premiumSurfacesReady=true;}catch{}return false;
 }):Promise.resolve(false);
 // Chamfers catch moving reflections at the slide, guards and blade edges.
 const bevelBox=(w,h,d,r=.008)=>{const s=new THREE.Shape(),x=w/2-r,y=h/2-r;s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:r,bevelThickness:r});g.translate(0,0,-d/2+r);return g;};
 const blade=(w,h)=>{const s=new THREE.Shape();s.moveTo(-w*.5,h*.5);s.lineTo(w*.5,h*.5);s.lineTo(w*.44,-h*.30);s.lineTo(0,-h*.5);s.lineTo(-w*.44,-h*.30);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.008,bevelThickness:.013});g.translate(0,0,-.006);return g;};
 const forms={},fallbacks={},art={},textures=new Map();
 const add=(g,geometry,material,x=0,y=0,z=0,name='')=>{const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);if(name)m.name=name;g.add(m);return m;};
 const wood=materials.wood,gold=materials.gold,steel=materials.steel;
 const materialById=id=>id==='rod'||id==='sling'?wood:id==='sidearm'||id==='peterSword'?steel:gold;
 const cylinderBetween=(g,a,b,r,mat,segments=8)=>{const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),direction=end.clone().sub(start);const mesh=add(g,new THREE.CylinderGeometry(r*.82,r,direction.length(),segments),mat);mesh.position.copy(start.add(end).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());return mesh;};
 const tube=(g,points,radius,mat,segments=32)=>add(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),segments,radius,7,false),mat);
 const torus=(g,x,y,z,r,mat)=>{const mesh=add(g,new THREE.TorusGeometry(r,.012,5,12),mat,x,y,z);mesh.rotation.x=Math.PI/2;return mesh;};

 for(const id of Object.keys(SKINS)){forms[id]=new THREE.Group();forms[id].name=`${id} 3D weapon`;forms[id].userData.aimBasePosition=new THREE.Vector3();forms[id].visible=false;root.add(forms[id]);fallbacks[id]=new THREE.Group();fallbacks[id].name='lightweight 3D fallback';forms[id].add(fallbacks[id]);}

 // Rod of God: bent wood shaft and brass ferrules.
 tube(fallbacks.rod,[[0,-.91,0],[-.055,-.56,0],[-.012,-.18,0],[.018,.2,0],[.005,.58,0],[.08,.91,0]],.043,wood,28);
 for(const y of [-.68,.48,.82])torus(fallbacks.rod,0,y,.005,.065,gold);
 // Main divine sword: bevelled blade plus a real crossguard, grip and pommel.
 add(fallbacks.sword,blade(.13,1.2),steel,0,-.28,0,'bevelled steel blade');
 add(fallbacks.sword,bevelBox(.43,.075,.12),gold,0,.38,0,'gold crossguard');
 add(fallbacks.sword,new THREE.CylinderGeometry(.047,.052,.43,8),wood,0,.64,0,'grip');
 add(fallbacks.sword,new THREE.SphereGeometry(.085,10,8),gold,0,.9,0,'pommel');
 // Sidearm remains fully 3D and serves as its own fallback.
 add(fallbacks.sidearm,bevelBox(.13,.14,.43),steel,0,0,.08,'sidearm slide');
 add(fallbacks.sidearm,bevelBox(.1,.23,.13),materials.polymer,0,-.15,-.05,'sidearm grip');
 const sidearmMuzzle=add(fallbacks.sidearm,new THREE.CylinderGeometry(.06,.06,.15,8),steel,0,.02,.29,'sidearm barrel');
 sidearmMuzzle.rotation.x=Math.PI/2;
 // Visible barrel bore, sights, trigger guard and slide serrations stay real 3D.
 const darkSteel=new THREE.MeshStandardMaterial({color:0x1d2024,roughness:.68,metalness:.72});
 const bore=add(fallbacks.sidearm,new THREE.CircleGeometry(.039,12),darkSteel,0,.02,.369,'dark barrel bore');
 add(fallbacks.sidearm,new THREE.BoxGeometry(.025,.035,.035),darkSteel,0,.091,.25,'front sight');
 add(fallbacks.sidearm,new THREE.BoxGeometry(.06,.03,.028),darkSteel,0,.09,-.105,'rear sight');
 const guard=add(fallbacks.sidearm,new THREE.TorusGeometry(.075,.009,4,12),steel,0,-.092,.10,'trigger guard');guard.rotation.y=Math.PI/2;guard.scale.y=.72;
 const grooves=new THREE.InstancedMesh(new THREE.BoxGeometry(.008,.065,.008),darkSteel,8),grooveMatrix=new THREE.Matrix4();grooves.name='instanced slide serrations';
 for(let i=0;i<8;i++){grooveMatrix.makeTranslation(i<4?-.068:.068,.012,-.08+(i%4)*.024);grooves.setMatrixAt(i,grooveMatrix);}fallbacks.sidearm.add(grooves);
 const muzzleFlash=new THREE.Mesh(new THREE.SphereGeometry(.105,8,6),new THREE.MeshBasicMaterial({color:0xffd36b,toneMapped:false,transparent:true,opacity:.95,depthWrite:false}));
 muzzleFlash.position.set(0,.02,.4);muzzleFlash.visible=false;muzzleFlash.name='brief non-graphic muzzle flash';fallbacks.sidearm.add(muzzleFlash);
 const muzzleLight=gateLight(new THREE.PointLight(0xffa43c,0,2.2,2));muzzleLight.name='Pooled weapon muzzle light';muzzleLight.position.copy(muzzleFlash.position);muzzleLight.position.y-=WEAPON_GRIP_POINT_Y.sidearm;let muzzleFlashUntil=0;
 // Satan's pitchfork keeps all three prongs in real, lightweight geometry.
 const fork=fallbacks.pitchfork,infernal=materials.infernal;
 cylinderBetween(fork,[0,-1.15,0],[0,.65,0],.035,infernal,10);
 cylinderBetween(fork,[-.27,.55,0],[.27,.55,0],.035,infernal,8);
 for(const x of [-.27,0,.27]){
  cylinderBetween(fork,[x,.55,0],[x,x===0?1.05:.96,0],.027,infernal,8);
  add(fork,new THREE.ConeGeometry(.047,.22,8),infernal,x,x===0?1.16:1.07,0,'pitchfork prong');
 }
 for(const y of [-.58,-.43,-.28])torus(fork,0,y,0,.046,gold);
 // Ark relic: chest body, lid, feet, and carry poles with photographic relief.
 add(fallbacks.ark,new THREE.BoxGeometry(.82,.45,.38),gold,0,-.08,0,'ark chest');
 add(fallbacks.ark,new THREE.BoxGeometry(.88,.12,.43),gold,0,.205,0,'ark lid');
 for(const x of [-.35,.35]){add(fallbacks.ark,new THREE.BoxGeometry(.09,.18,.12),gold,x,-.37,0,'foot');add(fallbacks.ark,new THREE.CylinderGeometry(.035,.035,.88,8),wood,x*1.28,-.06,.02,'carry pole');}
 for(const x of [-.19,.19]){const cherub=add(fallbacks.ark,new THREE.SphereGeometry(.11,8,6),gold,x,.39,0,'cherub');cherub.scale.set(.65,1.7,.55);}
 // David's sling: braided cord runs and a shaped pouch.
 tube(fallbacks.sling,[[-.27,.49,0],[-.18,.35,0],[-.2,.08,0],[-.13,-.23,0],[-.02,-.35,0]],.025,wood,24);
 tube(fallbacks.sling,[[.27,.49,0],[.18,.35,0],[.2,.08,0],[.13,-.23,0],[.02,-.35,0]],.025,wood,24);
 add(fallbacks.sling,new THREE.SphereGeometry(.15,12,8),wood,0,-.36,0,'sling pouch').scale.set(1.4,.48,.38);
 // Peter's Roman short sword and Sword of Eden have distinct silhouettes.
 for(const [id,bladeW,bladeH,guardW,gripH,bladeMat,guardMat] of [
   ['peterSword',.18,.67,.28,.27,steel,steel],['edenSword',.14,1.04,.5,.37,steel,gold]
 ]){
   const f=fallbacks[id];add(f,blade(bladeW,bladeH+.15),bladeMat,0,-.2,0,'bevelled blade');add(f,bevelBox(guardW,.07,.1),guardMat,0,.27,0,'guard');add(f,new THREE.CylinderGeometry(.045,.05,gripH,12),wood,0,.48,0,'grip');add(f,new THREE.SphereGeometry(.07,14,10),guardMat,0,.48+gripH/2+.04,0,'pommel');
 }

 function loadSkin(id){
  const spec=SKINS[id];if(!root.userData.useCutoutSkins||!spec?.src||textures.has(id)||typeof document==='undefined')return;
  textures.set(id,'loading');
  new THREE.TextureLoader().load(spec.src,texture=>{
   texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=2;texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
   const aspect=texture.image.width/texture.image.height,height=spec.height,width=Math.min(height*aspect,1.18);
   const glows=['rod','sword','ark','edenSword'].includes(id);
   const material=new THREE.MeshStandardMaterial({map:texture,transparent:true,alphaTest:.035,side:THREE.DoubleSide,roughness:(id==='sword'||id==='edenSword') ? .34 : .78,metalness:(id==='sling'||id==='rod') ? .12 : .48,emissive:glows?new THREE.Color(id==='edenSword'?'#ffe1a0':'#ffc34e'):new THREE.Color(0),emissiveIntensity:glows ? .16 : 0,depthWrite:false});
   const mesh=add(forms[id],new THREE.PlaneGeometry(width,height),material,0,0,.075,'photoreal alpha cutout');art[id]=mesh;fallbacks[id].visible=false;textures.set(id,{texture,material,mesh});
  },undefined,()=>{textures.delete(id);});
 }
 const formEntries=Object.entries(forms);
 const forward=new THREE.Vector3(0,0,1),worldPosition=new THREE.Vector3(),muzzlePosition=new THREE.Vector3(),direction=new THREE.Vector3(),aimTarget=new THREE.Vector3(),mountPosition=new THREE.Vector3(.56,1.13,.17),correction=new THREE.Quaternion();
 const muzzleOffsets={sidearm:new THREE.Vector3(0,.02,.4),pitchfork:new THREE.Vector3(0,1.27,0),rod:new THREE.Vector3(0,.91,0),sword:new THREE.Vector3(0,-.89,0),peterSword:new THREE.Vector3(0,-.61,0),edenSword:new THREE.Vector3(0,-.72,0),sling:new THREE.Vector3(0,-.36,0),ark:new THREE.Vector3(0,.2,.25)};
 const ease=t=>{t=THREE.MathUtils.clamp(t,0,1);return t*t*(3-2*t);};
 const thrust=t=>t<.28?-.22*ease(t/.28):t<.64?THREE.MathUtils.lerp(-.22,.52,ease((t-.28)/.36)):THREE.MathUtils.lerp(.52,0,ease((t-.64)/.36));
 let attackUntil=0,attackStarted=0,current='sidearm',hasAim=false,contact=false;
 function muzzleWorld(out,id=current){root.updateWorldMatrix(true,true);return out.copy(muzzleOffsets[id]||muzzleOffsets.sidearm).applyMatrix4(forms[id in forms?id:current].matrixWorld);}
 function aimWorld(out){root.updateWorldMatrix(true,false);return out.copy(forward).transformDirection(root.matrixWorld);}
 function aimAt(point){
  if(!point||!Number.isFinite(point.x+point.y+point.z))return;
  aimTarget.copy(point);hasAim=true;root.position.copy(mountPosition);root.updateWorldMatrix(true,true);root.getWorldPosition(worldPosition);
  if(worldPosition.distanceToSquared(point)<1e-8)return;
  root.lookAt(point);root.updateWorldMatrix(true,true);
  const form=forms[current];form.scale.setScalar(1);form.position.copy(form.userData.aimBasePosition);form.updateMatrix();
  direction.copy(muzzleOffsets[current]).applyMatrix4(form.matrix);root.getWorldScale(muzzlePosition);
  let distance=worldPosition.distanceTo(point)/Math.max(1e-8,muzzlePosition.x);
  const reach=direction.length(),retract=Math.min(.42,Math.max(0,reach*1.05-distance));
  // Keep the equipped weapon's size fixed; retract toward the chest for clearance.
  // The character IK consumes getGripWorld() so the hand follows this mount.
  if(retract>0){direction.copy(worldPosition).sub(point).normalize().multiplyScalar(retract).add(worldPosition);root.parent.worldToLocal(direction);root.position.copy(direction);root.updateWorldMatrix(true,true);root.lookAt(point);root.updateWorldMatrix(true,true);root.getWorldPosition(worldPosition);distance=worldPosition.distanceTo(point)/Math.max(1e-8,muzzlePosition.x);direction.copy(muzzleOffsets[current]).applyMatrix4(form.matrix);}
  contact=distance<reach;
  // Solve the actual muzzle offset plus its forward ray analytically, in one frame.
  // Recoil translates the model; it never adds an unshared angular shot error.
  const lateral=direction.x*direction.x+direction.y*direction.y;
  direction.z=Math.sqrt(Math.max(1e-12,distance*distance-lateral));direction.normalize();
  correction.setFromUnitVectors(direction,forward);root.quaternion.multiply(correction);root.updateWorldMatrix(false,true);
 }
 return {
  update(id,visible,now,attachment=null){
   if(disposed)return;attachLights();
   const next=SKINS[id]?id:'sidearm';if(next!==current){current=next;attackUntil=0;}
   faction=attachment?.faction??faction;for(const mesh of fallbacks.sidearm.children)if(mesh.material===materials.steel||mesh.material===materials.infernal)mesh.material=faction==='satan'?materials.infernal:materials.steel;
   root.position.set(attachment?.x??.56,attachment?.y??1.13,attachment?.z??(attachment?.x!==undefined?.12:.17));root.visible=visible;mountPosition.copy(root.position);loadSkin(current);
   const phase=now<attackUntil?Math.max(0,(now-attackStarted)/Math.max(1,attackUntil-attackStarted)):0,strike=phase?Math.sin(Math.PI*phase):0;
   for(const [key,form] of formEntries){
    form.visible=visible&&key===current;form.rotation.set(0,0,0);form.scale.setScalar(1);
    if(key==='pitchfork'||key==='rod')form.rotation.x=Math.PI/2;
    else if(['sword','peterSword','edenSword'].includes(key))form.rotation.x=-Math.PI/2;
    form.position.set(0,-WEAPON_GRIP_POINT_Y[key],0).applyQuaternion(form.quaternion);
    if(key===current){if(key==='sidearm')form.position.z-=strike*.075;else if(key==='pitchfork')form.position.z+=thrust(phase);else if(['sword','peterSword','edenSword','rod','sling'].includes(key))form.position.z+=strike*.24;}
    form.userData.aimBasePosition.copy(form.position);
   }
   muzzleFlash.visible=visible&&current==='sidearm'&&now<muzzleFlashUntil;muzzleLight.intensity=muzzleFlash.visible?2.6:0;
   const activeGlow=['rod','sword','ark','edenSword'].includes(current),pulse=(.5+.5*Math.sin(now*.0022))*.22;
   energyGlow.intensity=visible&&activeGlow?1.4+pulse*2+strike*3:0;
   const skin=textures.get(current);if(skin&&typeof skin==='object'&&skin.material.emissiveIntensity>0)skin.material.emissiveIntensity=.14+pulse+strike*.9;
   if(attachment?.aimPoint)aimAt(attachment.aimPoint);
   else if(attachment?.aimDirection){root.getWorldPosition(worldPosition);aimTarget.copy(worldPosition).addScaledVector(attachment.aimDirection,1000);aimAt(aimTarget);}
   else if(hasAim)aimAt(aimTarget);
  },
  aimAt,surfacesReady,
  attack(now){attackStarted=now;attackUntil=now+(current==='pitchfork'?480:current==='sidearm'?180:350);muzzleFlashUntil=now+62;},
  getMuzzleRay(id=current){return {origin:muzzleWorld(new THREE.Vector3(),id),direction:aimWorld(new THREE.Vector3()),contact};},
  getGripWorld(out=new THREE.Vector3()){root.updateWorldMatrix(true,false);return root.getWorldPosition(out);},
  getMuzzleWorld(out=new THREE.Vector3()){return muzzleWorld(out);},
  getAimWorld(out=new THREE.Vector3()){return aimWorld(out);},
  dispose(){disposed=true;parent.remove(root);lightHolder.removeFromParent();energyGlow.dispose();muzzleLight.dispose();root.traverse(o=>{if(o.isMesh)o.geometry.dispose();});for(const row of textures.values())if(row&&typeof row==='object'){row.texture.dispose();row.material.dispose();}Object.values(materials).forEach(m=>m.dispose());darkSteel.dispose();muzzleFlash.material.dispose();}
 };
}
