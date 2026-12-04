import assert from 'node:assert/strict';
import fs from 'node:fs';
import {brotliDecompressSync} from 'node:zlib';
import * as THREE from '../three.module.js';
import {buildingSurface,buildingRoofSurface,hellCityColor} from '../physical-building-materials.js';
import {createTileProxy} from '../city-proxy-tiles.js';
import {stripCorridorAt} from '../strip-corridor-v290.js';
const photos=Array.from({length:6},()=>new THREE.Texture()),physical=Array.from({length:6},()=>new THREE.Texture());
const generated={homes:Array.from({length:4},()=>new THREE.Texture()),bronze:new THREE.Texture(),bloodbay:new THREE.Texture(),obsidian:new THREE.Texture(),scarletspire:new THREE.Texture(),ashenkeep:new THREE.Texture(),roof:new THREE.Texture(),flatRoof:new THREE.Texture(),casino:new THREE.Texture()};
generated.cityFacades=Array.from({length:8},()=>new THREE.Texture());
generated.stripFacades=Array.from({length:6},()=>new THREE.Texture());generated.stripPaintedFacades=Array.from({length:6},()=>new THREE.Texture());generated.stripVariantFacades=photos;generated.infernal=new THREE.Texture();
const maps=[...generated.cityFacades,...generated.stripFacades,...generated.stripPaintedFacades,generated.infernal,...photos,...physical,...generated.homes,generated.bronze,generated.bloodbay,generated.obsidian,generated.scarletspire,generated.ashenkeep,generated.roof,generated.flatRoof,generated.casino];
const atlas={texture:new THREE.Texture(),rects:new Map(maps.map((map,i)=>[map,[(i%5)/5,Math.floor(i/5)/5,.2,.2]]))};
const identities=JSON.parse(fs.readFileSync(new URL('../data/building-identities.json',import.meta.url),'utf8')).buildings;
const manifest=JSON.parse(fs.readFileSync(new URL('../city-manifest.json',import.meta.url),'utf8')).manifest;
const origin=[(manifest.boundsEPSG32611[0]+manifest.boundsEPSG32611[2])/2,(manifest.boundsEPSG32611[1]+manifest.boundsEPSG32611[3])/2];
const close=(a,b,label)=>assert.ok(Math.abs(a-b)<Math.max(2e-5,Math.abs(b)*1e-7),`${label}: ${a} != ${b}`);
const attribute=(mesh,name,i)=>Array.from(mesh.geometry.getAttribute(name).array.slice(i*mesh.geometry.getAttribute(name).itemSize,(i+1)*mesh.geometry.getAttribute(name).itemSize));
let total=0;
for(const id of ['C15_R14','C15_R12','C15_R17','C12_R14']){
 const section=manifest.sections.find(item=>item.id===id),raw=brotliDecompressSync(fs.readFileSync(new URL(`../tiles/${id}.glb.br`,import.meta.url)));
 const gltf=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));
 const root=createTileProxy(THREE,section,origin,gltf,{photos,physical,generated,atlas,identities});
 assert.equal(root.children.length,2,`${id} stays at two instanced draws`);
 const nodes=gltf.nodes.filter(n=>n.extras?.collider?.min&&n.extras.collider.max);
 for(const mesh of root.children){assert.ok(mesh.isInstancedMesh);assert.equal(mesh.count,nodes.length);}
 nodes.forEach((node,i)=>{
  const c=node.extras.collider,buildingId=node.extras.buildingId||node.name||id;
  const shape={width:Math.max(.8,c.max[0]-c.min[0]),depth:Math.max(.8,c.max[2]-c.min[2]),height:Math.max(1.4,c.max[1]-c.min[1])};
  const t=node.translation||[0,0,0],strip=stripCorridorAt(section.bounds[0]+t[0]+(c.min[0]+c.max[0])/2,section.bounds[1]-t[2]-(c.min[2]+c.max[2])/2);shape.stripTile=!!strip;shape.stripStyle=strip?.style;
  const near=buildingSurface(buildingId,node.extras.heightMetres||c.max[1]-c.min[1],photos,physical,identities[buildingId],generated,`${Math.floor(section.column/2)}:${Math.floor(section.row/2)}`,shape);
  const roof=buildingRoofSurface(near,generated)||{map:generated.flatRoof,scale:[5,5],color:'#aaa59b',skinKey:'aggregate-roof'};
  for(const [index,recipe] of [near,roof].entries()){
   const mesh=root.children[index],label=`${id}/${buildingId}/${index}`;
   assert.equal(mesh.userData.buildingIds[i],buildingId);
   assert.equal(mesh.userData.skinKeys[i],recipe.skinKey,`${label} skinKey`);
   attribute(mesh,'jcSkinRect',i).forEach((v,j)=>close(v,(atlas.rects.get(recipe.map)||[0,0,0,0])[j],`${label} map rect`));
   const color=new THREE.Color();mesh.getColorAt(i,color);const expected=new THREE.Color(index===1?hellCityColor(buildingId):recipe.color);
   color.toArray().forEach((v,j)=>close(v,expected.toArray()[j],`${label} tint`));
   const repeat=near.residential&&index===0?[3,3]:recipe.scale;
   const scale=[shape.width/repeat[0],shape.depth/repeat[0],shape.height/repeat[1],recipe.patternOffset||0];
   attribute(mesh,'jcSkinScale',i).forEach((v,j)=>close(v,scale[j],`${label} metre UV scale`));
   const center=c.min.map((v,j)=>(v+c.max[j])/2);
   attribute(mesh,'jcSkinOrigin',i).forEach((v,j)=>close(v,near.residential&&index===0?(j===1?center[j]/3:0):center[j]/recipe.scale[j===1?1:0],`${label} local UV origin`));
  }
 });total+=nodes.length;
 root.children.forEach(m=>{m.geometry.dispose();m.material.dispose();});
}
for(const name of ['Wynn','Encore','Signature at MGM','Trump']){
 const skin=buildingSurface(name,80,photos,physical,{name},generated);
 assert.equal(skin.map,generated.bronze,`${name} uses authored bronze/gold asset`);
 const fallback=buildingSurface(name,80,photos,physical,{name},{});
 assert(photos.includes(fallback.map)&&fallback.imageMask,`${name} missing asset retains a photographic elevation`);
 assert.equal(fallback.kind,'photo fallback elevation','missing asset is explicitly labeled as a fallback');
}
for(const [name,asset] of [['Blood Bay','bloodbay'],['Obsidian Pyramid','obsidian'],['Scarlet Spire','scarletspire'],['Ashen Keep','ashenkeep']]){
 const skin=buildingSurface(name,80,photos,physical,{name},generated);
 assert.equal(skin.map,generated[asset],`${name} uses its unique landmark texture`);
 assert.ok(skin.skinKey,`${name} keeps a stable skin key`);
}
const shortPhotos=[photos[0],photos[1]];
assert(shortPhotos.includes(buildingSurface('luxor',80,shortPhotos,physical,{name:'Luxor'},{}).map),'missing landmark slot still uses an available photo; the holy pyramid ID remains white');
for(const style of ['stucco','concrete','brick','stone']){
 const roof=buildingRoofSurface({homeStyle:style},generated),flat=['concrete','brick'].includes(style);
 assert.equal(roof.map,flat?generated.flatRoof:generated.roof);
 assert.equal(roof.skinKey,flat?'aggregate-roof':'tile-roof');
 assert.deepEqual(roof.scale,flat?[5,5]:[3,3]);
}
assert.equal(buildingRoofSurface({homeStyle:null},generated),null);
console.log(`PASS: ${total} buildings across four actual GLBs preserve shared wall recipes and metric side UVs in two draws; far roof fallback stays explicit while near roofs retain source imagery.`);
