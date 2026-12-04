import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {brotliDecompressSync} from 'node:zlib';
import * as THREE from '../three.module.js';
import * as materials from '../physical-building-materials.js';
import {cloneBuildingMaterial} from '../map-materials.js';
import {addCasinoEntrance} from '../generated-materials.js';
const {buildingSurface,installFacadeVariation}=materials;
assert.equal(typeof installFacadeVariation,'function','appearance recipes must affect the rendered shader');
const photos=Array.from({length:6},()=>new THREE.Texture());
const physical=Array.from({length:6},()=>new THREE.Texture());
const generated={residential:new THREE.Texture(),casino:new THREE.Texture()};
const shared=new Set([...photos,...physical,...Object.values(generated)]);
const identities=JSON.parse(readFileSync(new URL('../data/building-identities.json',import.meta.url))).buildings;
// Include only values used by rendering. A different building ID/signature alone
// cannot count as a different appearance, and geometry cannot hide repeat skins.
function appearanceKey(surface){
 const copy={...surface,map:[...shared].indexOf(surface.map)};
 delete copy.signature;delete copy.id;delete copy.buildingId;
 if(copy.variation)copy.variation={...copy.variation,seed:copy.variation.seed.map(Math.fround)};
 return JSON.stringify(copy);
}
let buildings=0,duplicates=0;const ids=new Set(),recipes=new Set(),maps=new Set();
for(const name of readdirSync(new URL('../tiles/',import.meta.url)).filter(name=>name.endsWith('.glb.br')).sort()){
 const data=brotliDecompressSync(readFileSync(new URL('../tiles/'+name,import.meta.url)));
 const tile=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));
 for(const node of tile.nodes||[]){
  const id=node.extras?.buildingId;if(!id||ids.has(id))continue;ids.add(id);
  const surface=buildingSurface(id,node.extras.heightMetres,photos,physical,identities[id],generated);
  if(id==='NGA14-369223'){assert.equal(surface.map,null);assert.notEqual(surface.color,'#ffffff');}else assert.ok(shared.has(surface.map),'each textured building reuses the bounded shared texture library');
  if(surface.map)maps.add(surface.map);const key=appearanceKey(surface);if(recipes.has(key))duplicates++;recipes.add(key);buildings++;
  if(buildings%1009===0)assert.deepEqual(surface,buildingSurface(id,node.extras.heightMetres,photos,physical,identities[id],generated),'appearance survives unload/reload');
 }
}
assert.ok(buildings>500000,'audit covers the actual city, not a small generated sample');
assert.equal(duplicates,0,'different actual buildings must have different render recipes');
assert.ok(maps.size<=shared.size,'uniqueness must not allocate a bitmap per building');
const sameHeight=new Set();for(let i=0;i<100000;i++)sameHeight.add(appearanceKey(buildingSurface('same-height-'+i,18,photos,physical)));
assert.equal(sameHeight.size,100000,'appearance uniqueness is independent of building height');
for(const [height,identity]of [[5,null],[40,{name:'Holy Crown Hotel'}]]){
 const styles=new Set();for(let i=0;i<256;i++)styles.add(appearanceKey(buildingSurface('generated-'+i,height,photos,physical,identity,generated)));
 assert.equal(styles.size,256,'generated material overrides retain per-building appearance');
}
const surfaceA=buildingSurface('render-test-a',40,photos,physical);
const surfaceB=buildingSurface('render-test-b',40,photos,physical);
const materialA=new THREE.MeshStandardMaterial({map:surfaceA.map});
const materialB=new THREE.MeshStandardMaterial({map:surfaceB.map});
installFacadeVariation(materialA,surfaceA);installFacadeVariation(materialB,surfaceB);
assert.equal(materialA.customProgramCacheKey(),materialB.customProgramCacheKey(),'per-building seeds do not compile a unique GPU program');
function compile(material){
 const shader={uniforms:{},fragmentShader:THREE.ShaderLib.standard.fragmentShader};
 material.onBeforeCompile(shader,{});return shader;
}
const shaderA=compile(materialA),shaderB=compile(materialB);
assert.notDeepEqual(shaderA.uniforms.jcFacadeLayout.value.toArray().map(Math.fround),shaderB.uniforms.jcFacadeLayout.value.toArray().map(Math.fround),'different buildings send different representable GPU uniforms');
assert.equal(shaderA.fragmentShader,shaderB.fragmentShader,'building recipes share GLSL source');
assert.match(shaderA.fragmentShader,/diffuseColor\.rgb\*=.*jcFacadeWear/,'recipe changes visible facade shading');
assert.match(shaderA.fragmentShader,/totalEmissiveRadiance\*=jcOccupied/,'recipe changes night window occupancy');
assert.equal(shaderA.uniforms.jcFacadeWear.value.y,surfaceA.variation.occupancy);
const copy=cloneBuildingMaterial(materialA),copyShader=compile(copy);
assert.equal(copy.map,materialA.map,'editing keeps shared texture ownership');
assert.equal(copy.customProgramCacheKey(),materialA.customProgramCacheKey());
assert.deepEqual(copyShader.uniforms.jcFacadeLayout.value,shaderA.uniforms.jcFacadeLayout.value,'edited/cloned materials retain unique layout');
const entrance=new THREE.Texture(),casino=new THREE.MeshStandardMaterial({map:generated.casino});
addCasinoEntrance(casino,entrance);installFacadeVariation(casino,buildingSurface('holy-crown',40,photos,physical,{name:'Holy Crown'},generated));
const casinoShader=compile(casino);assert.equal(casinoShader.uniforms.jcEntrance.value,entrance,'facade variation preserves ground-floor entrance shader');
assert.match(casinoShader.fragmentShader,/texture2D\(jcEntrance/);assert.ok(casinoShader.uniforms.jcFacadeLayout);
const landmarks=['666','Bellagio','Paris Las Vegas','Caesars Palace','New York-New York','Luxor'];
landmarks.forEach((name,index)=>assert.equal(buildingSurface('hero-'+index,50,photos,physical,{name}).map,photos[index],'hero properties retain authored facade family'));
const newlyMapped=['Planet Hollywood Casino & Resort','The Cromwell Las Vegas','Horseshoe Las Vegas Hotel & Casino','Excalibur Hotel - Casino','Mirage Hotel & Casino','Treasure Island Hotel & Casino','Resorts World Las Vegas','Fontainebleau Las Vegas','Sahara Las Vegas','Circus Circus Hotel & Casino','The Strat Hotel Casino Tower','Psalms Place'];
for(const name of newlyMapped){
 const skin=buildingSurface('mapped-'+name,60,photos,physical,{name},generated);
 assert.ok(skin.skinKey.includes('-')&&!skin.skinKey.startsWith('photo-')&&!skin.skinKey.startsWith('physical-'),`${name} receives a named landmark skin`);
 assert.ok(photos.includes(skin.map),`${name} uses one of the shared photo facade maps`);
}
const matchedFamilies=new Set(newlyMapped.map(name=>buildingSurface('mapped-'+name,60,photos,physical,{name},generated).skinKey));
assert.ok(matchedFamilies.size>=10,'named resorts retain distinct authored skin families');
console.log(JSON.stringify({buildings,duplicateRecipes:duplicates,sharedTextureCount:maps.size,sameHeightUnique:sameHeight.size}));
