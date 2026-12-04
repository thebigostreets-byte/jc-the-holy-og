var S=Object.defineProperty;var t=(c,e)=>S(c,"name",{value:e,configurable:!0});import{benchmarkMaterialGLSL as v,cityFacadeMaterialGLSL as s}from"./strip-benchmark-materials.js";export function proxySkinMaterial(c,e,a=!1,r=null){const n=new c.MeshStandardMaterial({color:16777215,roughness:1,metalness:0,map:e?.map||null,alphaTest:.16,emissiveMap:e?.emissiveMap||null,emissive:e?.emissiveMap?16777215:0,emissiveIntensity:e?.emissiveMap?1:0});return e&&(n.userData.skinAtlas=!0,n.onBeforeCompile=i=>{if(i.uniforms??={},i.uniforms.jcHomeSideRect={value:new c.Vector4(...r||[0,0,0,0])},i.vertexShader=`uniform vec4 jcHomeSideRect;
attribute vec4 jcSkinRect;
attribute vec4 jcSkinScale;
attribute vec3 jcSkinOrigin;
attribute vec4 jcSkinFinish;
attribute float jcSkinMask;
attribute float jcSkinStripGlow;
varying float vJcSkinSeed;
varying vec4 vJcSkinRect;
varying vec2 vJcSkinUv;
varying vec4 vJcSkinFinish;
varying float vJcSkinMask;
varying float vJcSkinStripGlow;
varying vec3 vJcHomeSurface;
`+i.vertexShader,i.vertexShader=i.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vJcSkinRect=jcSkinRect;vJcSkinFinish=jcSkinFinish;vJcSkinMask=jcSkinMask;vJcSkinStripGlow=jcSkinStripGlow;vJcSkinSeed=jcSkinScale.w;vJcHomeSurface=vec3(0.0);
${a?"vJcSkinUv=vec2(position.x*jcSkinScale.x+jcSkinOrigin.x,position.z*jcSkinScale.y+jcSkinOrigin.z);":`vec2 jcRepeatUv=vec2((position.x*jcSkinScale.x+jcSkinOrigin.x)*normal.z-(position.z*jcSkinScale.y+jcSkinOrigin.z)*normal.x+jcSkinScale.w,position.y*jcSkinScale.z+jcSkinOrigin.y);
vec2 jcMaskedUv=vec2(position.x*normal.z-position.z*normal.x+0.5,position.y+0.5);
if(jcSkinMask>1.5){
 // A home photograph is allowed on exactly one cardinal wall. Unmapped
 // frontage leaves all walls on the construction finish.
 float jcFront=step(2.5,jcSkinMask)*step(0.9,dot(normal.xz,jcSkinOrigin.xz));
 vJcSkinMask=jcFront;
 vJcSkinRect=mix(jcHomeSideRect,jcSkinRect,jcFront);
 vec2 jcSideUv=vec2(position.x*jcSkinScale.x*normal.z-position.z*jcSkinScale.y*normal.x,position.y*jcSkinScale.z+jcSkinOrigin.y);
 vJcHomeSurface=vec3(jcSideUv,jcFront);
 vJcSkinUv=mix(jcSideUv,jcMaskedUv,jcFront);
 if(jcFront<0.5){
  vJcSkinFinish.x=0.92;vJcSkinFinish.y=0.0;vJcSkinFinish.z=0.0;
  vJcSkinFinish.w*=step(0.000001,jcHomeSideRect.z*jcHomeSideRect.w);
 }
}else vJcSkinUv=mix(jcRepeatUv,jcMaskedUv,jcSkinMask);`}`),i.fragmentShader=`${v}${a?"":s}
uniform vec4 jcHomeSideRect;
varying vec4 vJcSkinRect;
varying vec2 vJcSkinUv;
varying vec4 vJcSkinFinish;
varying float vJcSkinMask;
varying float vJcSkinStripGlow;
varying float vJcSkinSeed;
varying vec3 vJcHomeSurface;
`+i.fragmentShader,i.fragmentShader=i.fragmentShader.replace("#include <map_fragment>",`#ifdef USE_MAP
vec2 jcSkinUv=vJcSkinRect.xy+mix(fract(vJcSkinUv),clamp(vJcSkinUv,0.0,1.0),vJcSkinMask)*vJcSkinRect.zw;
vec4 sampledDiffuseColor=texture2D(map,jcSkinUv);
if(vJcHomeSurface.z>0.5){
 // Transparent pixels in a house cutout expose its construction finish,
 // rather than cutting holes through the solid source building.
 vec3 jcHomeBacking=vec3(1.0);
 if(jcHomeSideRect.z*jcHomeSideRect.w>0.000001)jcHomeBacking=texture2D(map,jcHomeSideRect.xy+fract(vJcHomeSurface.xy)*jcHomeSideRect.zw).rgb;
 sampledDiffuseColor=vec4(mix(jcHomeBacking,sampledDiffuseColor.rgb,sampledDiffuseColor.a),1.0);
}
diffuseColor*=mix(vec4(1.0),sampledDiffuseColor,vJcSkinFinish.w);
#endif`),i.fragmentShader=i.fragmentShader.replace("#include <emissivemap_fragment>",`#ifdef USE_EMISSIVEMAP
 vec2 jcNightCell=floor(vJcSkinUv*vec2(3.0,4.0));
 float jcNightHash=fract(sin(dot(jcNightCell+vec2(vJcSkinSeed*97.0,vJcSkinSeed*53.0),vec2(12.9898,78.233)))*43758.5453);
 float jcNightOccupied=step(0.18,jcNightHash);
 totalEmissiveRadiance*=texture2D(emissiveMap,vJcSkinRect.xy+mix(fract(vJcSkinUv),clamp(vJcSkinUv,0.0,1.0),vJcSkinMask)*vJcSkinRect.zw).rgb*vJcSkinFinish.z*vJcSkinFinish.w*jcNightOccupied;
#endif
// Preserve photographic facade readability in distant/night LODs without
// turning the complete wall into a light source.
#ifdef USE_MAP
totalEmissiveRadiance+=sampledDiffuseColor.rgb*mix(mix(0.09,0.46,clamp(vJcSkinStripGlow,0.0,1.0)),0.04,step(1.5,vJcSkinStripGlow))*vJcSkinMask*vJcSkinFinish.w;
#endif`),i.fragmentShader=i.fragmentShader.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
roughnessFactor=vJcSkinFinish.x;
#ifdef USE_MAP
if(vJcSkinStripGlow>1.5&&vJcSkinFinish.y<0.25)roughnessFactor=jcBenchmarkRoughness(sampledDiffuseColor.rgb);
#endif`),i.fragmentShader=i.fragmentShader.replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
metalnessFactor=vJcSkinFinish.y;
#ifdef USE_MAP
if(vJcSkinStripGlow>1.5&&vJcSkinFinish.y<0.25)metalnessFactor=0.02*jcBenchmarkGlass(sampledDiffuseColor.rgb);
#endif`),!a){const o=`
#ifdef USE_MAP
if(vJcSkinMask>0.5&&vJcSkinFinish.w>0.5&&!(vJcSkinStripGlow>1.5&&vJcSkinFinish.y<0.25)){
roughnessFactor=jcCityFacadeRoughness(sampledDiffuseColor.rgb,roughnessFactor);
metalnessFactor*=mix(0.15,1.0,jcCityFacadeGlass(sampledDiffuseColor.rgb));
}
#endif
`;i.fragmentShader=i.fragmentShader.replace("#include <lights_physical_fragment>",o+"#include <lights_physical_fragment>")}},n.customProgramCacheKey=()=>`jc-proxy-skins-finish-v2-${a?"roof":"walls"}-home-frontage-v1`),n}t(proxySkinMaterial,"proxySkinMaterial");
