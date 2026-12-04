import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as THREE from '../three.module.js';
import {installLuxorVariant,LUXOR_VARIANTS,requestedLuxorVariant} from '../luxor-variants.js';

assert.equal(requestedLuxorVariant(),'hell','the live Luxor defaults to its infernal identity');

for(const variant of Object.keys(LUXOR_VARIANTS)){
 const building=new THREE.Group();building.userData.buildingId='NGA14-369223';
 const fallback=new THREE.Mesh(new THREE.BoxGeometry(190,100,127),new THREE.MeshBasicMaterial());
 fallback.position.y=50;building.add(fallback);building.updateWorldMatrix(true,true);
 const loadBytes=async path=>new Uint8Array(await fs.readFile(new URL(`../${path}`,import.meta.url)));
 assert.equal(await installLuxorVariant(THREE,building,loadBytes,variant),true,`${variant} installs`);
 assert.equal(fallback.visible,false,`${variant} hides the procedural fallback only after loading`);
 const installed=building.children.find(child=>child.userData?.jcLuxorVariant===variant);
 assert.ok(installed?.isMesh,`${variant} creates a mesh`);
 assert.ok(installed.geometry.boundingSphere.radius>0,`${variant} geometry is renderable`);
 assert.equal(building.userData.jcLuxorVariant,variant);
 const effects=building.children.find(child=>child.userData?.jcLuxorEnergy===variant);
 assert.ok(effects,`${variant} installs its distinct beam and trim treatment`);
 if(variant==='hell'){
  const names=[];effects.traverse(object=>names.push(object.name));
  assert.ok(names.some(name=>name==='Diagonal infernal beam into the pit'));
  assert.ok(names.some(name=>name==='Infernal portal at beam impact'));
  assert.ok(names.some(name=>name==='Luxor exterior red edge 1'));
  assert.ok(names.some(name=>name==='White Luxor at the white beam base'));
  assert.ok(names.some(name=>name==='White Luxor gold trim'));
 }else if(variant==='heaven')assert.ok(effects.children.some(child=>child.name==='White beam above the white Luxor')&&effects.children.some(child=>child.name==='Heaven Luxor gold beam rim'));
 assert.equal(await installLuxorVariant(THREE,building,loadBytes,variant),false,`${variant} is idempotent`);
}

console.log('Luxor Standard, Heaven, and Hell GLB integration passed.');
