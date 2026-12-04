import {hasVegasPlanSourceReplacement} from './vegas-authentic-coverage.js';
import {createWorkBudget} from './frame-work.js';
import * as THREE from './three.module.js';
import {buildingSurface,buildingRoofSurface,buildingHash,hellCityColor} from './physical-building-materials.js?v=strip-evening-v1';
import {proxySkinMaterial} from './proxy-skin-material.js?v=bp1';
import {stripCorridorAt} from './strip-corridor-v290.js?v=293';
import {tilePointCoordinates} from './neighborhood-homes.js?v=community-skins-1';
import {proxyHomeFront} from './home-frontage.js';
import {shouldRenderSourceFeature} from './source-feature-decisions.js';

function tileJson(bytes) {
  if (!bytes || bytes.byteLength < 20) throw new Error('Invalid city proxy source.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error('Invalid city proxy GLB.');
  const jsonLength = view.getUint32(12, true);
  return JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLength)));
}

export function maskTileJson(payload){
 if(!payload||payload.v!==1||!Array.isArray(payload.m))throw new Error('Invalid city mask tile.');
 return {nodes:payload.m.map(item=>({name:item[0],translation:item.slice(1,4),extras:{buildingId:item[0],collider:{min:item.slice(4,7),max:item.slice(7,10)},heightMetres:item[10]}}))};
}

// Return a bounded square of tile candidates around the player. Mobile uses a
// 10 × 10 km rolling window for distant proxy coverage, while the proxy layer
// independently caps how many tiles it builds at once.
export function selectTileWindow(sections,centerId,{span=10}={}){
 const center=sections.find(section=>section.id===centerId);if(!center)return [];
 const columns=sections.map(section=>section.column),rows=sections.map(section=>section.row);
 const width=Math.max(1,Math.min(35,Math.floor(Number(span)||10)));
 const maxColumn=Math.max(...columns),maxRow=Math.max(...rows);
 const minColumn=Math.max(0,Math.min(center.column-Math.floor((width-1)/2),maxColumn-width+1));
 const minRow=Math.max(0,Math.min(center.row-Math.floor((width-1)/2),maxRow-width+1));
 const maxC=minColumn+width-1,maxR=minRow+width-1;
 return sections.filter(section=>section.column>=minColumn&&section.column<=maxC&&section.row>=minRow&&section.row<=maxR)
  .sort((a,b)=>Math.abs(a.column-center.column)+Math.abs(a.row-center.row)-Math.abs(b.column-center.column)-Math.abs(b.row-center.row)||a.id.localeCompare(b.id))
  .map(section=>section.id);
}

// Choose cheap far tiles around the active view/travel corridor. The nearby
// 3x3 ring preserves seam-free local navigation; distant tiles behind the
// camera are omitted and become eligible again as the view turns.
export function selectRenderConeTiles(sections,origin,{centerId,position,viewDirection,travelDirection=null,camera=null,maxDistance=3500,maxTiles=90,viewDot=.18,travelDot=.45}={}){
 const center=sections.find(section=>section.id===centerId),px=position?.x||0,pz=position?.z||0;
 const normalize=v=>{const length=Math.hypot(v?.x||0,v?.z||0);return length>1e-6?{x:v.x/length,z:v.z/length}:null;};
 const view=normalize(viewDirection),travel=normalize(travelDirection);
 let frustum=null;const tileBox=new THREE.Box3();
 if(camera){camera.updateMatrixWorld(true);const viewProjection=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum=new THREE.Frustum().setFromProjectionMatrix(viewProjection);}
 const ranked=[];
 for(const section of sections){
  const dx=section.column-(center?.column??section.column),dz=section.row-(center?.row??section.row);
  const near=Math.abs(dx)<=1&&Math.abs(dz)<=1;
  const x=(section.bounds[0]+section.bounds[2])*.5-origin[0],z=origin[1]-(section.bounds[1]+section.bounds[3])*.5;
  const rx=x-px,rz=z-pz,distance=Math.hypot(rx,rz),dot=(direction)=>direction&&distance>1e-3?(rx*direction.x+rz*direction.z)/distance:-1;
  let inFrustum=false;
  if(frustum&&section.bounds){tileBox.min.set(section.bounds[0]-origin[0],-100,origin[1]-section.bounds[3]);tileBox.max.set(section.bounds[2]-origin[0],600,origin[1]-section.bounds[1]);inFrustum=frustum.intersectsBox(tileBox);}
  const inView=inFrustum||(!frustum&&dot(view)>=viewDot),inTravel=dot(travel)>=travelDot;
  if(!near&&(distance>maxDistance+710||(!inView&&!inTravel)))continue;
  const alignment=Math.max(dot(view),dot(travel));
  ranked.push({section,near,distance,score:(near?-100000:distance)-alignment*420});
 }
 ranked.sort((a,b)=>a.score-b.score||a.section.id.localeCompare(b.section.id));
 return ranked.slice(0,maxTiles).map(item=>item.section.id);
}

function* tileProxySteps(THREE,section,origin,gltf,skins=null,edits=new Map()){
 const boxes=[],nodes=gltf.nodes||[];let work=0;
 for(const node of nodes){
  if(++work%128===0)yield {completed:work-1,total:nodes.length*3};
  const extra=node.extras,c=extra?.collider,t=node.translation||[0,0,0];if(!c?.min||!c?.max||!shouldRenderSourceFeature(extra.buildingId||node.name,section.id))continue;
  const center=c.min.map((v,i)=>(v+c.max[i])/2);
  boxes.push({name:extra.buildingId||node.name||section.id,x:t[0]+center[0],y:t[1]+center[1],z:t[2]+center[2],center,
   neighborhood:extra.neighborhood,width:Math.max(.8,c.max[0]-c.min[0]),height:Math.max(1.4,c.max[1]-c.min[1]),depth:Math.max(.8,c.max[2]-c.min[2]),roofY:t[1]+c.max[1]-.12,buildingHeight:extra.heightMetres||c.max[1]-c.min[1]});
 }
 const root=new THREE.Group();root.name=`Far building proxies ${section.id}`;root.userData.tileId=section.id;
 root.position.set(section.bounds[0]-origin[0],0,origin[1]-section.bounds[1]);if(!boxes.length){yield {completed:nodes.length,total:nodes.length};return root;}
 const permanentHidden=Uint8Array.from(boxes,box=>Number(hasVegasPlanSourceReplacement(box.name)));
 const neighborhood=`${Math.floor(section.column/2)}:${Math.floor(section.row/2)}`;
 const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),quaternion=new THREE.Quaternion(),scale=new THREE.Vector3(),styles={};
 for(const roof of [false,true]){
  const geometry=new THREE.BoxGeometry(1,1,1);
  if(!roof){const indices=geometry.index.array;geometry.clearGroups();geometry.setIndex([...indices.slice(0,12),...indices.slice(24,36)]);}
  // Home side walls share construction texture rather than repeating the
  // entry/garage photograph. The extra rectangle is a uniform, not an
  // instance attribute, preserving the existing device attribute budget.
  const homeSideRect=skins?.atlas?.rects.get(skins?.physical?.[0]);
  const material=proxySkinMaterial(THREE,skins?.atlas,roof,homeSideRect);if(!roof&&skins?.mirrorMap){material.envMap=skins.mirrorMap;material.envMapIntensity=skins.mirrorLowSpec?.3:.6;}const mesh=new THREE.InstancedMesh(geometry,material,boxes.length);
  mesh.name=`${section.id} ${roof?'roof caps':'simplified buildings'}`;
  const rects=[],scales=[],origins=[],finishes=[],skinKeys=[],imageMasks=[],stripLights=[];
  for(let index=0;index<boxes.length;index++){
   if(index%128===0)yield {completed:nodes.length+(roof?boxes.length:0)+index,total:nodes.length+2*boxes.length};
   const box=boxes[index];
   let surface=box.surface;
   if(!surface){
    const point=tilePointCoordinates(section,origin,box.x,box.z),strip=point?stripCorridorAt(point.easting,point.northing):null;
    const neighborhoodZone=point?skins?.resolveCommunitySkin?.(point.x,point.z,{strip:!!strip})||null:null;
    surface=box.surface=buildingSurface(box.name,box.buildingHeight,skins?.photos||[],skins?.physical||[],skins?.identities?.[box.name],skins?.generated||{},box.neighborhood||neighborhood,{...box,neighborhoodZone,stripTile:!!strip,stripStyle:strip?.style});
   }
   const homeRoof=buildingRoofSurface(surface,skins?.generated);
   const recipe=roof?{...(homeRoof||{map:skins?.generated?.flatRoof,scale:[5,5],color:'#aaa59b',roughness:.95,skinKey:'aggregate-roof'}),color:hellCityColor(box.name)}:surface;
   const home=!roof&&surface.residential===true&&!surface.geometryWall;
   const front=home?proxyHomeFront({x:root.position.x+box.x,z:root.position.z+box.z},skins?.homeRoadAt?.(root.position.x+box.x,root.position.z+box.z)):null;
   const edit=edits.get(box.name)||{};
   mesh.setColorAt(index,new THREE.Color((roof?edit.roofColor:edit.wallColor)||recipe.color));
   position.set(box.x,roof?box.roofY:box.y,box.z);scale.set(box.width,roof?.24:box.height,box.depth);if(edit.state)scale.setScalar(0);
   matrix.compose(position,quaternion,scale);mesh.setMatrixAt(index,matrix);
   const rect=skins?.atlas?.rects.get(recipe.map);rects.push(...(rect||[0,0,0,0]));
   const repeatScale=home?[3,3]:recipe.scale;
   scales.push(box.width/repeatScale[0],box.depth/repeatScale[roof?1:0],box.height/repeatScale[1],recipe.patternOffset||0);
   // x/z carry one cardinal outward normal only for homes. Other buildings
   // retain their original metre-based texture origins.
   origins.push(home?(front?.x||0):box.center[0]/recipe.scale[0],box.center[1]/repeatScale[1],home?(front?.z||0):box.center[2]/recipe.scale[roof?1:0]);
   const hash=buildingHash(box.name),nightIntensity=Number.isFinite(edit.glow)?edit.glow:recipe.benchmark?.8:.72+((hash>>>3)&31)/100;
   const mirror=!roof&&skins?.mirrorMap&&skins?.identities?.[box.name]?.type==='casino'&&box.buildingHeight>=24;
   const roughness=mirror?Math.min(edit.roughness??recipe.roughness,skins.mirrorLowSpec?.36:.25):edit.roughness??recipe.roughness;
   const metalness=mirror?Math.max(recipe.metalness||0,skins.mirrorLowSpec?.25:.43):recipe.metalness||0;
   finishes.push(roughness,metalness,nightIntensity,(home?(rect||homeSideRect):rect)&&edit.surface!=='plain'?1:0);
   imageMasks.push(home?(front&&rect?3:2):!roof&&recipe.imageMask?1:0);stripLights.push(!roof&&recipe.benchmark?2:!roof&&recipe.alwaysLit?1:0);
   skinKeys.push(recipe.skinKey);if(!roof)styles[recipe.skinKey]=(styles[recipe.skinKey]||0)+1;
  }
  for(const [name,values,size]of [['jcSkinRect',rects,4],['jcSkinScale',scales,4],['jcSkinOrigin',origins,3],['jcSkinFinish',finishes,4],['jcSkinMask',imageMasks,1],['jcSkinStripGlow',stripLights,1]])geometry.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(values),size));
  mesh.userData.permanentHidden=permanentHidden;mesh.userData.skinKeys=skinKeys;mesh.userData.buildingIds=boxes.map(box=>box.name);mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);
 }
 root.userData.proxyBuildings=boxes.length;root.userData.skinStyles=styles;yield {completed:nodes.length+2*boxes.length,total:nodes.length+2*boxes.length};return root;
}

export function createTileProxy(...args){const steps=tileProxySteps(...args);let step;do{step=steps.next()}while(!step.done);return step.value;}
export async function createTileProxyAsync(...args){const onProgress=typeof args[6]==='function'?args.pop():null,steps=tileProxySteps(...args),checkpoint=createWorkBudget({items:2,milliseconds:3});let step;while(!(step=steps.next()).done){if(step.value?.total)onProgress?.(step.value);await checkpoint();}return step.value;}
export function createCityProxyLayer({scene, sections, origin, loadTile, loadMask=null, loadSkins = async()=>null, getEdits = ()=>new Map(), maxTiles = 80}) {
  const byId = new Map(sections.map(section => [section.id, section]));
  const roots = new Map(), retryAfter = new Map(), outsideSince = new Map();
  const viewGraceMs=900,transitionSlots=Math.min(8,Math.max(2,Math.ceil(maxTiles*.15)));
  let hiddenBuildings=new Set();const detailMatrix=new THREE.Matrix4(),detailZero=new THREE.Vector3(0,0,0);
  let replacementsReady=!!globalThis.window?.JC_AUTHENTIC_VEGAS_READY;
  function applyDetailBuildings(root){for(const mesh of root.children){if(!mesh.isInstancedMesh)continue;const ids=mesh.userData.buildingIds||[];if(!mesh.userData.detailBase)mesh.userData.detailBase=mesh.instanceMatrix.array.slice();const flags=mesh.userData.detailFlags||(mesh.userData.detailFlags=new Uint8Array(ids.length));let changed=false;for(let i=0;i<ids.length;i++){const hide=(replacementsReady&&mesh.userData.permanentHidden?.[i])||hiddenBuildings.has(ids[i])?1:0;if(hide===flags[i])continue;detailMatrix.fromArray(mesh.userData.detailBase,i*16);if(hide)detailMatrix.scale(detailZero);mesh.setMatrixAt(i,detailMatrix);flags[i]=hide;changed=true;}if(changed)mesh.instanceMatrix.needsUpdate=true;}}
  function onReplacementReadiness(){replacementsReady=!!globalThis.window?.JC_AUTHENTIC_VEGAS_READY;for(const root of roots.values())applyDetailBuildings(root);}
  globalThis.window?.addEventListener?.('jc-landmark-replacements',onReplacementReadiness);
  let wanted = new Set(), detailed = new Set(), worker = null, disposed = false, night=true, editSignature='';

  let maintenanceTimer;
  function maintainCoverage(){
    clearTimeout(maintenanceTimer);
    if(disposed)return;
    const now=Date.now();
    let next=Infinity;
    for(const [id,since] of outsideSince){
      const due=since+viewGraceMs;
      if(due<=now)remove(id);else next=Math.min(next,due);
    }
    for(const [id,due] of retryAfter){
      if(!wanted.has(id))retryAfter.delete(id);
      else if(due>now)next=Math.min(next,due);
    }
    if(Number.isFinite(next))maintenanceTimer=setTimeout(()=>{maintainCoverage();void buildMissing();},Math.max(1,next-now));
  }
  function refreshVisibility() {
    for (const [id, root] of roots) root.visible = !detailed.has(id);
  }
  function remove(id) {
    const root = roots.get(id);if (!root) return;
    scene.remove(root);root.traverse(object => {
      if (!object.isInstancedMesh) return;
      object.geometry.dispose();object.material.dispose();
    });roots.delete(id);retryAfter.delete(id);outsideSince.delete(id);
  }
  async function buildMissing() {
    if (worker || disposed) return worker;
    worker = (async () => {
      while (!disposed && roots.size < maxTiles+transitionSlots) {
        const section = [...wanted].map(id => byId.get(id)).find(item => item && !roots.has(item.id) && (retryAfter.get(item.id) || 0) <= Date.now());
        if (!section) break;
        try {
          const gltf = loadMask ? maskTileJson(await loadMask(section.id)) : tileJson(await loadTile(section.uri));
          if (disposed || !wanted.has(section.id)) continue;
          const skins=await loadSkins(section);
          if(disposed||!wanted.has(section.id))continue;
          const root=await createTileProxyAsync(THREE,section,origin,gltf,skins,getEdits());
          if(disposed||!wanted.has(section.id)){for(const mesh of root.children){mesh.geometry.dispose();mesh.material.dispose();}continue;}
          for(const mesh of root.children)mesh.material.emissiveIntensity=night&&mesh.material.emissiveMap?1:0;
          root.visible = !detailed.has(section.id);roots.set(section.id, root);scene.add(root);if(hiddenBuildings.size||replacementsReady)applyDetailBuildings(root);
          await new Promise(resolve => setTimeout(resolve, 0));
        } catch (error) {
          retryAfter.set(section.id, Date.now() + 10000);
          console.warn(`Far city proxy unavailable for ${section.id}`, error);
        }
      }
    })().finally(() => {worker = null;maintainCoverage();});
    return worker;
  }
  function sync(coverageIds, detailedIds = []) {
    const signature=JSON.stringify([...getEdits()]);
    if(signature!==editSignature){for(const id of [...roots.keys()])remove(id);editSignature=signature;}
    const nextWanted=new Set(coverageIds.filter(id => byId.has(id)).slice(0, maxTiles));
    const now=Date.now();
    for(const id of nextWanted)outsideSince.delete(id);
    for(const id of roots.keys())if(!nextWanted.has(id)){
      const since=outsideSince.get(id)??now;
      outsideSince.set(id,since);
      if(now-since>=viewGraceMs)remove(id);
    }
    wanted = nextWanted;
    detailed = new Set(detailedIds);
    refreshVisibility();
    maintainCoverage();
    return buildMissing();
  }
  return {
    sync,
    coverageIds:()=>[...roots].filter(([,root])=>root.visible&&root.userData.proxyBuildings>0).map(([id])=>id),
    setDetailedBuildings(ids){hiddenBuildings=new Set(ids);for(const root of roots.values())applyDetailBuildings(root);},
    setDetailed(ids){detailed=new Set(ids);refreshVisibility();},
    setNightMode(active){night=!!active;for(const root of roots.values())for(const mesh of root.children)mesh.material.emissiveIntensity=night&&mesh.material.emissiveMap?1:0;},
    stats: () => ({tiles: roots.size, buildings: [...roots.values()].reduce((sum, root) => sum + (root.userData.proxyBuildings || 0), 0), wanted: wanted.size, detailed: detailed.size, loading: !!worker}),
    dispose() {disposed = true;clearTimeout(maintenanceTimer);globalThis.window?.removeEventListener?.('jc-landmark-replacements',onReplacementReadiness);for (const id of [...roots.keys()]) remove(id);},
  };
}
