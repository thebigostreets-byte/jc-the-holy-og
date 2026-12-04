import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import * as THREE from '../three.module.js';
import {createWeaponProps,WEAPON_IDS} from '../volume-weapons.js';

const root=new URL('../',import.meta.url);
const expected={
  rod:'weapon-art/rod.webp',sword:'weapon-art/divine-sword.webp',ark:'weapon-art/ark-relic.webp',
  sling:'weapon-art/david-sling.webp',peterSword:'weapon-art/peter-short-sword.webp',edenSword:'weapon-art/sword-of-eden.webp'
};
const assets=JSON.parse(await readFile(new URL('scripts/public-assets.json',root),'utf8'));
const manifest=JSON.parse(await readFile(new URL('weapon-art/manifest.json',root),'utf8'));
const source=await readFile(new URL('volume-weapons.js',root),'utf8');
assert.match(source,/transparent:true,alphaTest/,'photoreal weapon skins use alpha masked materials');
assert.match(source,/TextureLoader\(\)\.load/,'skins load on demand');
assert.match(source,/art\[id\]=mesh;fallbacks\[id\]\.visible=false/,'loaded photo cutouts replace the rough fallback instead of double-rendering');
assert.match(source,/energyGlow\.intensity/,'weapon energy glow is updated at runtime');
for(const [id,path] of Object.entries(expected)){
  assert(assets.includes(path),`${path} is packaged as a public game asset`);
  const file=await readFile(new URL(path,root));
  assert.equal(file.toString('ascii',0,4),'RIFF',`${path} is a WebP image`);
  assert.equal(file.toString('ascii',8,12),'WEBP',`${path} is a WebP image`);
  assert((await stat(new URL(path,root))).size<180_000,`${path} stays small for mobile texture downloads`);
  const record=manifest.assets.find(asset=>asset.asset_id===`jc-weapon-${id==='sword'?'divine-sword':id==='ark'?'ark-relic':id==='sling'?'david-sling':id==='peterSword'?'peter-short-sword':id==='edenSword'?'sword-of-eden':'rod'}-v1`);
  assert(record,`${id} has a catalog record`);
  assert(record.dimensions_px.every(n=>Number.isInteger(n)&&n>0),`${id} has normalized image dimensions`);
  assert(record.world_scale.width>0&&record.world_scale.height>0,`${id} has a world scale`);
  assert.equal(record.pivot.x,.5,`${id} has a centered pivot`);
  assert(record.collision.type.startsWith('draft_'),`${id} has a draft collision shape`);
  assert.match(record.source.worldforge_job,/^job_/,`${id} has WorldForge generation provenance`);
  assert.equal(record.license.status,'unverified',`${id} keeps the usage-rights gate explicit`);
}
const parent=new THREE.Group(),props=createWeaponProps(parent);
for(const id of ['sidearm',...Object.keys(expected)])props.update(id,true,1000);
assert.equal(parent.children.length,1,'one shared weapon rig is attached');
assert.equal(parent.children[0].children.filter(child=>child.isGroup).length,WEAPON_IDS.length,'all weapon models are available in one bounded rig');
props.attack(1000);props.update('edenSword',true,1100);props.update('edenSword',true,2000);
props.update('sidearm',true,2100,{x:.5,y:.72});
props.aimAt(new THREE.Vector3(0,1,-12),2100);
const barrel=props.getMuzzleRay(),towardTarget=new THREE.Vector3(0,1,-12).sub(barrel.origin).normalize();
assert.ok(barrel.direction.dot(towardTarget)>.995,'the visible sidearm barrel points at the locked world target');
props.attack(2200);props.update('sidearm',true,2220,{x:.5,y:.72});assert.equal(parent.children[0].children.find(child=>child.name==='sidearm 3D weapon').children[0].children.find(child=>child.name==='brief non-graphic muzzle flash').visible,true,'firing lights the muzzle briefly');
props.dispose();assert.equal(parent.children.length,0,'weapon textures and meshes dispose cleanly');
console.log('PASS: six alpha cutout weapon skins, dimensions/scale/pivot/collision/provenance catalog, mobile bounds, lazy load, mesh fallbacks, glow, and disposal');
