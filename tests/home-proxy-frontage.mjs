import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createCityProxyLayer,createTileProxy} from '../city-proxy-tiles.js';
import {buildingSurface} from '../physical-building-materials.js';

const section={id:'HOME_FRONT_TEST',column:0,row:0,bounds:[100,200,1100,1200]},origin=[0,0];
const node={name:'single-home-front',translation:[20,0,-30],extras:{buildingId:'single-home-front',heightMetres:5,collider:{min:[-6,0,-5],max:[6,5,5]}}};
const homes=Array.from({length:4},()=>new THREE.Texture()),physical=Array.from({length:6},()=>new THREE.Texture());
const rects=new Map([...homes,...physical].map((map,i)=>[map,[i/16,0,1/16,1]]));
const atlas={map:new THREE.Texture(),emissiveMap:new THREE.Texture(),rects};
const skins={photos:[],physical,generated:{homes},identities:{},atlas};
const center={x:120,z:-230};
const normals=[{x:1,z:0},{x:-1,z:0},{x:0,z:1},{x:0,z:-1}];
for(const direction of normals){
 const result=createTileProxy(THREE,section,origin,{nodes:[node]},{...skins,homeRoadAt(x,z){
  assert.equal(x,center.x,'query uses collider center in world east/west coordinates');
  assert.equal(z,center.z,'query uses collider center in world north/south coordinates');
  return {point:{x:x+direction.x*40,z:z+direction.z*40},width:8,normal:{x:-direction.x,z:-direction.z}};
 }});
 assert.equal(result.children.length,2,'homes retain the two-draw tile budget');
 const walls=result.children[0],geometry=walls.geometry,mode=geometry.getAttribute('jcSkinMask').getX(0),front=geometry.getAttribute('jcSkinOrigin');
 assert.equal(mode,3,'mapped home carries a single eligible front');
 assert.equal(front.getX(0),direction.x);assert.equal(front.getZ(0),direction.z);
 const matchingFaces=normals.filter(normal=>normal.x*front.getX(0)+normal.z*front.getZ(0)>.9);
 assert.equal(matchingFaces.length,1,'exactly one cardinal wall may sample the front photograph');
 assert.equal(geometry.getAttribute('jcSkinScale').getX(0),4,'side texture repeats at construction scale');
 assert.equal(Object.keys(geometry.attributes).length,9,'frontage adds no per-vertex attributes');
 assert(Object.keys(geometry.attributes).length+4+Number(!!walls.instanceColor)<=16,'matrix and instance color fit the 16-slot device attribute limit');
 const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
 walls.material.onBeforeCompile(shader);
 assert.deepEqual(shader.uniforms.jcHomeSideRect.value.toArray(),rects.get(physical[0]));
 assert.match(shader.vertexShader,/vJcSkinFinish\.z=0\.0/,'home side walls cannot emit window or door light from a front photograph');
 assert.match(shader.fragmentShader,/sampledDiffuseColor=vec4\(mix\(jcHomeBacking,sampledDiffuseColor\.rgb,sampledDiffuseColor\.a\),1\.0\)/,'front cutouts retain opaque backing on the original building');
 for(const mesh of result.children){mesh.geometry.dispose();mesh.material.dispose();}
}
const regional=Array.from({length:3},()=>Array.from({length:6},()=>new THREE.Texture()));
for(const zone of [{name:'Henderson zoning test',kind:'suburban'},{name:'North Las Vegas test',kind:'suburban'}]){
 const surface=buildingSurface('zoned-home',5,[],physical,null,{homes,neighborhoodFacades:Array.from({length:8},()=>new THREE.Texture()),hendersonFacades:regional,northLasVegasFacades:regional},'test',{width:12,depth:10,neighborhoodZone:zone});
 assert.equal(surface.residential,true,'zoning overrides retain residential semantics');
 assert(homes.includes(surface.map),'zoning cannot replace a single house front with wallpaper');
 assert(physical.includes(surface.sideSurface.map),'zoned house retains separate construction finish');
}
for(const homeRoadAt of [undefined,()=>null]){
 const result=createTileProxy(THREE,section,origin,{nodes:[node]},{...skins,homeRoadAt});
 assert.equal(result.children[0].geometry.getAttribute('jcSkinMask').getX(0),2,'unmapped roads leave every home wall on its side finish');
 assert.equal(result.children[0].geometry.getAttribute('jcSkinOrigin').getX(0),0);
 assert.equal(result.children[0].geometry.getAttribute('jcSkinOrigin').getZ(0),0);
 for(const mesh of result.children){mesh.geometry.dispose();mesh.material.dispose();}
}
let loadedSection;
const layer=createCityProxyLayer({scene:new THREE.Scene(),sections:[section],origin,loadTile:async()=>{throw Error('mask fixture only');},loadMask:async()=>({v:1,m:[]}),loadSkins:async value=>{loadedSection=value;return skins;}});
await layer.sync([section.id]);assert.equal(loadedSection,section,'per-tile road records can be loaded before proxy construction');layer.dispose();
console.log('PASS: far homes have one mapped cardinal front, metric opaque sides, no invented front without roads, and unchanged draw/attribute budgets.');
