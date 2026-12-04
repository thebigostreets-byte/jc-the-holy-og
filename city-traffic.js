import * as THREE from './three.module.js';
import {createVehicleModelKit,TRAFFIC_TYPES} from './vehicle-model.js';
import {createAtlasBatch,installAtlasMaterial,writeAtlasFrame} from './image-cutout-engine.js?v=1';

const PHOTO_LOD_ENTER=96;
const PHOTO_LOD_EXIT=72;
const TRAFFIC_PHOTO_ATLAS={url:'./vehicles/traffic-car-36view-v1.webp',columns:6,rows:6,directions:36};

// Atlas order: front, front-right, right, rear-right, rear, rear-left, left,
// front-left. Keeping this deterministic lets a photographic sheet replace
// distant geometry without changing vehicle simulation or collision state.
export function trafficPhotoViewIndex(carYaw,cameraDx,cameraDz,directions=8){
  if(!Number.isFinite(cameraDx)||!Number.isFinite(cameraDz)||(Math.abs(cameraDx)+Math.abs(cameraDz))<1e-6)return 0;
  const frontAngle=-carYaw,cameraAngle=Math.atan2(cameraDz,cameraDx);
  const delta=Math.atan2(Math.sin(cameraAngle-frontAngle),Math.cos(cameraAngle-frontAngle));
  return (Math.round(-delta/(Math.PI*2)*directions)+directions)%directions;
}

export function shouldUseTrafficPhotoLod(isPhoto,distance,ready,enter=PHOTO_LOD_ENTER,exit=PHOTO_LOD_EXIT){
  if(!ready||!Number.isFinite(distance))return false;
  return isPhoto?distance>exit:distance>enter;
}

// Low draw-call, detailed traffic: bevelled vehicle profiles, separate glazing,
// lights and rotating tires share one instanced mesh per part and streamed tile.
export function createCityTraffic(game){
  // In a non-browser verification runtime no network image can load; the
  // empty texture still exercises the same one-batch LOD path. In browsers we
  // keep the detailed cars visible until the validated atlas has loaded.
  const active=new Map(),listeners=[],vehicleCells=new Map(),kit=createVehicleModelKit();let disposed=false,accumulator=0,photoReady=!globalThis.document;
  let shaderTask=null,shaderMaterial=null,cancelShaderPreparation=null;
  const finish=globalThis.document?new THREE.TextureLoader().load('./vehicles/metallic-clearcoat-v1.webp',texture=>{
    if(disposed){texture.dispose();return;}
    texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.repeat.set(.34,.72);texture.anisotropy=Math.min(4,game.renderer?.capabilities?.getMaxAnisotropy?.()||2);
    // Baked automotive paint is shared by the volume surface atlas; keep the legacy map for fallback.
    if(!kit.materials.body.map){kit.materials.body.map=texture;kit.materials.body.needsUpdate=true;}
  },undefined,error=>console.warn('Automotive finish texture unavailable; using solid paint',error?.message||'')):new THREE.Texture();
  const photoTexture=globalThis.document?new THREE.TextureLoader().load(TRAFFIC_PHOTO_ATLAS.url,texture=>{
    if(disposed){texture.dispose();return;}
    texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;
    texture.anisotropy=Math.min(4,game.renderer?.capabilities?.getMaxAnisotropy?.()||2);photoReady=true;
    photoMaterial.needsUpdate=true;
  },undefined,error=>console.warn('Traffic photo atlas unavailable; keeping detailed 3D cars',error?.message||'')):new THREE.Texture();
  const photoMaterial=new THREE.MeshBasicMaterial({map:photoTexture,color:0xffffff,transparent:true,alphaTest:.08,side:THREE.DoubleSide,depthWrite:true,vertexColors:true,toneMapped:true});
  installAtlasMaterial(photoMaterial,{...TRAFFIC_PHOTO_ATLAS,attribute:'jcPhotoCell',key:'jc-traffic-photo'});
  const dummy=new THREE.Object3D(),up=new THREE.Vector3(0,1,0),axle=new THREE.Vector3(0,0,1),carQ=new THREE.Quaternion(),spinQ=new THREE.Quaternion(),tiltQ=new THREE.Quaternion();
  const palette=[0xc7c8c4,0x263646,0x872f30,0x173d5b,0xb6a16b,0x35393d,0xe7e0cf,0x6e7478,0x28715e];
  // The first close-up traffic body uses a different instanced shader from
  // distant photo cars. Compile and draw one representative body while the
  // loading screen is still up, before it can stall a flight into a district.
  function prepareShaders(){
    const renderer=game.renderer,scene=game.scene,camera=game.camera;
    if(disposed)return Promise.reject(Error('Traffic shader preparation was disposed.'));
    if(shaderTask)return shaderTask;
    // Canvas2D uses the same traffic simulation but has no GPU viewport or
    // shader state to warm. Do not block CPU-mode startup on WebGL-only work.
    if(renderer?.isCPURenderer||renderer?.isSoftwareRenderer)return Promise.resolve(false);
    if(!renderer?.compileAsync||!renderer.setRenderTarget||!camera)return Promise.resolve(false);
    const source=kit.materials.body,material=source.clone();
    material.onBeforeCompile=source.onBeforeCompile;material.customProgramCacheKey=source.customProgramCacheKey;
    material.envMap=null;material.needsUpdate=true;
    const sample=new THREE.InstancedMesh(kit.geometries.body,material,1);
    sample.name='Traffic shader preparation';sample.receiveShadow=true;sample.frustumCulled=false;sample.setColorAt(0,new THREE.Color(0xffffff));
    let rejectCancellation;
    const cancelled=new Promise((_,reject)=>{rejectCancellation=reject;});
    const cancel=message=>rejectCancellation(Error(message));
    cancelShaderPreparation=()=>cancel('Traffic shader preparation was disposed.');
    const timeout=setTimeout(()=>cancel('Traffic graphics preparation timed out. Retry with lighter graphics.'),30000);
    const contextLost=()=>cancel('The graphics context was lost while preparing traffic shaders.');
    renderer.domElement?.addEventListener?.('webglcontextlost',contextLost);
    shaderTask=(async()=>{
      try{
        await Promise.race([Promise.resolve().then(()=>{if(disposed)throw Error('Traffic shader preparation was disposed.');return renderer.compileAsync(sample,camera,scene);}),cancelled]);
        if(disposed||renderer.getContext?.().isContextLost?.())throw Error('The graphics context was lost while preparing traffic shaders.');
        const state={target:renderer.getRenderTarget(),face:renderer.getActiveCubeFace?.()||0,mip:renderer.getActiveMipmapLevel?.()||0,viewport:renderer.getViewport(new THREE.Vector4()),scissor:renderer.getScissor(new THREE.Vector4()),scissorTest:renderer.getScissorTest(),xr:renderer.xr?.enabled,shadowAuto:renderer.shadowMap?.autoUpdate};
        try{
          scene.add(sample);material.envMap=null;material.needsUpdate=true;
          if(renderer.xr)renderer.xr.enabled=false;if(renderer.shadowMap)renderer.shadowMap.autoUpdate=false;
          renderer.setRenderTarget(null);renderer.setScissorTest(false);renderer.render(scene,camera);
          if(renderer.getContext?.().isContextLost?.())throw Error('The graphics context was lost while preparing traffic shaders.');
        }finally{
          scene.remove(sample);renderer.setRenderTarget(state.target,state.face,state.mip);renderer.setViewport(state.viewport);renderer.setScissor(state.scissor);renderer.setScissorTest(state.scissorTest);
          if(renderer.xr)renderer.xr.enabled=state.xr;if(renderer.shadowMap)renderer.shadowMap.autoUpdate=state.shadowAuto;
        }
        // Keep the compiled program alive until the traffic system is disposed.
        shaderMaterial=material;return true;
      }catch(error){material.dispose();shaderTask=null;throw error;}
      finally{clearTimeout(timeout);sample.dispose();cancelShaderPreparation=null;renderer.domElement?.removeEventListener?.('webglcontextlost',contextLost);}
    })();
    return shaderTask;
  }
  function remove(id){const v=active.get(id);if(!v)return;game.scene.remove(v.group);v.photoGeometry?.dispose();active.delete(id);}
  function put(mesh,index,x,y,z,yaw,scale=[1,1,1],spin=0,tilt=0){
    dummy.position.set(x,y,z);dummy.scale.set(...scale);carQ.setFromAxisAngle(up,yaw);spinQ.setFromAxisAngle(axle,spin);
    if(tilt){tiltQ.setFromAxisAngle(axle,tilt);dummy.quaternion.copy(carQ).multiply(tiltQ);}else dummy.quaternion.copy(carQ).multiply(spinQ);
    dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
  }
  function putLocal(mesh,index,c,lx,ly,lz,spin=0,tilt=0){
    const s=c.type.scale,px=lx*s[0],pz=lz*s[2];dummy.position.set(c.x+Math.cos(c.yaw)*px+Math.sin(c.yaw)*pz,c.y+ly*s[1],c.z-Math.sin(c.yaw)*px+Math.cos(c.yaw)*pz);dummy.scale.set(...s);carQ.setFromAxisAngle(up,c.yaw);
    if(tilt){tiltQ.setFromAxisAngle(axle,tilt);dummy.quaternion.copy(carQ).multiply(tiltQ);}else{spinQ.setFromAxisAngle(axle,spin);dummy.quaternion.copy(carQ).multiply(spinQ);}dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
  }
  function hide(mesh,index){dummy.position.set(0,-10000,0);dummy.scale.set(0,0,0);dummy.quaternion.identity();dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);}
  function putPhoto(mesh,index,c,camera){
    const dx=camera.position.x-c.x,dz=camera.position.z-c.z,view=trafficPhotoViewIndex(c.yaw,dx,dz,TRAFFIC_PHOTO_ATLAS.directions);
    writeAtlasFrame(mesh,index,view);dummy.position.set(c.x,c.y+1.08*c.type.scale[1],c.z);dummy.scale.set(c.type.scale[0],c.type.scale[1],1);
    dummy.quaternion.setFromAxisAngle(up,Math.atan2(dx,dz));dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
  }
  function add({detail}){
    if(disposed||!detail?.tile||!detail.records)return;remove(detail.tile);
    const candidates=detail.records.filter(r=>['MAJOR STREET','COLLECTOR','COUNTY HIGHWAY','LOCAL'].includes(r.kind)&&r.points?.length>1);if(!candidates.length)return;
    const cars=[];
    for(let i=0;i<Math.min(9,candidates.length*2);i++){
      const road=candidates[(i*7+Math.floor(i/3))%candidates.length],pts=road.points.map(p=>[p[0]-game.origin[0],game.origin[1]-p[1]]);
      let seg=(i*3)%Math.max(1,pts.length-1),a=pts[seg],b=pts[seg+1];if(!a||!b)continue;
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<15)continue;
      const direction=i%2? -1:1,kind=road.kind,type=TRAFFIC_TYPES[(i*5+pts.length)%TRAFFIC_TYPES.length];
      const speedBase=kind==='MAJOR STREET'||kind==='COUNTY HIGHWAY'?12:kind==='COLLECTOR'?8:5;
      const phase=(i*.271)%1;cars.push({pts,seg,length,t:direction>0?phase:1-phase,direction,lane:-direction*(kind==='LOCAL'?1.45:1.8),speed:speedBase+(i%4)*.8,color:palette[(i*7+pts.length)%palette.length],type,spin:0,x:0,y:0,z:0,yaw:0});
    }
    if(!cars.length)return;
    const group=new THREE.Group();group.name=`Las Vegas detailed traffic · ${detail.tile}`;const cap=cars.length,{geometries:g,materials:m}=kit;
    const body=new THREE.InstancedMesh(g.body,m.body,cap),cabin=new THREE.InstancedMesh(g.cabin,m.body,cap),glass=new THREE.InstancedMesh(g.window,m.glass,cap*4),windscreens=new THREE.InstancedMesh(g.windshield,m.glass,cap*2),bumpers=new THREE.InstancedMesh(g.bumper,m.bumper,cap*2),tires=new THREE.InstancedMesh(g.tire,m.tire,cap*4),rims=new THREE.InstancedMesh(g.rim,m.rim,cap*4),hubs=new THREE.InstancedMesh(g.hub,m.hub,cap*4),headlamps=new THREE.InstancedMesh(g.headlamp,m.headlamp,cap*2),tailLamps=new THREE.InstancedMesh(g.tailLamp,m.tailLamp,cap*2);
    const photo=createAtlasBatch({texture:photoTexture,material:photoMaterial,columns:TRAFFIC_PHOTO_ATLAS.columns,rows:TRAFFIC_PHOTO_ATLAS.rows,capacity:cap,width:4.8,height:2.25,name:'traffic photographic atlas LOD · 36 views · 10 degrees',attribute:'jcPhotoCell',kind:'vehicle'});photo.count=cap;photo.userData.photoAtlas.photoAtlas=true;photo.visible=photoReady;photo.frustumCulled=false;photo.castShadow=false;photo.receiveShadow=false;
    const meshes={body,cabin,glass,windscreens,bumpers,tires,rims,hubs,headlamps,tailLamps,photo};
    for(const [name,mesh] of Object.entries(meshes)){if(name!=='photo')mesh.name=`traffic ${name}`;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=name!=='photo';group.add(mesh);}
    for(let i=0;i<cap;i++){body.setColorAt(i,new THREE.Color(cars[i].color));cabin.setColorAt(i,new THREE.Color(cars[i].color).multiplyScalar(.84));photo.setColorAt(i,new THREE.Color(cars[i].color).lerp(new THREE.Color(0xffffff),.62));}
    game.scene.add(group);active.set(detail.tile,{group,cars,meshes,photoGeometry:photo.geometry,photoCells:photo.userData.photoAtlas.cells});
  }
  function advance(c,travel){let remaining=travel,guard=0;while(remaining>1e-6&&guard++<32){const a=c.pts[c.seg],b=c.pts[c.seg+1];c.length=Math.max(.01,Math.hypot(b[0]-a[0],b[1]-a[1]));const available=(c.direction>0?1-c.t:c.t)*c.length;if(remaining<available){c.t+=c.direction*remaining/c.length;remaining=0;continue;}remaining-=available;if(c.direction>0){if(c.seg<c.pts.length-2){c.seg++;c.t=0;}else{c.direction=-1;c.t=1;}}else if(c.seg>0){c.seg--;c.t=1;}else{c.direction=1;c.t=0;}}}
  function update(dt){
    if(disposed||!active.size)return;accumulator+=Math.min(dt,.08);if(accumulator<.05)return;const step=accumulator;accumulator=0;vehicleCells.clear();
    for(const [id,v]of active){if(!game.loaded.has(id)){remove(id);continue;}const {body,cabin,glass,windscreens,bumpers,tires,rims,hubs,headlamps,tailLamps,photo}=v.meshes;let photoCount=0;
      for(let i=0;i<v.cars.length;i++){
        const c=v.cars[i];advance(c,c.speed*step);c.spin+=c.direction*c.speed*step/.37;
        const a=c.pts[c.seg],b=c.pts[c.seg+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.max(.01,Math.hypot(dx,dz)),dir=c.direction,x=a[0]+dx*c.t-dz/len*c.lane,z=a[1]+dz*c.t+dx/len*c.lane,y=game.roads.sample(x,z);if(!Number.isFinite(y))continue;
        const yaw=Math.atan2(-dz*dir,dx*dir),s=c.type.scale,roof=c.type.roof;c.x=x;c.z=z;c.y=y;c.yaw=yaw;c.worldTime=performance.now();
        const key=`${Math.floor(x/12)},${Math.floor(z/12)}`;if(!vehicleCells.has(key))vehicleCells.set(key,[]);vehicleCells.get(key).push(c);
        const camera=game.camera,distance=camera?.position?Math.hypot(camera.position.x-x,camera.position.z-z):0;c.photoLod=shouldUseTrafficPhotoLod(c.photoLod,distance,photoReady);
        if(c.photoLod){
          photoCount++;
          putPhoto(photo,i,c,camera);hide(body,i);hide(cabin,i);
          for(let w=0;w<4;w++){hide(glass,i*4+w);hide(tires,i*4+w);hide(rims,i*4+w);hide(hubs,i*4+w);}
          for(let w=0;w<2;w++){hide(windscreens,i*2+w);hide(bumpers,i*2+w);hide(headlamps,i*2+w);hide(tailLamps,i*2+w);}
          continue;
        }
        hide(photo,i);
        put(body,i,x,y,z,yaw,s);put(cabin,i,x,y,z,yaw,roof);
        for(let w=0;w<4;w++){const side=w<2?-1:1,offset=w%2===0?-.45:.4;putLocal(glass,i*4+w,c,offset,1.15*roof[1],side*.805*roof[2]);}
        putLocal(windscreens,i*2,c,.83,1.13*roof[1],0,0,-.42);putLocal(windscreens,i*2+1,c,-1.03,1.13*roof[1],0,0,.42);
        putLocal(bumpers,i*2,c,2.13,.36,0);putLocal(bumpers,i*2+1,c,-2.13,.36,0);
        const localWheels=[[-1.38,-.84],[1.38,-.84],[-1.38,.84],[1.38,.84]];
        for(let w=0;w<4;w++){const [lx,lz]=localWheels[w],index=i*4+w;putLocal(tires,index,c,lx,.39,lz,c.spin);putLocal(rims,index,c,lx,.39,lz,c.spin);putLocal(hubs,index,c,lx,.39,lz,c.spin);}
        for(const side of [-1,1]){const j=i*2+(side===1?1:0);putLocal(headlamps,j,c,2.1,.69,side*.57);putLocal(tailLamps,j,c,-2.11,.67,side*.57);}
      }
      const nearCount=v.cars.length-photoCount;for(const [name,mesh] of Object.entries(v.meshes))mesh.visible=name==='photo'?photoReady&&photoCount>0:nearCount>0;
      v.photoCells.needsUpdate=true;for(const mesh of Object.values(v.meshes)){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
    }
  }
  const onRoads=e=>add(e);window.addEventListener('jc-roads-loaded',onRoads);listeners.push(['jc-roads-loaded',onRoads]);const timer=setInterval(()=>{for(const id of active.keys())if(!game.loaded.has(id))remove(id);},1800);
  function vehicleAt(x,z,radius=3){const cx=Math.floor(x/12),cz=Math.floor(z/12);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const c of vehicleCells.get(`${cx+a},${cz+b}`)||[])if(Math.hypot(c.x-x,c.z-z)<radius+2.4)return {x:c.x,z:c.z,y:c.y,yaw:c.yaw,speed:c.speed,direction:c.direction,length:4.5,width:2.0};return null;}
  return {update,vehicleAt,prepareShaders,stats:()=>({tiles:active.size,vehicles:[...active.values()].reduce((n,v)=>n+v.cars.length,0),photoVehicles:[...active.values()].reduce((n,v)=>n+v.cars.filter(c=>c.photoLod).length,0),photoReady}),dispose(){disposed=true;cancelShaderPreparation?.();clearInterval(timer);for(const [event,fn]of listeners)window.removeEventListener(event,fn);for(const v of active.values()){game.scene.remove(v.group);v.photoGeometry?.dispose();}active.clear();shaderMaterial?.dispose();finish.dispose();photoTexture.dispose();photoMaterial.dispose();kit.dispose();}};
}
