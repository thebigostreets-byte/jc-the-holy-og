import * as THREE from './three.module.js';
let atlas;
export function getVolumeAtlas(){
 if(atlas)return atlas;
 atlas=globalThis.document?new THREE.TextureLoader().load('./assets/volume-material-atlas.webp'):new THREE.Texture();
 atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;atlas.generateMipmaps=true;atlas.minFilter=THREE.LinearMipmapLinearFilter;
 return atlas;
}
// One 768px surface atlas shared by all bodies, vehicles and weapons.
export function surfaceMaterial(cell=0,color=0xffffff,{instanced=false,physical=false,pbr=false}={}){
 const mobile=!!globalThis.matchMedia?.('(pointer:coarse)').matches;
 const material=pbr?new THREE.MeshStandardMaterial({map:getVolumeAtlas(),color,metalness:cell===7?.92:cell===8?.88:0,roughness:cell===7?.24:cell===8?.29:.76}):physical&&!mobile?new THREE.MeshPhysicalMaterial({map:getVolumeAtlas(),color,metalness:0,roughness:.32,clearcoat:1,clearcoatRoughness:.16}):new THREE.MeshLambertMaterial({map:getVolumeAtlas(),color});
 material.userData.surfaceCell=cell;material.userData.bakedSurface=true;
 // Preserve fields used by vehicle theming without expensive physical shaders.
 if(!material.isMeshStandardMaterial){material.roughness=.7;material.metalness=.1;}
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>\n${instanced?'attribute float jcSurfaceCell;':''}\nvarying float vSurfaceCell;`).replace('#include <begin_vertex>',`#include <begin_vertex>\nvSurfaceCell=${instanced?'jcSurfaceCell':`${Number(cell).toFixed(1)}`};`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vSurfaceCell;').replace('#include <map_fragment>',`#ifdef USE_MAP\nvec2 surfaceUV=(vec2(mod(vSurfaceCell,3.),2.-floor(vSurfaceCell/3.))+.012+fract(vMapUv)*.976)/3.;\nvec4 sampledDiffuseColor=texture2D(map,surfaceUV);diffuseColor*=sampledDiffuseColor;\n#endif`);
 };
 if(pbr){
  const baseCompile=material.onBeforeCompile;
  material.onBeforeCompile=shader=>{
   baseCompile(shader);
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    #ifdef USE_MAP
    vec2 weaveUV=vMapUv*220.;
    vec2 footprint=fwidth(weaveUV);
    float weave=sin(weaveUV.x*6.283185)*sin(weaveUV.y*6.283185);
    float visibility=1.-smoothstep(.2,.8,max(footprint.x,footprint.y));
    roughnessFactor=clamp(roughnessFactor+weave*visibility*.065,.16,1.);
    #endif`);
  };
 }
 material.customProgramCacheKey=()=>`jc-volume-${instanced?'instance':cell}-${pbr?'micro-surface':'base'}`;
 return material;
}
