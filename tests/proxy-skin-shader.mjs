import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {proxySkinMaterial} from '../proxy-skin-material.js';

// Source checks against the shipped Three revision, not a GPU compile test.
function expand(source){
 return source.replace(/#include <([\w]+)>/g,(_,name)=>{
  assert.equal(typeof THREE.ShaderChunk[name],'string',`missing chunk ${name}`);
  return expand(THREE.ShaderChunk[name]);
 });
}
const map=new THREE.Texture(),emissiveMap=new THREE.Texture();
map.colorSpace=emissiveMap.colorSpace=THREE.SRGBColorSpace;
for(const roof of [false,true]){
 const material=proxySkinMaterial(THREE,{map,emissiveMap},roof);
 assert.equal(material.alphaTest,.16,'transparent resort cutouts must survive distant proxy rendering');
 const shader={vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
 material.onBeforeCompile(shader);
 const vertex=expand(shader.vertexShader),fragment=expand(shader.fragmentShader);
 assert.match(vertex,/vJcSkinRect=jcSkinRect/);
 assert.match(vertex,/vJcSkinFinish=jcSkinFinish/);
 assert.match(vertex,/vJcSkinMask=jcSkinMask/);
 assert.match(vertex,/vJcSkinSeed=jcSkinScale\.w/,'each building carries a stable independent night-light seed');
 assert.match(vertex,roof?/vJcSkinUv=vec2\(position.x/:/\*normal.z-.*\*normal.x/);
 assert.match(fragment,/mix\(fract\(vJcSkinUv\),clamp\(vJcSkinUv,0\.0,1\.0\),vJcSkinMask\)\*vJcSkinRect.zw/);
 assert.equal((fragment.match(/vec4 sampledDiffuseColor=/g)||[]).length,1);
 assert.ok(fragment.indexOf('float roughnessFactor = roughness')<fragment.indexOf('roughnessFactor=vJcSkinFinish.x'));
 assert.ok(fragment.indexOf('float metalnessFactor = metalness')<fragment.indexOf('metalnessFactor=vJcSkinFinish.y'));
 assert.match(fragment,/totalEmissiveRadiance\*=texture2D\(emissiveMap/);
 assert.match(fragment,/float jcNightOccupied=step\(0\.18,jcNightHash\)/,'distant facade windows vary deterministically per building');
 assert.match(fragment,/totalEmissiveRadiance\+=sampledDiffuseColor\.rgb\*mix\(mix\(0\.09,0\.46,clamp\(vJcSkinStripGlow,0\.0,1\.0\)\),0\.04,step\(1\.5,vJcSkinStripGlow\)\)\*vJcSkinMask\*vJcSkinFinish.w/,'distant photo facades retain a restrained visibility lift');
 // r160 decodes sRGB textures at upload/sampling, not with legacy GLSL helpers.
 assert.doesNotMatch(fragment,/mapTexelToLinear|emissiveMapTexelToLinear/);
 assert.equal(material.map,map);assert.equal(material.emissiveMap,emissiveMap);
 assert.equal(material.emissiveIntensity,1);
 material.dispose();
}
assert.notEqual(proxySkinMaterial(THREE,{map},true).customProgramCacheKey(),proxySkinMaterial(THREE,{map},false).customProgramCacheKey());
for(const atlas of [null,{map}]){
 const material=proxySkinMaterial(THREE,atlas);
 assert.equal(material.emissiveIntensity,0,'missing emission atlas must not illuminate every surface');
 assert.equal(material.emissive.getHex(),0,'later intensity changes cannot enable white fallback emission');
 material.dispose();
}
console.log('PASS: proxy shader substitutions expand against Three r160; roof/wall paths and missing emission fallback checked (CPU/source only).');
