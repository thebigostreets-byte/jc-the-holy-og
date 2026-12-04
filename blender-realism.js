// Five window bays and three floors in the generated Blender facade.
// Sizes are plausible construction dimensions, not a surveyed reconstruction.
export const BLENDER_FACADE_METRES=Object.freeze({width:18,height:10.5,bays:5,floors:3});
export const realismEnabled=()=>new URLSearchParams(globalThis.location?.search||'').get('realism')==='1';
// Vegas is most recognizable after dark. Keep full PBR realism independent
// from the time of day; use ?day=1 when a daylight start is explicitly wanted.
export const initialDaylight=()=>new URLSearchParams(globalThis.location?.search||'').get('day')==='1';
const facadeGlowPalette=Object.freeze([0xffad63,0xffd46b,0x55d9ff,0xff67c7,0x98f5df,0xff8b61]);
const facadeTintPalette=Object.freeze([0xffffff,0xf4dfc7,0xd3e3e9,0xead9e3,0xdad8ed,0xe7dfc5]);
function facadePaletteIndex(buildingId){
 let hash=2166136261;for(const char of String(buildingId||''))hash=Math.imul(hash^char.charCodeAt(0),16777619);
 return hash>>>0;
}
export const blenderFacadeGlow=buildingId=>facadeGlowPalette[facadePaletteIndex(buildingId)%facadeGlowPalette.length];
export const blenderFacadeTint=buildingId=>facadeTintPalette[facadePaletteIndex(buildingId)%facadeTintPalette.length];
export function configureBlenderSurface(material,{wall=false}={}){
 material.userData.blenderSurface=wall?'wall':'roof';
 material.metalness=0;material.roughness=wall?.84:.9;
 if(!wall)return material;
 if(material.map){material.map.repeat.set(4/BLENDER_FACADE_METRES.width,4/BLENDER_FACADE_METRES.height);material.map.needsUpdate=true;}
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   #ifdef USE_MAP
    vec2 jcBay=fract(vMapUv*vec2(5.0,3.0));
    float jcPaneInterior=smoothstep(.24,.28,jcBay.x)*(1.0-smoothstep(.70,.74,jcBay.x))*smoothstep(.13,.18,jcBay.y)*(1.0-smoothstep(.77,.82,jcBay.y));
    float jcPhotoLight=dot(sampledDiffuseColor.rgb,vec3(.2126,.7152,.0722));
    float jcPane=jcPaneInterior*smoothstep(.008,.035,jcPhotoLight)*(1.0-smoothstep(.16,.36,jcPhotoLight));
    roughnessFactor=mix(.84,.24,jcPane);
   #endif`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   #ifdef USE_MAP
    vec2 jcRoom=floor(vMapUv*vec2(5.0,3.0));
    float jcOccupied=step(.55,fract(sin(dot(jcRoom,vec2(12.9898,78.233)))*43758.5453));
    totalEmissiveRadiance*=jcPane*jcOccupied;
   #else
    totalEmissiveRadiance*=0.0;
   #endif`);
 };
 material.customProgramCacheKey=()=> 'blender-metric-facade-v2';
 material.needsUpdate=true;return material;
}
export function setBlenderSurfaceLighting(material,night=false,glow=0xffd6a0,tint=null){
 if(!material?.userData?.blenderSurface)return false;
 material.emissiveMap=null;
 material.emissive.set(glow);
 material.emissiveIntensity=night&&material.userData.blenderSurface==='wall'?.62:0;
 if(tint!==null)material.color.set(tint);
 return true;
}
