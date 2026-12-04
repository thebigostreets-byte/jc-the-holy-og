import * as THREE from './three.module.js';
const textureLoads=new Map(),defaultTextures=['casino','residential','asphalt','roof','entrance','sidewalk','bloodbay','obsidian','scarletspire','ashenkeep'];
const textureFiles={bloodbay:'./facades/landmark-blood-bay-red.webp',obsidian:'./facades/landmark-obsidian-pyramid.webp',scarletspire:'./facades/landmark-scarlet-spire.webp',ashenkeep:'./facades/landmark-ashen-keep.webp'};
function loadTexture(name){
 if(!textureLoads.has(name))textureLoads.set(name,(async()=>{
  try {
   const image=await new Promise((resolve,reject)=>{const im=new Image(),timer=setTimeout(()=>reject(Error('Texture timeout')),8000);im.onload=()=>{clearTimeout(timer);resolve(im);};im.onerror=()=>{clearTimeout(timer);reject(Error('Texture unavailable'));};im.src=textureFiles[name]||`./facades/generated-v2/${name}.webp`;});
   const map=new THREE.Texture(image);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=2;map.needsUpdate=true;return map;
  }catch{return null;}
 })());
 return textureLoads.get(name);
}
export function loadGeneratedMaterials(names=defaultTextures){
 return Promise.all(names.map(async name=>[name,await loadTexture(name)])).then(Object.fromEntries);
}
export function generatedBuildingKind(identity,height,shape={}){
 const name=identity?.name||'';
 // Preserve distinct real-property facade assignments. The casino repeat skin
 // is reserved for the game's fictional Holy Crown/Kingdom structures.
 if(/Holy Crown|Kingdom/i.test(name))return 'casino';
 // Keep low-rise residential roofs on their existing authored texture.
 const residential=/residential|single.family|townhome|apartment/i.test(identity?.category||'');
 const area=(shape.width||0)*(shape.depth||0),span=Math.max(shape.width||0,shape.depth||0);
 if((residential||!name)&&height>0&&height<=8&&(!area||(area>=35&&area<=700&&span<=45)))return 'residential';
 return null;
}
// Ground-floor doorway overlay follows wall UVs, leaving upper floors intact.
export function addCasinoEntrance(material,texture){
 if(!texture)return;
 material.onBeforeCompile=shader=>{
  shader.uniforms.jcEntrance={value:texture};
  shader.fragmentShader='uniform sampler2D jcEntrance;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
#ifdef USE_MAP
 if(vMapUv.y >= 0.0 && vMapUv.y < 0.1666667){
  vec4 entry=texture2D(jcEntrance,vec2(fract(vMapUv.x * 4.0),vMapUv.y * 6.0));
  diffuseColor.rgb=diffuse*entry.rgb;
 }
#endif`);
 };
 material.customProgramCacheKey=()=> 'jc-entrance-v2';
}
