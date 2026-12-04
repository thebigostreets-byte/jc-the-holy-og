import * as THREE from './three.module.js';

// The eight image cells are arranged left-to-right, top-to-bottom: glass,
// hotel, commercial, civic, storefront, house, apartments, roof. The last
// cell is intentionally unused: real roof geometry retains its own material.
export const DISTANT_MIRAGE_URL='./assets/generated/vegas-distant-mirage-v1.webp';

async function loadDefaultTexture(url){
 if(typeof document==='undefined')return null;
 return new THREE.TextureLoader().loadAsync(url);
}

function prepareTexture(texture,game){
 if(!texture?.isTexture)throw Error('Distant facade image is unavailable');
 const width=texture.image?.width,height=texture.image?.height;
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<4||height<2)throw Error('Distant facade image has invalid dimensions');
 const deviceLimit=Number(game.renderer?.capabilities?.maxTextureSize)||1024;
 const limit=Math.max(1,Math.min(deviceLimit,game.lowGpu||game.mobileMap?512:1024));
 if(Math.max(width,height)>limit&&typeof document!=='undefined'){
  const canvas=document.createElement('canvas'),ratio=limit/Math.max(width,height);
  canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio));
  const context=canvas.getContext('2d');if(!context)throw Error('Distant facade image could not be resized');
  context.drawImage(texture.image,0,0,canvas.width,canvas.height);texture.image=canvas;
 }
 texture.colorSpace=THREE.SRGBColorSpace;texture.flipY=true;
 texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;
 const w=texture.image.width,h=texture.image.height,powerOfTwo=n=>Number.isInteger(n)&&n>0&&(n&(n-1))===0;
 texture.generateMipmaps=!!game.renderer?.capabilities?.isWebGL2||(powerOfTwo(w)&&powerOfTwo(h));
 texture.minFilter=texture.generateMipmaps?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;
 texture.anisotropy=Math.min(2,game.renderer?.capabilities?.getMaxAnisotropy?.()||1);texture.needsUpdate=true;
 return texture;
}

// Shade the existing instanced wall batch only. This never adds geometry,
// changes instance transforms, modifies alpha/depth, or replaces roof skins.
export function createDistantMirage(walls,game,{loadTexture=loadDefaultTexture}={}){
 const uniforms={map:{value:null},ready:{value:0}};
 let status='unavailable',texture=null,disposed=false;
 const varyings=game.renderer?.capabilities?.maxVaryings;
 // The existing detailed material already uses several varyings; preserve
 // the fallback renderer on devices that expose only the WebGL minimum.
 if(game.renderer?.isCPURenderer||Number.isFinite(varyings)&&varyings<12||!walls?.isInstancedMesh||!walls.material?.userData?.skinAtlas){status='unsupported';return {stats:()=>({status}),dispose(){}};}
 const material=walls.material,compile=material.onBeforeCompile,key=material.customProgramCacheKey;
 material.onBeforeCompile=function(shader,...args){
  compile.call(this,shader,...args);
  shader.uniforms ||= {};shader.uniforms.jcMirageMap=uniforms.map;shader.uniforms.jcMirageReady=uniforms.ready;
  shader.vertexShader=`varying vec4 vJcMirage;\n`+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vec3 jcMirageCenter=(modelMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0)).xyz;
float jcMirageHeight=length(instanceMatrix[1].xyz);
float jcMirageFootprint=max(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
float jcMirageSeed=fract(abs(dot(instanceMatrix[3].xz,vec2(0.1031,0.11369))));
float jcMirageCell=jcMirageHeight>=60.0?(jcMirageSeed<0.5?0.0:1.0):jcMirageHeight>=24.0?(jcMirageSeed<0.5?1.0:6.0):jcMirageHeight>=10.0?(jcMirageSeed<0.33?2.0:jcMirageSeed<0.66?3.0:6.0):(jcMirageFootprint>=28.0?4.0:5.0);
vec2 jcMirageFace=vec2(position.x*normal.z-position.z*normal.x+0.5,position.y+0.5);
float jcMirageFade=smoothstep(650.0,1600.0,length(cameraPosition.xz-jcMirageCenter.xz));
vJcMirage=vec4(jcMirageFace,jcMirageCell,jcMirageFade);`);
  shader.fragmentShader=`uniform sampler2D jcMirageMap;\nuniform float jcMirageReady;\nvarying vec4 vJcMirage;\n`+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('vec4 sampledDiffuseColor=texture2D(map,jcSkinUv);',`vec4 sampledDiffuseColor=texture2D(map,jcSkinUv);
if(jcMirageReady>0.5&&vJcMirage.w>0.001){
 vec2 jcMirageCell=vec2(mod(vJcMirage.z,4.0),1.0-floor(vJcMirage.z/4.0));
 vec2 jcMirageUv=(jcMirageCell+clamp(vJcMirage.xy,vec2(0.015),vec2(0.985)))/vec2(4.0,2.0);
 sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,texture2D(jcMirageMap,jcMirageUv).rgb,0.72*vJcMirage.w);
}`);
 };
 material.customProgramCacheKey=function(){return key.call(this)+'-distant-mirage-v1';};
 status='loading';
 Promise.resolve().then(()=>loadTexture(DISTANT_MIRAGE_URL)).then(value=>{
  if(!value){if(!disposed)status='unavailable';return;}
  if(disposed){value.dispose?.();return;}
  try{texture=prepareTexture(value,game);}catch(error){value.dispose?.();throw error;}
  uniforms.map.value=texture;uniforms.ready.value=1;status='ready';
 }).catch(()=>{if(!disposed)status='unavailable';});
 return {stats:()=>({status}),dispose(){disposed=true;uniforms.ready.value=0;uniforms.map.value=null;texture?.dispose();texture=null;status='disposed';}};
}
