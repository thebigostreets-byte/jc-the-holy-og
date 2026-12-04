import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {buildingSurface} from '../physical-building-materials.js';
import {stripCorridorAt,STRIP_SEGMENTS} from '../strip-corridor-v290.js';
import {landmarkSurface} from '../landmark-surfaces.js';
const require=createRequire(import.meta.url),canvas=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/@napi-rs/canvas');
globalThis.Image=class extends canvas.Image{set src(value){super.src=value.split('?')[0];}};
globalThis.document={createElement:()=>canvas.createCanvas(1,1)};globalThis.matchMedia=()=>({matches:true});
globalThis.fetch=async path=>({ok:true,json:async()=>JSON.parse(readFileSync(path.split('?')[0],'utf8'))});
const {loadBuildingSkinLibrary}=await import('../building-skin-library.js');
const library=await loadBuildingSkinLibrary();assert.equal(await loadBuildingSkinLibrary(),library);
assert.equal(library.photos.length,6);assert.equal(library.generated.stripPaintedFacades.length,6);
assert.equal(library.generated.homes.length,4);assert.equal(library.generated.stripVariantFacades.length,6);assert.notEqual(library.generated.stripVariantFacades,library.photos);
for(const map of library.generated.stripVariantFacades)assert.ok(library.atlas.rects.has(map));
for(const key of ['infernal','infernalMural','infernalPodium']){const map=library.generated[key];assert.ok(map,`${key} image loaded`);assert.ok(Math.max(map.image.width,map.image.height)<=384);assert.ok(library.atlas.rects.has(map));assert.equal(map.generateMipmaps,false);assert.equal(map.wrapS,1001);}
const infernal=buildingSurface('NGA14-536631',100,library.photos,library.physical,{name:'666'},library.generated);
assert.equal(infernal.map,library.generated.infernal);assert.equal(infernal.imageMask,true);
const authored=landmarkSurface('NGA14-536631',{name:'tower',material:{name:'glass'}},library);assert.equal(authored.map,infernal.map);assert.equal(authored.maskType,'image');
for(const stop of STRIP_SEGMENTS)assert.ok(stripCorridorAt(stop.e,stop.n));
const manifest=JSON.parse(readFileSync('city-manifest.json','utf8')).manifest,index=JSON.parse(readFileSync('data/city-masks/index.json','utf8')),styles=new Set();let covered=0,homes=0;
for(const section of manifest.sections){
 if(!index.tiles.includes(section.id)||section.bounds[2]<663200||section.bounds[0]>666800||section.bounds[3]<3994000||section.bounds[1]>4002300)continue;
 const tile=JSON.parse(gunzipSync(readFileSync(`data/city-masks/${section.id}.json.gz`)));
 for(const item of tile.m){const e=section.bounds[0]+item[1]+(item[4]+item[7])/2,n=section.bounds[1]-item[3]-(item[6]+item[9])/2,strip=stripCorridorAt(e,n);if(!strip)continue;
  const shape={stripTile:true,stripStyle:strip.style,width:item[7]-item[4],depth:item[9]-item[6]},surface=buildingSurface(item[0],item[10],library.photos,library.physical,library.identities[item[0]],library.generated,'strip',shape);
  if(surface.homeStyle){assert.ok(library.generated.homes.includes(surface.map));homes++;}
  if(item[0]==='NGA14-369223'){assert.equal(surface.map,null);assert.notEqual(surface.color,'#ffffff','holy Luxor receives the city Hell palette without a dark bitmap');continue;}
  if(item[10]>=24&&!surface.homeStyle){assert.ok(surface.map,`mapped ${item[0]}`);assert.ok(library.atlas.rects.has(surface.map));styles.add(surface.skinKey);covered++;}
 }
}
assert.ok(covered>300);assert.ok(styles.size>=6);assert.ok(homes>50);assert.ok(library.atlas.textureCount<=64);
console.log(`PASS actual building art: ${covered} tall Strip buildings, ${styles.size} skin families, ${homes} isolated home footprints, 11 corridor anchors, shared near/far 666 artwork and ${library.atlas.textureCount} cached maps.`);
