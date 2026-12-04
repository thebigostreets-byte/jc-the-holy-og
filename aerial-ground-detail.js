// Add small-scale surface variation to the low-resolution city overview.  The
// overview still supplies the geographic color; this neutral texture only adds
// detail near the camera, and disappears if the texture cannot be loaded.
export function installAerialGroundDetail(material, texture, ready){
 if(!material?.map?.userData?.jcSharedAerialOverview || material.name!=='NAIP_ground')return false;
 if(material.userData.jcAerialGroundDetail)return false;
 const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey();
 const enabled={value:1};material.userData.jcAerialGroundDetail={ready,enabled};
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.jcGroundDetail={value:texture};
  shader.uniforms.jcGroundDetailReady=ready;
  shader.uniforms.jcGroundDetailEnabled=enabled;
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
varying vec2 jcGroundDetailUv;`).replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
jcGroundDetailUv = (modelMatrix * vec4(transformed, 1.0)).xz / 7.0;`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D jcGroundDetail;
uniform float jcGroundDetailReady;
uniform float jcGroundDetailEnabled;
varying vec2 jcGroundDetailUv;`).replace('#include <map_fragment>',`#include <map_fragment>
float jcGroundDistance = length(vViewPosition);
if (jcGroundDetailReady > 0.5 && jcGroundDetailEnabled > 0.5 && jcGroundDistance < 180.0) {
 float jcGrain = texture2D(jcGroundDetail, jcGroundDetailUv).r;
 float jcGrainGain = clamp(1.0 + (jcGrain - 0.195) * 3.0, 0.65, 1.35);
 float jcGrainFade = 1.0 - smoothstep(35.0, 180.0, jcGroundDistance);
 diffuseColor.rgb *= mix(1.0, jcGrainGain, jcGrainFade);
}`);
 };
 material.customProgramCacheKey=()=>`jc-aerial-ground-detail-v1:${previousKey}`;
 return true;
}
