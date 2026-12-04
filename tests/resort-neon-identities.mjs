import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../three.module.js';
import {buildVegasResort,installVegasResort,createVegasResortSkyline,setVegasResortNightMode} from '../vegas-resort-architecture.js';
import {VEGAS_RESORT_PROFILES} from '../vegas-resort-profiles.js';
const anchors=JSON.parse(fs.readFileSync(new URL('../data/vegas-resort-anchors.json',import.meta.url)));
const lights=root=>{const out=[];root.traverse(mesh=>{if(mesh.material?.userData?.vegasNeon)out.push(mesh);});return out;};
const library={generated:{vegasFacades:Array.from({length:6},()=>new THREE.Texture())}};
const signatures=new Set();let totalLightTriangles=0;
for(const anchor of anchors){
 const profile=VEGAS_RESORT_PROFILES[anchor.id],model=buildVegasResort(profile,anchor.footprint,library,{signs:false}),neon=lights(model);
 assert.equal(neon.length,1,profile.name+' uses one merged light fitting draw');
 const fitting=neon[0],material=fitting.material;
 assert.equal(material.emissive.getHex(),profile.neon);
 assert.equal(model.userData.lightingIdentity,profile.lighting);
 assert.equal(material.map,null,'photographic bronze is not reused as the neon texture');
 const triangles=fitting.geometry.index.count/3;assert(triangles<3600,profile.name+' has a bounded fitting geometry budget');totalLightTriangles+=triangles;
 const p=fitting.geometry.attributes.position;
 assert(Math.max(...Array.from({length:p.count},(_,i)=>p.getY(i)))>profile.height*.7,profile.name+' has a visible skyline signature, beyond its doorway');
 signatures.add(profile.lighting+':'+material.emissive.getHex());
 setVegasResortNightMode(model,false);assert.equal(material.emissiveIntensity,.025);
 model.traverse(mesh=>{if(!mesh.material?.userData?.vegasArchitecture)return;assert.equal(mesh.material.emissiveIntensity,mesh.material.userData.jcDayIntensity||0);});
 setVegasResortNightMode(model,true);assert.equal(material.emissiveIntensity,2.6);
 if(profile.kind!=='pyramid'){const windows=[];model.traverse(mesh=>{if(mesh.material?.userData.jcNightIntensity===.9)windows.push(mesh.material);});assert(windows.length,profile.name+' has readable occupied windows after dark');}
 const bronze=[];model.traverse(mesh=>{if(mesh.material?.metalness>=.7)bronze.push(mesh.material);});
 assert(bronze.length,profile.name+' retains real metal fittings');for(const metal of bronze){assert.equal(metal.emissive.getHex(),0,'bronze structure and handles do not emit neon');assert.equal(metal.emissiveIntensity,0);}
}
assert.equal(signatures.size,17,'all venues have individual color and geometry identities');
const game={scene:new THREE.Scene(),buildings:new Map(),edits:new Map(),chunks:new Map()},skyline=createVegasResortSkyline(game,anchors,library);
skyline.setNightMode(false);for(const mesh of lights(skyline.root))assert.equal(mesh.material.emissiveIntensity,.025);
// Detailed buildings are installed after a day toggle, as during tile streaming.
const anchor=anchors[0],building=new THREE.Group();building.userData={buildingId:anchor.id,heightMetres:20,collider:{min:[-100,0,-100],max:[100,20,100]}};
installVegasResort(building,library);game.buildings.set(anchor.id,building);game.scene.add(building);skyline.update(1000);
assert.equal(lights(building)[0].material.emissiveIntensity,.025,'late streamed detail follows current daylight');
skyline.setNightMode(true);assert.equal(lights(building)[0].material.emissiveIntensity,2.6,'night toggle affects actual installed architecture');
for(const mesh of lights(skyline.root))assert.equal(mesh.material.emissiveIntensity,2.6,'fallback matches installed night lighting');
skyline.setNightMode(false);assert.equal(lights(building)[0].material.emissiveIntensity,.025);
skyline.dispose();console.log(JSON.stringify({pass:true,identities:signatures.size,lightDraws:17,totalLightTriangles,dayNight:'fallback, installed, late streaming',metal:'nonemissive'}));
