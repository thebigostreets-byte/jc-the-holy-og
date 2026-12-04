import * as THREE from './three.module.js';
import {configureBlenderSurface,setBlenderSurfaceLighting} from './blender-realism.js';
import {getFacadeEmissiveMap} from './photo-facades.js';
import {buildFullWorldTile} from './full-world-tile.js';
import {decodeCityTile} from './city-tile-decoder.js';
import {createWorkBudget} from './frame-work.js';
import {sourceFeatureExclusionCount,shouldRenderSourceFeature} from './source-feature-decisions.js';
import {BOULDER_ROOF_GAP_BUILDINGS,makeBoulderRoofGapCap} from './boulder-roof-repair.js?v=samstown-gable-closure-1';

function relativeImage(tile,uri){const parts=(tile.slice(0,tile.lastIndexOf('/')+1)+uri).split('/'),out=[];for(const part of parts){if(part==='..')out.pop();else if(part!=='.')out.push(part);}return out.join('/').replace(/generated_stucco\.png$/,'generated_stucco.webp');}
export function createFullWorldGeometry(game,{loadBytes,loadGeometryBytes=loadBytes,loadPackedTile=null,concurrency=2,onProgress=()=>{},WorkerClass=globalThis.Worker,loadTexture,imageryAvailable=()=>true,yieldTask=()=>globalThis.scheduler?.yield?globalThis.scheduler.yield():new Promise(resolve=>setTimeout(resolve,0))}={}){
 if(typeof loadBytes!=='function')throw Error('Complete world requires a geometry loader.');
 const tiles=new Map(),root=new THREE.Group(),textures=new Map(),materials=new Map(),workers=new Set();root.name='Complete exact source world';game.scene.add(root);
 const lanes=Math.max(1,Math.min(4,Math.floor(concurrency)||1)),limit=game.mobileMap?256:512;
 let nightMode=false;
 let active=null,expected=[],total=0,sourceBuildings=0,renderedBuildings=0,triangles=0,residentBytes=0,batchCount=0,disposed=false,lastRevision=-1,nextVisibility=0;
 const decoderModes=new Set(),timings={downloadMs:0,decodeMs:0,attachMs:0};let startedAt=null,elapsedMs=0,decoderFallbacks=0,lastDecoderFailure=null,preparedTiles=0;
 const decoderMode=()=>decoderModes.size>1?'mixed':[...decoderModes][0]||'pending';
 const measure=async(key,task)=>{const start=performance.now();try{return await task();}finally{timings[key]+=performance.now()-start;}};
 const snapshot=()=>({completed:tiles.size,total,sourceBuildings,renderedBuildings,triangles,residentBytes,preparedTiles,mode:'all',geometry:'source-meshes',batches:batchCount,decoderMode:decoderMode(),decoderFallbacks,lastDecoderFailure,timings:{...timings,elapsedMs:elapsedMs+(startedAt===null?0:performance.now()-startedAt)}});
 const report=(tile,phase='attach',work={})=>{
  const value={...snapshot(),...work,tile,phase,lastProgressAt:performance.now()};
  if(typeof window!=='undefined')window.JC_FULL_WORLD_PROGRESS=value;
  try{onProgress(value);}catch(error){console.warn('World loading progress could not be displayed.',error);}
 };
 function maskBuilding(mesh,buildingId,destroyed){
  const attribute=mesh.geometry.index,backups=mesh.userData.destroyedRanges;
  let changed=0;
  for(const [id,start,count]of mesh.userData.featureRanges||[]){
   if(id!==buildingId)continue;
   if(destroyed&&!backups.has(start)){
    backups.set(start,attribute.array.slice(start,start+count));
    attribute.array.fill(attribute.array[start],start,start+count);
   }else if(!destroyed&&backups.has(start)){
    attribute.array.set(backups.get(start),start);backups.delete(start);
   }else continue;
   attribute.addUpdateRange?.(start,count);attribute.needsUpdate=true;changed+=count;
  }
  return changed;
 }
 function setBuildingDestroyed(buildingId,destroyed){
  const owner=game.buildings?.get(buildingId)?.parent;
  const sectionId=owner?[...game.loaded||[]].find(([,group])=>group===owner)?.[0]:null;
  const candidates=sectionId?[tiles.get(sectionId)]:tiles.values();
  let changed=0;
  for(const group of candidates)for(const mesh of group?.children||[])changed+=maskBuilding(mesh,buildingId,destroyed);
  return changed;
 }
 async function imageTexture(uri,{repeat=false,limit:maximum=limit}={}){
  const key=`${maximum}:${repeat}:${uri}`;
  if(textures.has(key))return textures.get(key);
  const task=(async()=>{
   if(loadTexture)return loadTexture(uri,{limit:maximum,repeat});
   const raw=await loadBytes(uri),mime=/\.webp$/i.test(uri)?'image/webp':/\.png$/i.test(uri)?'image/png':'image/jpeg';
   let image;
   if(typeof createImageBitmap==='function'){
    const bitmap=await createImageBitmap(new Blob([raw],{type:mime}));
    try{const ratio=Math.min(1,maximum/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);image=canvas;}finally{bitmap.close?.();}
   }else{
    const url=URL.createObjectURL(new Blob([raw],{type:mime}));
    try{image=await new THREE.ImageLoader().loadAsync(url);}finally{URL.revokeObjectURL(url);}
    const ratio=Math.min(1,maximum/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);image=canvas;
   }
   const texture=new THREE.Texture(image);texture.flipY=false;texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=repeat?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;texture.anisotropy=Math.min(game.lowGpu?2:8,game.renderer?.capabilities?.getMaxAnisotropy?.()||1);texture.needsUpdate=true;return texture;
  })();textures.set(key,task);
  try{return await task;}catch(error){textures.delete(key);throw error;}
 }
 function imageBinding(batch,section){
  const uri=batch.imageUri?relativeImage(section.uri,batch.imageUri):null;
  const overview=batch.kind!=='walls'&&/^assets\/imagery\/C\d{2}_R\d{2}\.jpg$/.test(uri||'')&&!imageryAvailable(uri);
  if(overview&&(!Array.isArray(game.cityBounds)||game.cityBounds.length!==4||game.cityBounds[2]<=game.cityBounds[0]||game.cityBounds[3]<=game.cityBounds[1]))throw Error('Complete world overview imagery requires geographic city bounds.');
  return {uri:overview?'assets/overview.jpg':uri,overview};
 }
 function applyNight(material){
  if(!material.userData.fullWorldWall)return;
  if(setBlenderSurfaceLighting(material,nightMode))return;
  const glow=getFacadeEmissiveMap(material.map,{generated:true});
  if(material.emissiveMap!==(glow||null)){material.emissiveMap=glow||null;material.needsUpdate=true;}
  material.emissive.setHex(0xffdfb5);material.emissiveIntensity=nightMode&&glow?1.05:0;
 }
 function setNight(active){nightMode=!!active;for(const task of materials.values())Promise.resolve(task).then(applyNight,()=>{});}
 async function materialFor(batch,binding){
  const {uri,overview}=binding,repeat=batch.kind==='walls',key=JSON.stringify([uri,repeat,batch.roughness,batch.metalness,batch.doubleSided]);
  if(materials.has(key))return materials.get(key);
  const task=(async()=>new THREE.MeshStandardMaterial({name:`Full world ${batch.kind}`,vertexColors:true,map:uri?await imageTexture(uri,{repeat,limit:overview?1024:repeat?512:limit}):null,roughness:batch.roughness,metalness:batch.metalness,side:batch.doubleSided?THREE.DoubleSide:THREE.FrontSide}))();
  materials.set(key,task);try{const material=await task;if(uri?.includes("assets/blender/"))configureBlenderSurface(material,{wall:repeat});material.userData.fullWorldWall=repeat;applyNight(material);return material;}catch(error){materials.delete(key);throw error;}
 }
 function decoderLane(){
  let worker=null,jobId=0,unavailable=!WorkerClass;
  async function pack(raw,section){
   if(disposed)throw Error('Complete world loader was disposed.');
   if(!unavailable){
    try{
     if(!worker){worker=new WorkerClass(new URL('./full-world-tile-worker.js',import.meta.url),{type:'module'});workers.add(worker);}decoderModes.add('worker');
     const result=await new Promise((resolve,reject)=>{
      const id=++jobId,input=raw.slice(),timer=setTimeout(()=>{const error=Error('Complete world geometry worker timed out.');error.workerFailure=true;reject(error);},120000);
      worker.onmessage=({data})=>{if(data.id!==id)return;if(data.progress){report(section.id,'decode',data.progress);return;}clearTimeout(timer);data.error?reject(Error(data.error)):resolve(data.value);};
      worker.onerror=()=>{clearTimeout(timer);const error=Error('Complete world geometry worker unavailable.');error.workerFailure=true;reject(error);};
      try{worker.postMessage({id,bytes:input},[input.buffer]);}catch(error){clearTimeout(timer);error.workerFailure=true;reject(error);}
     });return result;
    }catch(error){
     if(!error.workerFailure&&worker)throw error;
     decoderFallbacks++;lastDecoderFailure=error?.message||String(error);
     unavailable=true;if(worker){workers.delete(worker);worker.terminate();worker=null;}
    }
   }
   decoderModes.add('cooperative');report(section.id,'decode');
   // Most primitives are tiny. Four-item batches scheduled hundreds of
   // thousands of timer tasks for the full city; retain the time cap while
   // allowing enough cheap primitives to share each main-thread turn.
   const decoded=await decodeCityTile(raw),budget=createWorkBudget({items:256,milliseconds:4,yieldTask});
   return buildFullWorldTile(decoded,{yieldWork:budget,onProgress:work=>report(section.id,'decode',work)});
  }
  return {pack,close(){if(worker){workers.delete(worker);worker.terminate();worker=null;}}};
 }
 async function attach(section,packed){
  if(disposed)throw Error('Complete world loader was disposed.');
  if(section.buildings!==undefined&&packed.sourceBuildings!==section.buildings)throw Error(`World section ${section.id} contains ${packed.sourceBuildings} / ${section.buildings} source buildings.`);
  const expectedRendered=section.renderedBuildings??(section.buildings===undefined?packed.renderedBuildings:section.buildings-sourceFeatureExclusionCount(section.id));
  // A prepared shard may lag the current source-feature decisions. Reconcile
  // only explicitly excluded feature ranges so the tile remains loadable.
  if(packed.renderedBuildings!==expectedRendered){
   const exclusions=packed.batches.flatMap(batch=>(batch.featureRanges||[]).filter(([id])=>!shouldRenderSourceFeature(id,section.id)));
   if(exclusions.length===packed.renderedBuildings-expectedRendered&&exclusions.length>0){
    for(const batch of packed.batches){
     const removed=(batch.featureRanges||[]).filter(([id])=>!shouldRenderSourceFeature(id,section.id));
     if(!removed.length)continue;
     const spans=removed.map(([,start,count])=>[start,start+count]).sort((a,b)=>a[0]-b[0]);
     const indices=batch.indices,keep=[];let cursor=0;
     for(const [start,end] of spans){keep.push(indices.subarray(cursor,start));cursor=end;}
     keep.push(indices.subarray(cursor));
     const next=new indices.constructor(keep.reduce((n,part)=>n+part.length,0));let offset=0;
     for(const part of keep){next.set(part,offset);offset+=part.length;}
     let removedBefore=0;
     batch.featureRanges=(batch.featureRanges||[]).filter(([id])=>shouldRenderSourceFeature(id,section.id)).map(([id,start,count])=>{
      const adjusted=[id,start-removedBefore,count];
      removedBefore+=spans.filter(([a,b])=>b<=start).reduce((n,[a,b])=>n+b-a,0);
      return adjusted;
     });
     batch.indices=next;
    }
    packed.renderedBuildings=expectedRendered;
   }
  }
  if(packed.renderedBuildings!==expectedRendered)throw Error(`World section ${section.id} renders ${packed.renderedBuildings} / ${expectedRendered} source-supported buildings.`);
  const group=new THREE.Group();group.name=`Full source ${section.id}`;group.position.set(packed.origin[0]-game.origin[0],0,game.origin[1]-packed.origin[1]);
  let bytes=0;
  try{
   for(const batch of packed.batches){
    const binding=imageBinding(batch,section);
    if(binding.overview){
     const [west,south,east,north]=game.cityBounds;
     for(let vertex=0;vertex<batch.positions.length/3;vertex++){
      batch.uvs[vertex*2]=(packed.origin[0]+batch.positions[vertex*3]-west)/(east-west);
      batch.uvs[vertex*2+1]=(north-packed.origin[1]+batch.positions[vertex*3+2])/(north-south);
      if(vertex&&vertex%8192===0)await yieldTask();
     }
    }
    const material=await materialFor(batch,binding),geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(batch.positions,3));geometry.setAttribute('normal',new THREE.BufferAttribute(batch.normals,3,true));geometry.setAttribute('uv',new THREE.BufferAttribute(batch.uvs,2));geometry.setAttribute('color',new THREE.BufferAttribute(batch.colors,3,true));geometry.setIndex(new THREE.BufferAttribute(batch.indices,1));
    geometry.boundingBox=new THREE.Box3(new THREE.Vector3(...batch.bounds.min),new THREE.Vector3(...batch.bounds.max));const center=geometry.boundingBox.getCenter(new THREE.Vector3());geometry.boundingSphere=new THREE.Sphere(center,center.distanceTo(geometry.boundingBox.max));
    const mesh=new THREE.Mesh(geometry,material);mesh.name=`${section.id} ${batch.kind}`;mesh.userData.fullWorldBatch=true;mesh.userData.sourceTriangles=batch.indices.length/3;mesh.userData.featureRanges=batch.featureRanges||[];mesh.userData.destroyedRanges=new Map();
    for(const id of new Set(mesh.userData.featureRanges.filter(([id])=>game.edits?.get(id)?.state).map(([id])=>id)))maskBuilding(mesh,id,true);
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;group.add(mesh);
    for(const key of ['positions','normals','uvs','colors','indices'])bytes+=batch[key].byteLength;
    await yieldTask();
   }
   const roofGapId=Object.entries(BOULDER_ROOF_GAP_BUILDINGS).find(([,tile])=>tile===section.id)?.[0];
   if(roofGapId){
    const walls=packed.batches.find(batch=>batch.kind==='walls'),range=walls?.featureRanges?.find(([id])=>id===roofGapId);
    if(range){const [,start,count]=range,points=[];for(let index=start;index<start+count;index++){const vertex=walls.indices[index];points.push([walls.positions[vertex*3],walls.positions[vertex*3+1],walls.positions[vertex*3+2]]);}const cap=makeBoulderRoofGapCap(THREE,roofGapId,points);if(cap)group.add(cap);}
   }
   if(disposed)throw Error('Complete world loader was disposed.');
   group.userData={sectionId:section.id,sourceBuildings:packed.sourceBuildings,renderedBuildings:packed.renderedBuildings,triangles:packed.triangles,residentBytes:bytes,fullWorldGeometry:true};
   group.visible=!game.loaded?.has(section.id);group.updateMatrix();group.matrixAutoUpdate=false;root.add(group);group.updateWorldMatrix(true,true);tiles.set(section.id,group);batchCount+=group.children.length;sourceBuildings+=packed.sourceBuildings;renderedBuildings+=packed.renderedBuildings;triangles+=packed.triangles;residentBytes+=bytes;report(section.id);
  }catch(error){group.traverse(object=>object.geometry?.dispose());throw error;}
 }
 async function load(sections){
  if(disposed)throw Error('Complete world loader was disposed.');
  if(active)return active;
  const ids=new Set();for(const section of sections){if(!section?.id||!section.uri||ids.has(section.id))throw Error('Complete world requires unique section IDs and geometry URLs.');ids.add(section.id);}
  if(!ids.size)throw Error('Complete world has no sections.');
  if(expected.length&&(expected.length!==sections.length||expected.some(id=>!ids.has(id))))throw Error('Complete world manifest changed during loading.');
  expected=[...ids];total=sections.length;
  startedAt=performance.now();
  if(typeof window!=='undefined'){window.JC_FULL_WORLD_LOADING=true;window.JC_FULL_WORLD_ERROR=null;}
  // Publish the real retained count immediately so the first worker and retry
  // receive a bounded grace period without claiming another tile is attached.
  report(null,'download');
  const queue=sections.filter(section=>!tiles.has(section.id));let next=0,failure=null;
  active=(async()=>{
   const tasks=Array.from({length:Math.min(lanes,queue.length)},async()=>{
    const decoder=decoderLane();
    try{while(!failure&&next<queue.length){const section=queue[next++];try{
     let packed;
     if(loadPackedTile){report(section.id,'download');packed=await measure('downloadMs',()=>loadPackedTile(section));decoderModes.add('prepared');preparedTiles++;}
     else{report(section.id,'download');const raw=await measure('downloadMs',()=>loadGeometryBytes(section.uri));report(section.id,'decode');packed=await measure('decodeMs',()=>decoder.pack(raw,section));}
     report(section.id,'attach');await measure('attachMs',()=>attach(section,packed));
    }catch(error){failure||=error;}}}finally{decoder.close();}
   });
   await Promise.all(tasks);
   if(failure)throw failure;
   if(root.parent!==game.scene||expected.some(id=>tiles.get(id)?.parent!==root)||tiles.size!==total)throw Error(`Only ${tiles.size} / ${total} exact world sections are attached.`);
   report(null,'ready');
   return snapshot();
  })();
  try{return await active;}catch(error){if(typeof window!=='undefined')window.JC_FULL_WORLD_ERROR=error.message;throw error;}
  finally{elapsedMs+=performance.now()-startedAt;startedAt=null;active=null;if(typeof window!=='undefined')window.JC_FULL_WORLD_LOADING=false;}
 }
 function update(now=performance.now()){
  const revision=game.tileRevision?.()??game.loaded?.size??0;if(revision===lastRevision&&now<nextVisibility)return;lastRevision=revision;nextVisibility=now+250;
  for(const [id,group] of tiles)group.visible=!game.loaded?.has(id);
 }
 function dispose(){
  disposed=true;for(const worker of workers)worker.terminate();workers.clear();root.traverse(object=>object.geometry?.dispose());game.scene.remove(root);tiles.clear();batchCount=0;
  for(const task of materials.values())Promise.resolve(task).then(material=>material.dispose(),()=>{});for(const task of textures.values())Promise.resolve(task).then(texture=>texture.dispose(),()=>{});materials.clear();textures.clear();
 }
 return {load,update,setNight,setBuildingDestroyed,stats:snapshot,tiles,root,dispose};
}
