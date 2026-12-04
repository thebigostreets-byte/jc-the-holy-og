import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../three.module.js';
import {graphicsProfile,createPlayerGrounding} from '../hd-quality.js';

for(const mobile of [true,false])for(const quality of ['hd','balanced','performance']) {
  const profile=graphicsProfile({mobile,quality,dpr:3,width:3840,height:2160});
  assert(profile.initialDpr>0&&profile.minimumDpr<=profile.maximumDpr);
  const budget=quality==='performance'?1000000:quality==='hd'?(mobile?3000000:6000000):(mobile?1600000:3500000);
  assert(profile.initialDpr**2*3840*2160<=budget+1,'large screens stay inside the pixel budget');
}
assert(graphicsProfile({quality:'hd',dpr:2}).initialDpr>graphicsProfile({quality:'performance',dpr:2}).initialDpr);
const lightPhone=graphicsProfile({mobile:true,quality:'performance',dpr:3,width:390,height:844});assert(lightPhone.maximumDpr<=.85&&lightPhone.textureSize===512&&lightPhone.anisotropy===2,'lightweight phone 3D uses a sub-1 DPR, smaller textures, and low anisotropy');
const iphoneLaunch=fs.readFileSync(new URL('../map.html',import.meta.url),'utf8');assert.match(iphoneLaunch,/query\.set\('quality','hd'\)/,'iPhone starts at mobile HD quality while city loading stays streamed');
const loader=fs.readFileSync(new URL('../device-loader.js',import.meta.url),'utf8'),scaleStart=loader.indexOf('function applyRendererScale()'),scaleEnd=loader.indexOf('\n}',scaleStart)+2,scaleContext=vm.createContext({window:{JC_RENDER_SCALE:1.5,JC_MAX_RENDER_DPR:1.1,JC_RENDERER:{setPixelRatio(value){this.value=value;}}},devicePixelRatio:3});vm.runInContext(loader.slice(scaleStart,scaleEnd),scaleContext);scaleContext.applyRendererScale();assert.equal(scaleContext.window.JC_RENDERER.value,1.1,'boot profile scale cannot exceed the measured pixel budget on a high-DPI display');
const scene=new THREE.Scene(),grounding=createPlayerGrounding(scene),shadow=scene.children[0];
grounding.update(new THREE.Vector3(10,100,20),100);assert(shadow.visible);assert.equal(shadow.position.y,100.035);
const grounded=shadow.material.uniforms.opacity.value;
grounding.update(new THREE.Vector3(10,110,20),100);assert(shadow.material.uniforms.opacity.value<grounded);
grounding.update(new THREE.Vector3(10,130,20),100);assert(!shadow.visible);
grounding.update(new THREE.Vector3(),NaN);assert(!shadow.visible);
grounding.dispose();assert.equal(scene.children.length,0);
const softwareScene=new THREE.Scene(),softwareGrounding=createPlayerGrounding(softwareScene,{softwareRenderer:true});
softwareGrounding.update(new THREE.Vector3(),0);softwareGrounding.dispose();assert.equal(softwareScene.children.length,0,'Canvas2D fallback skips its unsupported soft-shadow shader instead of drawing a white square');
console.log('PASS: HD resolution budgets, quality choices, terrain contact, altitude fade, cleanup');
