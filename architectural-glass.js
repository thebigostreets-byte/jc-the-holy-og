import * as T from './three.module.js';

// Mirrored-camera rendering and oblique clipping, using the approach documented
// by Three.js r160 Reflector (MIT): https://github.com/mrdoob/three.js/blob/r160/examples/jsm/objects/Reflector.js
export function prepareMirrorCamera(camera,point,normal,mirror,textureMatrix,{far=2200,clipBias=.0004}={}){
 camera.updateMatrixWorld(true);const eye=camera.getWorldPosition(new T.Vector3()),distance=new T.Vector3().subVectors(eye,point).dot(normal);if(distance<=.02)return false;
 const forward=camera.getWorldDirection(new T.Vector3()).reflect(normal),up=new T.Vector3(0,1,0).transformDirection(camera.matrixWorld).reflect(normal);
 mirror.position.copy(eye).addScaledVector(normal,-2*distance);mirror.up.copy(up);mirror.lookAt(new T.Vector3().copy(mirror.position).add(forward));mirror.near=camera.near;mirror.far=Math.min(camera.far,far);mirror.fov=camera.fov;mirror.aspect=camera.aspect;mirror.zoom=camera.zoom;mirror.updateProjectionMatrix();mirror.updateMatrixWorld(true);
 textureMatrix.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
 const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,point).applyMatrix4(mirror.matrixWorldInverse),clip=new T.Vector4(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant),corner=new T.Vector4(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(mirror.projectionMatrixInverse),dot=clip.dot(corner);if(Math.abs(dot)<1e-8)return false;
 clip.multiplyScalar(2/dot);const p=mirror.projectionMatrix.elements;p[2]=clip.x-p[3];p[6]=clip.y-p[7];p[10]=clip.z-p[11]-clipBias;p[14]=clip.w-p[15];mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();return true;
}

export function createArchitecturalGlass(game,{size=game.graphicsQuality==='hd'?1024:game.lowGpu||game.mobileMap?256:512,maxDistance=game.lowGpu||game.mobileMap?50:100,interval=game.lowGpu||game.mobileMap?180:65,budget=game.visualCaptureBudget}={}){
 const {scene,renderer,camera}=game,disabled=renderer.isCPURenderer||!renderer.capabilities?.isWebGL2;
 if(disabled)return {update(){},withoutSurface:fn=>fn(),stats:()=>({enabled:false,captures:0,active:0,reason:'GPU glass rendering unavailable'}),dispose(){}};
 const target=new T.WebGLRenderTarget(size,size,{type:renderer.extensions?.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true});target.texture.name='Camera-correct entrance reflection';target.texture.colorSpace=T.LinearSRGBColorSpace;
 const fallback=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);fallback.needsUpdate=true;
 const mirror=new T.PerspectiveCamera(),projection=new T.Matrix4(),frustum=new T.Frustum(),records=new Map(),point=new T.Vector3(),normal=new T.Vector3(),normalMatrix=new T.Matrix3(),viewport=new T.Vector4(),scissor=new T.Vector4();let active=null,nextScan=0,nextCapture=0,captures=0,disposed=false,failure=null;
 function restore(row){const m=row.mesh.material;m.onBeforeCompile=row.original.compile;m.customProgramCacheKey=row.original.key;m.transmission=row.original.transmission;m.color.copy(row.original.color);m.needsUpdate=true;}
 function scan(){const present=new Set();scene.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.material?.userData?.architecturalGlass)return;present.add(mesh);if(records.has(mesh))return;
  mesh.geometry.computeBoundingBox();const box=mesh.geometry.boundingBox,dimensions=box.getSize(new T.Vector3()),axis=dimensions.x<dimensions.z?'x':'z',localPoint=box.getCenter(new T.Vector3());if(dimensions[axis]>.16||dimensions.y<3.5)return;localPoint[axis]=box.max[axis];
  const material=mesh.material,uniforms={matrix:{value:new T.Matrix4()},map:{value:fallback},strength:{value:0}},original={compile:material.onBeforeCompile,key:material.customProgramCacheKey,transmission:material.transmission,color:material.color.clone()};
  material.onBeforeCompile=function(shader,webgl){original.compile.call(this,shader,webgl);shader.uniforms.jcGlassMatrix=uniforms.matrix;shader.uniforms.jcGlassMirror=uniforms.map;shader.uniforms.jcGlassStrength=uniforms.strength;
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 jcGlassMatrix;varying vec4 jcGlassProjection;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\njcGlassProjection=jcGlassMatrix*modelMatrix*vec4(transformed,1.);');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D jcGlassMirror;uniform float jcGlassStrength;varying vec4 jcGlassProjection;').replace('#include <opaque_fragment>',`vec2 jcMirrorUv=jcGlassProjection.xy/max(jcGlassProjection.w,.00001);
float jcInMirror=step(0.,jcMirrorUv.x)*step(jcMirrorUv.x,1.)*step(0.,jcMirrorUv.y)*step(jcMirrorUv.y,1.)*step(.00001,jcGlassProjection.w);
float jcFresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),5.);
vec3 jcReflection=texture2D(jcGlassMirror,jcMirrorUv).rgb;
outgoingLight=mix(outgoingLight,jcReflection,jcGlassStrength*mix(.12,.86,jcFresnel)*jcInMirror);
#include <opaque_fragment>`);
  };material.customProgramCacheKey=()=> 'jc-planar-architectural-glass-349';material.needsUpdate=true;records.set(mesh,{mesh,uniforms,original,localPoint,localNormal:new T.Vector3(axis==='x'?1:0,0,axis==='z'?1:0)});
 });for(const [mesh,row]of records)if(!present.has(mesh)){if(active===row)active=null;restore(row);records.delete(mesh);}}
 function visible(mesh){for(let p=mesh;p;p=p.parent)if(!p.visible)return false;return true;}
 function select(row){if(active===row)return;if(active){active.uniforms.strength.value=0;active.uniforms.map.value=fallback;active.mesh.material.transmission=active.original.transmission;active.mesh.material.color.copy(active.original.color);active.mesh.material.needsUpdate=true;}active=row;nextCapture=0;
  if(row){const transmission=game.lowGpu||game.mobileMap?0:row.mesh.material.userData.targetTransmission??.88;row.mesh.material.transmission=transmission;if(transmission)row.mesh.material.color.set(0xd5e4df);row.mesh.material.needsUpdate=true;}}
 function withoutSurface(fn){if(!active)return fn();const mesh=active.mesh,wasVisible=mesh.visible;mesh.visible=false;try{return fn();}finally{mesh.visible=wasVisible;}}
 function update(now=0){if(disposed||failure||renderer.getContext?.().isContextLost?.())return;
  if(now>=nextScan){scan();nextScan=now+1000;}
  if(!records.size){select(null);return;}
  camera.updateMatrixWorld(true);projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(projection);const eye=camera.getWorldPosition(new T.Vector3());let chosen=null,best=maxDistance;
  // Selection only needs glass transforms. The renderer updates the scene before
  // drawing; walking every city object here duplicates that work each frame.
  for(const row of records.values()){if(!visible(row.mesh))continue;row.mesh.updateWorldMatrix(true,false);if(!frustum.intersectsObject(row.mesh))continue;point.copy(row.localPoint).applyMatrix4(row.mesh.matrixWorld);normal.copy(row.localNormal).applyMatrix3(normalMatrix.getNormalMatrix(row.mesh.matrixWorld)).normalize();const distance=point.distanceTo(eye);if(distance>=best||new T.Vector3().subVectors(eye,point).dot(normal)<=.02)continue;chosen=row;best=distance;}
  select(chosen);if(!active||now<nextCapture)return;
  point.copy(active.localPoint).applyMatrix4(active.mesh.matrixWorld);normal.copy(active.localNormal).applyMatrix3(normalMatrix.getNormalMatrix(active.mesh.matrixWorld)).normalize();if(!prepareMirrorCamera(camera,point,normal,mirror,active.uniforms.matrix.value,{far:game.lowGpu||game.mobileMap?1000:2200}))return;
  const finish=budget?.claim(now,'entrance mirror');if(budget&&!finish)return;nextCapture=now+interval;
  const previous={target:renderer.getRenderTarget(),face:renderer.getActiveCubeFace?.()||0,mip:renderer.getActiveMipmapLevel?.()||0,tone:renderer.toneMapping,xr:renderer.xr?.enabled,shadowAuto:renderer.shadowMap?.autoUpdate,shadowNeeds:renderer.shadowMap?.needsUpdate,autoClear:renderer.autoClear,scissor:renderer.getScissorTest()};renderer.getViewport(viewport);renderer.getScissor(scissor);
  try{if(renderer.xr)renderer.xr.enabled=false;if(renderer.shadowMap){renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;}renderer.toneMapping=T.NoToneMapping;renderer.autoClear=true;renderer.setScissorTest(false);renderer.setRenderTarget(target);renderer.state?.buffers?.depth?.setMask(true);withoutSurface(()=>renderer.render(scene,mirror));captures++;active.uniforms.map.value=target.texture;active.uniforms.strength.value=.78;
  }catch(error){failure=error.message;select(null);console.warn('Architectural glass capture paused',error.message);
  }finally{renderer.setRenderTarget(previous.target,previous.face,previous.mip);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(previous.scissor);renderer.toneMapping=previous.tone;renderer.autoClear=previous.autoClear;if(renderer.xr)renderer.xr.enabled=previous.xr;if(renderer.shadowMap){renderer.shadowMap.autoUpdate=previous.shadowAuto;renderer.shadowMap.needsUpdate=previous.shadowNeeds;}finish?.();}
 }
 return {update,withoutSurface,texture:target.texture,stats:()=>({enabled:!failure,captures,surfaces:records.size,active:active?1:0,activeName:active?.mesh.name||null,transmission:active?.mesh.material.transmission||0,size,maxDistance,failure,source:'mirrored scene camera and physical transmission'}),dispose(){disposed=true;select(null);for(const row of records.values())restore(row);records.clear();target.dispose();fallback.dispose();}};
}
