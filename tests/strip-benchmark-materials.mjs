import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {brotliDecompressSync,gunzipSync} from 'node:zlib';
import vm from 'node:vm';
import * as THREE from '../three.module.js';
import {buildingSurface,installFacadeVariation} from '../physical-building-materials.js';
import {proxySkinMaterial} from '../proxy-skin-material.js';
import {isStripBenchmark,benchmarkMaterialGLSL} from '../strip-benchmark-materials.js';
import {createBellagioWaterMaterial,fountainNormalPixels} from '../bellagio-water.js';
import {createNightAsphalt} from '../strip-surface-finish.js';
import {addVegasLandmark} from '../landmark-models.js';
import {blenderFacadeGlow,blenderFacadeTint,setBlenderSurfaceLighting} from '../blender-realism.js';

const maps=Array.from({length:6},()=>new THREE.Texture());
for(const [id,name] of [['NGA14-259847','Bellagio Las Vegas'],['NGA14-524433','Paris Las Vegas']]){
 const recipe=buildingSurface(id,30,maps,[],{name},{stripPaintedFacades:maps});
 assert(recipe.benchmark);assert.equal(recipe.roughness,.78);assert.equal(recipe.metalness,.02);
 const material=new THREE.MeshStandardMaterial({map:recipe.map});installFacadeVariation(material,recipe);
 const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
 material.onBeforeCompile(shader);
 assert(shader.fragmentShader.includes(benchmarkMaterialGLSL));
 assert(shader.fragmentShader.includes('roughnessFactor=jcBenchmarkRoughness(sampledDiffuseColor.rgb)'));
 assert(shader.fragmentShader.includes('metalnessFactor=0.02*jcBenchmarkGlass(sampledDiffuseColor.rgb)'));
 assert(shader.fragmentShader.indexOf('#include <map_fragment>')<shader.fragmentShader.indexOf('roughnessFactor=jcBenchmarkRoughness'));
 assert(!shader.fragmentShader.includes('${'),'template expressions resolve before shader compilation');
 assert(material.userData.stripBenchmark);
 material.dispose();
}
for(const id of ['NGA14-339105','home-1',''])assert(!isStripBenchmark(id),'finish does not leak to other properties');
const other=buildingSurface('home-1',8,maps,[],null,{});assert(!other.benchmark);
const gameSource=readFileSync('jc-map-game.js','utf8');
const wall=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({name:'NGA14-259847_walls',map:maps[0]}));
wall.material.userData={stripBenchmark:true,stripAlwaysLit:true,skinKey:'strip-inpaint-1'};
const context=vm.createContext({blenderFacadeGlow,blenderFacadeTint,setBlenderSurfaceLighting,game:{edits:new Map()},buildingHash:()=>0,buildingNightMode:true,getFacadeEmissiveMap:()=>maps[1]});
vm.runInContext(gameSource.slice(gameSource.indexOf('function applyBuildingTheme('),gameSource.indexOf('function restoredMap(')),context);
context.applyBuildingTheme(wall,'NGA14-259847');assert.equal(wall.material.emissiveMap,maps[1]);assert.equal(wall.material.emissiveIntensity,.8);
context.buildingNightMode=false;context.applyBuildingTheme(wall,'NGA14-259847');assert.equal(wall.material.emissiveIntensity,0,'hero facades stop self-lighting in daytime');
context.buildingNightMode=true;context.getFacadeEmissiveMap=()=>null;context.applyBuildingTheme(wall,'NGA14-259847');assert.equal(wall.material.emissiveMap,null);assert.equal(wall.material.emissiveIntensity,0,'failed mask does not make the entire facade glow');
wall.geometry.dispose();wall.material.dispose();
const far=proxySkinMaterial(THREE,{map:maps[0],emissiveMap:maps[1]},false);
const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};far.onBeforeCompile(shader);
assert(shader.fragmentShader.includes(benchmarkMaterialGLSL),'detailed and proxy facades share exactly the same classifier');
assert(shader.fragmentShader.includes('if(vJcSkinStripGlow>1.5&&vJcSkinFinish.y<0.25)'),'only marked hero instances get the finish');
assert(!shader.vertexShader.includes('attribute float jcBenchmark'),'no additional vertex attribute on low-end GPUs');
far.dispose();

const water=createBellagioWaterMaterial(),pixels=fountainNormalPixels();
assert.equal(pixels.length,64*64*4);assert.deepEqual(pixels,fountainNormalPixels(),'repeat loads are deterministic');
assert.equal(water.normalMap.colorSpace,THREE.NoColorSpace);assert.equal(water.normalMap.wrapS,THREE.RepeatWrapping);
assert.equal(water.normalMap,water.clearcoatNormalMap,'one small texture serves both water lobes');
assert.equal(water.metalness,0);assert.equal(water.ior,1.333);assert(!water.transparent,'no full-basin transparency sorting');
for(let i=0;i<pixels.length;i+=4){const n=[pixels[i],pixels[i+1],pixels[i+2]].map(v=>v/255*2-1);assert(Math.abs(Math.hypot(...n)-1)<.015);assert(n[2]>.8);}
water.normalMap.dispose();water.dispose();
const base=new THREE.MeshStandardMaterial({roughnessMap:maps[2],normalMap:maps[3]}),road=createNightAsphalt(base);
assert.equal(road.clearcoatRoughnessMap,base.roughnessMap);assert.equal(road.clearcoatNormalMap,base.normalMap);assert.equal(road.metalness,0);
road.dispose();base.dispose();

// Confirm the real shipped anchors, and exercise landmark construction using
// their actual footprint extents/elevation, not just a skyscraper-sized fixture.
const bytes=brotliDecompressSync(readFileSync('tiles/C15_R14.glb.br'));
const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
for(const id of ['NGA14-259847','NGA14-524433']){
 const node=gltf.nodes.find(n=>n.extras?.buildingId===id);assert(node);
 const collider=structuredClone(node.extras.collider),min=new THREE.Vector3(...collider.min),max=new THREE.Vector3(...collider.max),size=max.clone().sub(min);
 const building=new THREE.Group();building.userData=structuredClone(node.extras);building.position.fromArray(node.translation);
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(size.x,size.y,size.z),new THREE.MeshStandardMaterial());mesh.position.copy(min).add(max).multiplyScalar(.5);building.add(mesh);
 assert(addVegasLandmark(THREE,building));assert.deepEqual(building.userData.collider,collider,'appearance leaves collision metadata intact');
 const instances=building.children.filter(o=>o.isInstancedMesh);assert(instances.reduce((n,o)=>n+o.count,0)<=128);
 const matrix=new THREE.Matrix4();for(const batch of instances)for(let i=0;i<batch.count;i++){batch.getMatrixAt(i,matrix);assert(matrix.elements.every(Number.isFinite));}
 if(id==='NGA14-524433'){
  const legs=instances.find(o=>o.userData.jcLandmarkDetail==='structural-beam'&&Math.abs(o.geometry.parameters.radiusBottom-1.15)<1e-6);
  assert.equal(legs.count,28,'four legs follow seven joined tapered segments');
  const a=new THREE.Vector3(0,.5,0),b=new THREE.Vector3(0,-.5,0);
  for(let leg=0;leg<4;leg++)for(let segment=0;segment<6;segment++){
   legs.getMatrixAt(leg*7+segment,matrix);const top=a.clone().applyMatrix4(matrix);
   legs.getMatrixAt(leg*7+segment+1,matrix);const bottom=b.clone().applyMatrix4(matrix);
   assert(top.distanceTo(bottom)<.0001,'successive tapered leg segments meet');
  }
 }
 building.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
}
maps.forEach(t=>t.dispose());
const assets=JSON.parse(readFileSync('scripts/public-assets.json','utf8'));
for(const file of ['bellagio-water.js','strip-benchmark-materials.js']){assert(assets.includes(file));assert(readFileSync(file).length>0);}
assert.deepEqual(gunzipSync(readFileSync('map.html.gz')),readFileSync('map.html'),'compressed entry cannot serve the stale import graph');
console.log('PASS benchmark scope, shared near/far PBR, texture budget, physical water, real source anchors, collision preservation and joined tower lattice. GPU rendering remains a browser QA gate.');
