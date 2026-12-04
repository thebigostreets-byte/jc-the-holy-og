var t=Object.defineProperty;var i=(e,r)=>t(e,"name",{value:r,configurable:!0});export function installAerialGroundDetail(e,r,o){if(!e?.map?.userData?.jcSharedAerialOverview||e.name!=="NAIP_ground"||e.userData.jcAerialGroundDetail)return!1;const c=e.onBeforeCompile,l=e.customProgramCacheKey(),a={value:1};return e.userData.jcAerialGroundDetail={ready:o,enabled:a},e.onBeforeCompile=function(n,u){c.call(this,n,u),n.uniforms.jcGroundDetail={value:r},n.uniforms.jcGroundDetailReady=o,n.uniforms.jcGroundDetailEnabled=a,n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
varying vec2 jcGroundDetailUv;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
jcGroundDetailUv = (modelMatrix * vec4(transformed, 1.0)).xz / 7.0;`),n.fragmentShader=n.fragmentShader.replace("#include <common>",`#include <common>
uniform sampler2D jcGroundDetail;
uniform float jcGroundDetailReady;
uniform float jcGroundDetailEnabled;
varying vec2 jcGroundDetailUv;`).replace("#include <map_fragment>",`#include <map_fragment>
float jcGroundDistance = length(vViewPosition);
if (jcGroundDetailReady > 0.5 && jcGroundDetailEnabled > 0.5 && jcGroundDistance < 180.0) {
 float jcGrain = texture2D(jcGroundDetail, jcGroundDetailUv).r;
 float jcGrainGain = clamp(1.0 + (jcGrain - 0.195) * 3.0, 0.65, 1.35);
 float jcGrainFade = 1.0 - smoothstep(35.0, 180.0, jcGroundDistance);
 diffuseColor.rgb *= mix(1.0, jcGrainGain, jcGrainFade);
}`)},e.customProgramCacheKey=()=>`jc-aerial-ground-detail-v1:${l}`,!0}i(installAerialGroundDetail,"installAerialGroundDetail");
