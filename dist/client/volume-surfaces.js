var u=Object.defineProperty;var f=(a,n)=>u(a,"name",{value:n,configurable:!0});import*as t from"./three.module.js";let r;export function getVolumeAtlas(){return r||(r=globalThis.document?new t.TextureLoader().load("./assets/volume-material-atlas.webp"):new t.Texture,r.colorSpace=t.SRGBColorSpace,r.anisotropy=4,r.generateMipmaps=!0,r.minFilter=t.LinearMipmapLinearFilter,r)}f(getVolumeAtlas,"getVolumeAtlas");export function surfaceMaterial(a=0,n=16777215,{instanced:i=!1,physical:c=!1,pbr:l=!1}={}){const m=!!globalThis.matchMedia?.("(pointer:coarse)").matches,e=l?new t.MeshStandardMaterial({map:getVolumeAtlas(),color:n,metalness:a===7?.92:a===8?.88:0,roughness:a===7?.24:a===8?.29:.76}):c&&!m?new t.MeshPhysicalMaterial({map:getVolumeAtlas(),color:n,metalness:0,roughness:.32,clearcoat:1,clearcoatRoughness:.16}):new t.MeshLambertMaterial({map:getVolumeAtlas(),color:n});if(e.userData.surfaceCell=a,e.userData.bakedSurface=!0,e.isMeshStandardMaterial||(e.roughness=.7,e.metalness=.1),e.onBeforeCompile=o=>{o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
${i?"attribute float jcSurfaceCell;":""}
varying float vSurfaceCell;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vSurfaceCell=${i?"jcSurfaceCell":`${Number(a).toFixed(1)}`};`),o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
varying float vSurfaceCell;`).replace("#include <map_fragment>",`#ifdef USE_MAP
vec2 surfaceUV=(vec2(mod(vSurfaceCell,3.),2.-floor(vSurfaceCell/3.))+.012+fract(vMapUv)*.976)/3.;
vec4 sampledDiffuseColor=texture2D(map,surfaceUV);diffuseColor*=sampledDiffuseColor;
#endif`)},l){const o=e.onBeforeCompile;e.onBeforeCompile=s=>{o(s),s.fragmentShader=s.fragmentShader.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
    #ifdef USE_MAP
    vec2 weaveUV=vMapUv*220.;
    vec2 footprint=fwidth(weaveUV);
    float weave=sin(weaveUV.x*6.283185)*sin(weaveUV.y*6.283185);
    float visibility=1.-smoothstep(.2,.8,max(footprint.x,footprint.y));
    roughnessFactor=clamp(roughnessFactor+weave*visibility*.065,.16,1.);
    #endif`)}}return e.customProgramCacheKey=()=>`jc-volume-${i?"instance":a}-${l?"micro-surface":"base"}`,e}f(surfaceMaterial,"surfaceMaterial");
