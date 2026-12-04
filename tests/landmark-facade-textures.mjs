import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import * as THREE from '../three.module.js';
import {loadGeneratedMaterials} from '../generated-materials.js';
import {buildingSurface} from '../physical-building-materials.js';
import {identityPalette} from '../building-identities.js';

const requests=[];
globalThis.Image=class{
 set src(value){this._src=value;requests.push(value);this.width=1254;this.height=1254;queueMicrotask(()=>this.onload?.());}
 get src(){return this._src;}
};
const generated=await loadGeneratedMaterials();
assert.deepEqual(requests.filter(path=>path.includes('landmark-')),['./facades/landmark-blood-bay-red.webp','./facades/landmark-obsidian-pyramid.webp','./facades/landmark-scarlet-spire.webp','./facades/landmark-ashen-keep.webp']);
for(const key of ['bloodbay','obsidian','scarletspire','ashenkeep']){
 assert.ok(generated[key]?.isTexture,`${key} texture loads as a Three.js texture`);
 assert.equal(generated[key].colorSpace,THREE.SRGBColorSpace);
 assert.equal(generated[key].wrapS,THREE.RepeatWrapping);
}
const photos=Array.from({length:6},()=>new THREE.Texture()),physical=Array.from({length:6},()=>new THREE.Texture());
const facades=[['NGA14-395311','Blood Bay','bloodbay'],['NGA14-369223','Obsidian Pyramid','obsidian'],['NGA14-509292','Scarlet Spire','scarletspire'],['NGA14-536759','Ashen Keep','ashenkeep']];
const routed=facades.map(([id,name,asset])=>{const identity={name,displayName:name};assert.equal(identityPalette(identity.displayName).asset,asset);return [name,buildingSurface(id,80,photos,physical,identity,generated).map];});
assert.equal(new Set(routed.map(([,map])=>map)).size,4,'four fictional landmarks have four unique facade maps');

const publicAssets=JSON.parse(fs.readFileSync(new URL('../scripts/public-assets.json',import.meta.url),'utf8'));
const lock=JSON.parse(fs.readFileSync(new URL('../scripts/game-assets-lock.json',import.meta.url),'utf8'));
const identities=JSON.parse(fs.readFileSync(new URL('../data/building-identities.json',import.meta.url),'utf8')).buildings;
for(const [id,name] of [['NGA14-395311','Blood Bay'],['NGA14-369223','Obsidian Pyramid'],['NGA14-509292','Scarlet Spire'],['NGA14-536759','Ashen Keep']])assert.equal(identities[id].displayName,name,'game uses fictional landmark names');
for(const path of ['facades/landmark-blood-bay-red.webp','facades/landmark-obsidian-pyramid.webp','facades/landmark-scarlet-spire.webp','facades/landmark-ashen-keep.webp']){
 assert.ok(publicAssets.includes(path),`${path} is included in the deployable client`);
 const bytes=fs.readFileSync(new URL('../'+path,import.meta.url));
 const record=lock.assets.find(asset=>asset.path===path);
 assert.equal(record?.bytes,bytes.length,`${path} byte count is locked`);
 assert.equal(record?.sha256,crypto.createHash('sha256').update(bytes).digest('hex'),`${path} hash is locked`);
}
assert.ok(!publicAssets.some(path=>/landmark-(luxor|mandalay)/i.test(path)),'fictional names are used for landmark texture assets');
console.log('PASS: four unique fictional facade maps load and route by building identity; repeat settings and asset manifests are correct.');
