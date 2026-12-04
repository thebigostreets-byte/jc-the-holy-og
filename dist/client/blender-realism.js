var r=Object.defineProperty;var c=(e,t)=>r(e,"name",{value:t,configurable:!0});export const BLENDER_FACADE_METRES=Object.freeze({width:18,height:10.5,bays:5,floors:3}),realismEnabled=c(()=>new URLSearchParams(globalThis.location?.search||"").get("realism")==="1","realismEnabled"),initialDaylight=c(()=>new URLSearchParams(globalThis.location?.search||"").get("day")==="1","initialDaylight");const n=Object.freeze([16756067,16766059,5626367,16738247,10024415,16747361]),f=Object.freeze([16777215,16048071,13886441,15391203,14342381,15196101]);function s(e){let t=2166136261;for(const o of String(e||""))t=Math.imul(t^o.charCodeAt(0),16777619);return t>>>0}c(s,"facadePaletteIndex");export const blenderFacadeGlow=c(e=>n[s(e)%n.length],"blenderFacadeGlow"),blenderFacadeTint=c(e=>f[s(e)%f.length],"blenderFacadeTint");export function configureBlenderSurface(e,{wall:t=!1}={}){return e.userData.blenderSurface=t?"wall":"roof",e.metalness=0,e.roughness=t?.84:.9,t&&(e.map&&(e.map.repeat.set(4/BLENDER_FACADE_METRES.width,4/BLENDER_FACADE_METRES.height),e.map.needsUpdate=!0),e.onBeforeCompile=o=>{o.fragmentShader=o.fragmentShader.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
   #ifdef USE_MAP
    vec2 jcBay=fract(vMapUv*vec2(5.0,3.0));
    float jcPaneInterior=smoothstep(.24,.28,jcBay.x)*(1.0-smoothstep(.70,.74,jcBay.x))*smoothstep(.13,.18,jcBay.y)*(1.0-smoothstep(.77,.82,jcBay.y));
    float jcPhotoLight=dot(sampledDiffuseColor.rgb,vec3(.2126,.7152,.0722));
    float jcPane=jcPaneInterior*smoothstep(.008,.035,jcPhotoLight)*(1.0-smoothstep(.16,.36,jcPhotoLight));
    roughnessFactor=mix(.84,.24,jcPane);
   #endif`),o.fragmentShader=o.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
   #ifdef USE_MAP
    vec2 jcRoom=floor(vMapUv*vec2(5.0,3.0));
    float jcOccupied=step(.55,fract(sin(dot(jcRoom,vec2(12.9898,78.233)))*43758.5453));
    totalEmissiveRadiance*=jcPane*jcOccupied;
   #else
    totalEmissiveRadiance*=0.0;
   #endif`)},e.customProgramCacheKey=()=>"blender-metric-facade-v2",e.needsUpdate=!0),e}c(configureBlenderSurface,"configureBlenderSurface");export function setBlenderSurfaceLighting(e,t=!1,o=16766624,a=null){return e?.userData?.blenderSurface?(e.emissiveMap=null,e.emissive.set(o),e.emissiveIntensity=t&&e.userData.blenderSurface==="wall"?.62:0,a!==null&&e.color.set(a),!0):!1}c(setBlenderSurfaceLighting,"setBlenderSurfaceLighting");
