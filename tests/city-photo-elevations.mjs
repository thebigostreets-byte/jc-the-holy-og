import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {buildingSurface} from '../physical-building-materials.js';
import {createTileProxy} from '../city-proxy-tiles.js';
const cityFacades=Array.from({length:6},()=>new THREE.Texture()),photos=Array.from({length:6},()=>new THREE.Texture()),physical=photos,generated={cityFacades};
const seen=new Set();
for(let i=0;i<100;i++){
 const id='commercial-'+i,height=i<50?35:18,s=buildingSurface(id,height,photos,physical,null,generated,'default',{width:50,depth:50});
 assert(cityFacades.includes(s.map));assert.equal(s.imageMask,true);const photoTint=new THREE.Color(s.color);assert(Math.min(photoTint.r,photoTint.g,photoTint.b)>.75&&Math.max(photoTint.r,photoTint.g,photoTint.b)-Math.min(photoTint.r,photoTint.g,photoTint.b)<.12,'city photo facade keeps realistic neutral color');assert.equal(s.metalness,[cityFacades[0],cityFacades[5]].includes(s.map)?.06:0,'existing glass reflection finish is preserved; masonry remains matte');seen.add(s.skinKey);
 const atlas={map:new THREE.Texture(),rects:new Map(cityFacades.map((m,i)=>[m,[i/6,0,1/6,1]]))};
 const section={id:'C01_R01',column:1,row:1,bounds:[0,0,1000,1000]},gltf={nodes:[{name:id,extras:{buildingId:id,heightMetres:height,collider:{min:[0,0,0],max:[50,height,50]}}}]};
 const proxy=createTileProxy(THREE,section,[0,0],gltf,{photos,physical,generated,atlas});
 assert.equal(proxy.children.length,2,'new photos do not increase section draw batches');assert.equal(proxy.children[0].userData.skinKeys[0],s.skinKey,'near and far keep the same surface');
 proxy.children.forEach(m=>{m.geometry.dispose();m.material.dispose();});
}
assert.equal(seen.size,5,'height-appropriate ordinary commercial variations are used');
const luxor=buildingSurface('NGA14-369223',106,photos,physical,null,generated);assert.equal(luxor.map,null);assert.notEqual(luxor.color,'#ffffff');
const home=buildingSurface('house',6,photos,physical,null,{...generated,homes:photos.slice(0,4)},'default',{width:10,depth:10});assert(!cityFacades.includes(home.map),'residential facade identity is preserved');
console.log('PASS photographic elevation assignment: deterministic variety, height categories, near/far parity, unchanged draw budget and white Luxor.');
