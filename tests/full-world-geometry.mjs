import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {brotliDecompressSync,brotliCompressSync} from 'node:zlib';
import * as THREE from '../three.module.js';
import initBrotli from '../vendor/brotli/brotli_dec_wasm.js';
import {buildFullWorldTile} from '../full-world-tile.js';
import {createFullWorldGeometry} from '../full-world-geometry.js';
import {SOURCE_FEATURE_DECISIONS,shouldRenderSourceFeature,sourceFeatureExclusionCount} from '../source-feature-decisions.js';

const manifest=JSON.parse(readFileSync(new URL('../city-manifest.json',import.meta.url),'utf8')).manifest;
const sections=manifest.sections;
const widths={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
const readers={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'};
const components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
function sourceGeometry(raw){
 const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),jsonLength=view.getUint32(12,true),binStart=28+jsonLength;
 const g=JSON.parse(new TextDecoder().decode(raw.subarray(20,20+jsonLength))),parents=new Map(),matrices=new Map();
 for(let i=0;i<g.nodes.length;i++)for(const child of g.nodes[i].children||[])parents.set(child,i);
 function matrix(i){
  if(matrices.has(i))return matrices.get(i);
  const node=g.nodes[i],m=node.matrix?new THREE.Matrix4().fromArray(node.matrix):new THREE.Matrix4().compose(new THREE.Vector3(...(node.translation||[0,0,0])),new THREE.Quaternion(...(node.rotation||[0,0,0,1])),new THREE.Vector3(...(node.scale||[1,1,1])));
  if(parents.has(i))m.premultiply(matrix(parents.get(i)));matrices.set(i,m);return m;
 }
 function attribute(index){
  const a=g.accessors[index],b=g.bufferViews[a.bufferView],n=components[a.type],out=[];
  for(let row=0;row<a.count;row++)for(let col=0;col<n;col++){
   const offset=binStart+(b.byteOffset||0)+(a.byteOffset||0)+row*(b.byteStride||widths[a.componentType]*n)+col*widths[a.componentType];
   let value=view[readers[a.componentType]](offset,true);
   if(a.extras?.jcEncoding==='normal8')value/=127;
   else if(a.extras?.jcEncoding)value=a.extras.sourceMin[col]+value/65535*(a.extras.sourceMax[col]-a.extras.sourceMin[col]);
   else if(a.normalized){const divisor={5120:127,5121:255,5122:32767,5123:65535}[a.componentType];if(divisor)value=Math.max(-1,value/divisor);}
   out.push(value);
  }
  return out;
 }
 const triangles=new Map(),ids=new Set(),renderedIds=new Set();let count=0;
 for(let i=0;i<g.nodes.length;i++){
  const node=g.nodes[i];if(node.mesh===undefined)continue;
  if(node.extras?.buildingId)ids.add(node.extras.buildingId);
  if(!shouldRenderSourceFeature(node.extras?.buildingId))continue;
  if(node.extras?.buildingId)renderedIds.add(node.extras.buildingId);
  const transform=matrix(i),flip=transform.determinant()<0;
  for(const primitive of g.meshes[node.mesh].primitives){
   const positions=attribute(primitive.attributes.POSITION),indices=primitive.indices===undefined?Array.from({length:positions.length/3},(_,i)=>i):attribute(primitive.indices);
   const transformed=new Float32Array(positions.length);
   for(let vertex=0;vertex<positions.length;vertex+=3){const point=new THREE.Vector3(...positions.slice(vertex,vertex+3)).applyMatrix4(transform);transformed.set([point.x,point.y,point.z],vertex);}
   for(let j=0;j<indices.length;j+=3){
    const corners=[indices[j],indices[j+(flip?2:1)],indices[j+(flip?1:2)]];
    const key=corners.map(index=>[...transformed.subarray(index*3,index*3+3)].map(value=>value.toFixed(3)).join(',')).join(';');
    triangles.set(key,(triangles.get(key)||0)+1);count++;
   }
  }
 }
 return {triangles,count,sourceBuildings:ids.size,renderedBuildings:renderedIds.size,origin:[g.asset.extras.originEasting,g.asset.extras.originNorthing]};
}
function packedTriangles(packed){
 const result=new Map();
 for(const batch of packed.batches){
  assert.equal(batch.indices.length%3,0);assert.equal(batch.positions.length,batch.normals.length);
  assert.equal(batch.positions.length,batch.colors.length);assert.equal(batch.uvs.length*3,batch.positions.length*2);
  const bounds=new THREE.Box3().setFromBufferAttribute(new THREE.BufferAttribute(batch.positions,3));
  assert.deepEqual(batch.bounds.min,bounds.min.toArray(),'worker bounds include every transformed source vertex');
  assert.deepEqual(batch.bounds.max,bounds.max.toArray(),'worker bounds match the actual resident geometry');
  for(let i=0;i<batch.indices.length;i+=3){
   const key=[...batch.indices.subarray(i,i+3)].map(index=>{
    assert.ok(index>=0&&index<batch.positions.length/3,'every batched triangle references a resident vertex');
    return [...batch.positions.subarray(index*3,index*3+3)].map(value=>value.toFixed(3)).join(',');
   }).join(';');
   result.set(key,(result.get(key)||0)+1);
  }
 }
 return result;
}
function assertFidelity(raw,packed,label){
 const source=sourceGeometry(raw);
 assert.equal(packed.triangles,source.count,label+' retains every exact source triangle');
 assert.equal(packed.sourceBuildings,source.sourceBuildings,label+' retains the source inventory count');
 assert.equal(packed.renderedBuildings,source.renderedBuildings,label+' reports currently renderable source features separately');
 assert.deepEqual(packed.origin,source.origin);
 assert.deepEqual(packedTriangles(packed),source.triangles,label+' preserves triangle coordinates, source transforms and winding');
 return source;
}
function fixture({images=false}={}){
 const chunks=[],views=[],accessors=[];let offset=0;
 function attr(values,type,componentType){
  const bytes=Buffer.from(values.buffer,values.byteOffset,values.byteLength);const index=accessors.length;
  views.push({buffer:0,byteOffset:offset,byteLength:bytes.length});
  accessors.push({bufferView:views.length-1,componentType,count:values.length/components[type],type});
  const padded=Buffer.alloc(Math.ceil(bytes.length/4)*4);bytes.copy(padded);chunks.push(padded);offset+=padded.length;return index;
 }
 const position=attr(new Float32Array([0,0,0,1,0,0,1,1,0,0,1,0]),'VEC3',5126);
 const normal=attr(new Float32Array([0,0,1,0,0,1,0,0,1,0,0,1]),'VEC3',5126);
 const uv=attr(new Float32Array([0,0,1,0,1,1,0,1]),'VEC2',5126);
 const walls=attr(new Uint16Array([0,1,2]),'SCALAR',5123),roofs=attr(new Uint16Array([0,2,3]),'SCALAR',5123);
 const attributes={POSITION:position,NORMAL:normal,TEXCOORD_0:uv};
 const g={asset:{version:'2.0',extras:{originEasting:648949.782,originNorthing:3983561.814}},buffers:[{byteLength:offset}],bufferViews:views,accessors,
  materials:[{name:'test_walls',pbrMetallicRoughness:{baseColorFactor:[.2,.4,.6,1]}},{name:'test_roof',pbrMetallicRoughness:{baseColorFactor:[1,.5,.25,1]}}],
  meshes:[{primitives:[{attributes,indices:walls,material:0},{attributes,indices:roofs,material:1}]}],
  nodes:[{translation:[10,20,30],children:[1]},{mesh:0,translation:[3,4,5],rotation:[0,Math.SQRT1_2,0,Math.SQRT1_2],scale:[2,3,4],extras:{buildingId:'building-a'}},{mesh:0,matrix:[-1,0,0,0,0,2,0,0,0,0,1,0,-3,2,5,1],extras:{buildingId:'building-b'}}],
  scenes:[{nodes:[0,2]}],scene:0};
 if(images){
  g.images=[{uri:'../assets/generated_stucco.png'},{uri:'../assets/imagery/C00_R00.jpg'}];g.textures=[{source:0},{source:1}];
  g.materials[0].pbrMetallicRoughness.baseColorTexture={index:0};g.materials[1].pbrMetallicRoughness.baseColorTexture={index:1};
 }
 const json=Buffer.from(JSON.stringify(g)),jsonPadded=Buffer.alloc(Math.ceil(json.length/4)*4,32);json.copy(jsonPadded);
 const bin=Buffer.concat(chunks),out=Buffer.alloc(28+jsonPadded.length+bin.length);
 out.writeUInt32LE(0x46546c67,0);out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(jsonPadded.length,12);out.writeUInt32LE(0x4e4f534a,16);jsonPadded.copy(out,20);
 out.writeUInt32LE(bin.length,20+jsonPadded.length);out.writeUInt32LE(0x004e4942,24+jsonPadded.length);bin.copy(out,28+jsonPadded.length);
 return out;
}
const rawFixture=fixture(),packedFixture=await buildFullWorldTile(rawFixture);
assertFidelity(rawFixture,packedFixture,'TRS/hierarchy/reflected matrix fixture');
assert.equal(packedFixture.sourceBuildings,2);assert.equal(packedFixture.triangles,4);
assert.deepEqual(new Set(packedFixture.batches.map(batch=>batch.kind)),new Set(['walls','roofs']));
assert.ok(packedFixture.batches.every(batch=>batch.featureRanges.length===2),'source building IDs retain their exact index ranges');
assert.ok(packedFixture.batches.every(batch=>batch.indices instanceof Uint16Array));
await assert.rejects(buildFullWorldTile(new Uint8Array(32)),/invalid/i);
let auditedTriangles=0,auditedBuildings=0,auditedRenderedBuildings=0,auditedBytes=0;
const audited=process.argv.includes('--all-assets')?sections:sections.filter(section=>['C15_R12','C15_R14','C00_R00','C34_R34'].includes(section.id));
for(const section of audited){
 const compressed=readFileSync(new URL('../'+section.uri+'.br',import.meta.url)),raw=brotliDecompressSync(compressed),packed=await buildFullWorldTile(raw);
 const source=assertFidelity(raw,packed,section.id);auditedTriangles+=source.count;auditedBuildings+=source.sourceBuildings;auditedRenderedBuildings+=source.renderedBuildings;
 for(const batch of packed.batches)for(const key of ['positions','normals','uvs','colors','indices'])auditedBytes+=batch[key].byteLength;
 const excluded=sourceFeatureExclusionCount(section.id);
 assert.equal(source.sourceBuildings,section.buildings,section.id+' source inventory matches the authoritative manifest');
 assert.equal(source.renderedBuildings,section.buildings-excluded,section.id+' renderable building coverage matches the source manifest minus evidence-backed exclusions');
 if(section.id==='C15_R12')assert.ok(packed.batches.every(batch=>batch.featureRanges.every(([id])=>id!=='NGA14-369233')),'the 2014 extrusion contradicted by the 2024 aerial is excluded from rendered world geometry');
}
console.log('PASS source geometry fidelity: '+audited.length+' shipped city tiles, '+auditedBuildings+' source records, '+auditedRenderedBuildings+' rendered buildings, '+auditedTriangles+' triangles, '+auditedBytes+' resident geometry bytes; quantized accessors, node TRS/hierarchy/matrices and reflected winding preserved.');

await initBrotli({module_or_path:readFileSync(new URL('../vendor/brotli/brotli_dec_wasm_bg.wasm',import.meta.url))});
function layerHarness({failAfter=Infinity}={}){
 const game={scene:new THREE.Scene(),origin:[manifest.boundsEPSG32611[0],manifest.boundsEPSG32611[1]],loaded:new Map(),mobileMap:false};
 const requests=[],progress=[],state={failAfter};
 const layer=createFullWorldGeometry(game,{WorkerClass:null,concurrency:1,yieldTask:async()=>{},loadTexture:async()=>new THREE.Texture(),loadBytes:async uri=>{
  requests.push(uri);if(layer.tiles.size>=state.failAfter)throw Object.assign(Error('World allocation failed'),{code:'CITY_MEMORY_BUDGET'});
  return brotliCompressSync(rawFixture);
 },onProgress:value=>progress.push({...value,attached:game.scene.children.reduce((count,group)=>count+group.children.filter(tile=>tile.userData.fullWorldGeometry).length,0)})});
 return {game,layer,state,requests,progress};
}
const all=layerHarness();
const fixtureSections=sections.map(section=>({...section,buildings:2,renderedBuildings:2}));
const result=await all.layer.load(fixtureSections);
assert.equal(result.mode,'all');assert.equal(result.completed,1225);assert.equal(result.total,1225);
assert.equal(all.layer.tiles.size,1225);
assert.deepEqual([...all.layer.tiles.keys()].sort(),sections.map(section=>section.id).sort(),'every real manifest section has resident exact geometry');
assert.equal(all.requests.length,1225);assert.equal(new Set(all.requests).size,1225);
assert.equal(result.sourceBuildings,2450);assert.equal(result.triangles,4900,'resident layer counts all fixture source triangles without replacement proxies');
assert.equal(result.renderedBuildings,2450,'resident layer reports rendered buildings separately from source records');
for(const group of all.layer.tiles.values())assert.ok(group.parent,'every claimed tile is attached to the scene');
assert.ok(all.progress.length>0);assert.equal(all.progress.at(-1).completed,1225);
for(const value of all.progress)assert.equal(value.completed,value.attached,'progress counts geometry physically attached to the scene');
all.game.loaded.set('C15_R14',new THREE.Group());all.layer.update(0);
assert.equal(all.layer.tiles.get('C15_R14').visible,false,'interactive detail temporarily covers its exact resident section');
all.game.loaded.clear();all.layer.update(1000);
assert.equal(all.layer.tiles.get('C15_R14').visible,true,'exact resident geometry becomes visible again after nearby detail moves away');
assert.equal(all.layer.tiles.size,1225,'detail movement cannot evict resident whole-world geometry');
assert.equal(all.requests.length,1225,'moving detail coverage does not reload resident geometry');
const detached=all.layer.tiles.get('C34_R34');all.layer.root.remove(detached);
await assert.rejects(all.layer.load(fixtureSections),/attached|scene|geometry/i,'a retained Map key cannot claim a detached tile is ready');
all.layer.root.add(detached);all.game.scene.remove(all.layer.root);
await assert.rejects(all.layer.load(fixtureSections),/attached|scene|geometry/i,'a detached world root cannot claim scene readiness');
all.layer.dispose();assert.equal(all.layer.tiles.size,0);

const edited=layerHarness();edited.game.edits=new Map([['building-a',{state:'crumble'}]]);
await edited.layer.load([{...sections[0],buildings:2}]);
const editedGroup=edited.layer.tiles.get(sections[0].id);
const originals=packedFixture.batches.map(batch=>batch.indices.slice());
for(const [i,mesh]of editedGroup.children.entries()){
 const a=mesh.geometry.index.array;
 for(const [id,start,count]of mesh.userData.featureRanges){
  if(id==='building-a')assert.ok(a.subarray(start,start+count).every(index=>index===a[start]),'a saved ruin stays hidden in resident geometry');
  else assert.deepEqual(a.subarray(start,start+count),originals[i].subarray(start,start+count),'neighboring buildings stay intact');
 }
}
edited.layer.setBuildingDestroyed('building-a',false);
for(const [i,mesh]of editedGroup.children.entries())assert.deepEqual(mesh.geometry.index.array,originals[i],'rebuild restores the original triangles byte for byte');
assert.equal(edited.layer.setBuildingDestroyed('building-a',true),6);
assert.equal(edited.layer.setBuildingDestroyed('building-a',true),0,'repeated destruction preserves the original backup');
edited.game.loaded.set(sections[0].id,new THREE.Group());edited.layer.update(0);edited.game.loaded.clear();edited.layer.update(1000);
assert.equal(editedGroup.visible,true);
assert.ok(editedGroup.children.every(mesh=>mesh.userData.destroyedRanges.size===1),'ruins persist after interactive detail unloads');
edited.layer.setBuildingDestroyed('building-a',false);
for(const [i,mesh]of editedGroup.children.entries())assert.deepEqual(mesh.geometry.index.array,originals[i]);
edited.layer.dispose();

const interrupted=layerHarness({failAfter:7});
await assert.rejects(interrupted.layer.load(fixtureSections),/World allocation failed/);
assert.equal(interrupted.layer.tiles.size,7,'successfully attached sections survive failure');
assert.ok(interrupted.progress.every(value=>value.completed<1225),'allocation failure cannot emit complete progress');
interrupted.state.failAfter=Infinity;
const retry=await interrupted.layer.load(fixtureSections);
assert.equal(retry.completed,1225);assert.equal(interrupted.requests.length,1226,'retry skips the seven resident sections and retries the failed one');
assert.equal(interrupted.layer.tiles.size,1225);
interrupted.layer.dispose();
const invalid=layerHarness();
await assert.rejects(invalid.layer.load([sections[0],sections[0]]),/duplicate|unique/i);
assert.equal(invalid.layer.tiles.size,0,'duplicate section IDs are rejected before attaching geometry');
invalid.layer.dispose();
const wrongSource=layerHarness();
await assert.rejects(wrongSource.layer.load([{...sections[0],buildings:3}]),/source buildings/i);
assert.equal(wrongSource.layer.tiles.size,0,'a tile missing even one expected source building is never admitted');wrongSource.layer.dispose();
console.log('PASS full-world residency: all 1,225 manifest sections attached together, exact source totals, retained while detail moves, failure retains partial world, retry only loads missing sections, duplicate IDs rejected.');

const imageryFixture=fixture({images:true}),textureRequests=[];
const imageryGame={scene:new THREE.Scene(),origin:manifest.boundsEPSG32611.slice(0,2),cityBounds:manifest.boundsEPSG32611,loaded:new Map()};
const imageryLayer=createFullWorldGeometry(imageryGame,{WorkerClass:null,concurrency:1,yieldTask:async()=>{},imageryAvailable:()=>false,loadBytes:async()=>imageryFixture,loadTexture:async(uri,options)=>{
 textureRequests.push({uri,...options});const texture=new THREE.Texture();texture.userData.uri=uri;return texture;
}});
await imageryLayer.load(fixtureSections.slice(0,2));
assert.equal(textureRequests.filter(request=>request.uri==='assets/overview.jpg').length,1,'missing per-tile aerials share one geographic overview texture');
assert.ok(textureRequests.every(request=>!request.uri.includes('/imagery/')),'missing tile aerials are never requested as though available');
assert.equal(textureRequests.find(request=>request.uri==='assets/generated_stucco.webp').repeat,true,'facades keep repeated local UV texture');
const [west,south,east,north]=manifest.boundsEPSG32611;
for(const tile of imageryLayer.tiles.values())for(const mesh of tile.children){
 const position=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv;
 if(mesh.material.map.userData.uri!=='assets/overview.jpg')continue;
 for(let vertex=0;vertex<position.count;vertex++){
  const expectedU=(648949.782+position.getX(vertex)-west)/(east-west),expectedV=(north-3983561.814+position.getZ(vertex))/(north-south);
  assert.ok(Math.abs(uv.getX(vertex)-expectedU)<1e-6,'overview U matches source vertex geographic easting');
  assert.ok(Math.abs(uv.getY(vertex)-expectedV)<1e-6,'overview V matches source vertex geographic northing');
 }
}
imageryLayer.dispose();
const localTextureRequests=[];
const localImagery=createFullWorldGeometry(imageryGame,{WorkerClass:null,concurrency:1,yieldTask:async()=>{},imageryAvailable:()=>true,loadBytes:async()=>imageryFixture,loadTexture:async uri=>{
 localTextureRequests.push(uri);const texture=new THREE.Texture();texture.userData.uri=uri;return texture;
}});
await localImagery.load(fixtureSections.slice(0,1));
assert.ok(localTextureRequests.includes('assets/imagery/C00_R00.jpg'),'available source aerial keeps its actual tile texture');
assert.ok(!localTextureRequests.includes('assets/overview.jpg'));
const localRoof=localImagery.tiles.values().next().value.children.find(mesh=>mesh.material.map.userData.uri.includes('/imagery/'));
const packedRoof=(await buildFullWorldTile(imageryFixture)).batches.find(batch=>batch.kind==='roofs');
assert.deepEqual(localRoof.geometry.attributes.uv.array,packedRoof.uvs,'available local imagery preserves the source UVs');
localImagery.dispose();
console.log('PASS full-world imagery: missing aerial tiles share one correctly projected geographic overview; available aerial imagery and repeated facade UVs retain source mapping.');

