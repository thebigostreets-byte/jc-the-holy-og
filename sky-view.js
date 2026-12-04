import * as THREE from './three.module.js';

// Keep the ground inside both the camera and atmospheric range as players climb.
export function updateFlightVisibility(game, altitude = 0) {
  if (game.skyViewActive) return;
  const height=Math.max(0,Number.isFinite(altitude)?altitude:0);
  const far=Math.max(90000,height+60000);
  if(Math.abs(game.camera.far-far)>1000){game.camera.far=far;game.camera.updateProjectionMatrix();}
  if(game.scene.fog?.isFog){game.scene.fog.near=18000+height;game.scene.fog.far=76000+height;}
}

// World north is -Z; the overview's top edge is north.
export function skyFit(bounds, aspect, fov = 62, padding = 1.16) {
  const width = bounds[2] - bounds[0], depth = bounds[3] - bounds[1];
  if (!(width > 0 && depth > 0 && aspect > 0 && fov > 0 && fov < 180)) throw Error('Invalid sky-view extent');
  const tangent = Math.tan(fov * Math.PI / 360);
  const height = Math.max(depth, width / aspect) * padding / (2 * tangent);
  return {width, depth, height, far: height + Math.hypot(width, depth) + 2000};
}

export function createSkyView(game) {
  const {camera, controls, scene, cityBounds} = game;
  let saved = null;
  const center=game.origin?[(cityBounds[0]+cityBounds[2])/2-game.origin[0],game.origin[1]-(cityBounds[1]+cityBounds[3])/2]:[0,0];
  const elevation=Number.isFinite(game.skyMaxElevation)?game.skyMaxElevation:2200;
  function fit() {
    if (!saved) return;
    const fit = skyFit(cityBounds, camera.aspect, camera.fov);
    camera.up.set(0, 0, -1);
    camera.position.set(center[0], 130.5 + elevation + fit.height, center[1]);
    camera.near = 1; camera.far = fit.far;
    camera.lookAt(center[0], 130.5, center[1]);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  }
  function showBuildings(session, layer) {
    if(game.fullWorldMode)return;
    if (!layer || saved !== session) return;
    if (!session.cityLayer) {session.cityLayer=layer;session.cityEnabled=layer.wholeCityEnabled;}
    layer.setWholeCityEnabled(true);
  }
  function enter() {
    if (saved) return;
    saved = {position: camera.position.clone(), quaternion: camera.quaternion.clone(), up: camera.up.clone(),
      fov: camera.fov, near: camera.near, far: camera.far, fog: scene.fog,background:scene.background,backgroundIntensity:scene.backgroundIntensity,
      skyViewFlag:scene.userData.jcSkyViewActive,skyVisuals:['Sharp lunar surface','Procedural moving cloud sky'].map(name=>scene.getObjectByName(name)).filter(Boolean).map(object=>({object,visible:object.visible})),
      enabled: controls.enabled, target: controls.target.clone(),
      coarseTerrain:scene.getObjectByName('Connected 35 km terrain'),coarseVisible:scene.getObjectByName('Connected 35 km terrain')?.visible,
      overview:game.distantCity?.root,overviewVisible:game.distantCity?.root?.visible};
    if(saved.coarseTerrain)saved.coarseTerrain.visible=false;
    if(saved.overview)saved.overview.visible=!game.fullWorldMode;
    if(game.fullWorldMode)game.wholeCity?.setWholeCityEnabled(false);
    controls.enabled = false; scene.fog = null;
    scene.userData.jcSkyViewActive=true;scene.background=new THREE.Color(0x080e18);scene.backgroundIntensity=1;
    for(const item of saved.skyVisuals)item.object.visible=false;
    game.skyViewActive = true;
    fit();
    const session=saved;
    showBuildings(session,game.wholeCity);
    if(game.ensureWholeCity&&!game.fullWorldMode)Promise.resolve().then(()=>game.ensureWholeCity()).then(layer=>showBuildings(session,layer)).catch(error=>{game.skyViewError=error.message;});
  }
  function exit() {
    if (!saved) return;
    camera.position.copy(saved.position); camera.quaternion.copy(saved.quaternion); camera.up.copy(saved.up);
    camera.fov = saved.fov; camera.near = saved.near; camera.far = saved.far;
    scene.fog = saved.fog;scene.background=saved.background;scene.backgroundIntensity=saved.backgroundIntensity;
    for(const item of saved.skyVisuals)item.object.visible=item.visible;
    if(saved.skyViewFlag===undefined)delete scene.userData.jcSkyViewActive;else scene.userData.jcSkyViewActive=saved.skyViewFlag;
    scene.userData.jcSyncAtmosphere?.();
    controls.enabled = saved.enabled; controls.target.copy(saved.target);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    const coarse=scene.getObjectByName('Connected 35 km terrain');if(coarse)coarse.visible=coarse===saved.coarseTerrain?saved.coarseVisible:true;
    if(saved.overview)saved.overview.visible=game.fullWorldMode?false:saved.overviewVisible;
    if(saved.cityLayer)saved.cityLayer.setWholeCityEnabled(game.fullWorldMode?false:saved.cityEnabled);
    saved = null; game.skyViewActive = false;
  }
  return {enter, exit, fit, get active() {return !!saved;}};
}
