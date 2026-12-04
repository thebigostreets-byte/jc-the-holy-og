import {createCityImageBackdrop} from './city-image-backdrop.js';
import {createReleaseCorridorCollision} from './release-corridor-collision.js';
import {createCityRoadCoverage} from './city-road-coverage.js';
import {attachParcelYards} from './parcel-yards.js';
import {createDistrictLookup} from './district-boundaries.js';
import {attachMappedDistrictDetails} from './mapped-district-details.js?v=2';
import {installDistrictLoading} from './district-loading.js';
import {markAuthenticVegasSource} from './vegas-authentic-coverage.js';
import {getFacadeEmissiveMap} from './photo-facades.js';
import {createSkyView,updateFlightVisibility} from './sky-view.js';
import {prepareStreamedShaders} from './stream-shader-preparation.js';
import {startCityLayers,loadPrimaryWithRetry,readOptionalCache,readCityAssetBytes} from './city-startup.js?v=instant-render-v1';
import {createJcSurfaceReflection} from './jc-surface-reflection.js';
import {installBuildingMirrorFacades} from './building-mirror-facades.js';
import {createLowGpuLod} from './low-gpu.js';
import {tileLoadCost,cityLoadLimits,admitCityTile} from './city-load-budget.js';
import {createWholeCity} from './whole-city.js';
import {createFullWorldGeometry} from './full-world-geometry.js?v=2-night';
import {unpackWorldTile} from './world-pack.js';
import {repairBoulderRoofGap} from './boulder-roof-repair.js?v=samstown-gable-closure-1';
import {decodeCityJson} from './city-json.js';
import {createWorkBudget} from './frame-work.js';
import {stripCorridorAt,stripCoreTileIds,stripViewTileIds} from './strip-corridor-v290.js?v=293';
import {graphicsProfile,adaptiveResolutionStep,readGraphicsQuality,createReleaseMonitor,needsBoundedCityDetail} from './hd-quality.js?v=strip-evening-v1';
import {createFramePacer} from './frame-pacer.js';
import {addCasinoEntrance,generatedBuildingKind} from './generated-materials.js?v=227';
import {loadBuildingSkinLibrary} from './building-skin-library.js?v=strip-evening-v1';
import {createCommunitySkinResolver,tilePointCoordinates} from './neighborhood-homes.js?v=community-skins-9';
import {createDistantCity} from './distant-city.js';
import {decodeCityTile} from './city-tile-decoder.js';
import {createStripMasterDetail} from './strip-master-detail.js?v=303';
import {createCityBuildingDetail} from './city-building-detail.js?v=strip-3d-model-detail-v9';
import {createRoadNetwork,terrainSampler} from './city-roads.js?v=county-pavement-imagery-v363';
import {installBoulderHighway} from './boulder-highway.js?v=1';
import {createCityTraffic} from './city-traffic.js?v=281';
import {createCityEnvironment} from './city-environment.js?v=angelic-stadium-v1';
import {buildingSurface,buildingRoofSurface,wallUV,maskedWallUV,installFacadeVariation,hellCityColor} from './physical-building-materials.js?v=strip-evening-v1';
import * as THREE from './three.module.js';
import {configureBlenderSurface} from './blender-realism.js?v=475-color-grounding';
import {createAuthenticVegasDistrict} from './vegas-authentic-district.js';
import { OrbitControls } from './map-controls.js';
import {createBuildingImpostors} from './building-impostors.js?v=shared-capture-budget-v1';
import {buildResidentialDrivewayGeometry} from './residential-driveways.js?v=1';
import {loadHomeRoads,homeWallFront,homeWallAttributes,installHomeFacade} from './home-frontage.js';
import {decodeGlbAttribute,createAerialOverviewFallback,remapAerialOverviewUvs,aerialPixelsHaveDetail,loadCachedAerialTexture,createAerialUpgradeQueue,installAerialTileTexture,installPersistentAerialGroundTexture} from './ground-sampling.js';
import {installAerialGroundDetail} from './aerial-ground-detail.js';
import {anchorTileBuildings,createBuildingAnchorGuard} from './building-anchors.js';
import {createLiveSceneReflections} from './live-scene-reflections.js?v=phone-resume-v1';
import {createPersistentAerialGround} from './persistent-aerial-ground.js';
import {createCityContactShadows} from './city-contact-shadows.js';
import {createArchitecturalGlass} from './architectural-glass.js';
import {createVisualCaptureBudget} from './visual-capture-budget.js';
import {createNeonLighting} from './neon-lighting.js';
import {addVegasLandmark} from './landmark-models.js?v=bp1';
import {predictTravel,createPrefetchCache,corridorPoints,prioritizedTilePlan,bufferHorizonSeconds,cityBufferProfile,autopilotStreamPolicy,prioritizeFlightDestination} from './predictive-streaming.js?v=render-ahead-1';
import {createCompatibleRenderer,graphicsContextAttributes} from './game-renderer.js?v=338-cpu-aim';
import {PACKAGED_CITY_TILE_IDS} from './city-tile-index.js';
import {sectionAtWorldPosition,shouldRequestStreamTile,shouldRetargetStreamTile,streamFailureState} from './city-streaming.js?v=221';
import {CITY_PLAY_ZONES,cityPlayZoneTiles,isStripFacadeMaskTile} from './city-play-zones.js?v=release-corridor-v1';
import {createCityProxyLayer,selectRenderConeTiles,selectTileWindow} from './city-proxy-tiles.js?v=render-ahead-1';
import {createStripSkylineMarkers} from './strip-skyline-markers.js?v=356';
import {preloadWorldTiles,ensureWorldProgress} from './world-preload.js?v=1';
import {aerialTileBounds,AERIAL_IMAGE_SIZE} from './worker/aerial-imagery.js?v=1';
import {shouldRenderSourceFeature} from './source-feature-decisions.js';
const $=id=>document.getElementById(id);
const statusText=message=>{const label=$('loadingMessage');if(label)label.textContent=message;else $('loading').textContent=message;};
statusText('Opening the city…');
const worldTileCacheName='jc-vegas-world-tiles-v1';
let worldTileCachePromise;
function worldTileCache(){
 if(!('caches' in window))return Promise.reject(new Error('This browser cannot store the complete world for reuse.'));
 return worldTileCachePromise||(worldTileCachePromise=caches.open(worldTileCacheName));
}
async function ensureWorldTileStored(section){
 const url=new URL(`./${section.uri}.br`,location.href),request=new Request(url.href),cache=await worldTileCache();
 if(await cache.match(request))return;
 await fetchBytes(url.href);
}
async function fetchBytes(url,externalSignal,timeoutMs=12000,attempts=2){
 // Use the Blender export before cache lookup, so old city caches cannot mask the new model.
 const modelURL=new URL(url,location.href);
 if(modelURL.origin===location.origin&&modelURL.pathname.endsWith('/tiles/C15_R14.glb.br'))url=new URL('./tiles/C15_R14-blender.glb.br',location.href).href;
 const revision=window.JC_DEVICE_CITY_CACHE?.revision;
 if(revision&&'caches' in window){
  const cacheName=`jc-device-city-${revision}`,href=new URL(url,location.href).href,saved=await readOptionalCache(caches,cacheName,href);
  if(saved)try{return await readCityAssetBytes(saved,href);}catch{try{await (await caches.open(cacheName)).delete(href);}catch{}}
 }
 const absolute=new URL(url,location.href).href,isWorldTile=/\/tiles\/C\d{2}_R\d{2}(?:-blender)?\.glb\.br(?:$|\?)/.test(absolute),request=isWorldTile?new Request(absolute):null;
 const cache=request&&('caches' in window)?await worldTileCache().catch(()=>null):null;
 if(cache){try{const cached=await cache.match(request);if(cached)try{return await readCityAssetBytes(cached,absolute);}catch{await cache.delete(request);}}catch{}}
 let failure;
 for(let attempt=0;attempt<attempts;attempt++){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs),abort=()=>controller.abort(externalSignal?.reason);
  if(externalSignal?.aborted)abort();else externalSignal?.addEventListener('abort',abort,{once:true});
  try{const response=await fetch(url,{signal:controller.signal});
   if(!response.ok){const error=Error('Download failed: '+url+' ('+response.status+').');error.permanent=response.status>=400&&response.status<500&&response.status!==408&&response.status!==429;throw error;}
   const copy=isWorldTile?response.clone():null,data=await readCityAssetBytes(response,absolute);
   if(copy&&cache)try{await cache.put(request,copy);}catch(error){console.warn('World cache is full; continuing with streamed tiles.',error.message);}
   return data;
  }catch(error){failure=error;if(externalSignal?.aborted||error.permanent)throw error;}finally{clearTimeout(timer);externalSignal?.removeEventListener('abort',abort);}
 }
 throw failure;
}
const aerialCacheName='jc-vegas-aerial-tiles-v1';
async function fetchAerialTexture(tileId,signal){
 if(!aerialTileBounds(tileId))throw Error('Invalid Las Vegas aerial tile.');
 const url=new URL(`/api/aerial-tile?tile=${tileId}`,location.origin).href,request=new Request(url);let cache=null;
 if('caches' in window)try{cache=await caches.open(aerialCacheName);}catch{}
 // This is background work; allow the hosted proxy's full 18-second timeout.
 return loadCachedAerialTexture({request,signal,cache,isOnline:()=>navigator.onLine!==false,maxEntries:mobileMap?24:72,fetchBytes:requestSignal=>fetchBytes(url,requestSignal,22000,1),decode:data=>decodeTexture(data,'image/jpeg',null,{aerial:true}),onCacheError:error=>console.warn('Aerial cache is full; continuing with streamed imagery.',error.message)});
}
const payload=JSON.parse(new TextDecoder().decode(await fetchBytes('./city-manifest.json')));

const scene=new THREE.Scene();scene.background=new THREE.Color('#080c1b');scene.fog=new THREE.Fog('#080c1b',18000,76000);
const mobileMap=matchMedia('(pointer:coarse), (max-width:800px)').matches || navigator.maxTouchPoints>1 || new URLSearchParams(location.search).get('quality')==='mobile';
const startInPlay=new URLSearchParams(location.search).get('play')==='1';
const stripOnlyRelease=true;
window.JC_WORLD_PRELOAD_ACTIVE=false;
const graphicsQuality=readGraphicsQuality();
window.JC_GRAPHICS_QUALITY=graphicsQuality;
let lowGpu=graphicsQuality==='cpu'||graphicsQuality==='integrated'||graphicsQuality==='performance';window.JC_LOW_GPU=lowGpu;
const graphics=graphicsProfile({mobile:mobileMap,quality:graphicsQuality,dpr:devicePixelRatio,width:innerWidth,height:innerHeight});
// Keep animation and scene-management work on the same budget as drawing.
// The previous 16 ms default could outpace common laptop/mobile GPUs and only
// reduced paint frequency while leaving all CPU updates running at display Hz.
window.JC_FRAME_INTERVAL=lowGpu?33:mobileMap?33:16;
window.JC_MAX_RENDER_DPR=graphics.maximumDpr;
let renderer;
try{
 const contextAttributes=graphicsContextAttributes(mobileMap||lowGpu);
 // Both APIs run this same scene and gameplay. If Three.js fails to initialize
 // a WebGL 2 context, the helper retries WebGL 1 on a fresh canvas.
 const renderQuery=new URLSearchParams(location.search);
 const initialized=createCompatibleRenderer(THREE,$('scene'),contextAttributes,{quality:graphicsQuality,requireGPU:renderQuery.get('gpu')==='1'||renderQuery.has('retry3d')});
 renderer=initialized.renderer;
 window.JC_RENDERER_API=renderer.isCPURenderer?'CPU Canvas2D':renderer.capabilities.isWebGL2?'WebGL 2':'WebGL 1';
 if(renderer.isCPURenderer){lowGpu=true;window.JC_LOW_GPU=true;window.JC_RENDER_CONTEXT='software';window.JC_FRAME_INTERVAL=42;Object.assign(graphics,graphicsProfile({mobile:true,quality:'cpu',dpr:1,width:innerWidth,height:innerHeight}));window.JC_MAX_RENDER_DPR=graphics.maximumDpr;renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';}
}catch(error){
 window.jcLoadingRecovery(error?.message||'JC could not create a WebGL graphics connection. Close other 3D tabs or update the browser, then retry.');
 throw error;
}
const boundedCityDetail=needsBoundedCityDetail(renderer,graphicsQuality);
let recoveryDprLimit=Infinity;
if(boundedCityDetail){
 lowGpu=true;window.JC_LOW_GPU=true;window.JC_FRAME_INTERVAL=33;
 graphics.maximumDpr=Math.min(graphics.maximumDpr,1);graphics.initialDpr=graphics.maximumDpr;
 window.JC_MAX_RENDER_DPR=graphics.maximumDpr;
}
renderer.setPixelRatio(graphics.initialDpr);
let contextLost=false,contextRecoveryTimer=null;
renderer.domElement.addEventListener('webglcontextlost',e=>{
 e.preventDefault();contextLost=true;window.JC_RENDER_CONTEXT='lost';
 contextRecoveryTimer=setTimeout(()=>{if(contextLost)window.jcLoadingRecovery('The graphics device did not recover. Retry with reduced graphics quality.');},10000);
});
renderer.domElement.addEventListener('webglcontextrestored',()=>{
 contextLost=false;clearTimeout(contextRecoveryTimer);window.JC_RENDER_CONTEXT='restored';
 recoveryDprLimit=Math.min(renderer.getPixelRatio(),.75);
 window.JC_MAX_RENDER_DPR=Math.min(window.JC_MAX_RENDER_DPR,recoveryDprLimit);
 renderer.setPixelRatio(recoveryDprLimit);
 window.JC_FRAME_INTERVAL=Math.max(window.JC_FRAME_INTERVAL||16,33);
 window.studio?.buildingViews?.setEnabled(false);
 window.JC_RENDER_HEALTH={...(window.JC_RENDER_HEALTH||{}),error:null};
 last=performance.now();
});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
const camera=new THREE.PerspectiveCamera(42,1,.5,90000), controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.maxPolarAngle=Math.PI*.49;controls.minDistance=8;controls.maxDistance=65000;
const skyLight=new THREE.HemisphereLight(0x6078b0,0x15131d,.72);skyLight.name='JC city sky and ground fill';scene.add(skyLight);const sun=new THREE.DirectionalLight(0x9ab5ff,.48);sun.position.set(-1800,5000,1800);scene.add(sun);
let cityNightMode=false;
function setCityNightMode(active){
 cityNightMode=!!active;
 window.studio?.fullWorldGeometry?.setNight(cityNightMode);
 return cityNightMode;
}
function setNightLighting(active){
 if(active){skyLight.color.setHex(0x788dbb);skyLight.groundColor.setHex(0x575044);skyLight.intensity=.98;sun.color.setHex(0xb1c7ff);sun.intensity=.22;}
 else{skyLight.color.setHex(0x6078b0);skyLight.groundColor.setHex(0x15131d);skyLight.intensity=.72;sun.color.setHex(0x9ab5ff);sun.intensity=.48;}
}
const world=new THREE.Group();scene.add(world);const buildings=new Map(),chunks=new Map(),edits=new Map(),files=new Map();const loaded=new Map();let selected=null,box=null,loading=false,tileRevision=0;
const base=payload.manifest.boundsEPSG32611, origin=[(base[0]+base[2])/2,(base[1]+base[3])/2], sections=payload.manifest.sections,byId=new Map(sections.map(s=>[s.id,s]));let current='C15_R14';
// Stream a bounded west-to-east / airport-to-downtown corridor. Detailed GLB
// geometry still follows the player, while compressed bytes and distant proxies
// can prepare the next neighborhoods without loading the full city.
const playableReleaseSections=cityPlayZoneTiles(CITY_PLAY_ZONES.releaseCorridor,sections);
const playableReleaseTiles=new Set([...playableReleaseSections.map(section=>section.id),...stripViewTileIds(sections)]);
const playableReleaseBounds={minE:Math.min(...playableReleaseSections.map(section=>section.bounds[0])),minN:Math.min(...playableReleaseSections.map(section=>section.bounds[1])),maxE:Math.max(...playableReleaseSections.map(section=>section.bounds[2])),maxN:Math.max(...playableReleaseSections.map(section=>section.bounds[3]))};
const isPlayableMapPoint=(easting,northing)=>Number.isFinite(easting)&&Number.isFinite(northing)&&easting>=playableReleaseBounds.minE&&easting<=playableReleaseBounds.maxE&&northing>=playableReleaseBounds.minN&&northing<=playableReleaseBounds.maxN;
let last=performance.now();const particles=[],particleCap=mobileMap?72:180;const status=t=>$('status').textContent=t;const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const locKey='illco-vegas-building-edits-v1';try{for(const [k,v] of Object.entries(JSON.parse(localStorage.getItem(locKey)||'{}')))edits.set(k,v);}catch{}
function persist(){try{localStorage.setItem(locKey,JSON.stringify(Object.fromEntries(edits)));}catch{}}
const overviewFallback=createAerialOverviewFallback(()=>loadBytes('assets/overview.jpg'));
async function loadBytes(name,signal){
 if(/^assets\/imagery\/C\d{2}_R\d{2}\.jpg$/.test(name)&&!payload.resources[name]&&!files.has(name)){
  return overviewFallback.get();
 }
 if(name==='assets/generated_stucco.png')name='assets/generated_stucco.webp';
 if(files.has(name))return new Uint8Array(await files.get(name).arrayBuffer());
 const request=(async()=>{
  const url=/^tiles\/C\d{2}_R\d{2}\.glb$/.test(name)?name+'.br':payload.resources[name]||name;
  const data=await fetchBytes(url,signal);
  // Hosts may already decode Content-Encoding: gzip. Inspect bytes before inflating.
  if(data[0]===31&&data[1]===139){
   if(!('DecompressionStream' in window))throw Error('Update this browser to load compressed city tiles.');
   return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  }
  return /^tiles\/C\d{2}_R\d{2}\.glb$/.test(name)?decodeCityTile(data):data;
 })();
 return request;
}
const bufferProfile=cityBufferProfile({mobile:mobileMap,lowGpu,memory:Number(navigator.deviceMemory)||0,connection:navigator.connection||{}});window.JC_BUFFER_PROFILE=bufferProfile;
// Warm compressed tiles only; decoding speculative tiles wastes CPU and expands RAM.
function bufferedTransport(name,signal){return /^tiles\/C\d{2}_R\d{2}\.glb$/.test(name)?fetchBytes(name+'.br',signal):loadBytes(name,signal);}
const prefetchedBytes=createPrefetchCache(bufferedTransport,bufferProfile);
void prefetchedBytes.prefetch('tiles/C15_R14.glb',0);
async function bytes(name){const data=await prefetchedBytes.get(name);return /^tiles\/C\d{2}_R\d{2}\.glb$/.test(name)?decodeCityTile(data):data;}
async function loadCityMask(id){
 const data=await fetchBytes(`./data/city-masks/${id}.json.gz`);
 let decoded=data;
 if(data[0]===31&&data[1]===139){
  if(!('DecompressionStream' in window))throw Error('Update this browser to load city masks.');
  decoded=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 }
 return JSON.parse(new TextDecoder().decode(decoded));
}
const skinLibraryPromise=loadBuildingSkinLibrary(origin,base).then(library=>{
 window.JC_PHOTO_FACADE_STATUS={loaded:library.photos.length,atlas:library.photos.length>=6?'photographic-atlas-v4':'fallback',visible:library.photos.length>0};
 window.dispatchEvent(new CustomEvent('jc-photo-facades-ready',{detail:window.JC_PHOTO_FACADE_STATUS}));
 return library;
});
const maskIndex=JSON.parse(new TextDecoder().decode(await fetchBytes('./data/city-masks/index.json?v=release-corridor-1')));
const maskIds=new Set(maskIndex.tiles);
const maskSections=sections.filter(section=>maskIds.has(section.id));
const resortSkinLibrary=await skinLibraryPromise;
const districtBoundaryBytes=await fetchBytes('./data/district-boundaries.json');
const districtLookup=createDistrictLookup(JSON.parse(new TextDecoder().decode(districtBoundaryBytes)));
const resolveCommunitySkin=createCommunitySkinResolver(districtLookup,resortSkinLibrary.neighborhoods,origin,null);
const allNeighborhoodDestinations=JSON.parse(new TextDecoder().decode(await fetchBytes('./data/district-destinations.json')));
const neighborhoodDestinations=stripOnlyRelease?allNeighborhoodDestinations.filter(zone=>isPlayableMapPoint(origin[0]+zone.x,origin[1]-zone.z)):allNeighborhoodDestinations;
window.JC_NEIGHBORHOOD_STATUS={count:neighborhoodDestinations.length,names:neighborhoodDestinations.map(zone=>zone.name),boundarySource:districtLookup.source};
window.JC_NEIGHBORHOOD_ZONES=neighborhoodDestinations;
window.dispatchEvent(new CustomEvent('jc-neighborhoods-ready',{detail:{zones:neighborhoodDestinations}}));
const [aerialTerrain,overviewTerrain]=await Promise.all([
 fetchBytes('./data/aerial-terrain-v343.json').then(data=>decodeCityJson(data)),
 fetchBytes('./data/city-terrain-v344.bin'),
]);
const imageBackdrop=createCityImageBackdrop({
 scene,origin,bounds:base,terrain:overviewTerrain,aerial:aerialTerrain,renderer,loaded,
 sections:stripOnlyRelease?playableReleaseSections:undefined,
});
let releaseCollisionPromise;
function ensureReleaseCollision(){
 if(!stripOnlyRelease)return Promise.resolve(null);
 releaseCollisionPromise??=loadBytes('./data/release-corridor-collision.json.gz')
  .then(data=>decodeCityJson(data))
  .then(catalog=>createReleaseCorridorCollision(catalog,{
   origin,
   isDetailed:tile=>{
    const group=loaded.get(tile);
    return group?.visible===true&&group.userData.jcCollisionIndexed===true;
   },
   isExcluded:(id,tile)=>!shouldRenderSourceFeature(id,tile)||chunks.has(id)||!!edits.get(id)?.state,
  }))
  .then(collision=>{
   if(collision.tileCount!==playableReleaseSections.length)throw Error('The connected corridor collision catalog is incomplete.');
   window.studio.releaseCollision=collision;
   return collision;
  })
  .catch(error=>{releaseCollisionPromise=null;throw error;});
 return releaseCollisionPromise;
}
const stripSkylineTileIds=stripCoreTileIds(maskSections);
const stripAerialTileIds=stripViewTileIds(maskSections);
const proxyTileBudget=stripOnlyRelease?32:lowGpu?12:mobileMap?32:90;
const cityProxyLayer=createCityProxyLayer({scene,sections:maskSections,origin,loadTile:bytes,loadMask:loadCityMask,loadSkins:section=>skinLibraryPromise.then(async library=>({...library,homeRoadAt:await loadHomeRoads(section.id,origin,bytes),resolveCommunitySkin,atlas:renderer.capabilities.isWebGL2&&renderer.capabilities.maxAttributes>=16?library.atlas:null,mirrorMap:window.studio?.cityMirrorMap,mirrorLowSpec:lowGpu||mobileMap})),getEdits:()=>edits,maxTiles:proxyTileBudget});
const namedZoneTileIds=maskIndex.tiles;
function proxyCoverageFor(tile,aheadIds=[]){
 let coverageIds;
 if(startInPlay||window.JC_MAP_PLAYING){
  if(mobileMap){
   // Keep a 10 × 10 km rolling tile window eligible for cheap far proxies.
   // The complete Strip view is added below, while detailed GLB geometry
   // continues to follow JC one nearby section at a time.
   coverageIds=selectTileWindow(sections,tile,{span:10}).filter(id=>maskIds.has(id)&&(!stripOnlyRelease||playableReleaseTiles.has(id)));
  }else{
   const direction=camera.getWorldDirection(new THREE.Vector3());
   const fast=!!window.JC_HYPERFLIGHT;
   coverageIds=selectRenderConeTiles(sections,origin,{centerId:tile,position:{x:controls.target.x,z:controls.target.z},viewDirection:direction,travelDirection:streamHeading,camera,maxDistance:fast?11000:4200,maxTiles:proxyTileBudget,viewDot:-.05,travelDot:fast?.12:.5}).filter(id=>maskIds.has(id)&&(!stripOnlyRelease||playableReleaseTiles.has(id)));
  }
 }else{
  const center=byId.get(tile),coverage=new Set(namedZoneTileIds);
  if(center)for(const section of sections)if(Math.abs(section.column-center.column)<=2&&Math.abs(section.row-center.row)<=2)coverage.add(section.id);
  for(const id of loaded.keys())coverage.add(id);
  coverageIds=[...coverage];
  if(stripOnlyRelease)coverageIds=coverageIds.filter(id=>playableReleaseTiles.has(id));
 }
 const nearRoute=aheadIds.filter(id=>maskIds.has(id)).slice(0,3);
 const spine=[...stripSkylineTileIds,'C16_R15'].filter(id=>maskIds.has(id));
 // Build the immediate route first, keeping the Strip spine ahead of outer districts.
 const priority=[tile,...nearRoute,...spine,...coverageIds.slice(0,4),...stripAerialTileIds,...coverageIds];
 return [...new Set(priority.filter(id=>maskIds.has(id)&&(!stripOnlyRelease||playableReleaseTiles.has(id))))];

}
let lastProxyCoverageSignature='';
function updateCityProxies(tile=centerSection(),aheadIds=[]){
 // Keep proxy LODs underneath nearby detail on every graphics preset. Skipping
 // this mask on low-GPU devices caused the Strip's proxy blocks to overlap the
 // streamed buildings and roads, producing gray/flickering surfaces.
 const detailed=[...loaded].filter(([,group])=>group.visible).map(([id])=>id),coverage=fullWorldMode?[]:proxyCoverageFor(tile,aheadIds);
 const signature=JSON.stringify([coverage,detailed,[...edits]]);if(signature===lastProxyCoverageSignature)return;
 lastProxyCoverageSignature=signature;void cityProxyLayer.sync(coverage,detailed);
}
function pathRelative(basePath,path){const a=(basePath.slice(0,basePath.lastIndexOf('/')+1)+path).split('/'),o=[];for(const s of a){if(s==='..')o.pop();else if(s!=='.')o.push(s);}return o.join('/');}
let overviewTexturePromise=null,groundDetail=null;
function sharedGroundDetail(){
 if(!groundDetail){
  const ready={value:0};
  const texture=new THREE.TextureLoader().load('./assets/master-v9/asphalt_basecolor.webp',()=>{ready.value=1;},undefined,error=>console.warn('Ground detail unavailable; using the city overview.',error));
  texture.colorSpace=THREE.NoColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  groundDetail={texture,ready};
 }
 return groundDetail;
}
async function decodeTexture(data,mime,sampler,{overview=false,aerial=false}={}){
 const url=URL.createObjectURL(new Blob([data],{type:mime}));
 let t;
 try{
  t=await new THREE.TextureLoader().loadAsync(url);
  if(aerial&&(t.image?.width!==AERIAL_IMAGE_SIZE||t.image?.height!==AERIAL_IMAGE_SIZE))throw Error('Aerial image has unexpected dimensions.');
  if(aerial){const probe=document.createElement('canvas');probe.width=probe.height=16;const ctx=probe.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Aerial image validation is unavailable.');ctx.drawImage(t.image,0,0,16,16);const usable=aerialPixelsHaveDetail(ctx.getImageData(0,0,16,16).data);probe.width=probe.height=0;if(!usable)throw Error('Aerial image contains no visible detail.');}
  // Keep the shared city overview at its original useful resolution. Its clones
  // share image storage; ordinary per-tile textures retain their device budget.
  const limit=overview?Math.min(1536,renderer.capabilities.maxTextureSize||1536):aerial?Math.min(1024,renderer.capabilities.maxTextureSize||1024):graphics.textureSize;
  if(Math.max(t.image.width,t.image.height)>limit){
   const ratio=limit/Math.max(t.image.width,t.image.height),c=document.createElement('canvas');c.width=Math.max(1,Math.round(t.image.width*ratio));c.height=Math.max(1,Math.round(t.image.height*ratio));c.getContext('2d').drawImage(t.image,0,0,c.width,c.height);t.image=c;t.needsUpdate=true;
  }
  t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=sampler?.wrapS===10497?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.wrapT=sampler?.wrapT===10497?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.anisotropy=Math.min(graphics.anisotropy,renderer.capabilities.getMaxAnisotropy());if(!renderer.capabilities.isWebGL2){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;}return t;
 }catch(error){t?.dispose();throw error;}finally{URL.revokeObjectURL(url);}
}
async function textureFrom(data,mime,sampler,overviewSection=null){
 if(!overviewSection)return decodeTexture(data,mime,sampler);
  if(!overviewTexturePromise)overviewTexturePromise=decodeTexture(data,mime,sampler,{overview:true}).catch(error=>{overviewTexturePromise=null;throw error;});
 const texture=await overviewTexturePromise;texture.userData.jcSharedAerialOverview=true;return texture;
}
const aerialUpgrades=createAerialUpgradeQueue({
 concurrency:mobileMap||lowGpu?1:2,maxQueued:32,
 load:fetchAerialTexture,
 isCurrent:(id,group)=>loaded.get(id)===group&&group.visible,
 apply:(id,group,texture)=>{const applied=installAerialTileTexture(group,byId.get(id),base,texture,(values,size)=>new THREE.BufferAttribute(values,size));if(applied)window.dispatchEvent(new CustomEvent('jc-aerial-ground-ready',{detail:{tile:id}}));return applied;},
 onError:(error,id)=>{if(navigator.onLine!==false)console.warn(`Area aerial ${id} unavailable; keeping the city overview and retrying.`,error?.message||error);}
});
window.JC_AERIAL_UPGRADES={stats:()=>aerialUpgrades.stats()};
const persistentGroundWaiters=new WeakSet();
function attachPersistentGroundFor(id,group){
 const persistent=window.studio?.persistentAerial,entry=persistent?.entries?.get(id);if(!entry||!group?.visible||entry.groundMaterials.length)return;
 const attach=()=>{if(loaded.get(id)!==group||!group.visible||entry.groundMaterials.length)return;const materials=installPersistentAerialGroundTexture(group,byId.get(id),base,entry.nearTexture,(values,size)=>new THREE.BufferAttribute(values,size));if(materials.length){persistent.attachGround(id,materials);window.dispatchEvent(new CustomEvent('jc-aerial-ground-ready',{detail:{tile:id}}));}};
 if(entry.nearTexture)attach();else if(!persistentGroundWaiters.has(group)){persistentGroundWaiters.add(group);persistent.ready.then(attach).catch(error=>console.warn('Persistent tile ground texture handoff unavailable:',error.message));}
}
function scheduleLoadedAerialUpgrades(){
 for(const [id,group] of loaded)attachPersistentGroundFor(id,group);
 if(new URLSearchParams(location.search).get('liveAerial')==='0')return;
 for(const [id,group] of loaded){
  if(!group.visible||payload.resources[`assets/imagery/${id}.jpg`]||files.has(`assets/imagery/${id}.jpg`))continue;
  let fallback=false;group.traverse(mesh=>{if(mesh.isMesh&&(mesh.material?.map?.userData?.jcSharedAerialOverview||mesh.material?.userData?.jcPersistentAerialTile&&!mesh.material?.map?.userData?.jcDetailAerialTile||mesh.material?.userData?.original?.map?.userData?.jcSharedAerialOverview))fallback=true;});
  if(fallback)aerialUpgrades.enqueue(id,group);
 }
}
window.addEventListener('jc-tiles-loaded',scheduleLoadedAerialUpgrades);
window.addEventListener('online',()=>{aerialUpgrades.retryNow();scheduleLoadedAerialUpgrades();});
const jcSurfaceReflection=createJcSurfaceReflection();
async function parseGLB(raw,name){const dv=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);if(dv.getUint32(0,true)!==0x46546c67)throw Error('Invalid GLB');const jl=dv.getUint32(12,true),g=await decodeCityJson(raw.subarray(20,20+jl)),binStart=28+jl,cache=new Map();
 const loadCost=tileLoadCost(g);if(allTilesTogether)admitCityTile(allDetailUsage,loadCost,allDetailLimits);
 function acc(i){if(cache.has(i))return cache.get(i);const a=g.accessors[i],v=g.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];const ty={5120:[Int8Array,1,'getInt8'],5122:[Int16Array,2,'getInt16'],5126:[Float32Array,4,'getFloat32'],5125:[Uint32Array,4,'getUint32'],5123:[Uint16Array,2,'getUint16'],5121:[Uint8Array,1,'getUint8']}[a.componentType],stride=v.byteStride||n*ty[1],off=binStart+(v.byteOffset||0)+(a.byteOffset||0);let out=decodeGlbAttribute(raw,off,a.count,n,ty[0],ty[1],stride,ty[2]);const e=a.extras;if(e?.jcEncoding){const packed=out;out=new Float32Array(packed.length);for(let j=0;j<out.length;j++){const k=j%n;out[j]=e.jcEncoding==='normal8'?packed[j]/127:e.sourceMin[k]+packed[j]/65535*(e.sourceMax[k]-e.sourceMin[k]);}}const z=new THREE.BufferAttribute(out,n);cache.set(i,z);return z;}
 const tile=/C(\d+)_R(\d+)/.exec(name),overviewSection=byId.get(tile?.[0]);
 const footprintBudget=createWorkBudget({items:lowGpu?8:32,milliseconds:lowGpu?1.5:3});
 for(const n of g.nodes){const e=n.extras,c=e?.collider;if(!e?.buildingId||!c||!overviewSection)continue;await footprintBudget();const t=n.translation||[0,0,0],point=tilePointCoordinates(overviewSection,origin,t[0]+(c.min[0]+c.max[0])/2,t[2]+(c.min[2]+c.max[2])/2);if(point)e.jcStripCorridor=!!stripCorridorAt(point.easting,point.northing);}
 const textures=await Promise.all((g.textures||[]).map(async t=>{const im=g.images[t.source],sa=g.samplers?.[t.sampler];if(im.uri){const data=await bytes(pathRelative(name,im.uri)),fallback=overviewFallback.isFallback(data);if(fallback&&!overviewSection)throw Error('City overview imagery has no matching tile.');return textureFrom(data,im.uri.endsWith('generated_stucco.png')?'image/webp':im.uri.endsWith('.png')?'image/png':'image/jpeg',sa,fallback?overviewSection:null);}const v=g.bufferViews[im.bufferView];return textureFrom(raw.subarray(binStart+(v.byteOffset||0),binStart+(v.byteOffset||0)+v.byteLength),im.mimeType,sa);}));
 const {photos:facadeMaps,physical:physicalMaps,identities,generated}=await skinLibraryPromise;
 const heights=new Map(g.nodes.map(n=>[n.name,n.extras?.heightMetres||0]));
 const neighborhood=tile?`${Math.floor(Number(tile[1])/2)}:${Math.floor(Number(tile[2])/2)}`:'default';
 const surfaces=new Map(),nodesById=new Map(g.nodes.map(n=>[n.extras?.buildingId||n.name,n]));
 function surfaceFor(id){
  if(!surfaces.has(id)){const c=nodesById.get(id)?.extras?.collider,shape=c?{width:Math.max(.8,c.max[0]-c.min[0]),depth:Math.max(.8,c.max[2]-c.min[2])}:{};
   const section=byId.get(tile?.[0]),translation=nodesById.get(id)?.translation||[0,0,0],point=section&&c?tilePointCoordinates(section,origin,translation[0]+(c.min[0]+c.max[0])/2,translation[2]+(c.min[2]+c.max[2])/2):null,strip=point?stripCorridorAt(point.easting,point.northing):null;
  const neighborhoodZone=point?resolveCommunitySkin(point.x,point.z,{strip:!!strip}):null,node=nodesById.get(id);if(node?.extras)node.extras.jcStripCorridor=!!strip;
   surfaces.set(id,buildingSurface(id,heights.get(id)||0,facadeMaps,physicalMaps,identities[id],generated,neighborhood,{...shape,neighborhoodZone,stripTile:!!strip,stripStyle:strip?.style}));}
  return surfaces.get(id);
 }
 const blenderModel=!!g.asset.extras?.blenderSkinVersion;
 const mats=[],materialBudget=createWorkBudget();
 for(const m of g.materials){
  const p=m.pbrMetallicRoughness||{},f=p.baseColorFactor||[1,1,1,1],isWall=m.name.endsWith('_walls');
  const id=m.name.replace(/_(walls|roof)$/,''),isRoof=m.name.endsWith('_roof'),surface=isWall&&!blenderModel?surfaceFor(id):null,roofBase=isRoof&&!blenderModel?surfaceFor(id):null,roofTint=roofBase?{...roofBase,color:hellCityColor(id)}:null;
  const ma=new THREE.MeshStandardMaterial({name:m.name,color:surface?new THREE.Color(surface.color):roofTint?new THREE.Color(roofTint.color):new THREE.Color(f[0],f[1],f[2]),map:surface?.map||textures[p.baseColorTexture?.index]||null,roughness:surface?.roughness??(blenderModel?p.roughnessFactor??.88:.94),metalness:surface?.metalness??(blenderModel?p.metallicFactor??0:0),alphaTest:surface?.imageMask ? .16 : 0,side:m.doubleSided?THREE.DoubleSide:THREE.FrontSide});
  if(ma.name==='NAIP_ground'&&ma.map?.userData.jcSharedAerialOverview){const detail=sharedGroundDetail();installAerialGroundDetail(ma,detail.texture,detail.ready);}
  const roofSurface=isRoof?buildingRoofSurface(roofTint,generated,{sourceMap:textures[p.baseColorTexture?.index]}):null,generatedRoof=roofSurface?.map;
  if(generatedRoof){ma.map=roofSurface.map;ma.color.set(roofTint?.color||roofSurface.color);ma.roughness=roofSurface.roughness;ma.metalness=roofSurface.metalness??ma.metalness;ma.userData.generatedRoof=true;ma.userData.roofScale=roofSurface.scale;ma.userData.skinKey=roofSurface.skinKey;}
  if(surface?.kind==='generated casino')addCasinoEntrance(ma,generated.entrance);
  if(surface?.map)installFacadeVariation(ma,surface);
  if(surface?.map&&surface.roughness<=.46&&renderer.capabilities.isWebGL2)jcSurfaceReflection.install(ma);
  if(surface?.residential&&!surface.geometryWall&&surface.map){installHomeFacade(ma,surface.sideSurface?.map);ma.userData.residential=true;}
  if(!blenderModel&&!isWall&&!generatedRoof&&!mobileMap&&!lowGpu&&physicalMaps[4]){ma.bumpMap=physicalMaps[4];ma.bumpScale=.025;}
  if(blenderModel)configureBlenderSurface(ma,{wall:isWall});
  ma.userData.original={color:ma.color.clone(),map:ma.map,bumpMap:ma.bumpMap,roughness:ma.roughness};
  ma.userData.wallpapered=!!surface?.map;
   if(surface?.map){ma.userData.physicalSurface=surface.kind;ma.userData.skinKey=surface.skinKey;ma.userData.imageMask=!!surface.imageMask;ma.userData.stripAlwaysLit=!!surface.alwaysLit;ma.userData.surfaceScale=surface.scale;ma.userData.identitySignature=surface.signature;ma.userData.surfaceOffset=surface.patternOffset||0;}
  mats.push(ma);await materialBudget();
 }
const homeRoadAt=[...surfaces.values()].some(surface=>surface.residential)&&tile?await loadHomeRoads(tile[0],origin,bytes):null;
const group=new THREE.Group();group.userData.origin=g.asset.extras;group.userData.tileId=tile?.[0]||'';group.userData.blenderModel=blenderModel;group.userData.loadCost=loadCost;group.userData.textures=textures.filter(texture=>!texture.userData.jcSharedAerialOverview);let built=0;const nodeBudget=createWorkBudget({items:lowGpu?2:8,milliseconds:lowGpu?1.5:3});for(const n of g.nodes){await nodeBudget();if(++built%24===0){statusText('Preparing buildings '+Math.min(built,g.nodes.length)+' / '+g.nodes.length+'…');await new Promise(resolve=>setTimeout(resolve,0));}if(n.mesh===undefined||!shouldRenderSourceFeature(n.extras?.buildingId,tile?.[0]))continue;const ob=new THREE.Group();ob.name=n.name;ob.userData={...n.extras};if(identities[n.name])ob.userData.identity=identities[n.name];ob.position.fromArray(n.translation||[0,0,0]);for(const p of g.meshes[n.mesh].primitives){const geom=new THREE.BufferGeometry();for(const [key,i]of Object.entries(p.attributes)){const map={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'};if(map[key])geom.setAttribute(map[key],acc(i));}if(p.indices!==undefined)geom.setIndex(acc(p.indices));if(mats[p.material].userData.generatedRoof){const pos=geom.getAttribute('position'),uv=new Float32Array(pos.count*2);for(let i=0;i<pos.count;i++){uv[i*2]=pos.getX(i)/mats[p.material].userData.roofScale[0];uv[i*2+1]=pos.getZ(i)/mats[p.material].userData.roofScale[1];}geom.setAttribute('uv',new THREE.BufferAttribute(uv,2));}const scale=mats[p.material].userData.surfaceScale;if(mats[p.material].userData.imageMask&&geom.getAttribute('normal'))geom.setAttribute('uv',new THREE.BufferAttribute(maskedWallUV(geom.getAttribute('position'),geom.getAttribute('normal')),2));else if(scale&&geom.getAttribute('normal'))geom.setAttribute('uv',new THREE.BufferAttribute(wallUV(geom.getAttribute('position'),geom.getAttribute('normal'),...scale,mats[p.material].userData.surfaceOffset||0),2));if(mats[p.material].bumpMap){const pos=geom.getAttribute('position'),detail=new Float32Array(pos.count*2);for(let i=0;i<pos.count;i++){detail[i*2]=pos.getX(i)/2;detail[i*2+1]=pos.getZ(i)/2;}geom.setAttribute('uv1',new THREE.BufferAttribute(detail,2));}if(mats[p.material].map?.userData.jcSharedAerialOverview&&geom.getAttribute('uv'))geom.setAttribute('uv',new THREE.BufferAttribute(remapAerialOverviewUvs(geom.getAttribute('uv'),overviewSection,base),2));if(mats[p.material].userData.residential&&geom.getAttribute('normal')){
 const offset={x:g.asset.extras.originEasting-origin[0]+ob.position.x,z:origin[1]-g.asset.extras.originNorthing+ob.position.z};
 const front=homeWallFront(geom,offset,homeRoadAt),attrs=homeWallAttributes(geom,front);
 geom.setAttribute('uv',new THREE.BufferAttribute(attrs.uv,2));geom.setAttribute('jcHomeFront',new THREE.BufferAttribute(attrs.mask,1));geom.setAttribute('jcHomeSideUv',new THREE.BufferAttribute(attrs.sideUv,2));
 ob.userData.homeFrontage=front?{x:front.center.x,z:front.center.z,width:front.max-front.min,normal:{x:front.x,z:front.z},source:front.provenance}:null;
 }geom.computeBoundingSphere();const mesh=new THREE.Mesh(geom,mats[p.material]);mesh.userData.owner=ob;ob.add(mesh);}repairBoulderRoofGap(THREE,ob);group.add(ob);addVegasLandmark(THREE,ob);}const e=g.asset.extras;group.position.set(e.originEasting-origin[0],0,origin[1]-e.originNorthing);group.updateWorldMatrix(true,true);const streetSampler=terrainSampler(group);if(!blenderModel)anchorTileBuildings(group,streetSampler);for(const ob of group.children)if(ob.userData.collider)markAuthenticVegasSource(ob,ob.userData.buildingId);if(blenderModel)window.JC_BLENDER_MODEL={tile:"C15_R14",scene:g.asset.extras.blenderScene,buildings:group.children.filter(ob=>ob.userData.buildingId).length,loaded:true};return group;}
function setAppearance(ob,e){for(const m of ob.children){
 if(!m.isMesh||m.userData.jcLandmarkDetail||m.userData.architectureDetail||m.userData.jcLandmarkSourceHidden)continue;
 const mat=m.material,isRoof=mat.name.endsWith('_roof'),oldMap=mat.map,oldBump=mat.bumpMap,oldGlow=mat.emissiveMap;
 const color=isRoof?e.roofColor:e.wallColor;
 if(color)mat.color.set(color);else mat.color.copy(mat.userData.original.color);
 mat.map=e.surface==='plain'?null:(mat.userData.customTexture||mat.userData.original.map);
 mat.bumpMap=e.surface==='plain'?null:mat.userData.original.bumpMap||null;
 mat.roughness=e.roughness??mat.userData.original.roughness;
 if(mat.userData.stripBenchmark&&!isRoof){mat.emissive.set(0);mat.emissiveMap=null;mat.emissiveIntensity=0;}
 else if(mat.userData.stripAlwaysLit&&!isRoof){mat.emissive.set(0xffc76b);mat.emissiveMap=getFacadeEmissiveMap(mat.map,{generated:true});mat.emissiveIntensity=mat.emissiveMap&&Number.isFinite(e.glow)?e.glow:0;}
 else{mat.emissiveMap=null;mat.emissive.copy(mat.color);mat.emissiveIntensity=e.glow||0;}
 if(mat.map!==oldMap||mat.bumpMap!==oldBump||mat.emissiveMap!==oldGlow)mat.needsUpdate=true;
}}
function updateEdit(){if(!selected)return;const id=selected.userData.buildingId,e={...(edits.get(id)||{}),wallColor:$('wallColor').value,roofColor:$('roofColor').value,surface:$('materialMode').value,roughness:+$('roughness').value,glow:+$('glow').value};edits.set(id,e);setAppearance(selected,e);persist();}
function select(ob){selected=ob;queueMicrotask(()=>window.dispatchEvent(new Event('jc-building-selected')));if(box){scene.remove(box);box.geometry.dispose();box.material.dispose();box=null;}if(!ob){$('selectedName').textContent='Click a building';$('coords').textContent='Each object has a permanent source ID.';$('buildingList').value='';status(`${PACKAGED_CITY_TILE_IDS.size.toLocaleString()} packaged tiles available · ${loaded.size} detailed tiles active · ${buildings.size.toLocaleString()} editable features`);return;}ob.updateWorldMatrix(true,true);if(!chunks.has(ob.userData.buildingId)){box=new THREE.BoxHelper(ob,0x9cffe1);scene.add(box);}const e=ob.userData;$('selectedName').textContent=e.identity?.displayName||e.identity?.name||e.mappedUse||e.buildingId;$('coords').textContent=`${e.longitude.toFixed(6)}, ${e.latitude.toFixed(6)} · ${e.heightMetres.toFixed(1)} m high${e.identity?' · '+e.identity.address+' · county record '+e.identity.sourceUpdated:''}`;$('buildingList').value=e.buildingId;const ed=edits.get(e.buildingId)||{},wall=ob.children.find(m=>m.material?.name.endsWith('_walls')),roof=ob.children.find(m=>m.material?.name.endsWith('_roof'));$('wallColor').value=ed.wallColor||'#'+(wall?.material.color.getHexString()||'dbcdb8');$('roofColor').value=ed.roofColor||'#'+(roof?.material.color.getHexString()||'ffffff');$('materialMode').value=ed.surface||'textured';$('roughness').value=ed.roughness??.88;$('glow').value=ed.glow||0;}
function disposeParticle(p){world.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();const i=particles.indexOf(p);if(i>=0)particles.splice(i,1);}
function clearChunks(id){const a=chunks.get(id);if(a){for(const x of [...a])disposeParticle(x);chunks.delete(id);}}
function buildingMaxHealth(ob){const c=ob?.userData?.collider,h=Math.max(1,Number(ob?.userData?.heightMetres)||20),sx=c?.min&&c?.max?Math.max(1,Math.abs(c.max[0]-c.min[0])):1,sz=c?.min&&c?.max?Math.max(1,Math.abs(c.max[2]-c.min[2])):1;return Math.round(Math.min(1800,Math.max(120,100+h*4+Math.sqrt(sx*sz)*2)));}
function rebuild(ob,save=true){if(!ob)return false;const id=ob.userData.buildingId;clearChunks(id);ob.children.forEach(m=>m.visible=!m.userData.jcLandmarkSourceHidden);window.studio?.fullWorldGeometry?.setBuildingDestroyed(id,false);if(save){const e=edits.get(id)||{};delete e.state;delete e.buildingHealth;edits.set(id,e);persist();}if(selected===ob)select(ob);status('Rebuilt '+id);return true;}
function roofFaces(ob){let tris=[];for(const m of ob.children){if(!m.material?.name.endsWith('_roof'))continue;const p=m.geometry.getAttribute('position'),ix=m.geometry.index;for(let i=0;i<ix.count;i+=3){const t=[0,1,2].map(k=>new THREE.Vector3().fromBufferAttribute(p,ix.getX(i+k)));if(new THREE.Vector3().subVectors(t[1],t[0]).cross(new THREE.Vector3().subVectors(t[2],t[0])).length()>.1)tris.push(t);}}
 if(!tris.length){const c=ob.userData.collider,a=c.min,b=c.max;tris=[[new THREE.Vector3(a[0],b[1],a[2]),new THREE.Vector3(b[0],b[1],a[2]),new THREE.Vector3(a[0],b[1],b[2])],[new THREE.Vector3(b[0],b[1],a[2]),new THREE.Vector3(b[0],b[1],b[2]),new THREE.Vector3(a[0],b[1],b[2])]];}
 while(tris.length<110){let longest=0,ti=-1,edge=0;for(let i=0;i<tris.length;i++)for(let j=0;j<3;j++){const len=tris[i][j].distanceTo(tris[i][(j+1)%3]);if(len>longest){longest=len;ti=i;edge=j;}}if(longest<18)break;const t=tris[ti],a=t[edge],b=t[(edge+1)%3],c=t[(edge+2)%3],m=a.clone().add(b).multiplyScalar(.5);tris.splice(ti,1,[a,m,c],[m,b,c]);}return tris;}
function destroy(ob,mode,save=true){if(!ob)return 0;const id=ob.userData.buildingId;if(chunks.has(id))return 0;ob.updateWorldMatrix(true,true);const roof=roofFaces(ob),layers=Math.min(3,Math.max(1,Math.ceil((Number(ob.userData.heightMetres)||20)/35))),worldPos=ob.getWorldPosition(new THREE.Vector3()),frags=[];let seed=Number(id.replace(/\D/g,''))||1;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const maxForEvent=mobileMap?18:56,limit=Math.min(maxForEvent,Math.max(0,particleCap-particles.length)),available=Math.max(1,roof.length*layers),stride=Math.max(1,Math.floor(available/Math.max(1,limit)));let candidate=0;
 for(const t of roof)for(let layer=0;layer<layers;layer++,candidate++){if(frags.length>=limit||particles.length>=particleCap)break;if(candidate%stride!==0)continue;const top=t.map(v=>new THREE.Vector3(v.x,v.y*(layer+1)/layers,v.z)),bot=t.map(v=>new THREE.Vector3(v.x,v.y*layer/layers,v.z)),v=[...top,...bot],center=v.reduce((s,a)=>s.add(a),new THREE.Vector3()).multiplyScalar(1/6),verts=v.map(a=>a.clone().sub(center)),idx=[0,1,2,5,4,3,0,3,1,1,3,4,1,4,2,2,4,5,2,5,0,0,5,3],geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(idx.flatMap(i=>verts[i].toArray()),3));geom.computeVertexNormals();geom.computeBoundingBox();const color=ob.children.find(m=>m.material?.name.endsWith('_walls'))?.material.color||new THREE.Color('#d6c1a0'),mat=new THREE.MeshStandardMaterial({color,roughness:1,side:THREE.DoubleSide}),mesh=new THREE.Mesh(geom,mat);mesh.position.copy(worldPos).add(center);world.add(mesh);const radial=new THREE.Vector3(center.x,.1,center.z).normalize(),speed=mode==='explode'?18+rand()*28:1+rand()*3,vel=radial.multiplyScalar(speed);vel.y=mode==='explode'?12+rand()*30:rand()*2;const f={mesh,vel,spin:new THREE.Vector3(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(mode==='explode'?2:.6),floor:worldPos.y+center.y+geom.boundingBox.min.y,age:0,sleep:false,buildingId:id};particles.push(f);frags.push(f);}
 ob.children.forEach(m=>m.visible=false);window.studio?.fullWorldGeometry?.setBuildingDestroyed(id,true);chunks.set(id,frags);if(save){const e=edits.get(id)||{};e.state=mode;e.buildingHealth=0;edits.set(id,e);persist();window.dispatchEvent(new CustomEvent('jc:building-destroyed',{detail:{buildingId:id,position:{x:worldPos.x,y:worldPos.y,z:worldPos.z},heightMetres:ob.userData.heightMetres||20,mode}}));}if(selected===ob&&box){scene.remove(box);box.geometry.dispose();box.material.dispose();box=null;}status(`${id} · ${mode} · ${frags.length} moving fragments`);return frags.length;}
function damageBuilding(buildingIdOrObject,damage=1,mode='crumble'){const ob=typeof buildingIdOrObject==='string'?buildings.get(buildingIdOrObject):buildingIdOrObject,id=ob?.userData?.buildingId;if(!ob||!id)return {damaged:false,destroyed:false,health:0,maxHealth:0,building:null};const maxHealth=buildingMaxHealth(ob),saved=edits.get(id)||{};if(chunks.has(id)||saved.state)return {damaged:false,destroyed:true,health:0,maxHealth,building:ob};const amount=Number(damage);if(!Number.isFinite(amount)||amount<=0)return {damaged:false,destroyed:false,health:Math.min(maxHealth,Math.max(0,Number(saved.buildingHealth)||maxHealth)),maxHealth,building:ob};const health=Math.max(0,Math.min(maxHealth,Number.isFinite(saved.buildingHealth)?saved.buildingHealth:maxHealth)-amount),updated={...saved,buildingHealth:health};edits.set(id,updated);persist();const destroyed=health<=0;if(destroyed)destroy(ob,mode,true);else window.dispatchEvent(new CustomEvent('jc:building-damaged',{detail:{buildingId:id,damage:amount,health,maxHealth,mode}}));return {damaged:true,destroyed,health,maxHealth,building:ob};}
function tick(dt){for(let i=particles.length-1;i>=0;i--){const p=particles[i];if(p.sleep){const owned=chunks.get(p.buildingId),index=owned?.indexOf(p)??-1;if(index>=0)owned.splice(index,1);disposeParticle(p);continue;}p.age+=dt;p.vel.y-=9.81*dt;p.mesh.position.addScaledVector(p.vel,dt);p.mesh.rotation.x+=p.spin.x*dt;p.mesh.rotation.y+=p.spin.y*dt;p.mesh.rotation.z+=p.spin.z*dt;if(p.mesh.position.y<p.floor){p.mesh.position.y=p.floor;p.vel.y=-p.vel.y*.2;p.vel.x*=.75;p.vel.z*=.75;p.spin.multiplyScalar(.65);if(p.vel.length()<.5||p.age>12)p.sleep=true;}if(p.age>25)p.sleep=true;}}
function disposeLoaded(){select(null);for(const id of chunks.keys())clearChunks(id);for(const group of loaded.values()){aerialUpgrades.cancel(group);world.remove(group);group.traverse(x=>{if(x.isMesh){x.geometry.dispose();x.material.dispose();}});group.userData.textures?.forEach(t=>t.dispose());}loaded.clear();buildings.clear();}
let allTilesTogether=false;
let fullWorldMode=false,fullWorldPreparation=null;
let allDetailUsage={bytes:0,materials:0,objects:0};
const allDetailLimits=cityLoadLimits(mobileMap,navigator.deviceMemory);
let streamEnabled=true,streamRadius=mobileMap?0:1,loadQueue=Promise.resolve(),desiredRequest=0,lastWanted='',retryAt=0,contextGround=null,contextPromise=null,lastStreamCheck=0,streamHeading=null,pinnedTileUris=new Set();
const keys=new Set();
function sectionAt(x,z){return sectionAtWorldPosition(x,z,origin,base);}
function centerSection(){return sectionAt(controls.target.x,controls.target.z);}
let streamSample=null;
function available(name){if(payload.resources[name]||files.has(name))return true;const match=/^tiles\/(C\d{2}_R\d{2})\.glb$/.exec(name);return location.protocol!=='file:'&&!!match&&PACKAGED_CITY_TILE_IDS.has(match[1]);}
function removeTile(id){const group=loaded.get(id);if(!group)return;aerialUpgrades.cancel(group);if(selected?.parent===group){select(null);$('selectedName').textContent='Click a building';$('coords').textContent='Each object has a permanent source ID.';}for(const ob of group.children){const bid=ob.userData.buildingId;if(bid){clearChunks(bid);window.studio?.buildingViews?.unregister(bid,ob);buildings.delete(bid);}}world.remove(group);group.traverse(x=>{if(x.isMesh){x.geometry.dispose();x.material.dispose();}});group.userData.textures?.forEach(t=>t.dispose());loaded.delete(id);tileRevision++;cityProxyLayer.setDetailed(loaded.keys());}
let buildingListDirty=true;
function updateBuildingList(force=false){
 const list=$('buildingList');buildingListDirty=true;
 if(!force&&document.activeElement!==list)return;
 const id=selected?.userData.buildingId,sorted=[...buildings].filter(([,ob])=>!ob.userData.vegasReplacedFootprint).sort((a,b)=>b[1].userData.heightMetres-a[1].userData.heightMetres);
 list.replaceChildren(new Option('Choose a building…',''),...sorted.map(([bid,ob])=>new Option(`${ob.userData.identity?.displayName||ob.userData.identity?.name||bid} · ${ob.userData.heightMetres.toFixed(0)} m`,bid)));
 if(id&&buildings.has(id))list.value=id;buildingListDirty=false;
}
$('buildingList').addEventListener('focus',()=>{if(buildingListDirty)updateBuildingList(true);});
async function ensureContext(){if(stripOnlyRelease||contextGround||!available('assets/connected_terrain.glb'))return;if(contextPromise)return contextPromise;contextPromise=(async()=>{try{const g=await parseGLB(await bytes('assets/connected_terrain.glb'),'assets/connected_terrain.glb');g.name='Connected 35 km terrain';g.visible=!window.studio?.skyViewActive;world.add(g);contextGround=g;}catch(e){status('City terrain could not load: '+e.message);}finally{contextPromise=null;}})();return contextPromise;}
function bufferFollowing(orderedTiles,start,depth=bufferProfile.depth){let scheduled=0;for(let i=start;i<orderedTiles.length&&scheduled<depth;i++){const section=orderedTiles[i];if(stripOnlyRelease&&!playableReleaseTiles.has(section.id))continue;if(loaded.has(section.id)||!available(section.uri)||prefetchedBytes.has(section.uri))continue;void prefetchedBytes.prefetch(section.uri,i);scheduled++;}}
function loadArea(tile,radius=streamRadius,resetCamera=true,routeUris=[]){if(stripOnlyRelease&&!playableReleaseTiles.has(tile)){status('This release connects the Strip, Downtown, the airport, Palms and Rio.');return Promise.resolve();}if(allTilesTogether)radius=34;const req=++desiredRequest,requestedCenter=byId.get(tile);if(requestedCenter){const requestedTiles=sections.filter(section=>(!stripOnlyRelease||playableReleaseTiles.has(section.id))&&Math.abs(section.column-requestedCenter.column)<=radius&&Math.abs(section.row-requestedCenter.row)<=radius&&available(section.uri));pinnedTileUris=new Set(requestedTiles.map(section=>section.uri));prefetchedBytes.setPlan([...pinnedTileUris,...routeUris],key=>/^tiles\/C\d{2}_R\d{2}\.glb$/.test(key)&&!pinnedTileUris.has(key));}loadQueue=loadQueue.catch(()=>{}).then(async()=>{if(req!==desiredRequest)return;loading=true;try{const center=byId.get(tile);if(!center)throw Error('Outside the 35 km city boundary.');const wanted=sections.filter(s=>(!stripOnlyRelease||playableReleaseTiles.has(s.id))&&Math.abs(s.column-center.column)<=radius&&Math.abs(s.row-center.row)<=radius).sort((a,b)=>Math.abs(a.column-center.column)+Math.abs(a.row-center.row)-Math.abs(b.column-center.column)-Math.abs(b.row-center.row));if(!available(center.uri))throw Error(`Tile ${tile} is not in the ${PACKAGED_CITY_TILE_IDS.size} packaged tiles. Supply its GLB in a city folder or choose a covered section.`);wanted.splice(0,wanted.length,...wanted.filter(s=>available(s.uri)));const autopilotTile=byId.get(window.JC_AUTOPILOT_TARGET_TILE);if(!stripOnlyRelease&&autopilotTile&&available(autopilotTile.uri)&&!wanted.some(section=>section.id===autopilotTile.id))wanted.unshift(autopilotTile);const keep=new Set(wanted.map(s=>s.id));pinnedTileUris=new Set(wanted.map(s=>s.uri));prefetchedBytes.setPlan([...pinnedTileUris,...routeUris],key=>/^tiles\/C\d{2}_R\d{2}\.glb$/.test(key)&&!pinnedTileUris.has(key));window.dispatchEvent(new CustomEvent('jc:district-loading',{detail:{request:req,phase:'start',tile,total:wanted.length}}));lastWanted=tile;current=tile;$('tile').value=tile;if(resetCamera)view('south',radius);status(`Connecting ${tile} · buffering ${wanted.length} nearby tiles…`);if(!loaded.size){$('loading').style.display='flex';statusText('Loading the Las Vegas corridor…');}await ensureContext();if(allTilesTogether)window.dispatchEvent(new CustomEvent('jc:all-tiles-progress',{detail:{completed:loaded.size,total:wanted.length}}));if(loaded.has(tile))for(const id of [...loaded.keys()])if(!keep.has(id))removeTile(id);bufferFollowing(wanted,0);for(let index=0;index<wanted.length;index++){const s=wanted[index];if(req!==desiredRequest)break;if(loaded.has(s.id)){bufferFollowing(wanted,index+1);continue;}const raw=await bytes(s.uri);if(req!==desiredRequest)break;bufferFollowing(wanted,index+1);if(allTilesTogether&&renderer.getContext().isContextLost())throw Error('Full-city rendering lost the graphics context. Reload and choose nearby detail for this device.');const g=await parseGLB(raw,s.uri);try{const sample=terrainSampler(g);if(sample){await attachMappedDistrictDetails(THREE,g,s.id,sample);await attachParcelYards(THREE,g,s.id,sample);}}catch(error){console.warn('Mapped district detail unavailable:',error.message);}if(req!==desiredRequest){g.traverse(x=>{if(x.isMesh){x.geometry.dispose();x.material.dispose();}});g.userData.textures?.forEach(t=>t.dispose());break;}loaded.set(s.id,g);if(allTilesTogether)for(const key of ['bytes','materials','objects'])allDetailUsage[key]+=g.userData?.loadCost?.[key]||0;tileRevision++;const prepareShaders=!!window.JC_PRELOAD_READY;g.visible=!prepareShaders;world.add(g);g.updateWorldMatrix(true,true);const attachBudget=createWorkBudget({items:lowGpu?2:8,milliseconds:lowGpu?1.5:3});
for(const building of g.children){
 const id=building.userData.buildingId;
 if(!id)continue;
 await attachBudget();
 if(req!==desiredRequest)break;
 buildings.set(id,building);
 const edit=edits.get(id)||{};
 setAppearance(building,edit);
 if(edit.state)destroy(building,edit.state,false);
 window.studio?.buildingViews?.register(id,building);
}
if(req!==desiredRequest){
 removeTile(s.id);
 break;
}
 if(prepareShaders){try{const prepared=await prepareStreamedShaders({group:g,renderer,camera,scene,isCurrent:()=>req===desiredRequest});if(renderer.getContext().isContextLost())throw Error('Graphics context lost while preparing district shaders');if(!prepared){removeTile(s.id);break;}}catch(error){removeTile(s.id);throw error;}}g.visible=true;if(s.id===tile)for(const id of [...loaded.keys()])if(!keep.has(id))removeTile(id);attachPersistentGroundFor(s.id,g);cityProxyLayer.setDetailed(loaded.keys());window.dispatchEvent(new CustomEvent('jc:district-loading',{detail:{request:req,phase:'progress',tile,completed:wanted.filter(section=>loaded.has(section.id)).length,total:wanted.length}}));if(allTilesTogether)window.dispatchEvent(new CustomEvent('jc:all-tiles-progress',{detail:{completed:loaded.size,total:wanted.length}}));await new Promise(resolve=>setTimeout(resolve,0));}if(req===desiredRequest){for(const id of [...loaded.keys()])if(!keep.has(id))removeTile(id);window.studio?.prepareDetailInteractions?.();updateBuildingList();status(`${PACKAGED_CITY_TILE_IDS.size.toLocaleString()} packaged tiles available · ${loaded.size} detailed tiles active · ${buildings.size.toLocaleString()} editable features`);retryAt=0;window.JC_TILE_LOAD_ERROR=null;window.dispatchEvent(new CustomEvent('jc:district-loading',{detail:{request:req,phase:'ready',tile,total:wanted.length,completed:wanted.length}}));}}catch(e){if(req===desiredRequest){const failure=streamFailureState(performance.now());retryAt=failure.retryAt;lastWanted=failure.lastWanted;window.JC_TILE_LOAD_ERROR=e.message;window.dispatchEvent(new CustomEvent('jc:district-loading',{detail:{request:req,phase:'error',tile}}));}if(req===desiredRequest)status(e.message);if(allTilesTogether)throw e;}finally{loading=false;if(!window.JC_WORLD_PRELOAD_ACTIVE&&!window.JC_WHOLE_CITY_LOADING)$('loading').style.display='none';window.ready=true;window.dispatchEvent(new Event('jc-tiles-loaded'));}});return loadQueue;}

window.addEventListener('jc-tiles-loaded',()=>updateCityProxies(centerSection()));
window.addEventListener('jc-roads-loaded',async event=>{
 const group=loaded.get(event.detail?.tile),roads=window.studio?.roads;if(!group||!roads?.nearestRoad||group.userData.drivewaysBuilt||group.userData.drivewaysBuilding)return;
 const residential=[],obstacles=[];
 for(const ob of buildings.values()){
  const c=ob.userData?.collider;if(!c)continue;
  const width=Math.max(.8,c.max[0]-c.min[0]),depth=Math.max(.8,c.max[2]-c.min[2]);
  ob.updateWorldMatrix(true,false);const corners=[[c.min[0],c.min[2]],[c.max[0],c.min[2]],[c.min[0],c.max[2]],[c.max[0],c.max[2]]].map(([x,z])=>ob.localToWorld(new THREE.Vector3(x,0,z)));
  const center=ob.localToWorld(new THREE.Vector3((c.min[0]+c.max[0])/2,0,(c.min[2]+c.max[2])/2)),bounds={minX:Math.min(...corners.map(p=>p.x)),maxX:Math.max(...corners.map(p=>p.x)),minZ:Math.min(...corners.map(p=>p.z)),maxZ:Math.max(...corners.map(p=>p.z))};obstacles.push({bounds});if(ob.parent===group&&ob.userData.homeFrontage&&generatedBuildingKind(ob.userData.identity,ob.userData.heightMetres,{width,depth})==='residential')residential.push({center,bounds,frontage:ob.userData.homeFrontage});
 }
 const geometry=buildResidentialDrivewayGeometry(THREE,residential,roads.nearestRoad,roads.sample,group.position,obstacles);if(!geometry)return;
 group.userData.drivewaysBuilding=true;
 try{
  const library=await skinLibraryPromise;if(loaded.get(event.detail.tile)!==group){geometry.dispose();return;}
  const map=library.generated.sidewalk?.clone()||null;if(map){map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(1,1);map.needsUpdate=true;group.userData.textures.push(map);}
  const material=new THREE.MeshStandardMaterial({map,color:map?'#ffffff':'#aaa69d',roughness:.96,side:THREE.DoubleSide}),mesh=new THREE.Mesh(geometry,material);mesh.name='Walkable residential driveways';mesh.userData={walkable:true,surface:'residential-driveway'};group.add(mesh);group.userData.drivewaysBuilt=true;
 }catch(error){geometry.dispose();console.warn('Residential driveways unavailable:',error.message);}
 finally{group.userData.drivewaysBuilding=false;}
});
function movement(dt){if(window.JC_MAP_PLAYING||!keys.size)return;const forward=controls.target.clone().sub(camera.position);forward.y=0;forward.normalize();const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0)),delta=new THREE.Vector3(),speed=Math.max(120,camera.position.distanceTo(controls.target)*.7)*(keys.has('Shift')?3:1);if(keys.has('w')||keys.has('ArrowUp'))delta.add(forward);if(keys.has('s')||keys.has('ArrowDown'))delta.sub(forward);if(keys.has('d')||keys.has('ArrowRight'))delta.add(right);if(keys.has('a')||keys.has('ArrowLeft'))delta.sub(right);if(delta.lengthSq()){delta.normalize().multiplyScalar(speed*dt);const next=controls.target.clone().add(delta);next.x=THREE.MathUtils.clamp(next.x,base[0]-origin[0]+1,base[2]-origin[0]-1);next.z=THREE.MathUtils.clamp(next.z,origin[1]-base[3]+1,origin[1]-base[1]-1);delta.copy(next).sub(controls.target);camera.position.add(delta);controls.target.copy(next);}}
function streamingTick(t,dt){
 if(window.studio?.skyViewActive||window.JC_AUTOPILOT_PREPARING||window.JC_AUTOPILOT_LANDING)return;movement(dt);if(allTilesTogether)return;if(!window.JC_CITY_READY||!streamEnabled||t<retryAt||t-lastStreamCheck<(window.JC_HYPERFLIGHT?60:100))return;lastStreamCheck=t;
 const position={x:controls.target.x,z:controls.target.z},elapsed=streamSample?t-streamSample.t:0,speed=elapsed>0?Math.hypot(position.x-streamSample.x,position.z-streamSample.z)/(elapsed/1000):0,ahead=predictTravel(position,streamSample,elapsed,bufferHorizonSeconds(speed,!!window.JC_HYPERFLIGHT));streamHeading={x:ahead.x-position.x,z:ahead.z-position.z};streamSample={...position,t};
 const route=autopilotStreamPolicy({destination:window.JC_MAP_PLAYING?window.JC_AUTOPILOT_TARGET_TILE:null,altitude:window.JC_FLIGHT_HEIGHT||0,constrained:lowGpu||mobileMap});
 const id=centerSection(),aheadIds=[],seen=new Set([id]);
 for(const point of corridorPoints(position,ahead,520)){
  const predicted=sectionAt(point.x,point.z);
  if(seen.has(predicted)||!playableReleaseTiles.has(predicted))continue;
  seen.add(predicted);aheadIds.push(predicted);
 }
 const plannedAhead=prioritizeFlightDestination(route.destination,aheadIds);
 if(startInPlay||window.JC_MAP_PLAYING)updateCityProxies(id,plannedAhead);
 const planIds=bufferProfile.depth?prioritizedTilePlan(playableReleaseSections,id,plannedAhead,1,bufferProfile.planLimit,{fast:speed>=250||!!window.JC_HYPERFLIGHT||route.deferPassingDetail}):[];
 const planSections=planIds.map(key=>byId.get(key)).filter(section=>section&&available(section.uri));
 const routeUris=planSections.map(section=>section.uri);
 const needsTile=shouldRequestStreamTile(id,lastWanted,loading,t,retryAt)||shouldRetargetStreamTile(id,lastWanted,loading,t,retryAt,pinnedTileUris.has(byId.get(id)?.uri));
 if(!route.deferPassingDetail&&needsTile)loadArea(id,window.JC_HYPERFLIGHT?0:streamRadius,false,routeUris);
 if(bufferProfile.depth){
  prefetchedBytes.setPlan([...pinnedTileUris,...routeUris]);
  bufferFollowing(planSections,0);
 }
}
window.addEventListener('keydown',e=>{if(e.target.closest('input,select,textarea,button'))return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Shift'].includes(k)){keys.add(k);e.preventDefault();}});window.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));window.addEventListener('blur',()=>keys.clear());
$('autoStream').onchange=e=>{streamEnabled=e.target.checked;if(streamEnabled){lastWanted='';retryAt=0;}};$('streamRange').onchange=e=>{streamRadius=Number(e.target.value);lastWanted='';retryAt=0;loadArea(centerSection(),streamRadius,false);};
$('cityView').onclick=()=>{controls.target.set(0,200,0);camera.position.set(4000,38000,42000);controls.update();status('Whole-city terrain overview. Buildings load around your view center; zoom in to edit.');};
$('fullRender').onclick=()=>{$('fullCityProof').src='./assets/full-city-proof.jpg';$('renderOverlay').style.display='flex';};$('closeRender').onclick=()=>{$('renderOverlay').style.display='none';};
async function connectFolder(event){prefetchedBytes.clear();streamSample=null;files.clear();const all=[...event.target.files],manifestFile=all.find(f=>f.webkitRelativePath.endsWith('/manifest.json'));if(!manifestFile){status('Choose the extracted city folder containing manifest.json.');return;}const prefix=manifestFile.webkitRelativePath.slice(0,-'manifest.json'.length);for(const f of all)if(f.webkitRelativePath.startsWith(prefix))files.set(f.webkitRelativePath.slice(prefix.length),f);const found=sections.filter(s=>files.has(s.uri)).length;let center=centerSection();const centerTile=byId.get(center);if(!found){status('No city tile files found in that folder. Keep the manifest.json and tiles folder together.');return;}if(!files.has(centerTile?.uri)){const nearest=sections.filter(s=>files.has(s.uri)).sort((a,b)=>Math.abs(a.column-centerTile.column)+Math.abs(a.row-centerTile.row)-Math.abs(b.column-centerTile.column)-Math.abs(b.row-centerTile.row))[0];if(!nearest){status(`${found.toLocaleString()}/1,225 city tiles found. Choose a map position covered by those tiles.`);return;}center=nearest.id;}retryAt=0;lastWanted='';await ensureContext();await loadArea(center,streamRadius,false);status(`${found.toLocaleString()} supplied tiles connected · ${sections.length.toLocaleString()} mapped city sections`);}

function view(direction,radius=loaded.size>1?1:0){const s=byId.get(current),x=(s.bounds[0]+s.bounds[2])/2-origin[0],z=origin[1]-(s.bounds[1]+s.bounds[3])/2,y=80,dist=radius?3300:1450;controls.target.set(x,y,z);const delta={south:[.23,.8,1],north:[-.3,.75,-1],east:[1,.7,.08],top:[0,1.5,.001]}[direction]||[.3,.8,1];camera.position.set(x+delta[0]*dist,y+delta[1]*dist,z+delta[2]*dist);controls.update();}
function focus(){if(!selected)return;const p=selected.getWorldPosition(new THREE.Vector3()),h=selected.userData.authoredHeightMetres||selected.userData.heightMetres,bb=selected.userData.collider,d=Math.max(h*2.8,(bb.max[0]-bb.min[0])*2,150);p.y+=h*.35;controls.target.copy(p);camera.position.copy(p).add(new THREE.Vector3(.65*d,.6*d,d));controls.update();}
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();let down=null,lastAimPoint=null,warpZoomFrame=0;
ray.layers.enable(30);
function rayAtPointer(event){const rect=renderer.domElement.getBoundingClientRect();mouse.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(mouse,camera);}
function pointAtPointer(event){rayAtPointer(event);const hit=ray.intersectObjects(scene.children,true).find(item=>item.object.isMesh&&item.object.visible&&item.object.material&&!item.object.userData?.noPointerZoom);if(hit)return hit.point.clone();const point=ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),new THREE.Vector3());if(!point)return null;const groundY=window.studio?.roads?.sample?.(point.x,point.z);if(Number.isFinite(groundY))point.y=groundY;return point;}
function warpZoom(point){if(!point?.isVector3)return;cancelAnimationFrame(warpZoomFrame);window.JC_POINTER_WARP_ACTIVE=true;controls.enabled=false;const startPosition=camera.position.clone(),startTarget=controls.target.clone(),direction=startPosition.clone().sub(startTarget);if(direction.lengthSq()<1)direction.set(.3,.8,1);direction.y=Math.max(.2,direction.y);direction.normalize();const endDistance=THREE.MathUtils.clamp(startPosition.distanceTo(startTarget)*.08,28,100),endPosition=point.clone().addScaledVector(direction,endDistance);endPosition.y=Math.max(endPosition.y,point.y+18);const started=performance.now(),duration=220;const step=now=>{const t=Math.min(1,(now-started)/duration),eased=1-(1-t)**3;camera.position.lerpVectors(startPosition,endPosition,eased);controls.target.lerpVectors(startTarget,point,eased);if(t<1)warpZoomFrame=requestAnimationFrame(step);else{camera.position.copy(endPosition);controls.target.copy(point);controls.enabled=true;window.JC_POINTER_WARP_ACTIVE=false;controls.update();}};warpZoomFrame=requestAnimationFrame(step);}
renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>4)return;rayAtPointer(e);const meshes=[...buildings.values()].filter(o=>o.visible&&!o.userData.vegasReplacedFootprint&&!chunks.has(o.userData.buildingId)).flatMap(o=>o.children);const hit=ray.intersectObjects(meshes,false)[0];if(hit){lastAimPoint=hit.point.clone();select(hit.object.userData.owner);}});renderer.domElement.addEventListener('click',e=>{if(e.detail<3)return;const point=pointAtPointer(e);if(point){lastAimPoint=point;warpZoom(point);status('Warp zoom · pointed location');}});
for(const e of document.querySelectorAll('[data-view]'))e.onclick=()=>view(e.dataset.view);$('focus').onclick=e=>{if(e.detail>=3)warpZoom(lastAimPoint||(selected&&selected.getWorldPosition(new THREE.Vector3())));else focus();};for(const id of ['wallColor','roofColor','roughness','glow','materialMode'])$(id).addEventListener('input',updateEdit);$('crumble').onclick=()=>destroy(selected,'crumble');$('explode').onclick=()=>destroy(selected,'explode');$('rebuild').onclick=()=>rebuild(selected);$('resetLook').onclick=()=>{if(!selected)return;const id=selected.userData.buildingId,state=edits.get(id)?.state;edits.set(id,state?{state}:{});setAppearance(selected,edits.get(id));persist();select(selected);};$('buildingList').onchange=e=>select(buildings.get(e.target.value));
for(const s of [...sections].sort((a,b)=>a.id.localeCompare(b.id)))$('tile').add(new Option(`${s.id} · ${s.buildings.toLocaleString()} objects${available(s.uri)?'':' · tile missing'}`,s.id));$('loadTile').onclick=()=>loadArea($('tile').value,streamRadius);$('neighbors').onclick=()=>loadArea($('tile').value,2);
const places={strip:'C15_R14',downtown:'C17_R20',airport:'C17_R11',palms:'C13_R14',rio:'C14_R14',houses:'C21_R21',greenvalley:'C23_R06'};for(const b of document.querySelectorAll('[data-place]'))b.onclick=()=>{const tile=places[b.dataset.place];if(tile)loadArea(tile);};
function nearestGeo(lon,lat){let best=null,d=Infinity;for(const s of sections){const corners=s.cornersLonLat,l=corners.reduce((a,p)=>a+p[0],0)/4,la=corners.reduce((a,p)=>a+p[1],0)/4,n=((l-lon)*Math.cos(lat*Math.PI/180))**2+(la-lat)**2;if(n<d){d=n;best=s;}}if(Math.sqrt(d)>.012)throw Error('Coordinates are outside the project.');return best.id;}
$('goGeo').onclick=()=>{try{const a=$('geo').value.trim().split(/[,\s]+/).map(Number);if(a.length!==2||!a.every(Number.isFinite))throw Error('Enter longitude, latitude.');loadArea(nearestGeo(...a));}catch(e){status(e.message);}};
$('map').src=payload.resources['assets/overview.jpg'];$('map').onclick=e=>{const r=e.target.getBoundingClientRect(),c=Math.min(34,Math.max(0,Math.floor((e.clientX-r.left)/r.width*35))),y=Math.min(34,Math.max(0,34-Math.floor((e.clientY-r.top)/r.height*35)));loadArea(`C${String(c).padStart(2,'0')}_R${String(y).padStart(2,'0')}`);};
$('openFolder').onclick=()=>$('folder').click();$('folder').onchange=connectFolder;
function exportEdits(){return {format:'illco-vegas-building-edits',version:1,source:'NGA_Los_Vegas_Buildings_2014',crs:'EPSG:32611',edits:Object.fromEntries(edits)};}function importEdits(obj){if(obj.format!=='illco-vegas-building-edits'||!obj.edits||Array.isArray(obj.edits))throw Error('Not a valid city edit file.');for(const [id,e]of Object.entries(obj.edits)){if(!/^NGA14-\d+$/.test(id))continue;const clean={};for(const k of ['wallColor','roofColor'])if(/^#[0-9a-f]{6}$/i.test(e[k]||''))clean[k]=e[k];if(['plain','textured'].includes(e.surface))clean.surface=e.surface;if(Number.isFinite(e.roughness))clean.roughness=Math.max(0,Math.min(1,e.roughness));if(Number.isFinite(e.glow))clean.glow=Math.max(0,Math.min(2,e.glow));if(['crumble','explode'].includes(e.state))clean.state=e.state;if(Number.isFinite(e.buildingHealth))clean.buildingHealth=Math.max(0,Math.min(10000,e.buildingHealth));if(clean.state)clean.buildingHealth=0;edits.set(id,clean);const ob=buildings.get(id);if(ob){rebuild(ob,false);setAppearance(ob,clean);if(clean.state)destroy(ob,clean.state,false);}}persist();if(selected)select(selected);status('Saved building edits applied.');}
$('save').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(exportEdits(),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='Vegas_Building_Edits.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);};$('loadEdits').onclick=()=>$('editsFile').click();$('editsFile').onchange=async e=>{try{importEdits(JSON.parse(await e.target.files[0].text()));}catch(err){status(err.message);}};
const resolutionState={dpr:renderer.getPixelRatio(),since:performance.now(),samples:0,slow:0,steady:0};
let minimumDpr=graphics.minimumDpr,previousPaint=null;
function resize(){
 const {width,height}=$('viewport').getBoundingClientRect();
 if(width<=0||height<=0)return;
 const quality=renderer.isCPURenderer?'cpu':graphicsQuality;
 const profile=graphicsProfile({mobile:mobileMap,quality,dpr:devicePixelRatio,width,height});
 const cap=Math.min(profile.maximumDpr,recoveryDprLimit,boundedCityDetail?1:Infinity);
 window.JC_MAX_RENDER_DPR=cap;
 minimumDpr=Math.min(profile.minimumDpr,cap);
 const dpr=Math.min(renderer.getPixelRatio(),cap);
 // Set dimensions and DPR together to avoid a transient oversized buffer.
 if(renderer.setDrawingBufferSize)renderer.setDrawingBufferSize(width,height,dpr);
 else{
  if(dpr!==renderer.getPixelRatio())renderer.setPixelRatio(dpr);
  renderer.setSize(width,height,false);
 }
 camera.aspect=width/height;
 camera.updateProjectionMatrix();
 window.studio?.skyView?.fit();
}
new ResizeObserver(resize).observe($('viewport'));
resize();
if(mobileMap)$('streamRange').value='0';

function updateRenderResolution(now,active){
 const previous=previousPaint;
 previousPaint=active?now:null;
 const currentDpr=renderer.getPixelRatio();
 resolutionState.dpr=currentDpr;
 if(!active||previous===null||now-previous>=1000){
  resolutionState.since=now;
  resolutionState.samples=resolutionState.slow=resolutionState.steady=0;
  return;
 }
 const maximum=Math.min(window.JC_MAX_RENDER_DPR,Number(window.JC_RENDER_SCALE)||Infinity);
 const next=adaptiveResolutionStep({elapsed:now-previous,interval:window.JC_FRAME_INTERVAL??16,now,state:resolutionState,minimum:Math.min(minimumDpr,maximum),maximum});
 if(next!==currentDpr)renderer.setPixelRatio(next);
}
const releaseMonitor=createReleaseMonitor();
window.JC_RELEASE_METRICS={snapshot:()=>releaseMonitor.snapshot(),reset:()=>releaseMonitor.reset()};
const renderPacer=createFramePacer();document.addEventListener('visibilitychange',()=>{last=performance.now();previousPaint=null;renderPacer.reset();});
function animate(t){
 requestAnimationFrame(animate);
 if(document.hidden||contextLost){last=t;previousPaint=null;renderPacer.reset();return;}
 // The play loading screen covers the scene before the preload gate itself
 // starts. Avoid uploading the primary city on an early frame while its
 // detailed world is still being prepared. Editor previews can render now.
 if((startInPlay||window.JC_FULL_WORLD_LOADING)&&!window.JC_PRELOAD_READY){last=t;return;}
 const studio=window.studio;
 const suspended=!!window.JC_RELEASE_PAUSED;
 // compileAsync polls each material's current program. An editor render here
 // could switch capture programs back to main-view programs during that await.
 if(studio?.liveReflections?.preparing){last=t;previousPaint=null;renderPacer.reset();return;}
 // Input/camera damping still gets a display-rate callback; expensive scene
 // simulation, visibility work and painting run only when this frame is due.
 if(window.JC_POINTER_WARP_ACTIVE!==true&&(!window.JC_MAP_PLAYING||window.JC_RELEASE_PHOTO)&&!studio?.skyViewActive)controls.update();
 // A paused or unfocused game needs only a low-rate view behind its UI.
 // Photo mode keeps responsive orbiting; resuming changes cadence immediately.
 const passive=suspended&&!window.JC_RELEASE_PHOTO;
 if(!renderPacer.ready(t,passive?250:window.JC_FRAME_INTERVAL??16))return;
 const dt=Math.min(Math.max(0,(t-last)/1000),.04);last=t;
 const scale=suspended||studio?.paused?0:Math.max(0,Math.min(1,window.JC_WORLD_SCALE??1));if(studio&&!suspended)updateFlightVisibility(studio,window.JC_FLIGHT_HEIGHT||0);
 try{
  // Keep the paused frame intact without running captures or city animation.
  if(!suspended){
  if(scale>0){tick(dt*scale);streamingTick(t,dt);studio?.environment?.update(t,dt*scale);studio?.traffic?.update(dt*scale);}
  studio?.buildingAnchors?.update(t);
  studio?.vegasResorts?.update(t);
  studio?.masterStrip?.update(t);
  studio?.authenticDistrict?.update(t);
  studio?.stripSkyline?.update(t,studio?.buildings,{
   sphereVisible:studio?.authenticDistrict?.hasVisibleSphere?.()||studio?.environment?.hasVisibleSphere?.(),
  });
  studio?.cityBuildingDetail?.update(t);
  studio?.contactShadows?.update(t);
  studio?.persistentAerial?.update(window.JC_FLIGHT_HEIGHT||0,!!window.JC_IN_FLIGHT);
  imageBackdrop?.update(t);
  studio?.fullWorldGeometry?.update(t);
  if(studio?.fullWorldMode){if(studio.distantCity?.root)studio.distantCity.root.visible=false;}
  else{studio?.distantCity?.update(window.JC_FLIGHT_HEIGHT||0);studio?.wholeCity?.update(t,(window.JC_FLIGHT_HEIGHT||0)>300);}
  studio?.lowGpuLod?.update(t);
  studio?.jcSurfaceReflection?.update(studio.player);
  studio?.buildingViews?.update(t,dt*scale,!studio.skyViewActive&&document.body.classList.contains('jc-playing'));
  if(!studio?.skyViewActive)studio?.neonLighting?.update(t);
  if(!studio?.skyViewActive)studio?.liveReflections?.update(t);
  // Paint the ready city while the character and gameplay assets finish loading.
  // Holding all frames until JC_PLAYER_READY leaves mobile play links blank even
  // after the Strip tile has loaded successfully.
  if(!studio?.skyViewActive)studio?.architecturalGlass?.update(t);
  }
  updateRenderResolution(t,!suspended&&!!window.JC_MAP_PLAYING&&!studio?.skyViewActive&&scale>0);
  if(studio?.renderFrame&&!studio?.skyViewActive)studio.renderFrame();else renderer.render(scene,camera);
  releaseMonitor.frame(t,renderer,{tiles:loaded.size,buildings:buildings.size,debris:particles.length,paused:suspended,photo:!!window.JC_RELEASE_PHOTO});
  window.JC_RENDER_HEALTH={frames:(window.JC_RENDER_HEALTH?.frames||0)+1,lastFrame:t,error:null};
 }catch(error){
  const health=window.JC_RENDER_HEALTH||{frames:0};
  if(health.error!==error.message)console.error('City frame failed',error);
  window.JC_RENDER_HEALTH={...health,error:error.message};
  window.jcLoadingRecovery?.('The 3D renderer stopped: '+error.message);
 }
}
requestAnimationFrame(animate);
async function prepareCityScene(mode='all'){
 await window.studio.ready;
 if(renderer.getContext().isContextLost())throw Error('The graphics context was lost. Reload with reduced graphics quality.');
 mode='streamed';
 if(mode!=='all'){
  fullWorldMode=false;if(window.studio.fullWorldGeometry?.root)window.studio.fullWorldGeometry.root.visible=false;
  allTilesTogether=false;window.JC_ALL_TILES_RENDERING=false;streamRadius=0;
  const [,corridor]=await Promise.all([loadArea(current,0,false),window.studio.ensureReleaseCollision?.()]);
  if(!loaded.size||window.JC_TILE_LOAD_ERROR)throw Error(window.JC_TILE_LOAD_ERROR||'The starting city section did not load. Retry.');
  // Every play mode retains the complete distant city.
  if(mode==='streamed'){
   const completed=corridor?.tileCount??loaded.size;
   return {completed,total:completed,mode:'streamed',detailTiles:loaded.size};
  }
  if(stripOnlyRelease)return {completed:loaded.size,total:loaded.size,mode:'bounded-streamed'};
  await window.studio.ensureWholeCity();
  const coverage=window.studio.wholeCity?.stats?.();
  if(coverage?.sections!==sections.length)throw Error('The complete compact city layer did not load. Retry.');
  window.studio.wholeCity.setWholeCityEnabled(true);
  return {completed:coverage.sections,total:sections.length,mode:'whole',detailTiles:loaded.size};
 }
 if(fullWorldPreparation)return fullWorldPreparation;
 fullWorldPreparation=(async()=>{
  window.JC_ALL_TILES_RENDERING=false;
  // Every original triangle stays in the resident world layer. The normal
  // nearby loader retains editable objects and gameplay without constructing
  // over a million independent scene objects for the entire city.
  fullWorldMode=true;allTilesTogether=false;
  window.JC_FULL_WORLD_LOADING=true;window.JC_WORLD_PRELOAD_ACTIVE=true;
  window.JC_FULL_DETAIL_FALLBACK=null;window.JC_FULL_WORLD_ERROR=null;window.JC_FULL_WORLD_READY=null;
  window.studio.wholeCity?.setWholeCityEnabled(false);updateCityProxies();
  try{
   const missing=sections.filter(section=>!available(section.uri));
   if(sections.length!==1225||missing.length)throw Error(`All 1,225 city sections are required. ${missing.length} sections are unavailable.`);
   const loadGeometryBytes=async uri=>files.has(uri)?new Uint8Array(await files.get(uri).arrayBuffer()):fetchBytes(uri+'.br');
   const loadPackedTile=async section=>unpackWorldTile(await fetchBytes(`./data/world-prepared-v1/${section.id}.bin.gz`,undefined,30000,3));
   const layer=window.studio.fullWorldGeometry ||= createFullWorldGeometry(window.studio,{loadBytes,loadGeometryBytes,loadPackedTile,imageryAvailable:uri=>!!payload.resources[uri]||files.has(uri),concurrency:mobileMap||lowGpu?2:4,onProgress:detail=>{
    window.dispatchEvent(new CustomEvent('jc:all-tiles-progress',{detail}));
    status(`Loading the complete world · ${detail.completed.toLocaleString()} / ${detail.total.toLocaleString()} sections`);
   }});
   layer.setNight(cityNightMode);
   if(layer.root)layer.root.visible=true;
   await layer.load(sections);
   const coverage=layer.stats(),expectedBuildings=sections.reduce((sum,section)=>sum+(Number(section.buildings)||0),0);
   if(coverage.completed!==sections.length||layer.root.parent!==window.studio.scene||sections.some(section=>layer.tiles.get(section.id)?.parent!==layer.root))throw Error(`Only ${coverage.completed} / ${sections.length} world sections are attached. Retry world loading.`);
   if(expectedBuildings&&coverage.sourceBuildings!==expectedBuildings)throw Error(`World geometry is incomplete: ${coverage.sourceBuildings} / ${expectedBuildings} source buildings.`);
   if(contextLost||renderer.getContext().isContextLost())throw Error('The graphics context was lost while preparing the complete world. Retry world loading.');
   layer.update(performance.now());window.JC_ALL_TILES_RENDERING=true;
   const result={...coverage,mode:'all',completed:sections.length,total:sections.length};window.JC_FULL_WORLD_READY=result;
   status(`Entire world ready · ${sections.length.toLocaleString()} sections · ${coverage.sourceBuildings.toLocaleString()} buildings`);
   return result;
  }catch(error){window.JC_ALL_TILES_RENDERING=false;window.JC_FULL_WORLD_READY=null;window.JC_FULL_WORLD_ERROR=error.message;throw error;}
  finally{window.JC_FULL_WORLD_LOADING=false;window.JC_WORLD_PRELOAD_ACTIVE=false;window.JC_WHOLE_CITY_LOADING=false;}
 })().finally(()=>{fullWorldPreparation=null;});
 return fullWorldPreparation;
}
window.studio={jcSurfaceReflection,lowGpu,stripOnlyRelease,isPlayableMapPoint,playableReleaseBounds,ensureReleaseCollision,releaseGround:stripOnlyRelease?imageBackdrop:null,getSelected:()=>selected,setNightLighting,setCityNightMode,setProxyDetailBuildings:ids=>{window.studio.visibleDetailIds=new Set(ids);cityProxyLayer.setDetailedBuildings(new Set(ids))},prepareCityScene,sections,cityBounds:base,mobileMap,scene,camera,renderer,controls,buildings,chunks,edits,loaded,origin,centerSection,ensureContext,streamingTick,streamInfo:()=>({enabled:streamEnabled,radius:streamRadius,loading,current,lastWanted,context:!!contextGround,availableFiles:files.size}),tileRevision:()=>tileRevision,prefetchInfo:()=>prefetchedBytes.stats(),proxyInfo:()=>cityProxyLayer.stats(),setProxyNightMode:active=>{cityProxyLayer.setNightMode(active);},loadArea,select,focus,view,destroy,rebuild,damageBuilding,updateEdit,exportEdits,importEdits,tick,stats:()=>({buildings:buildings.size,tiles:loaded.size,chunks:particles.length,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),proof:()=>{document.body.classList.add('proof');resize();}};
Object.defineProperty(window.studio,'fullWorldMode',{get:()=>fullWorldMode});
installBuildingMirrorFacades(window.studio);
window.studio.loadWholeCitySkins=()=>skinLibraryPromise.then(library=>({...library,resolveCommunitySkin,atlas:renderer.capabilities.isWebGL2&&renderer.capabilities.maxAttributes>=16?library.atlas:null,mirrorMap:window.studio?.cityMirrorMap,mirrorLowSpec:lowGpu||mobileMap}));
window.studio.neighborhoods=neighborhoodDestinations;
window.studio.districtAt=(x,z)=>districtLookup.at(x,z);
window.studio.districtLoading=installDistrictLoading(window.studio);
window.studio.visitNeighborhood=name=>{
 const zone=neighborhoodDestinations.find(item=>item.id===name)||neighborhoodDestinations.find(item=>item.name===name);
 if(!zone)throw Error('Neighborhood not found in the map.');
 if(!zone.inMapBounds)throw Error(`${zone.name} lies outside this city map’s current bounds.`);
 const tile=sectionAt(zone.x,zone.z),section=byId.get(tile);
 if(!section||!available(section.uri))throw Error(`${zone.name} has no packaged detailed tile yet.`);
 const dx=zone.x-controls.target.x,dz=zone.z-controls.target.z;
 controls.target.x=zone.x;controls.target.z=zone.z;camera.position.x+=dx;camera.position.z+=dz;controls.update();
 return loadArea(tile,0,false).then(()=>zone);
};
window.studio.roads=createRoadNetwork(window.studio);
window.studio.boulderHighway=installBoulderHighway(THREE,window.studio,{landmarks:[
 {name:'Boulder Station',tile:'C23_R16',x:5870.102,z:559.659,osmId:'way/88930441',source:'https://api.openstreetmap.org/api/0.6/way/88930441/full.json'},
 {name:"Sam's Town",tile:'C25_R14',x:7931.211,z:2845.056,osmId:'way/1165210719',source:'https://api.openstreetmap.org/api/0.6/way/1165210719/full.json'},
 {name:'Longhorn Hotel & Casino',tile:'C25_R14',x:8250.157,z:3493.941,osmId:'node/3215535980',source:'https://api.openstreetmap.org/api/0.6/node/3215535980.json'}
]});
const phonePlay=mobileMap&&startInPlay;
const playerReadyForScenery=startInPlay?new Promise(resolve=>window.addEventListener('jc:player-ready',resolve,{once:true})):Promise.resolve();
window.studio.roadCoverageReady=stripOnlyRelease?Promise.resolve(null):playerReadyForScenery.then(()=>createCityRoadCoverage(window.studio,{loadBytes})).then(layer=>{window.studio.roadCoverage=layer;return layer;});
if(startInPlay)window.studio.roadCoverageReady.catch(error=>console.warn('Background road coverage unavailable',error));
window.studio.buildingAnchors=createBuildingAnchorGuard(buildings);
window.studio.masterStrip=createStripMasterDetail(window.studio,{mobile:mobileMap||lowGpu});
window.studio.cityBuildingDetail=createCityBuildingDetail(window.studio,{mobile:mobileMap,lowGpu});
if(lowGpu)window.studio.lowGpuLod=createLowGpuLod(window.studio);
window.studio.traffic=createCityTraffic(window.studio);
window.studio.overviewTerrain=overviewTerrain;
window.studio.persistentAerial=stripOnlyRelease?null:createPersistentAerialGround(window.studio,aerialTerrain);
window.studio.distantCity=createDistantCity(window.studio);
window.studio.skyView=createSkyView(window.studio);
$('cityView').setAttribute('aria-pressed','false');
$('cityView').onclick=async()=>{
 const sky=window.studio.skyView;
 if(sky.active){sky.exit();if(!fullWorldMode){window.studio.wholeCity?.setWholeCityEnabled(true);}}
 else{sky.enter();if(!fullWorldMode)try{const layer=await window.studio.ensureWholeCity?.();if(sky.active)layer?.setWholeCityEnabled(true);}catch{}}
 $('cityView').setAttribute('aria-pressed',String(sky.active));$('cityView').textContent=sky.active?'Return to city':'Full map - sky view';
};
window.studio.environment=createCityEnvironment(window.studio,{mobile:mobileMap||lowGpu});
window.studio.stripSkyline=createStripSkylineMarkers(THREE,scene,origin);
window.studio.visualCaptureBudget=createVisualCaptureBudget({interval:lowGpu?180:mobileMap?120:80,startAfter:performance.now()+1500});
window.studio.neonLighting=createNeonLighting(window.studio);
// The phone play view keeps baked facade reflections and avoids a full
// six-view capture and shader warmup just after the first playable frame.
window.studio.liveReflections=createLiveSceneReflections(window.studio,{enabled:!phonePlay});
window.studio.graphicsQuality=graphicsQuality;
window.studio.contactShadows=createCityContactShadows(window.studio);
window.studio.architecturalGlass=createArchitecturalGlass(window.studio);
window.studio.buildingViews=createBuildingImpostors(window.studio,{mobile:mobileMap||lowGpu,streetViews:true,stripTiles:stripCoreTileIds(maskSections),enabled:!renderer.isCPURenderer&&!renderer.isSoftwareRenderer});

async function preloadWholeWorld(){
 if(window.JC_WORLD_PRELOAD_ACTIVE)return false;
 window.JC_WORLD_PRELOAD_ACTIVE=true;
 const {overlay,progress,label}=ensureWorldProgress(document,sections.length);
 overlay.style.display='flex';progress.hidden=false;
 const update=({completed,total,tile})=>{progress.value=completed;label.textContent=`Saving Las Vegas to this device · ${completed.toLocaleString()} / ${total.toLocaleString()} tiles · ${tile}`;};
 try{
  if(!('caches' in window))throw new Error('This browser does not support saved world data.');
  await worldTileCache();
  try{await navigator.storage?.persist?.();}catch{}
  const result=await preloadWorldTiles(sections.filter(section=>available(section.uri)),{
   concurrency:Math.max(1,Math.min(6,bufferProfile.maxConcurrent)),
   loadTile:ensureWorldTileStored,
   onProgress:update
  });
  window.JC_WORLD_TILE_CACHE_READY=true;progress.value=result.total;
  label.textContent=`Whole city saved · ${result.total.toLocaleString()} tiles ready`;
  window.dispatchEvent(new CustomEvent('jc-world-cache-ready',{detail:result}));
  await new Promise(resolve=>setTimeout(resolve,450));
  return true;
 }catch(error){
  window.JC_WORLD_TILE_CACHE_READY=false;window.JC_WORLD_TILE_CACHE_ERROR=error?.message||String(error);
  label.textContent=`Saved ${progress.value.toLocaleString()} / ${sections.length.toLocaleString()} tiles. Continuing with nearby city data · ${window.JC_WORLD_TILE_CACHE_ERROR}`;
  window.dispatchEvent(new CustomEvent('jc-world-cache-partial',{detail:{completed:progress.value,total:sections.length,error:window.JC_WORLD_TILE_CACHE_ERROR}}));
  await new Promise(resolve=>setTimeout(resolve,1600));
  return false;
 }finally{
  window.JC_WORLD_PRELOAD_ACTIVE=false;progress.hidden=true;overlay.style.display='none';
 }
}
$('saveWorld').hidden=stripOnlyRelease;$('fullRender').hidden=stripOnlyRelease;$('cityView').hidden=stripOnlyRelease;$('openFolder').hidden=stripOnlyRelease;for(const button of document.querySelectorAll('[data-place]'))if(stripOnlyRelease&&!['strip','downtown','airport','palms','rio'].includes(button.dataset.place))button.hidden=true;$('saveWorld').onclick=()=>preloadWholeWorld();
window.studio.proxyCoverage=()=>cityProxyLayer.coverageIds();
// Begin distant city proxy preparation beside the first playable tile. The
// overview is time-sliced, low-memory on constrained devices, and never gates
// movement; this gets every mapped district on screen as soon as it is ready.
const cityStartup=startCityLayers({deferOverview:true,
 loadPrimary:()=>loadPrimaryWithRetry(async attempt=>{await loadArea('C15_R14',0);if(loaded.has('C15_R14'))return loaded.get('C15_R14');throw Error(`The Strip tile could not load: ${window.JC_TILE_LOAD_ERROR||'No city geometry was returned.'}`);},{attempts:3,onRetry:attempt=>{retryAt=0;lastWanted='';status(`The Strip tile did not load. Retrying Las Vegas map connection (${attempt}/2)…`);}}),
 loadOverview:async()=>{window.JC_WHOLE_CITY_LOADING=true;try{return await createWholeCity(window.studio,loadBytes);}catch(error){window.JC_OVERVIEW_FALLBACK_REASON=error.message;return createWholeCity({...window.studio,loadWholeCitySkins:null},loadBytes);}},
 onOverview:layer=>{window.studio.wholeCity=layer;layer.setWholeCityEnabled(true);window.JC_WHOLE_CITY_READY=layer.stats();window.JC_WHOLE_CITY_LOADING=false;status(`Full 35 × 35 km city overview ready · ${layer.stats().sections.toLocaleString()} mapped sections`);},
 onOverviewError:error=>{window.JC_WHOLE_CITY_LOADING=false;window.JC_WHOLE_CITY_ERROR=error.message;const message=`City overview unavailable; nearby map detail is ready. ${error.message}`;const status=$('status');if(status)status.textContent=message;window.dispatchEvent(new CustomEvent('jc-whole-city-error',{detail:{message,error:error.message}}));console.warn(message,error);}
});
if(startInPlay)updateCityProxies('C15_R14',['C15_R15','C15_R13']);
window.addEventListener('jc:whole-city-progress',event=>{const detail=event.detail;if(!detail?.total)return;status(`Building full-city overview · ${Math.min(100,Math.round(detail.completed/detail.total*100))}% · ${detail.sections.toLocaleString()} mapped sections · the release corridor is playable`);});
// Start nearby detail and low-cost distant proxies together.
window.studio.ready=Promise.all([cityStartup.ready,startInPlay?null:window.studio.roadCoverageReady]).then(([primary])=>{
 const prepareAuthoredDistrict=()=>{try{window.studio.authenticDistrict=createAuthenticVegasDistrict(window.studio);}catch(error){console.warn('Authored city landmarks will load later:',error.message);}};
 if(!stripOnlyRelease){if(startInPlay)playerReadyForScenery.then(()=>setTimeout(prepareAuthoredDistrict,0));else prepareAuthoredDistrict();}
 return primary;
}).finally(()=>{$('loading').style.display='none';});
window.studio.ensureWholeCity=stripOnlyRelease?async()=>{throw Error('This release is limited to the Strip, Downtown, the airport, Palms and Rio.')}:()=>cityStartup.ensureOverview().then(layer=>{if(!layer)throw Error(window.JC_WHOLE_CITY_ERROR||'City overview unavailable');return layer;});

await window.studio.ready;
lastWanted='';
if(!loaded.has('C15_R14'))throw Error('The Strip tile could not load: '+(window.JC_TILE_LOAD_ERROR||'No city geometry was returned.'));
window.JC_CITY_READY=true;
// The first release stays on the Strip; citywide scenery is reserved for a later update.
