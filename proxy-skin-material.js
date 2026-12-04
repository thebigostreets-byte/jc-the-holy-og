import {benchmarkMaterialGLSL,cityFacadeMaterialGLSL} from './strip-benchmark-materials.js';
// One atlas and per-instance attributes preserve the two-draw tile budget.
export function proxySkinMaterial(THREE,atlas,roof=false,homeSideRect=null){
 const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,map:atlas?.map||null,alphaTest:.16,emissiveMap:atlas?.emissiveMap||null,emissive:atlas?.emissiveMap?0xffffff:0x000000,emissiveIntensity:atlas?.emissiveMap?1:0});
 if(!atlas)return material;
 material.userData.skinAtlas=true;
 material.onBeforeCompile=shader=>{
  shader.uniforms??={};
  shader.uniforms.jcHomeSideRect={value:new THREE.Vector4(...(homeSideRect||[0,0,0,0]))};
  shader.vertexShader=`uniform vec4 jcHomeSideRect;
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
`+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vJcSkinRect=jcSkinRect;vJcSkinFinish=jcSkinFinish;vJcSkinMask=jcSkinMask;vJcSkinStripGlow=jcSkinStripGlow;vJcSkinSeed=jcSkinScale.w;vJcHomeSurface=vec3(0.0);
${roof?'vJcSkinUv=vec2(position.x*jcSkinScale.x+jcSkinOrigin.x,position.z*jcSkinScale.y+jcSkinOrigin.z);':`vec2 jcRepeatUv=vec2((position.x*jcSkinScale.x+jcSkinOrigin.x)*normal.z-(position.z*jcSkinScale.y+jcSkinOrigin.z)*normal.x+jcSkinScale.w,position.y*jcSkinScale.z+jcSkinOrigin.y);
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
}else vJcSkinUv=mix(jcRepeatUv,jcMaskedUv,jcSkinMask);`}`);
  shader.fragmentShader=`${benchmarkMaterialGLSL}${roof?'':cityFacadeMaterialGLSL}
uniform vec4 jcHomeSideRect;
varying vec4 vJcSkinRect;
varying vec2 vJcSkinUv;
varying vec4 vJcSkinFinish;
varying float vJcSkinMask;
varying float vJcSkinStripGlow;
varying float vJcSkinSeed;
varying vec3 vJcHomeSurface;
`+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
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
#endif`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#ifdef USE_EMISSIVEMAP
 vec2 jcNightCell=floor(vJcSkinUv*vec2(3.0,4.0));
 float jcNightHash=fract(sin(dot(jcNightCell+vec2(vJcSkinSeed*97.0,vJcSkinSeed*53.0),vec2(12.9898,78.233)))*43758.5453);
 float jcNightOccupied=step(0.18,jcNightHash);
 totalEmissiveRadiance*=texture2D(emissiveMap,vJcSkinRect.xy+mix(fract(vJcSkinUv),clamp(vJcSkinUv,0.0,1.0),vJcSkinMask)*vJcSkinRect.zw).rgb*vJcSkinFinish.z*vJcSkinFinish.w*jcNightOccupied;
#endif
// Preserve photographic facade readability in distant/night LODs without
// turning the complete wall into a light source.
#ifdef USE_MAP
totalEmissiveRadiance+=sampledDiffuseColor.rgb*mix(mix(0.09,0.46,clamp(vJcSkinStripGlow,0.0,1.0)),0.04,step(1.5,vJcSkinStripGlow))*vJcSkinMask*vJcSkinFinish.w;
#endif`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vJcSkinFinish.x;\n#ifdef USE_MAP\nif(vJcSkinStripGlow>1.5&&vJcSkinFinish.y<0.25)roughnessFactor=jcBenchmarkRoughness(sampledDiffuseColor.rgb);\n#endif');
  shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=vJcSkinFinish.y;\n#ifdef USE_MAP\nif(vJcSkinStripGlow>1.5&&vJcSkinFinish.y<0.25)metalnessFactor=0.02*jcBenchmarkGlass(sampledDiffuseColor.rgb);\n#endif');
  if(!roof){
   const finish=`\n#ifdef USE_MAP\nif(vJcSkinMask>0.5&&vJcSkinFinish.w>0.5&&!(vJcSkinStripGlow>1.5&&vJcSkinFinish.y<0.25)){\nroughnessFactor=jcCityFacadeRoughness(sampledDiffuseColor.rgb,roughnessFactor);\nmetalnessFactor*=mix(0.15,1.0,jcCityFacadeGlass(sampledDiffuseColor.rgb));\n}\n#endif\n`;
   // Both finish factors exist after the metalness chunk. No new texture reads,
   // vertex attributes, instances or geometry are added to the far renderer.
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',finish+'#include <lights_physical_fragment>');
  }
 };
 material.customProgramCacheKey=()=>`jc-proxy-skins-finish-v2-${roof?'roof':'walls'}-home-frontage-v1`;
 return material;
}
