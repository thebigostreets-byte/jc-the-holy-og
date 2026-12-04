import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createCharacter3D} from '../jc-character3d.js';
import {installCharacterSurfaceMask} from '../character-surface-mask.js';
import {maskedPoseSheets} from '../jc-masked-poses.js';
import {validateRigSpriteSpec} from '../jc-rig-sprites.js';
import {RIG_SPRITE_INDICES} from '../jc-rig-sprite-baker.js';
assert.equal(RIG_SPRITE_INDICES.length,67);
for(const faction of ['jc','satan']){
 const body=createCharacter3D({faction,player:true}),api=body.userData.character,materials=new Map();
 body.traverse(o=>{if(o.isMesh)materials.set(o.material,{map:o.material.map,color:o.material.color.clone(),transparent:o.material.transparent});});
 const texture=new THREE.Texture({width:1024,height:768}),frame={index:55,texture,offset:[0,2/3],repeat:[.25,1/3],footInset:6/256};
 api.setPose(55,1,0,1000,false);assert.ok(api.setSurfaceFrame(frame,{view:'rear',facing:1}));
 const mask=installCharacterSurfaceMask(body);assert.equal(mask,body.userData.surfaceMask);assert.equal(mask.uniforms.jcPaintStrength.value,1);assert.equal(mask.uniforms.jcPaintSign.value,-1);
 for(const [material,original]of materials){
  assert.equal(material.map,original.map);assert.ok(material.color.equals(original.color));assert.equal(material.transparent,original.transparent);
  const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};material.onBeforeCompile(shader,{});
  assert.equal(shader.uniforms.jcPaintAtlas,mask.uniforms.jcPaintAtlas);assert.ok(shader.vertexShader.includes('jcPaintInverse*modelMatrix'));assert.ok(shader.fragmentShader.includes('authoredPaint.a*inside*jcPaintStrength'));assert.ok(shader.fragmentShader.includes('jcPaintRect.xy+jcPaintRect.zw-jcPaintInset'));
  assert.ok(material.customProgramCacheKey().includes('jc-surface-paint-v1'));
 }
 assert.ok(mask.uniforms.jcPaintFit.value.toArray().every(Number.isFinite));assert.ok(mask.uniforms.jcPaintFit.value.z>2);
 const originalOffset=texture.offset.clone(),originalRepeat=texture.repeat.clone();api.setSurfaceFrame(frame,{view:'front',facing:0});assert.equal(mask.uniforms.jcPaintStrength.value,0);assert.equal(mask.uniforms.jcPaintSign.value,1);assert.ok(texture.offset.equals(originalOffset));assert.ok(texture.repeat.equals(originalRepeat));
 api.setSurfaceFrame(frame,{view:'rear',facing:1});body.position.set(10,20,30);api.setSurfaceFrame(frame,{view:'rear',facing:1});assert.ok(new THREE.Vector3(10,20,30).applyMatrix4(mask.uniforms.jcPaintInverse.value).length()<1e-9,'world motion cannot slide projected paint');
 api.clearSurfaceFrame();assert.equal(mask.uniforms.jcPaintStrength.value,0);assert.equal(body.visible,true);assert.equal(body.children.some(c=>c.isSprite),false);
 for(let pose=0;pose<67;pose++){api.setPose(pose,2,5,1000,false);api.setSurfaceFrame({...frame,index:pose},{view:'rear',facing:1});assert.ok(mask.uniforms.jcPaintFit.value.toArray().every(Number.isFinite));}
 body.userData.dispose();assert.equal(body.userData.surfaceMask,undefined);
 const sheets=maskedPoseSheets(faction);for(let pose=55;pose<67;pose++)assert.ok(sheets.some(s=>s.indices.includes(pose)),faction+' combat '+pose);
}
for(const count of [55,67]){const columns=8,rows=Math.ceil(count/8),frames=Array.from({length:count},(_,i)=>({index:i,offset:[i%8/8,1-(Math.floor(i/8)+1)/rows],repeat:[1/8,1/rows]})),spec={faction:'satan',view:'rear',cell:256,columns,rows,frames};assert.equal(validateRigSpriteSpec(spec,'satan','rear'),spec);assert.throws(()=>validateRigSpriteSpec({...spec,frames:frames.slice(1)},'satan','rear'));}
console.log('PASS authored paint on existing 3D meshes, preserved physical materials/alpha fallback, independent atlas sampling, side fade, motion stability, 67 pose projections and legacy/current rig metadata.');
