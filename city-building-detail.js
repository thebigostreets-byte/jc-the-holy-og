import * as THREE from './three.module.js';
import {stripWallEdges} from './strip-master-detail.js';
import {buildingHash} from './physical-building-materials.js?v=strip-photo-priority-2';
import {stripCorridorAt} from './strip-corridor-v290.js?v=293';

// Close Strip buildings keep their source GIS footprint and photographic
// elevation. This pass supplies real, camera-close relief for floors, window
// bays and parapet edges on the same source building object.
export function cityFacadeDetailPlan(edges,{height=0,seed=0,limit=112}={}){
 const plan=[],floorHeight=height>=32?3.55:3.15;
 for(const edge of edges){
  if(edge.length<4||edge.high-edge.low<2.5)continue;
  const angle=-Math.atan2(edge.dz,edge.dx),nx=edge.nx||0,nz=edge.nz||0;
  const floors=Math.min(28,Math.max(1,Math.floor((edge.high-edge.low-.45)/floorHeight)));
  for(let floor=1;floor<=floors;floor++){
   const y=edge.low+Math.min(edge.high-edge.low-.22,floor*floorHeight);
   plan.push({x:edge.x+edge.dx*.5+nx*.13,y,z:edge.z+edge.dz*.5+nz*.13,w:edge.length,h:height>=32?.12:.09,d:.18,angle,kind:'floor'});
   if(height>=5){
    const bay=2.8+((seed>>>7)%5)*.38,windows=Math.min(28,Math.floor(edge.length/bay));
    for(let window=0;window<windows;window++){
     const center=(window+.5)*edge.length/windows;
     const left=center-edge.length/windows*.39,right=center+edge.length/windows*.39;
     const sill=edge.low+(floor-1)*floorHeight+.38,head=Math.min(edge.high-.28,edge.low+floor*floorHeight-.42),mid=(sill+head)*.5;
     const frameDepth=.13+((seed>>>(window%16))&1)*.035;
     plan.push({x:edge.x+edge.dx*center/edge.length+nx*.105,y:mid,z:edge.z+edge.dz*center/edge.length+nz*.105,w:Math.max(.3,right-left-.16),h:Math.max(.3,head-sill-.12),d:.045,angle,kind:'window-glass'});
     for(const along of [left,right])plan.push({x:edge.x+edge.dx*along/edge.length+nx*.15,y:mid,z:edge.z+edge.dz*along/edge.length+nz*.15,w:.075,h:Math.max(.35,head-sill),d:frameDepth,angle,kind:'window-jamb'});
     plan.push({x:edge.x+edge.dx*center/edge.length+nx*.15,y:sill,z:edge.z+edge.dz*center/edge.length+nz*.15,w:Math.max(.45,right-left),h:.065,d:frameDepth,angle,kind:'window-sill'});
     plan.push({x:edge.x+edge.dx*center/edge.length+nx*.15,y:head,z:edge.z+edge.dz*center/edge.length+nz*.15,w:Math.max(.45,right-left),h:.055,d:frameDepth,angle,kind:'window-head'});
     if(plan.length>=limit)break;
    }
   }
   if(plan.length>=limit)break;
  }
  plan.push({x:edge.x+edge.dx*.5+nx*.18,y:edge.high-.12,z:edge.z+edge.dz*.5+nz*.18,w:edge.length,h:.22,d:.3,angle,kind:'parapet-cap'});
  if(plan.length>=limit)break;
 }
 return plan.slice(0,limit);
}

export function cityFacadeReliefPlan(edges,{height=0,limit=48,stride=2}={}){
 const plan=[],floorHeight=height>=32?3.55:3.15;
 for(const edge of edges){
  if(edge.length<4||edge.high-edge.low<2.5)continue;
  const angle=-Math.atan2(edge.dz,edge.dx),nx=edge.nx||0,nz=edge.nz||0;
  const floors=Math.min(28,Math.max(1,Math.floor((edge.high-edge.low-.45)/floorHeight)));
  for(let floor=stride;floor<=floors;floor+=stride){
   const y=edge.low+Math.min(edge.high-edge.low-.22,floor*floorHeight);
   plan.push({x:edge.x+edge.dx*.5+nx*.13,y,z:edge.z+edge.dz*.5+nz*.13,w:edge.length,h:.09,d:.18,angle,kind:'floor'});
   if(plan.length>=limit)break;
  }
  plan.push({x:edge.x+edge.dx*.5+nx*.18,y:edge.high-.12,z:edge.z+edge.dz*.5+nz*.18,w:edge.length,h:.22,d:.3,angle,kind:'parapet-cap'});
  if(plan.length>=limit)break;
 }
 return plan.slice(0,limit);
}

export function cameraFacingFacadeEdges(edges,cameraPosition,footprintCenter={x:0,z:0}){
 if(!cameraPosition||!Number.isFinite(cameraPosition.x)||!Number.isFinite(cameraPosition.z))return edges;
 return edges.map((edge,index)=>{
  const x=edge.x+edge.dx*.5,z=edge.z+edge.dz*.5,dx=cameraPosition.x-x,dz=cameraPosition.z-z,distance=Math.hypot(dx,dz)||1;
  let nx=edge.nx||0,nz=edge.nz||0;
  // Triangle winding is not consistent across the legacy GLBs. Orient each
  // wall normal away from the source footprint before placing relief detail.
  if(nx*(x-footprintCenter.x)+nz*(z-footprintCenter.z)<0){nx=-nx;nz=-nz;}
  return {edge:{...edge,nx,nz},index,facing:(dx*nx+dz*nz)/distance};
 }).sort((a,b)=>b.facing-a.facing||a.index-b.index).map(row=>row.edge);
}

export function createCityBuildingDetail(game,{mobile=false,lowGpu=false}={}){
 const active=new Map(),sharedGeometry=new THREE.BoxGeometry(1,1,1),loadedTextures={},liveMaterials=new Set(),loader=new THREE.TextureLoader();
 const maxBuildings=mobile?(lowGpu?4:18):(lowGpu?8:48),maxDistance=mobile?(lowGpu?130:340):(lowGpu?260:600);
 const batchDetailLimit=lowGpu?96:mobile?180:360;
 const textureSpecs={stone:{basecolor:'travertine_basecolor',normal:'travertine_normal',orm:'travertine_orm'},metal:{basecolor:'blackmetal_basecolor',normal:'blackmetal_normal',orm:'blackmetal_orm'}};
 function applyTextures(material,kind){
  const pack=loadedTextures[kind];if(!pack)return;
  material.map=pack.basecolor||null;material.normalMap=pack.normal||null;material.roughnessMap=pack.orm||null;if(material.roughnessMap)material.roughnessMap.channel=0;material.normalScale.set(kind==='metal'?.2:.13,kind==='metal'?.2:.13);material.needsUpdate=true;
 }
 for(const [kind,spec] of Object.entries(textureSpecs))for(const [slot,file] of Object.entries(spec))loader.load(`./assets/master-v9/${file}.webp`,texture=>{
  if(disposed){texture.dispose();return;}
  texture.colorSpace=slot==='basecolor'?THREE.SRGBColorSpace:THREE.NoColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=2;texture.channel=0;
  (loadedTextures[kind]||={})[slot]=texture;
  for(const material of liveMaterials)if(material.userData.detailMaterialKind===kind)applyTextures(material,kind);
 });
 let last=-Infinity,known='',candidates=[],disposed=false;
 const reliefActive=new Map(),dummy=new THREE.Object3D();
 function release(id){const row=active.get(id);if(!row)return;for(const mesh of row.meshes){mesh.removeFromParent();liveMaterials.delete(mesh.material);mesh.geometry.dispose();mesh.material.dispose();}active.delete(id);}
 function releaseRelief(tile){const row=reliefActive.get(tile);if(!row)return;row.container.removeFromParent();for(const mesh of row.meshes){liveMaterials.delete(mesh.material);mesh.geometry.dispose();mesh.material.dispose();}reliefActive.delete(tile);}
 function collect(){
  candidates=[];
  for(const [id,building] of game.buildings){
   const height=Number(building.userData.heightMetres)||0;
   if(height<3||building.userData.authoredLandmark||building.userData.authoredHeightMetres||building.userData.authenticReplaced)continue;
   const walls=building.children.filter(mesh=>mesh.isMesh&&mesh.visible&&mesh.material?.name?.endsWith('_walls')&&!mesh.userData.jcLandmarkSourceHidden);
   if(!walls.length)continue;
   building.updateWorldMatrix(true,false);
   const position=building.getWorldPosition(new THREE.Vector3());
   const region=stripCorridorAt(position.x+game.origin[0],game.origin[1]-position.z);
   if(!region)continue;
   candidates.push({id,building,walls,height,position,region,seed:buildingHash(id)});
  }
 }
 function build(row){
  const edges=row.walls.flatMap(wall=>stripWallEdges(wall.geometry).map(edge=>({
   ...edge,x:edge.x+wall.position.x,z:edge.z+wall.position.z,low:edge.low+wall.position.y,high:edge.high+wall.position.y
  })));
  // The GIS triangle order is arbitrary. Spend a near-building's limited
  // facade budget on the exterior walls actually facing the current camera.
  const cameraLocal=row.building.worldToLocal(game.camera.position.clone()),bounds=row.building.userData.collider;
  const footprintCenter=bounds?{x:(bounds.min[0]+bounds.max[0])*.5,z:(bounds.min[2]+bounds.max[2])*.5}:{x:0,z:0};
  const plan=cityFacadeDetailPlan(cameraFacingFacadeEdges(edges,cameraLocal,footprintCenter),{height:row.height,seed:row.seed,limit:lowGpu?48:mobile?180:360});
  if(!plan.length)return;
  const stone=[],metal=[],glass=[];for(const part of plan)(part.kind==='floor'||part.kind==='parapet-cap'?stone:part.kind==='window-glass'?glass:metal).push(part);
  const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),scale=new THREE.Vector3(),quaternion=new THREE.Quaternion(),meshes=[];
  for(const [kind,parts] of [['stone',stone],['metal',metal],['glass',glass]]){
   if(!parts.length)continue;
   const material=kind==='glass'
    ?new THREE.MeshPhysicalMaterial({color:row.seed&1?0x91b5c5:0x7897a9,metalness:.52,roughness:.2,clearcoat:.8,clearcoatRoughness:.16,envMapIntensity:1.35,emissive:0x07131b,emissiveIntensity:.08})
    :new THREE.MeshStandardMaterial({color:kind==='stone'?(row.seed&1?0xd7cbb7:0xc8bba7):(row.seed&1?0x59646a:0x879195),metalness:kind==='metal'?.72:.03,roughness:kind==='metal'?.34:.82});
   material.name=kind==='glass'?'Strip reflective window glass':`Strip ${kind} architectural detail`;
   material.userData.detailMaterialKind=kind;if(kind!=='glass')applyTextures(material,kind);liveMaterials.add(material);
   material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 jcSurfaceSize;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>\nvec2 jcScale=abs(normal.y)>.5?jcSurfaceSize.xz:(abs(normal.x)>.5?jcSurfaceSize.zy:jcSurfaceSize.xy);\n#ifdef USE_MAP\nvMapUv*=jcScale;\n#endif\n#ifdef USE_NORMALMAP\nvNormalMapUv*=jcScale;\n#endif\n#ifdef USE_ROUGHNESSMAP\nvRoughnessMapUv*=jcScale;\n#endif`);
   };
   material.customProgramCacheKey=()=>`strip-3d-architectural-detail-${kind}-v3`;
   const geometry=sharedGeometry.clone();geometry.setAttribute('jcSurfaceSize',new THREE.InstancedBufferAttribute(new Float32Array(parts.flatMap(p=>[p.w,p.h,p.d])),3));
   const mesh=new THREE.InstancedMesh(geometry,material,parts.length);
   for(let i=0;i<parts.length;i++){const p=parts[i];position.set(p.x,p.y,p.z);scale.set(p.w,p.h,p.d);quaternion.setFromEuler(new THREE.Euler(0,p.angle,0));matrix.compose(position,quaternion,scale);mesh.setMatrixAt(i,matrix);}
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.name=`Strip ${kind} bands, window frames and parapets`;
   mesh.userData={owner:row.building,architectureDetail:true,materialFamily:kind,stripSegment:row.region.segment};row.building.add(mesh);meshes.push(mesh);
  }
  active.set(row.id,{building:row.building,meshes,detailParts:plan.length});
 }
 function physicalMaterial(kind,seed=0){
  const material=kind==='glass'
   ?new THREE.MeshPhysicalMaterial({color:seed&1?0x91b5c5:0x7897a9,metalness:.52,roughness:.2,clearcoat:.8,clearcoatRoughness:.16,envMapIntensity:1.35,emissive:0x07131b,emissiveIntensity:.08})
   :new THREE.MeshStandardMaterial({color:kind==='stone'?(seed&1?0xd7cbb7:0xc8bba7):(seed&1?0x59646a:0x879195),metalness:kind==='metal'?.72:.03,roughness:kind==='metal'?.34:.82});
  material.name=kind==='glass'?'Strip reflective window glass':`Strip ${kind} architectural detail`;
  material.userData.detailMaterialKind=kind;if(kind!=='glass')applyTextures(material,kind);liveMaterials.add(material);
  if(kind!=='glass'){
   material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 jcSurfaceSize;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>\nvec2 jcScale=abs(normal.y)>.5?jcSurfaceSize.xz:(abs(normal.x)>.5?jcSurfaceSize.zy:jcSurfaceSize.xy);\n#ifdef USE_MAP\nvMapUv*=jcScale;\n#endif\n#ifdef USE_NORMALMAP\nvNormalMapUv*=jcScale;\n#endif\n#ifdef USE_ROUGHNESSMAP\nvRoughnessMapUv*=jcScale;\n#endif`);
   };
   material.customProgramCacheKey=()=>`strip-3d-architectural-detail-${kind}-v4`;
  }
  return material;
 }
 function buildRelief(tile,rows,signature){
  const parts=rows.flatMap(row=>{
   const edges=row.walls.flatMap(wall=>stripWallEdges(wall.geometry).map(edge=>({...edge,x:edge.x+wall.position.x,z:edge.z+wall.position.z,low:edge.low+wall.position.y,high:edge.high+wall.position.y})));
   return cityFacadeDetailPlan(edges,{height:row.height,seed:row.seed,limit:batchDetailLimit}).map(part=>({...part,x:part.x+row.building.position.x,y:part.y+row.building.position.y,z:part.z+row.building.position.z,seed:row.seed,segment:row.region.segment}));
  });
  if(!parts.length)return;
  const container=new THREE.Group();container.name=`Strip facade relief ${tile.userData.tileId||''}`;
  const groups={stone:[],metal:[],glass:[]};
  for(const part of parts)groups[part.kind==='floor'||part.kind==='parapet-cap'?'stone':part.kind==='window-glass'?'glass':'metal'].push(part);
  const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),scale=new THREE.Vector3(),quaternion=new THREE.Quaternion(),meshes=[];
  for(const [kind,items] of Object.entries(groups)){
   if(!items.length)continue;
   const geometry=sharedGeometry.clone();geometry.setAttribute('jcSurfaceSize',new THREE.InstancedBufferAttribute(new Float32Array(items.flatMap(part=>[part.w,part.h,part.d])),3));
   const mesh=new THREE.InstancedMesh(geometry,physicalMaterial(kind),items.length);
   for(let index=0;index<items.length;index++){
    const part=items[index];position.set(part.x,part.y,part.z);scale.set(part.w,part.h,part.d);quaternion.setFromEuler(new THREE.Euler(0,part.angle,0));matrix.compose(position,quaternion,scale);mesh.setMatrixAt(index,matrix);
    const tone=kind==='glass'?(part.seed&1?0xb5d3df:0x8eafc0):kind==='metal'?(part.seed&1?0xd8d0bd:0xbcc6c7):0xffffff;
    mesh.setColorAt(index,new THREE.Color(tone));
   }
   mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();mesh.name=`Batched Strip ${kind} facade detail`;
   mesh.userData={architectureDetail:true,materialFamily:kind,stripSegments:[...new Set(items.map(part=>part.segment))],ownerCount:rows.length};container.add(mesh);meshes.push(mesh);
  }
  tile.add(container);
  reliefActive.set(tile,{container,meshes,signature,parts:parts.length,buildings:rows.length});
 }
 function update(now){
  if(disposed||!maxBuildings||now-last<500)return;last=now;
  const revision=String(game.tileRevision?.()??game.buildings.size);
  if(known!==revision){known=revision;collect();}
  const forward=game.camera.getWorldDirection(new THREE.Vector3()),horizontal=Math.hypot(forward.x,forward.z),aim=horizontal>.15?{x:forward.x/horizontal,z:forward.z/horizontal}:null;
  const ranked=candidates.map(row=>{
   const dx=row.position.x-game.camera.position.x,dz=row.position.z-game.camera.position.z,distance=Math.hypot(dx,dz);
   return {...row,distance,facing:aim&&distance>.001?(dx*aim.x+dz*aim.z)/distance:0};
  }).filter(row=>game.buildings.get(row.id)===row.building&&row.building.visible&&!row.building.userData.authenticReplaced&&row.walls.some(wall=>wall.visible))
   .sort((a,b)=>Number(b.facing>-.15)-Number(a.facing>-.15)||a.distance-b.distance);
  const selected=ranked.filter(row=>row.distance<maxDistance).slice(0,maxBuildings),keep=new Set(selected.map(row=>row.id));
  for(const id of [...active.keys()])if(!keep.has(id)||game.buildings.get(id)!==active.get(id).building)release(id);
  for(const row of selected)if(!active.has(row.id))build(row);
  const selectedIds=new Set(selected.map(row=>row.id)),reliefRows=ranked.filter(row=>!selectedIds.has(row.id)),reliefGroups=new Map();
  for(const row of reliefRows){const tile=row.building.parent;if(!tile)continue;if(!reliefGroups.has(tile))reliefGroups.set(tile,[]);reliefGroups.get(tile).push(row);}
  for(const [tile,row]of reliefActive){const rows=reliefGroups.get(tile),signature=rows?.map(item=>item.id).sort().join('|');if(!rows||row.signature!==signature)releaseRelief(tile);}
  for(const [tile,rows]of reliefGroups){const signature=rows.map(row=>row.id).sort().join('|');if(!reliefActive.has(tile))buildRelief(tile,rows,signature);}
 }
 return {update,stats:()=>({activeBuildings:active.size,maxBuildings,batchBuildings:[...reliefActive.values()].reduce((sum,row)=>sum+row.buildings,0),batchTiles:reliefActive.size,instances:[...active.values()].reduce((sum,row)=>sum+row.detailParts,0)+[...reliefActive.values()].reduce((sum,row)=>sum+row.parts,0),maxDistance,batchDetailLimit,materialSets:Object.keys(textureSpecs).length+1}),dispose(){disposed=true;for(const id of [...active.keys()])release(id);for(const tile of [...reliefActive.keys()])releaseRelief(tile);sharedGeometry.dispose();for(const pack of Object.values(loadedTextures))for(const texture of Object.values(pack))texture.dispose();}};
}
