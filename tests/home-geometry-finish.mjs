import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {buildingSurface} from '../physical-building-materials.js';
import {createTileProxy} from '../city-proxy-tiles.js';
const physical=Array.from({length:6},()=>new THREE.Texture()),homes=Array.from({length:4},()=>new THREE.Texture());
const regional=Array.from({length:3},()=>Array.from({length:6},()=>new THREE.Texture()));
for(const height of [3.2,5,7.4])for(const name of ['Henderson zoning test','Sunrise Manor zoning test','Summerlin South zoning test']){
 const result=buildingSurface('source-home',height,homes,physical,null,{homes,hendersonFacades:regional,sunriseManorFacades:regional,summerlinSouthFacades:regional},'test',{width:12,depth:9,neighborhoodZone:{name,kind:'suburban'}});
 assert(result.residential&&result.geometryWall);assert(physical.includes(result.map));assert(!result.imageMask);assert(!homes.includes(result.map));
}
const section={id:'test',column:0,row:0,bounds:[100,200,1100,1200]},node={name:'source-home',translation:[20,0,-30],extras:{buildingId:'source-home',heightMetres:5,collider:{min:[-6,0,-5],max:[6,5,5]}}};
const rects=new Map(physical.map((map,i)=>[map,[i/8,0,1/8,1]]));
const result=createTileProxy(THREE,section,[0,0],{nodes:[node]},{photos:homes,physical,generated:{homes},identities:{},atlas:{map:new THREE.Texture(),emissiveMap:new THREE.Texture(),rects}});
assert.equal(result.children[0].geometry.getAttribute('jcSkinMask').getX(0),0,'distant homes also use metric wall textures');
const matrix=new THREE.Matrix4();result.children[0].getMatrixAt(0,matrix);const scale=new THREE.Vector3();matrix.decompose(new THREE.Vector3(),new THREE.Quaternion(),scale);assert.equal(scale.y,5,'source model height survives the material correction');
console.log('PASS single/two-story source heights, regional overrides, close/distant construction finish');
