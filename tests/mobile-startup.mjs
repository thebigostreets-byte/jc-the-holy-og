import {repairBoulderRoofGap} from '../boulder-roof-repair.js';
import {shouldRenderSourceFeature} from '../source-feature-decisions.js';
import {markAuthenticVegasSource} from '../vegas-authentic-coverage.js';
import {tilePointCoordinates} from '../neighborhood-homes.js';
import {loadHomeRoads,homeWallFront,homeWallAttributes,installHomeFacade} from '../home-frontage.js';
import {VEGAS_RESORT_CLEARANCE} from '../vegas-resort-clearance.js';
import {tileLoadCost,admitCityTile} from '../city-load-budget.js';
import {terrainSampler} from '../city-roads.js';
import {alignLuxorToStreet} from '../luxor-variants.js';
import {anchorTileBuildings} from '../building-anchors.js';
import {installVegasResort} from '../vegas-resort-architecture.js';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {brotliDecompressSync} from 'node:zlib';
import * as THREE from '../three.module.js';
import {cloneBuildingMaterial} from '../map-materials.js';
import {decodeGlbAttribute,createAerialOverviewFallback,remapAerialOverviewUvs} from '../ground-sampling.js';
import {addVegasLandmark} from '../landmark-models.js';
import {generatedBuildingKind} from '../generated-materials.js';
import {buildingSurface,buildingRoofSurface,wallUV,maskedWallUV,installFacadeVariation,hellCityColor} from '../physical-building-materials.js';
import {isStripFacadeMaskTile} from '../city-play-zones.js';
import {stripCorridorAt} from '../strip-corridor-v290.js';
import {decodeCityJson} from '../city-json.js';
import {createWorkBudget} from '../frame-work.js';
import {nearestNeighborhoodZone} from '../neighborhood-homes.js';
const texture=new THREE.Texture();let serialized=0;texture.toJSON=()=>{serialized++;throw Error('Image serialization during material clone');};
const material=new THREE.MeshStandardMaterial({map:texture});
material.userData={original:{map:texture,color:new THREE.Color('#ffddbb'),roughness:.7}};
for(let i=0;i<650;i++){
 const copy=cloneBuildingMaterial(material);
 assert.equal(copy.map,texture);assert.equal(copy.userData.original.map,texture);
 assert.notEqual(copy.userData.original.color,material.userData.original.color);
 copy.color.set('#ff0000');assert.notEqual(copy.color.getHex(),material.color.getHex());copy.dispose();
}
assert.equal(serialized,0);
const source=await fs.readFile(new URL('../map-engine-mobile.js',import.meta.url),'utf8');
const fn=source.slice(source.indexOf('async function parseGLB'),source.indexOf('function setAppearance'));
const manifest=JSON.parse(await fs.readFile(new URL('../city-manifest.json',import.meta.url),'utf8')).manifest,bounds=manifest.boundsEPSG32611,byId=new Map(manifest.sections.map(section=>[section.id,section]));
let yields=0;
const context=vm.createContext({repairBoulderRoofGap,renderer:{capabilities:{isWebGL2:false}},shouldRenderSourceFeature,markAuthenticVegasSource,tilePointCoordinates,loadHomeRoads,homeWallFront,homeWallAttributes,installHomeFacade,hellCityColor,base:bounds,overviewFallback:createAerialOverviewFallback(async()=>new Uint8Array()),remapAerialOverviewUvs,resolveCommunitySkin:()=>null,tileLoadCost,admitCityTile,allTilesTogether:false,allDetailUsage:{bytes:0,materials:0,objects:0},allDetailLimits:{bytes:0,materials:0,objects:0},THREE,terrainSampler,alignLuxorToStreet,anchorTileBuildings,installVegasResort,VEGAS_RESORT_CLEARANCE,TextDecoder,DataView,Int8Array,Int16Array,Float32Array,Uint32Array,Uint16Array,Uint8Array,Map,Promise,decodeCityJson,createWorkBudget:()=>createWorkBudget({yieldTask:()=>new Promise(resolve=>{yields++;setTimeout(resolve,0);})}),decodeGlbAttribute,buildingSurface,buildingRoofSurface,wallUV,maskedWallUV,installFacadeVariation,addVegasLandmark,generatedBuildingKind,nearestNeighborhoodZone,isStripFacadeMaskTile,stripCorridorAt,byId,mobileMap:true,lowGpu:false,resortSkinLibrary:{neighborhoods:[]},skinLibraryPromise:Promise.resolve({photos:Array.from({length:6},()=>new THREE.Texture()),physical:Array.from({length:6},()=>new THREE.Texture()),identities:{},generated:{}}),identityPromise:Promise.resolve({}),physicalPromise:Promise.resolve(Array.from({length:6},()=>new THREE.Texture())),generatedPromise:Promise.resolve({}),
 origin:[(bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2],
 setTimeout:(fn,ms)=>{yields++;return setTimeout(fn,ms);},statusText:()=>{},
 bytes:async()=>new Uint8Array(),pathRelative:(_,p)=>p,textureFrom:async()=>new THREE.Texture(),
 facadePromise:Promise.resolve([new THREE.Texture(),new THREE.Texture(),new THREE.Texture()]),facadeIndex:()=>0});
vm.runInContext(fn,context);
const raw=new Uint8Array(brotliDecompressSync(await fs.readFile(new URL('../tiles/C15_R14.glb.br',import.meta.url))));
const group=await context.parseGLB(raw,'tiles/C15_R14.glb');
assert.equal(group.children.filter(o=>o.userData.buildingId).length,616);
let meshes=0;group.traverse(o=>{if(o.isMesh){meshes++;assert.ok(o.geometry.boundingSphere.radius>=0);assert.ok(o.geometry.attributes.position.count>0);}});
assert.ok(meshes>=1223,'tile loading retains every GIS mesh and may add landmark details');assert.ok(yields>=25);
// A material change on the first building must leave the next building untouched.
const a=group.children[0].children[0],b=group.children[1].children[0];assert.notEqual(a.material,b.material);
const other=b.material.map;a.material=cloneBuildingMaterial(a.material);a.material.map=new THREE.Texture();assert.equal(b.material.map,other);
context.mobileMap=false;
const desktop=await context.parseGLB(raw,'tiles/C15_R14.glb');
let detailedRoofs=0;
desktop.traverse(mesh=>{
 if(!mesh.isMesh||!mesh.material.name.endsWith('_roof'))return;
 detailedRoofs++;
 assert.ok(mesh.material.bumpMap,'desktop roofs receive shared surface relief');
 assert.ok(mesh.geometry.getAttribute('uv'),'aerial roof coordinates remain available');
 assert.equal(mesh.geometry.getAttribute('uv1').count,mesh.geometry.getAttribute('position').count);
});
assert.ok(detailedRoofs>0);
console.log(JSON.stringify({materialCopies:650,imageSerializations:serialized,buildings:616,meshes,cooperativeYields:yields,landmarkDetails:'pass',materialIsolation:'pass'}));

context.allTilesTogether=true;let textureAttempts=0;context.textureFrom=async()=>{textureAttempts++;return new THREE.Texture();};
await assert.rejects(context.parseGLB(raw,'tiles/C15_R14.glb'),e=>e.code==='CITY_MEMORY_BUDGET');assert.equal(textureAttempts,0,'real Strip GLB exceeds zero budget before textures are decoded');
console.log('PASS real tile parser memory rejection occurs before texture/material allocation');
