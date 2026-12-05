import * as THREE from './three.module.js';
import {cloneBuildingMaterial} from './map-materials.js?v=221';
import {isStripFacadeMaskTile} from './city-play-zones.js?v=436-non-strip-inpaint';

// Eight compass captures and one roof capture. Ground views deliberately cover
// only low elevations: intermediate flight angles retain the original mesh.
export function buildingViewIndex(dx,dy,dz,previous=-1){
  const horizontal=Math.hypot(dx,dz);
  if(dy>horizontal*2)return 8;
  if(Math.abs(dy)>horizontal*.65)return -1;
  const angle=(Math.atan2(dx,dz)+Math.PI*2)%(Math.PI*2);
  if(previous>=0&&previous<8){
    const delta=Math.atan2(Math.sin(angle-previous*Math.PI/4),Math.cos(angle-previous*Math.PI/4));
    if(Math.abs(delta)<Math.PI/8+.035)return previous;
  }
  return Math.round(angle/(Math.PI/4))%8;
}

export function createBuildingImpostors(game,{mobile=false,enabled=true,stripTiles=new Set(),streetViews=false}={}){
  const {renderer,scene,camera,buildings,chunks}=game;
  const landmarks=new Map();
  const sourceFor=id=>landmarks.get(id)||buildings.get(id);
  const records=new Map(),limit=mobile?4:8,tileSize=mobile?128:192;
  const columns=streetViews?5:3,rows=streetViews?4:3,viewCount=streetViews?17:9;
  const captureFrameBudget=streetViews&&mobile?.039:.022;
  const candidatePosition=new THREE.Vector3(),cameraDirection=new THREE.Vector3();
  const planeGeometry=new THREE.PlaneGeometry(1,1);
  const direction=new THREE.Vector3(),viewport=new THREE.Vector4(),scissor=new THREE.Vector4();
  let nextScan=0,nextCaptureAt=0,failed=false,bakedFrames=0,lastLighting='',captureLights=null;
  let candidateQueue=[],queueHead=0;
  const pendingCandidates=new Map();
  const captureScene=new THREE.Scene();
  const captureCamera=new THREE.OrthographicCamera(-1,1,1,-1,.1,1000);
  function visibleMeshes(ob){
    const meshes=[];
    for(const child of ob?.children||[])child.traverseVisible(mesh=>{
      if(mesh.isMesh&&!Array.isArray(mesh.material))meshes.push(mesh);
    });
    return meshes;
  }
  function eligible(id,ob){
    const tile=ob.parent?.userData.tileId||ob.userData.tileId||'';
    const height=Number(ob.userData.heightMetres);
    if((!tile&&!ob.parent?.userData.jcThemeApplied)||!Number.isFinite(height)||height<=0||chunks.has(id)||!visibleMeshes(ob).length)return false;
    const tileStripFallback=ob.userData.jcStripCorridor===undefined&&tile&&(isStripFacadeMaskTile(tile)||stripTiles.has(tile));
    if(!streetViews&&(ob.userData.jcStripCorridor===true||tileStripFallback||/strip resort|strip hotel/i.test(ob.children.map(m=>`${m.material?.name||''} ${m.material?.userData?.physicalSurface||''}`).join(' '))))return false;
    return true;
  }
  function register(id,ob){
    const tile=ob?.parent?.userData.tileId||ob?.userData.tileId||'';
    const height=Number(ob?.userData?.heightMetres);
    const tileStripFallback=ob?.userData.jcStripCorridor===undefined&&tile&&(isStripFacadeMaskTile(tile)||stripTiles.has(tile));
    if((!tile&&!ob?.parent?.userData.jcThemeApplied)||(!streetViews&&(ob?.userData.jcStripCorridor===true||tileStripFallback))||!Number.isFinite(height)||height<=0||chunks.has(id)||!visibleMeshes(ob).length||sourceFor(id)!==ob||records.has(id)||pendingCandidates.get(id)===ob)return false;
    pendingCandidates.set(id,ob);candidateQueue.push(id);return true;
  }
  function unregister(id,ob){
    if(pendingCandidates.get(id)===ob)pendingCandidates.delete(id);
    const record=records.get(id);if(record?.ob===ob)release(record);
  }
  function takeCandidate(){
    while(queueHead<candidateQueue.length){
      const id=candidateQueue[queueHead++],ob=pendingCandidates.get(id);
      if(!ob)continue;
      pendingCandidates.delete(id);
      if(sourceFor(id)!==ob||!eligible(id,ob))continue;
      if(queueHead>256&&queueHead*2>candidateQueue.length){candidateQueue=candidateQueue.slice(queueHead);queueHead=0;}
      return [id,ob];
    }
    candidateQueue=[];queueHead=0;return null;
  }
  function signature(ob){
    return visibleMeshes(ob).map(m=>{
      const a=m.material;
      return [m.visible,m.position.toArray(),m.quaternion.toArray(),m.scale.toArray(),a.uuid,a.map?.uuid,a.map?.version,a.emissiveMap?.uuid,a.emissiveMap?.version,m.count,m.instanceMatrix?.version,m.instanceColor?.version,a.color?.getHex(),a.emissive?.getHex(),a.emissiveIntensity,a.roughness,a.metalness].join(':');
    }).join('|');
  }
  function restore(r){if(r.hidden){for(const [mesh,mask] of r.sourceLayers)mesh.layers.mask=mask;r.sourceLayers.clear();r.hidden=false;}r.plane.visible=false;}
  function release(r){
    restore(r);scene.remove(r.plane);r.plane.material.dispose();r.target.dispose();
    r.capture.children.forEach(m=>{m.material.dispose();if(m.isInstancedMesh)m.dispose();});records.delete(r.id);
  }
  function lightsForCapture(){
    if(!captureLights){captureLights=[];scene.traverse(o=>{if(o.isDirectionalLight||o.isHemisphereLight||o.isAmbientLight)captureLights.push(o);});}
    return captureLights;
  }
  function make(id,ob){
    const capture=new THREE.Group();
    const localFromWorld=new THREE.Matrix4().copy(ob.matrixWorld).invert();
    for(const m of visibleMeshes(ob)){
      const material=cloneBuildingMaterial(m.material);
      const copy=m.isInstancedMesh?new THREE.InstancedMesh(m.geometry,material,m.count):new THREE.Mesh(m.geometry,material);
      if(m.isInstancedMesh){copy.instanceMatrix=m.instanceMatrix.clone();if(m.instanceColor)copy.instanceColor=m.instanceColor.clone();copy.computeBoundingSphere();}
      copy.matrix.multiplyMatrices(localFromWorld,m.matrixWorld);copy.matrix.decompose(copy.position,copy.quaternion,copy.scale);capture.add(copy);
    }
    if(!capture.children.length)return;
    const box=new THREE.Box3().setFromObject(capture),center=box.getCenter(new THREE.Vector3());
    const radius=Math.max(1,box.getSize(new THREE.Vector3()).length()*.52);
    capture.position.sub(center);
    const target=new THREE.WebGLRenderTarget(tileSize*columns,tileSize*rows,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true,stencilBuffer:false});
    target.texture.generateMipmaps=false;
    const material=new THREE.MeshBasicMaterial({map:target.texture,transparent:true,alphaTest:.08,depthWrite:false,side:THREE.DoubleSide});
    const plane=new THREE.Mesh(planeGeometry,material);plane.visible=false;plane.scale.setScalar(radius*2);scene.add(plane);
    const r={id,ob,capture,center,radius,target,plane,frame:0,view:-1,hidden:false,sourceLayers:new Map(),signature:signature(ob),transform:ob.matrixWorld.elements.join(',')};
    records.set(id,r);
  }
  function bake(r){
    captureScene.clear();captureScene.add(r.capture);
    for(const light of lightsForCapture())captureScene.add(light.clone());
    captureScene.environment=scene.environment;captureScene.environmentIntensity=scene.environmentIntensity;
    const i=r.frame,roof=i===8,raised=i>8,angle=(raised?i-9:i)*Math.PI/4,R=r.radius;
    captureCamera.left=captureCamera.bottom=-R;captureCamera.right=captureCamera.top=R;
    captureCamera.near=.1;captureCamera.far=R*10;captureCamera.updateProjectionMatrix();
    captureCamera.up.set(0,roof?0:1,roof?-1:0);
    captureCamera.position.set(roof?0:Math.sin(angle)*R*4,roof?R*4:raised?R*4:R*.6,roof?0:Math.cos(angle)*R*4);
    captureCamera.lookAt(0,0,0);
    const oldTarget=renderer.getRenderTarget(),oldClear=renderer.getClearColor(new THREE.Color()),oldAlpha=renderer.getClearAlpha();
    const oldShadow=renderer.shadowMap?.autoUpdate;
    const oldTone=renderer.toneMapping,oldAuto=renderer.autoClear,oldScissor=renderer.getScissorTest();
    renderer.getViewport(viewport);renderer.getScissor(scissor);
    try{
      renderer.toneMapping=THREE.NoToneMapping;renderer.autoClear=true;
      if(renderer.shadowMap)renderer.shadowMap.autoUpdate=false;
      // A render target uses physical pixels, independent of the display DPR.
      r.target.viewport.set((i%columns)*tileSize,Math.floor(i/columns)*tileSize,tileSize,tileSize);
      r.target.scissor.copy(r.target.viewport);
      r.target.scissorTest=true;
      renderer.setRenderTarget(r.target);
      renderer.setClearColor(0x000000,0);renderer.render(captureScene,captureCamera);
      r.frame++;bakedFrames++;
    }finally{
      renderer.setRenderTarget(oldTarget);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(oldScissor);
      renderer.setClearColor(oldClear,oldAlpha);renderer.toneMapping=oldTone;renderer.autoClear=oldAuto;
      if(renderer.shadowMap)renderer.shadowMap.autoUpdate=oldShadow;
    }
  }
  function scan(now){
    if(now<nextScan)return;nextScan=now+1800;
    const lighting=[scene.environment?.uuid,scene.environmentIntensity,...lightsForCapture().flatMap(o=>[o.color.getHex(),o.intensity])].join(':');
    if(lastLighting&&lighting!==lastLighting)for(const r of [...records.values()]){release(r);register(r.id,r.ob);}
    lastLighting=lighting;
    for(const r of records.values()){
      if(sourceFor(r.id)!==r.ob||chunks.has(r.id)){release(r);continue;}
      if(signature(r.ob)!==r.signature||r.ob.matrixWorld.elements.join(',')!==r.transform){release(r);register(r.id,r.ob);}
    }
    if(streetViews){
      camera.getWorldDirection(cameraDirection);
      const ranked=[];
      for(const [id,ob] of pendingCandidates){
        if(ob.parent?.visible===false)continue;
        candidatePosition.setFromMatrixPosition(ob.matrixWorld).sub(camera.position);
        const distance=candidatePosition.length();
        if(distance<25||distance>1600||candidatePosition.dot(cameraDirection)<distance*.3||!eligible(id,ob))continue;
        ranked.push({id,ob,score:distance/Math.sqrt(Math.max(10,ob.userData.heightMetres))});
      }
      ranked.sort((a,b)=>a.score-b.score);
      const chosen=ranked.slice(0,limit);
      for(const record of records.values()){
        candidatePosition.copy(record.center);record.ob.localToWorld(candidatePosition);
        candidatePosition.sub(camera.position);
        const distance=candidatePosition.length();
        if(record.ob.parent?.visible===false||distance<20||distance>1700||candidatePosition.dot(cameraDirection)<distance*.15){
          release(record);register(record.id,record.ob);
        }
      }
      for(const {id,ob} of chosen){
        if(records.size>=limit)break;
        pendingCandidates.delete(id);ob.updateWorldMatrix(true,true);make(id,ob);
      }
      // Street view candidates are ranked directly from the map.
      candidateQueue=[];queueHead=0;
      return;
    }
    if(!pendingCandidates.size)return;
    while(records.size<limit&&pendingCandidates.size){const candidate=takeCandidate();if(!candidate)break;const [id,ob]=candidate;ob.updateWorldMatrix(true,true);make(id,ob);}
  }
  function update(now,dt,playing=true){
    if(!enabled||failed||!playing||renderer?.isCPURenderer||renderer?.isSoftwareRenderer){for(const r of records.values())restore(r);return;}
    let workDone=false;
    try{
      scan(now);
      for(const r of records.values()){
        if(sourceFor(r.id)!==r.ob||chunks.has(r.id)){release(r);continue;}
        if(r.frame<viewCount){if(!workDone&&dt<captureFrameBudget&&now>=nextCaptureAt){const budget=game.visualCaptureBudget;
          const finish=budget?.claim(now,'building angle capture');
          if(!budget||finish){
            try{bake(r);}finally{finish?.();}
            nextCaptureAt=now+(mobile?160:60);workDone=true;
          }}continue;}
        r.plane.position.copy(r.center);r.ob.localToWorld(r.plane.position);
        direction.subVectors(camera.position,r.plane.position);
        const horizontal=Math.hypot(direction.x,direction.z);
        const elevated=streetViews&&direction.y>horizontal*.55&&direction.y<=horizontal*2;
        const azimuth=buildingViewIndex(direction.x,elevated?0:direction.y,direction.z,r.view>8?r.view-9:r.view);
        const view=elevated?9+azimuth:azimuth,distance=direction.length();
        const threshold=(streetViews?Math.max(30,r.radius*2.8):Math.max(650,r.radius*16))*(r.hidden?.9:1.1);
        if(view<0||distance<threshold||r.ob.parent?.visible===false){restore(r);continue;}
        r.view=view;
        // Keep linear filtering inside the selected atlas cell.
        r.target.texture.repeat.set((tileSize-1)/(tileSize*columns),(tileSize-1)/(tileSize*rows));
        r.target.texture.offset.set(((view%columns)*tileSize+.5)/(tileSize*columns),(Math.floor(view/columns)*tileSize+.5)/(tileSize*rows));
        r.plane.quaternion.copy(camera.quaternion);
        r.plane.visible=true;
        if(!r.hidden){
          for(const mesh of visibleMeshes(r.ob)){r.sourceLayers.set(mesh,mesh.layers.mask);mesh.layers.set(30);}
          r.hidden=true;
        }
      }
    }catch(error){failed=true;for(const r of records.values())restore(r);console.warn('Building views disabled; original geometry retained',error);}
  }
  return {update,setEnabled(value){enabled=!!value;if(!enabled)for(const r of records.values())restore(r);},
    register,unregister,
    registerLandmark(id,ob){landmarks.set(id,ob);register(id,ob);},
    unregisterLandmark(id,ob){if(landmarks.get(id)===ob){unregister(id,ob);landmarks.delete(id);}},
    stats:()=>({enabled,failed,buildings:records.size,ready:[...records.values()].filter(r=>r.frame===viewCount).length,visible:[...records.values()].filter(r=>r.hidden).length,queued:pendingCandidates.size,bakedFrames,viewsPerBuilding:viewCount,textureBytes:records.size*tileSize*tileSize*columns*rows*4}),
    dispose(){for(const r of [...records.values()])release(r);pendingCandidates.clear();landmarks.clear();candidateQueue=[];queueHead=0;planeGeometry.dispose();}};
}
