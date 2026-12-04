import * as THREE from './three.module.js';

export function createJcSurfaceReflection() {
  const uniforms = {
    jcMirrorCenter: {value:new THREE.Vector3()},
    jcMirrorSize: {value:new THREE.Vector2(1,1)},
    jcMirrorRegion: {value:new THREE.Vector4(0,0,1,1)},
    jcMirrorImage: {value:new THREE.Texture()},
    jcMirrorOpacity: {value:0}
  };
  return {
    update(player) {
      uniforms.jcMirrorOpacity.value=0;
      if (!player?.visible) return;
      const sprite=player.children.find(child=>child.isSprite&&child.name==='JC realistic player avatar');
      const map=sprite?.material.map;
      if (!map?.image) return;
      sprite.getWorldPosition(uniforms.jcMirrorCenter.value);
      uniforms.jcMirrorSize.value.set(sprite.scale.x,sprite.scale.y);
      uniforms.jcMirrorRegion.value.set(map.offset.x,map.offset.y,map.repeat.x,map.repeat.y);
      uniforms.jcMirrorImage.value=map;
      uniforms.jcMirrorOpacity.value=.48;
    },
    install(material) {
      const previous=material.onBeforeCompile, key=material.customProgramCacheKey();
      material.onBeforeCompile=function(shader,renderer) {
        previous.call(this,shader,renderer);
        Object.assign(shader.uniforms,uniforms);
        shader.vertexShader='varying vec3 vJcMirrorWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
vJcMirrorWorld=(modelMatrix*vec4(transformed,1.0)).xyz;`);
        shader.fragmentShader=`varying vec3 vJcMirrorWorld;
uniform vec3 jcMirrorCenter;
uniform vec2 jcMirrorSize;
uniform vec4 jcMirrorRegion;
uniform sampler2D jcMirrorImage;
uniform float jcMirrorOpacity;
`+shader.fragmentShader.replace('#include <opaque_fragment>',`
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
#include <opaque_fragment>`);
      };
      material.customProgramCacheKey=()=>key+':jc-player-mirror-v1';
    }
  };
}
