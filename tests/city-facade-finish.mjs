import assert from 'node:assert/strict';
import vm from 'node:vm';
import * as THREE from '../three.module.js';
import {cityFacadeMaterialGLSL} from '../strip-benchmark-materials.js';
import {buildingSurface,installFacadeVariation} from '../physical-building-materials.js';
import {proxySkinMaterial} from '../proxy-skin-material.js';
// Evaluate the actual scalar GLSL equations, including sRGB-linear photo inputs.
// Shader assembly checks below do not substitute for a GPU compilation test.
const translated=cityFacadeMaterialGLSL.replace(/float (\w+)\(([^)]*)\)/g,(_,name,args)=>`function ${name}(${args.replace(/\b(?:float|vec3)\s+/g,'')})`).replace(/\bfloat\s+/g,'let ');
const math={max:Math.max,dot:(a,b)=>a.r*b.r+a.g*b.g+a.b*b.b,vec3:(r,g,b)=>({r,g,b}),mix:(a,b,t)=>a*(1-t)+b*t,smoothstep:(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);}};
const context=vm.createContext(math);vm.runInContext(translated,context);
const pane={r:.07,g:.095,b:.13},brick={r:.34,g:.10,b:.035},stone={r:.55,g:.53,b:.48},trim={r:.002,g:.002,b:.002};
assert(context.jcCityFacadeGlass(pane)>.6);
for(const p of [brick,stone,trim])assert(context.jcCityFacadeGlass(p)<.01,'warm brick, pale stone and black trim are not glass');
assert(context.jcCityFacadeRoughness(pane,.38)>=.58,'ordinary windows retain a subdued finish');
assert(context.jcCityFacadeRoughness(stone,.25)>=.85,'mirror casino masonry does not inherit the pane finish');
assert(context.jcCityFacadeRoughness(pane,.25)<.45,'authored casino mirror panes retain their smoother finish');
for(let n=0;n<=100;n++)for(const p of [pane,brick,stone,trim]){const r=context.jcCityFacadeRoughness(p,n/100);assert(r>=0&&r<=1&&Number.isFinite(r));}
const maps=Array.from({length:8},()=>new THREE.Texture());
const surface=buildingSurface('commercial-photo-finish',40,maps,[],null,{cityFacades:maps});
const material=new THREE.MeshStandardMaterial({map:surface.map});installFacadeVariation(material,surface);
const makeShader=()=>({uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader});
const near=makeShader();material.onBeforeCompile(near);
const farMaterial=proxySkinMaterial(THREE,{map:maps[0],emissiveMap:maps[1]}),far=makeShader();farMaterial.onBeforeCompile(far);
for(const shader of [near,far]){
 assert(shader.fragmentShader.includes(cityFacadeMaterialGLSL),'near and far use the same finish equations');
 assert(shader.fragmentShader.includes('jcCityFacadeRoughness(sampledDiffuseColor.rgb,roughnessFactor)'));
 const include=shader.fragmentShader.indexOf('#include <metalnessmap_fragment>');
 assert(include>=0&&include<shader.fragmentShader.lastIndexOf('metalnessFactor*=mix'),'metalness is declared before adjustment');
 assert(!shader.fragmentShader.includes('${'));
}
const roofMaterial=proxySkinMaterial(THREE,{map:maps[0],emissiveMap:maps[1]},true),roof=makeShader();roofMaterial.onBeforeCompile(roof);
assert(!roof.fragmentShader.includes(cityFacadeMaterialGLSL),'aerial roof photos keep their authored finish');
assert.equal((far.vertexShader.match(/attribute /g)||[]).length,6,'far material adds no vertex attributes');
assert.equal((far.fragmentShader.match(/texture2D\(map,/g)||[]).length,2,'one atlas sample plus the conditional home construction backing');
assert.match(far.fragmentShader,/if\(vJcHomeSurface\.z>0\.5\)\{[\s\S]*?jcHomeBacking=texture2D\(map,/,'the second sample belongs to home cutout backing');
assert(!cityFacadeMaterialGLSL.includes('texture2D'),'pane and stone finish equations do not add texture reads');
console.log('PASS photo-derived pane/stone finish equations, roof preservation, near/far parity, bounded roughness and unchanged atlas/attribute budget. GPU rendering unverified.');
