var l=Object.defineProperty;var t=(r,e)=>l(r,"name",{value:e,configurable:!0});import*as a from"./three.module.js";export function createJcSurfaceReflection(){const r={jcMirrorCenter:{value:new a.Vector3},jcMirrorSize:{value:new a.Vector2(1,1)},jcMirrorRegion:{value:new a.Vector4(0,0,1,1)},jcMirrorImage:{value:new a.Texture},jcMirrorOpacity:{value:0}};return{update(e){if(r.jcMirrorOpacity.value=0,!e?.visible)return;const c=e.children.find(o=>o.isSprite&&o.name==="JC realistic player avatar"),i=c?.material.map;i?.image&&(c.getWorldPosition(r.jcMirrorCenter.value),r.jcMirrorSize.value.set(c.scale.x,c.scale.y),r.jcMirrorRegion.value.set(i.offset.x,i.offset.y,i.repeat.x,i.repeat.y),r.jcMirrorImage.value=i,r.jcMirrorOpacity.value=.48)},install(e){const c=e.onBeforeCompile,i=e.customProgramCacheKey();e.onBeforeCompile=function(o,n){c.call(this,o,n),Object.assign(o.uniforms,r),o.vertexShader=`varying vec3 vJcMirrorWorld;
`+o.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
vJcMirrorWorld=(modelMatrix*vec4(transformed,1.0)).xyz;`),o.fragmentShader=`varying vec3 vJcMirrorWorld;
uniform vec3 jcMirrorCenter;
uniform vec2 jcMirrorSize;
uniform vec4 jcMirrorRegion;
uniform sampler2D jcMirrorImage;
uniform float jcMirrorOpacity;
`+o.fragmentShader.replace("#include <opaque_fragment>",`
if(jcMirrorOpacity>0.0){
  vec3 n=normalize(inverseTransformDirection(normal,viewMatrix));
  vec3 delta=jcMirrorCenter-vJcMirrorWorld;
  float distanceToPlayer=length(delta);
  if(distanceToPlayer<22.0 && abs(n.y)<0.72){
    vec3 ray=reflect(normalize(vJcMirrorWorld-cameraPosition),n);
    vec3 face=normalize(vec3(n.x,0.0,n.z));
    float denom=dot(ray,face);
    float t=dot(delta,face)/max(0.001,denom);
    if(denom>0.01 && t>0.0 && t<30.0){
      vec3 hit=ray*t-delta;
      vec2 uv=vec2(-dot(hit,cross(vec3(0.0,1.0,0.0),face)),hit.y)/jcMirrorSize+0.5;
      if(all(greaterThanEqual(uv,vec2(0.0))) && all(lessThanEqual(uv,vec2(1.0)))){
        vec4 jc=texture2D(jcMirrorImage,jcMirrorRegion.xy+uv*jcMirrorRegion.zw);
        float fade=1.0-smoothstep(7.0,22.0,distanceToPlayer);
        outgoingLight=mix(outgoingLight,jc.rgb,jc.a*jcMirrorOpacity*fade);
      }
    }
  }
}
#include <opaque_fragment>`)},e.customProgramCacheKey=()=>i+":jc-player-mirror-v1"}}}t(createJcSurfaceReflection,"createJcSurfaceReflection");
