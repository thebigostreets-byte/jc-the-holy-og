import * as THREE from './three.module.js';

// Project authored, alpha-masked artwork onto the existing articulated meshes.
// No extra body plane, canvas processing, material replacement or per-frame mesh scan.
export function installCharacterSurfaceMask(body){
 if(!body?.isObject3D)throw Error('A character body is required');
 if(body.userData.surfaceMask)return body.userData.surfaceMask;
 const empty=new THREE.DataTexture(new Uint8Array([255,255,255,0]),1,1);empty.needsUpdate=true;
 const uniforms={jcPaintAtlas:{value:empty},jcPaintRect:{value:new THREE.Vector4(0,0,1,1)},jcPaintFit:{value:new THREE.Vector4(-1.7,-.1,3.4,3.4)},jcPaintInverse:{value:new THREE.Matrix4()},jcPaintStrength:{value:0},jcPaintSign:{value:1},jcPaintInset:{value:new THREE.Vector2(.001,.001)}};
 const materials=new Set(),meshes=[],prior=new Map(),boundsCache=new Map(),bounds=new THREE.Box3(),part=new THREE.Box3(),relative=new THREE.Matrix4(),inverse=new THREE.Matrix4();
 body.traverse(object=>{if(!object.isMesh)return;meshes.push(object);for(const material of Array.isArray(object.material)?object.material:[object.material])if(material)materials.add(material);});
 for(const material of materials){
  const onBeforeCompile=material.onBeforeCompile,programKey=material.customProgramCacheKey;
  prior.set(material,{onBeforeCompile,programKey});
  material.onBeforeCompile=function(shader,renderer){
   onBeforeCompile.call(this,shader,renderer);Object.assign(shader.uniforms,uniforms);
   shader.vertexShader='uniform mat4 jcPaintInverse;\nvarying vec3 vJcPaintPosition;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvJcPaintPosition=(jcPaintInverse*modelMatrix*vec4(transformed,1.0)).xyz;');
   shader.fragmentShader='uniform sampler2D jcPaintAtlas;\nuniform vec4 jcPaintRect;\nuniform vec4 jcPaintFit;\nuniform vec2 jcPaintInset;\nuniform float jcPaintStrength;\nuniform float jcPaintSign;\nvarying vec3 vJcPaintPosition;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>',`#include <alphamap_fragment>
if(jcPaintStrength>0.0){
 vec2 paintUv=vec2((vJcPaintPosition.x*jcPaintSign-jcPaintFit.x)/jcPaintFit.z,(vJcPaintPosition.y-jcPaintFit.y)/jcPaintFit.w);
 float inside=step(0.0,paintUv.x)*step(0.0,paintUv.y)*step(paintUv.x,1.0)*step(paintUv.y,1.0);
 vec2 atlasUv=jcPaintRect.xy+clamp(paintUv,vec2(0.0),vec2(1.0))*jcPaintRect.zw;
 atlasUv=clamp(atlasUv,jcPaintRect.xy+jcPaintInset,jcPaintRect.xy+jcPaintRect.zw-jcPaintInset);
 vec4 authoredPaint=texture2D(jcPaintAtlas,atlasUv);
 diffuseColor.rgb=mix(diffuseColor.rgb,authoredPaint.rgb,authoredPaint.a*inside*jcPaintStrength);
}`);
  };
  material.customProgramCacheKey=function(){return programKey.call(this)+'|jc-surface-paint-v1';};material.needsUpdate=true;
 }
 let disposed=false;
 const controller={uniforms,
  setFrame(frame,{view='rear',facing=1,opacity=1}={}){
   if(disposed)return false;
   if(!frame?.texture||!['front','rear'].includes(view)){controller.clear();return false;}
   body.updateWorldMatrix(true,false);inverse.copy(body.matrixWorld).invert();uniforms.jcPaintInverse.value.copy(inverse);
   const key=String(body.userData.lastPose??frame.index??0);let fit=boundsCache.get(key);
   if(!fit){
    body.updateWorldMatrix(false,true);bounds.makeEmpty();
    for(const mesh of meshes){if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();relative.multiplyMatrices(inverse,mesh.matrixWorld);part.copy(mesh.geometry.boundingBox).applyMatrix4(relative);bounds.union(part);}
    const pad=frame.footInset??6/256,width=Math.max(.1,bounds.max.x-bounds.min.x),height=Math.max(.1,bounds.max.y-bounds.min.y),side=Math.max(width,height)/Math.max(.5,1-2*pad),center=(bounds.min.x+bounds.max.x)/2;
    fit={center,bottom:bounds.min.y-side*pad,side};boundsCache.set(key,fit);
   }
   const sign=view==='rear'?-1:1;uniforms.jcPaintSign.value=sign;
   uniforms.jcPaintFit.value.set(sign*fit.center-fit.side/2,fit.bottom,fit.side,fit.side);
   uniforms.jcPaintAtlas.value=frame.texture;uniforms.jcPaintRect.value.set(...(frame.offset||[0,0]),...(frame.repeat||[1,1]));
   const image=frame.texture.image;uniforms.jcPaintInset.value.set(.5/(image?.width||1024),.5/(image?.height||1024));
   // At side angles keep native physical paint and the complete 3D silhouette.
   const angle=THREE.MathUtils.clamp((Math.abs(facing)-.35)/.45,0,1);uniforms.jcPaintStrength.value=THREE.MathUtils.clamp(opacity,0,1)*angle*angle*(3-2*angle);
   body.userData.surfacePaint={index:frame.index,view,strength:uniforms.jcPaintStrength.value};return true;
  },
  clear(){uniforms.jcPaintStrength.value=0;delete body.userData.surfacePaint;},
  dispose(){if(disposed)return;disposed=true;controller.clear();for(const [material,hooks]of prior){material.onBeforeCompile=hooks.onBeforeCompile;material.customProgramCacheKey=hooks.programKey;material.needsUpdate=true;}empty.dispose();boundsCache.clear();delete body.userData.surfaceMask;}
 };
 body.userData.surfaceMask=controller;return controller;
}
