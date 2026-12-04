import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {homeRoadIndex,homeWallFront,homeWallAttributes,installHomeFacade} from '../home-frontage.js';
import {buildingSurface,buildingRoofSurface,installFacadeVariation} from '../physical-building-materials.js';

const origin=[660000,4000000],offset={x:120,z:-80};
const records=[{kind:'LOCAL',name:'Front street',points:[[660080,4000050],[660160,4000050]]}];
const roadAt=homeRoadIndex(records,origin);
assert.equal(roadAt(120,-80).name,'Front street');
assert.equal(roadAt(400,-80),null);
assert.equal(homeRoadIndex([{...records[0],kind:'FREEWAY'}],origin)(120,-80),null,'freeways cannot define a home entrance');
for(const rotation of [0,.23,.72,1.4,2.1]){
 const geometry=new THREE.BoxGeometry(12,5,9).translate(3,2.5,-2).rotateY(rotation);
 const front=homeWallFront(geometry,offset,roadAt);
 assert.ok(front,'rotated, off-center source footprint selects one actual wall');
 const {mask,uv}=homeWallAttributes(geometry,front),normals=geometry.getAttribute('normal');
 const frontNormals=new Set();let frontCount=0;
 for(let i=0;i<mask.length;i++)if(mask[i]){frontCount++;frontNormals.add([normals.getX(i).toFixed(3),normals.getZ(i).toFixed(3)].join(':'));assert.ok(uv[i*2]>=-1e-5&&uv[i*2]<=1.00001);assert.ok(uv[i*2+1]>=-1e-5&&uv[i*2+1]<=1.00001);}
 assert.equal(frontNormals.size,1,'only one actual wall normal receives the entry/garage image');
 assert.equal(frontCount,4,'exactly one box face is marked, regardless of road angle or local origin');
 assert.ok(homeWallAttributes(geometry,null).mask.every(v=>v===0),'missing-road case leaves every side free of front imagery');
 geometry.dispose();
}
// Two wings on the same plane must not each restart a front-door image.
const wingA=new THREE.BoxGeometry(4,4,5).translate(-6,2,0).toNonIndexed(),wingB=new THREE.BoxGeometry(4,4,5).translate(6,2,0).toNonIndexed();
const wings=new THREE.BufferGeometry();
for(const name of ['position','normal'])wings.setAttribute(name,new THREE.Float32BufferAttribute([...wingA.getAttribute(name).array,...wingB.getAttribute(name).array],3));
const chosen=homeWallFront(wings,{x:120,z:-80},roadAt),attrs=homeWallAttributes(wings,chosen),pos=wings.getAttribute('position');
const selectedX=Array.from(attrs.mask,(v,i)=>v?pos.getX(i):null).filter(v=>v!==null);
assert.ok(Math.max(...selectedX)-Math.min(...selectedX)<=4.001,'disconnected coplanar wings get one front span');
const physical=Array.from({length:6},()=>new THREE.Texture()),homes=Array.from({length:4},()=>new THREE.Texture());
const surface=buildingSurface('source-home',5,[],physical,null,{homes},'district',{width:12,depth:9});
assert.ok(surface.residential&&homes.includes(surface.map));
assert.ok(physical.includes(surface.sideSurface.map));
const sourceRoof=new THREE.Texture();
assert.equal(buildingRoofSurface(surface,{roof:new THREE.Texture(),neighborhoodRoofs:[new THREE.Texture()]},{sourceMap:sourceRoof}),null,'source roof photography takes precedence over a generated regional roof');
const material=new THREE.MeshStandardMaterial({map:surface.map});
installFacadeVariation(material,surface);installHomeFacade(material,surface.sideSurface.map);
const shader={vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader,uniforms:{}};
material.onBeforeCompile(shader);
const expand=s=>s.replace(/#include <(\w+)>/g,(_,key)=>expand(THREE.ShaderChunk[key]));
const fragment=expand(shader.fragmentShader),vertex=expand(shader.vertexShader);
assert.equal((fragment.match(/vec4 sampledDiffuseColor=/g)||[]).length,1,'composed facade shaders define their sampled color only once');
assert.match(vertex,/vJcHomeFront=jcHomeFront/);
assert.match(fragment,/jcHomePhoto.a\*vJcHomeFront/,'only the selected wall can display front imagery');
assert.match(fragment,/totalEmissiveRadiance\*=vJcHomeFront/,'side walls cannot inherit the front image window mask');
assert.equal(shader.uniforms.jcHomeSideMap.value,surface.sideSurface.map);
console.log('PASS: source wall selection, rotated/off-center footprints, disconnected wings, missing roads, source roofs and composed home shader.');
