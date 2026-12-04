import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from '../three.module.js';
import {buildingSurface} from '../physical-building-materials.js';
import {identityPalette} from '../building-identities.js';
import {isStripFacadeMaskTile} from '../city-play-zones.js';

const stripFacades=Array.from({length:6},(_,i)=>{const texture=new THREE.Texture();texture.name=`strip-resort-${i}`;return texture;});
for(const texture of stripFacades)Object.defineProperties(texture.userData,{daySurface:{value:texture},nightSurface:{value:texture}});
const photos=Array.from({length:6},()=>new THREE.Texture()),physical=Array.from({length:6},()=>new THREE.Texture());
const generated={stripFacades,homes:Array.from({length:4},()=>new THREE.Texture()),casino:new THREE.Texture(),residential:new THREE.Texture()};
const index=JSON.parse(readFileSync(new URL('../data/city-masks/index.json',import.meta.url)));
let covered=0;const slots=new Set();
for(const id of index.tiles){
 const tile=JSON.parse(gunzipSync(readFileSync(new URL(`../data/city-masks/${id}.json.gz`,import.meta.url))));
 for(const item of tile.m){
  const height=item[10];if(!isStripFacadeMaskTile(id)||height<5)continue;
  const surface=buildingSurface(item[0],height,photos,physical,null,generated,'strip', {stripTile:true,width:60,depth:30});
  if(item[0]==='NGA14-369223'){assert.equal(surface.map,null);assert.equal(surface.color,'#ffffff','the authored Holy Luxor uses a white surface');assert.equal(surface.imageMask,false);continue;}
  assert.ok(stripFacades.includes(surface.map),`${id}/${item[0]} should receive an inpainted resort mask`);
  assert.equal(surface.imageMask,true);assert.match(surface.skinKey,/^strip-resort-(0|1|3|4|5)$/,'generic towers must not use the pyramid-shaped cutout');
  assert.equal(surface.daySurface,surface.map,'each unique building paint retains its daylight facade');
  assert.equal(surface.nightSurface,surface.map,'each unique building paint retains its night facade while emissive panes stay separate');
  slots.add(surface.skinKey);covered++;
 }
}
assert.ok(covered>100,'coverage spans the Strip high-rise mask set');
assert.ok(slots.size>=5,'Strip facades retain multiple distinct image families');
assert.equal(isStripFacadeMaskTile('C14_R14'),false,'adjacent residential tiles stay outside the resort mask corridor');
assert.equal(isStripFacadeMaskTile('C15_R14'),true);
const neighborhood=buildingSurface('neighborhood-tower',55,photos,physical,null,generated,'home',{stripTile:false});
assert.ok(!stripFacades.includes(neighborhood.map),'tall buildings outside the Strip retain their district skin');
const home=buildingSurface('home-1',6,photos,physical,{name:'Single Family Home',category:'residential'},generated,'strip',{stripTile:true,width:18,depth:14});
assert.ok(!stripFacades.includes(home.map),'residential footprints keep their home facade while inside a Strip tile');
const luxor=buildingSurface('luxor-id',120,photos,physical,{name:'Luxor'},generated,'strip',{stripTile:false});
assert.equal(luxor.map,stripFacades[2]);assert.equal(luxor.skinKey,'strip-resort-2');assert.equal(luxor.imageMask,true);
assert.equal(luxor.daySurface,luxor.map);assert.equal(luxor.nightSurface,luxor.map);
const atlas=readFileSync(new URL('../facades/strip-resort-atlas-v1.webp',import.meta.url));
assert.equal(atlas.toString('ascii',0,4),'RIFF');assert.equal(atlas.toString('ascii',8,12),'WEBP');
assert.ok(atlas.includes(Buffer.from('ALPH')),'Luxor cutout atlas must contain a real WebP alpha plane');
const skinSource=readFileSync(new URL('../building-skin-library.js',import.meta.url),'utf8');
assert.doesNotMatch(skinSource,/fillStyle\s*=\s*['"]#aaa79f['"]/, 'proxy skin atlas must not flatten transparent cutout pixels');
const proxySource=readFileSync(new URL('../proxy-skin-material.js',import.meta.url),'utf8');
assert.match(proxySource,/alphaTest\s*:\s*\.16/,'distant proxy materials must discard pixels outside cutouts');
const packaged=JSON.parse(readFileSync(new URL('../scripts/public-assets.json',import.meta.url)));
assert.ok(packaged.includes('facades/strip-resort-atlas-v1.webp'),'new atlas must ship in the Site asset package');
console.log(`PASS Strip inpainting masks: ${covered} Strip buildings, ${slots.size} facade families, landmark identity, neighborhood and home skin isolation.`);
