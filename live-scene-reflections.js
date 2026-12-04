import * as THREE from './three.module.js';

// An actual six-direction scene capture, updated one face per budgeted tick.
// The mirror input contains the current buildings/sky/vehicles/people, not a photo.
export function createLiveSceneReflections(game,{enabled=true,size=game.lowGpu||game.mobileMap?64:128,faceInterval=game.lowGpu||game.mobileMap?220:90,refreshInterval=game.lowGpu||game.mobileMap?9000:1800,movementThreshold=game.lowGpu||game.mobileMap?72:18,movementCooldown=game.lowGpu||game.mobileMap?5000:1200,captureDuringPlay=!(game.lowGpu||game.mobileMap),budget=game.visualCaptureBudget}={}){
 const {renderer,scene}=game,available=enabled&&!!renderer?.capabilities?.isWebGL2&&!renderer.isCPURenderer;
 if(!available){const ready=Promise.resolve({enabled:false,prepared:true,captures:0,faces:0});return {get preparing(){return false;},prepare:()=>ready,update(){},refresh(){},stats:()=>({enabled:false,reason:'GPU reflection capture unavailable',captures:0,faces:0}),dispose(){}};}
 const targets=Array.from({length:2},()=>new THREE.WebGLCubeRenderTarget(size,{type:THREE.UnsignedByteType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true}));
 for(const item of targets){item.texture.name='Live Las Vegas scene reflection';item.texture.colorSpace=THREE.LinearSRGBColorSpace;}
 let target=targets[0],published=null;const originalCityMirrorMap=game.cityMirrorMap;
 const probe=new THREE.CubeCamera(.25,12000,target);probe.name='Budgeted six-view street reflection probe';probe.coordinateSystem=renderer.coordinateSystem??THREE.WebGLCoordinateSystem;probe.updateCoordinateSystem();
 const registered=new Map(),materialUses=new Map(),meshMaterials=new WeakMap(),observed=new WeakSet(),originalAdds=new WeakMap(),position=new THREE.Vector3(),lastPosition=new THREE.Vector3(Infinity,Infinity,Infinity);
 let face=0,captures=0,faces=0,nextFace=0,nextCycle=0,nextMovementCycle=0,capturing=false,disposed=false,lastLighting='',failure=null,prepareTask=null,preparing=false,prepared=false,refreshRequested=false,restoreNeeded=false,cancelPreparation=null;
 const reflective=material=>(material?.isMeshStandardMaterial||material?.isMeshPhysicalMaterial)&&!material.userData.vegasNeon&&((material.userData.photoFacadeReflection&&material.map)||material.userData.skinAtlas||material.userData.generatedResortDetail&&material.roughnessMap||material.roughness<=.5&&(material.metalness>=.04||material.clearcoat>0));
 function assign(material){if(!published||material.envMap===published)return;material.envMap=published;material.envMapIntensity=material.userData.skinAtlas?.85:material.userData.photoFacadeReflection?.72:1.12;material.userData.liveSceneReflection=true;material.needsUpdate=true;}
 function unregister(material){const old=registered.get(material);if(!old)return;if(targets.some(t=>material.envMap===t.texture)){material.envMap=old.envMap;material.envMapIntensity=old.envMapIntensity;material.needsUpdate=true;}delete material.userData.liveSceneReflection;registered.delete(material);}
 function syncMaterial(material){if(reflective(material)){if(!registered.has(material))registered.set(material,{envMap:material.envMap,envMapIntensity:material.envMapIntensity});assign(material);}else unregister(material);}
 // Integrated/mobile profiles keep the prepared live cube stable during play;
 // streamed district materials avoid a late env-map shader variant on attach.
 function use(material){if(!material)return;materialUses.set(material,(materialUses.get(material)||0)+1);if(!(prepared&&!captureDuringPlay))syncMaterial(material);}
 function release(material){const count=(materialUses.get(material)||0)-1;if(count>0){materialUses.set(material,count);return;}materialUses.delete(material);unregister(material);}
 function objectRemoved(event){if(!disposed)unscanTree(event.target);}
 function observe(object){if(observed.has(object))return;observed.add(object);const method=object.add,own=Object.getOwnPropertyDescriptor(object,'add');function observedAdd(...objects){const result=method.apply(this,objects);if(!disposed&&originalAdds.get(this)?.wrapper===observedAdd)for(const child of objects)if(child?.isObject3D&&child.parent===this)scanTree(child);return result;}originalAdds.set(object,{method,own,wrapper:observedAdd});object.add=observedAdd;object.addEventListener('removed',objectRemoved);}
 function unobserveTree(root){root.traverse(object=>{if(!observed.delete(object))return;object.removeEventListener('removed',objectRemoved);const original=originalAdds.get(object);if(object.add===original.wrapper){if(original.own)Object.defineProperty(object,'add',original.own);else delete object.add;}originalAdds.delete(object);});}
 function scanTree(root){root.traverse(object=>{observe(object);if(!object.isMesh)return;const previous=meshMaterials.get(object)||[],materials=object.material?[...new Set(Array.isArray(object.material)?object.material:[object.material])]:[];for(const material of previous)if(!materials.includes(material))release(material);for(const material of materials)if(!previous.includes(material))use(material);meshMaterials.set(object,materials);});}
 function unscanTree(root){root.traverse(object=>{const materials=meshMaterials.get(object);if(materials){meshMaterials.delete(object);for(const material of materials)release(material);}});unobserveTree(root);}
 // The city scene contains thousands of meshes. Track additions and removals
 // incrementally so reflections never rescan the entire world on a gameplay frame.
 function register(){scanTree(scene);for(const material of materialUses.keys())syncMaterial(material);}
 function lightingKey(){return scene.environment?.uuid+':'+scene.background?.uuid+':'+scene.background?.getHexString?.();}
 function rendererState(){return {target:renderer.getRenderTarget(),face:renderer.getActiveCubeFace?.()||0,mip:renderer.getActiveMipmapLevel?.()||0,tone:renderer.toneMapping,xr:renderer.xr?.enabled,autoClear:renderer.autoClear,scissorTest:renderer.getScissorTest(),viewport:renderer.getViewport(new THREE.Vector4()),scissor:renderer.getScissor(new THREE.Vector4()),shadowAuto:renderer.shadowMap?.autoUpdate,shadowNeeds:renderer.shadowMap?.needsUpdate};}
 function restoreRenderer(state){renderer.setRenderTarget(state.target,state.face,state.mip);renderer.setViewport(state.viewport);renderer.setScissor(state.scissor);renderer.setScissorTest(state.scissorTest);renderer.toneMapping=state.tone;renderer.autoClear=state.autoClear;if(renderer.xr)renderer.xr.enabled=state.xr;if(renderer.shadowMap){renderer.shadowMap.autoUpdate=state.shadowAuto;renderer.shadowMap.needsUpdate=state.shadowNeeds;}}
 // compileAsync initializes its programs synchronously, then polls readiness.
 // Restore immediately after starting it so no capture target/tone leaks across
 // the await into resize handlers, texture callbacks or other renderer users.
 function inCapture(index,work){const previous=rendererState(),matrixAutoUpdate=scene.matrixWorldAutoUpdate;try{if(renderer.xr)renderer.xr.enabled=false;if(renderer.shadowMap){renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;}scene.matrixWorldAutoUpdate=false;renderer.toneMapping=THREE.NoToneMapping;renderer.autoClear=true;renderer.setScissorTest(false);renderer.setRenderTarget(target,index);return work();}finally{restoreRenderer(previous);scene.matrixWorldAutoUpdate=matrixAutoUpdate;}}
 function renderFace(index){target.texture.generateMipmaps=index===5;inCapture(index,()=>{const capture=()=>renderer.render(scene,probe.children[index]);if(game.architecturalGlass)game.architecturalGlass.withoutSurface(capture);else capture();});faces++;}
 function publish(now){captures++;target.texture.generateMipmaps=true;target.texture.needsPMREMUpdate=true;published=target.texture;game.cityMirrorMap=published;lastPosition.copy(probe.position);capturing=false;refreshRequested=false;nextCycle=now+refreshInterval;nextMovementCycle=now+movementCooldown;for(const [material]of registered)assign(material);target=targets[target===targets[0]?1:0];}
 function compile(camera){return renderer.compileAsync?renderer.compileAsync(scene,camera):renderer.compile?.(scene,camera);}
 function assertContext(){if(disposed)throw Error('Reflection preparation was disposed.');if(renderer.getContext?.().isContextLost?.())throw Error('The graphics context was lost while preparing city reflections. Retry loading.');}
 function onContextLost(){restoreNeeded=prepared||preparing;prepared=false;if(preparing)cancelPreparation?.(Error('The graphics context was lost while preparing city reflections. Retry loading.'));else prepareTask=null;}
 function onContextRestored(){if(disposed||!restoreNeeded)return;restoreNeeded=false;const previous=prepareTask;Promise.resolve(previous).catch(()=>{}).then(()=>{if(!disposed&&!prepared&&!renderer.getContext?.().isContextLost?.())return prepare();}).catch(error=>console.warn('Live reflection recovery failed',error.message));}
 renderer.domElement?.addEventListener?.('webglcontextlost',onContextLost);
 renderer.domElement?.addEventListener?.('webglcontextrestored',onContextRestored);
 function prepare(){
  if(preparing)return prepareTask;
  try{assertContext();}catch(error){prepared=false;prepareTask=null;return Promise.reject(error);}
  if(prepareTask)return prepareTask;
  preparing=true;prepared=false;failure=null;capturing=false;face=0;
  prepareTask=(async()=>{
   let aborted=null;
   const cancelled=new Promise((_,reject)=>{cancelPreparation=error=>{aborted=error;reject(error);};});
   const check=()=>{if(aborted)throw aborted;assertContext();};
   const wait=async task=>{await Promise.race([Promise.resolve(task),cancelled]);check();};
   const timeout=setTimeout(()=>cancelPreparation?.(Error('Graphics shader preparation timed out. Retry with lighter graphics.')),30000);
   try{
    check();register();scene.updateMatrixWorld(true);position.copy(game.controls?.target||game.camera.position);position.y+=3;probe.position.copy(position);probe.updateMatrixWorld(true);lastLighting=lightingKey();
    // The first cube introduces the env-map shader variant. The second warms
    // that variant in the capture pipeline before gameplay begins.
    if(registered.size)for(let cycle=0;cycle<2;cycle++){
     await wait(inCapture(0,()=>compile(probe.children[0])));
     for(let index=0;index<6;index++){check();renderFace(index);check();}
     publish(globalThis.performance?.now?.()||0);
    }
    // Capture scopes have already restored the main target. Use its current
    // state here: a resize may have changed viewport/scissor during the await.
    const previous=rendererState();let compilation;
    try{compilation=compile(game.camera);}finally{restoreRenderer(previous);}
    await wait(compilation);
    const beforeFrame=rendererState();try{check();renderer.render(scene,game.camera);check();}finally{restoreRenderer(beforeFrame);}
    prepared=true;nextFace=(globalThis.performance?.now?.()||0)+faceInterval;return {enabled:true,prepared:true,captures,faces};
   }finally{clearTimeout(timeout);preparing=false;cancelPreparation=null;}
  })().catch(error=>{prepared=false;prepareTask=null;capturing=false;face=0;failure=error.message;throw error;});
  return prepareTask;
 }
 // A six-face capture can stall an integrated driver. Keep gameplay smooth on
 // constrained profiles; explicit refreshes still use the same live renderer.
 function update(now=0){if(disposed||preparing||failure||renderer.getContext?.().isContextLost?.()||prepared&&!captureDuringPlay&&!refreshRequested)return;
  for(const material of registered.keys())if(!reflective(material))unregister(material);
  if(!registered.size)return;
  const lighting=lightingKey();
  if(!capturing){position.copy(game.controls?.target||game.camera.position);position.y+=3;
   const moved=position.distanceToSquared(lastPosition)>movementThreshold*movementThreshold;
   if(now<nextCycle&&(!moved||now<nextMovementCycle)&&lighting===lastLighting)return;
   probe.position.copy(position);probe.updateMatrixWorld(true);face=0;capturing=true;lastLighting=lighting;
  }
  if(now<nextFace)return;const finish=budget?.claim(now,'city reflections');if(budget&&!finish)return;nextFace=now+faceInterval;
  try{
   renderFace(face);if(++face===6)publish(now);
  }catch(error){failure=error.message;capturing=false;console.warn('Live reflection capture paused',error.message);}
  finally{finish?.();}
 }
 register();
 return {get preparing(){return preparing;},prepare,update,refresh(){register();refreshRequested=true;nextCycle=0;nextMovementCycle=0;lastLighting='';},get texture(){return published||targets[0].texture;},
 stats:()=>({enabled:!failure,captures,faces,prepared,preparing,faceSize:size,facades:registered.size,runtimeRefresh:captureDuringPlay?'adaptive':'on demand',source:'live rendered scene',budget:'one cube face per capture tick',failure,position:probe.position.toArray()}),
 dispose(){disposed=true;cancelPreparation?.(Error('Reflection preparation was disposed.'));renderer.domElement?.removeEventListener?.('webglcontextlost',onContextLost);renderer.domElement?.removeEventListener?.('webglcontextrestored',onContextRestored);unobserveTree(scene);for(const [material,old]of registered){if(targets.some(t=>material.envMap===t.texture)){material.envMap=old.envMap;material.envMapIntensity=old.envMapIntensity;material.needsUpdate=true;}delete material.userData.liveSceneReflection;}registered.clear();materialUses.clear();if(targets.some(t=>game.cityMirrorMap===t.texture))game.cityMirrorMap=originalCityMirrorMap;probe.removeFromParent();for(const item of targets)item.dispose();}};
}
