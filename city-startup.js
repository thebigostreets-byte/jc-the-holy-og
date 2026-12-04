// Nearby gameplay must not wait on optional city-wide assets or device storage.
export function startCityLayers({loadPrimary,loadOverview,onOverview=()=>{},onOverviewError=()=>{},deferOverview=false}){
 const ready=Promise.resolve().then(loadPrimary);let overview;
 function ensureOverview(){
  return overview ||= (deferOverview?ready:Promise.resolve()).then(loadOverview).then(layer=>{onOverview(layer);return layer;}).catch(error=>{onOverviewError(error);overview=null;return null;});
 }
 if(!deferOverview)ensureOverview();
 return {ready,ensureOverview,get overview(){return overview;}};
}
export async function loadPrimaryWithRetry(load,{attempts=3,onRetry=()=>{},wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 let failure;const limit=Math.max(1,Math.floor(Number(attempts)||1));
 for(let attempt=1;attempt<=limit;attempt++){
  try{return await load(attempt);}catch(error){failure=error;if(attempt>=limit)break;onRetry(attempt,error);await wait(Math.min(1500,350*attempt));}
 }
 throw failure;
}
export async function readOptionalCache(storage,name,url){
 if(!storage||!name)return null;
 try{return await (await storage.open(name)).match(url)||null;}catch{return null;}
}

// Asset URLs must never accept a server's HTML fallback as city data. This is
// also used for saved responses so a previous fallback cannot poison reuse.
export async function readCityAssetBytes(response,url){
 const invalid=()=>{
  const error=new Error(`City asset ${url} returned an HTML page instead of asset data.`);
  error.code='CITY_INVALID_ASSET';error.permanent=true;return error;
 };
 const mime=(response.headers?.get('content-type')||'').split(';',1)[0].trim().toLowerCase();
 if(mime==='text/html'||mime==='application/xhtml+xml')throw invalid();
 const bytes=new Uint8Array(await response.arrayBuffer());
 const prefix=new TextDecoder().decode(bytes.subarray(0,512)).replace(/^\uFEFF/,'').trimStart();
 if(/^(?:<!doctype\s+html\b|<html(?:\s|>))/i.test(prefix))throw invalid();
 return bytes;
}

// Geometry, gameplay objects, surfaces and the first GPU programs must all be
// ready before the startup gate can accept the scene's completion result.
export async function preparePlayableScene(game,mode,gameplayReady=Promise.resolve()){
 const result=await game.prepareCityScene(mode);
 await gameplayReady;
 // Only the starting section's walkable roads are a gameplay gate. Distant
 // road coverage, authored landmarks, premium strip dressing, reflections and
 // traffic shaders continue after the first playable frame.
 const roads=game.roads,loaded=game.loaded;
 const startingTiles=typeof roads?.whenTileReady==='function'&&loaded instanceof Map?[...loaded]:null;
 const checkStartingTiles=()=>{
  if(!startingTiles)return;
  if(loaded.size!==startingTiles.length||startingTiles.some(([id,group])=>loaded.get(id)!==group))throw Error('The starting city sections changed while preparing roads. Retry loading.');
  if(typeof roads.isTileReady==='function'&&startingTiles.some(([id])=>!roads.isTileReady(id)))throw Error('Starting roads changed while preparing the city. Retry loading.');
 };
 if(startingTiles){
  for(const [id,group] of startingTiles){
   await roads.whenTileReady(id);
   if(loaded.get(id)!==group)throw Error(`Starting tile ${id} changed while preparing roads. Retry loading.`);
  }
  checkStartingTiles();
 }
 const now=globalThis.performance?.now?.()||0;
 game.authenticDistrict?.update(now);
 game.masterStrip?.update(now,game.player?.position,true);
 game.lowGpuLod?.update(now);
 game.cityBuildingDetail?.update(now);
 game.prepareDetailInteractions?.();
 const defer=task=>setTimeout(()=>Promise.resolve().then(task).catch(error=>console.warn('Optional city rendering preparation deferred:',error.message)),1200);
 defer(()=>game.authenticDistrict?.ready);
 defer(()=>game.masterStrip?.ready);
 defer(()=>game.roads?.ready);
 defer(()=>game.liveReflections?.prepare?.());
 defer(()=>game.traffic?.prepareShaders?.());
 if(game.renderer?.getContext?.().isContextLost?.())throw Error('The graphics context was lost while preparing city shaders. Reload the 3D world.');
 checkStartingTiles();
 return result;
}
