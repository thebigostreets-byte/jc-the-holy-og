import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {buildingSurface,buildingRoofSurface,buildingHash,hellCityColor} from '../physical-building-materials.js';
import {createTileProxy} from '../city-proxy-tiles.js';
const make=n=>Array.from({length:n},()=>new THREE.Texture());
const photos=make(6),physical=make(6),cityFacades=make(6),homes=make(4),stripFacades=make(6);
const generated={cityFacades,homes,stripFacades};
let checked=0;
for(const stripTile of [false,true])for(const height of [0,3,7,10,18,25,80])for(let i=0;i<64;i++){
 const id='shop-'+height+'-'+i,shape={width:50,depth:60,stripTile};
 const s=buildingSurface(id,height,photos,physical,{category:'commercial'},generated,'default',shape);
 assert(s.map&&s.imageMask,'ordinary walls remain image masked');const hellTint=new THREE.Color(hellCityColor(id));assert(hellTint.r>hellTint.b,'the Hell palette remains available for city roof finishes');const photoTint=new THREE.Color(s.color);assert(Math.min(photoTint.r,photoTint.g,photoTint.b)>.75&&Math.max(photoTint.r,photoTint.g,photoTint.b)-Math.min(photoTint.r,photoTint.g,photoTint.b)<.12,'photographic wall color stays naturally neutral');
 assert(!physical.includes(s.map),'no generic physical skin in complete photo library');
 assert(cityFacades.includes(s.map)||stripFacades.includes(s.map),'ordinary Strip low-rises also receive photo elevations');
 assert.deepEqual(s,buildingSurface(id,height,photos,physical,{category:'commercial'},generated,'default',shape));checked++;
}
for(const stripTile of [false,true]){
 const s=buildingSurface('house',6,photos,physical,{category:'single-family residential'},generated,'default',{width:18,depth:20,stripTile});assert(homes.includes(s.map));assert(s.imageMask);
}
const fallback=buildingSurface('partial-library',18,photos,physical,null,{});assert(photos.includes(fallback.map),'partial photo library never falls through to paint');
// Every non-empty photo library size must produce an actual photographic map;
// physical materials remain a last resort only when no photo asset exists.
for(const photoCount of [0,1,2,3,4,5,6])for(const cityCount of [0,1,5,6,8])for(const physicalCount of [0,1,6])for(const height of [7,8,11,12,17,18,23,24]){
 const sparsePhotos=make(photoCount),sparseCity=make(cityCount),sparsePhysical=make(physicalCount),sparse={cityFacades:sparseCity};
 const result=buildingSurface(`sparse-${photoCount}-${cityCount}-${physicalCount}-${height}`,height,sparsePhotos,sparsePhysical,{category:'commercial'},sparse);
 const availablePhotos=[...sparseCity,...sparsePhotos];
 if(availablePhotos.length)assert(availablePhotos.includes(result.map),'a valid photo asset always wins over physical fallback materials');
 else if(sparsePhysical.length)assert(sparsePhysical.includes(result.map),'physical fallback is retained only when no photo asset exists');
 else {assert.equal(result.map,null);assert.equal(result.skinKey,'untextured-no-assets');assert(Number.isFinite(result.roughness));}
}
const singleCity=make(1),cityOnly={cityFacades:singleCity};
for(const height of [7,8,23,24]){
 const surface=buildingSurface(`city-only-${height}`,height,[],physical,null,cityOnly);
 assert.equal(surface.map,singleCity[0],'city-facade-only libraries are a valid photographic fallback');assert(surface.imageMask);
}
const singlePhoto=make(1);
for(const height of [7,8,23,24]){
 const surface=buildingSurface(`photo-only-${height}`,height,singlePhoto,physical);
 assert.equal(surface.map,singlePhoto[0],'one-image photo libraries work at every height boundary');assert(surface.imageMask);
}
const exactCity=buildingSurface('priority-city',18,photos,physical,{category:'commercial'},generated);
assert(cityFacades.includes(exactCity.map),'the city atlas has priority over ordinary facade photos when both are available');
const exactStrip=buildingSurface('priority-strip',30,photos,physical,{category:'commercial'},generated,'default',{stripTile:true});
assert(stripFacades.includes(exactStrip.map),'a tall Strip tile receives a dedicated resort photo over generic photos');
assert.equal(exactStrip.kind,'masked Strip resort facade');
const regionalFacades=make(8),regionalRoofs=make(25),regionalLibrary={...generated,neighborhoodFacades:regionalFacades,neighborhoodRoofs:regionalRoofs,vegasFacades:make(6)};
for(const [kind,atlases] of [['industrial',[5,3,2]],['resort',[7,4,1]],['resort-villa',[7,4,1]],['historic',[1,0,3]],['modern-residential',[4,3,6]],['commercial',[2,3,4]],['roadside-commercial',[2,3,4]],['suburban',[6,0,4]]]){
 const zone={name:`zone-${kind}`,kind,palette:'sand',atlas:6,skinIndex:0};
 for(let i=0;i<9;i++){
  const id=`regional-${kind}-${i}`,height=[7,12,24][i%3],width=15+i*5,variant=(buildingHash(id)+Math.floor(height/3)+Math.floor(width/5))%3;
  const surface=buildingSurface(id,height,photos,physical,{category:'commercial'},regionalLibrary,'regional',{width,stripTile:false,neighborhoodZone:zone});
  assert.equal(surface.map,regionalFacades[atlases[variant]],`${kind} uses the GitHub atlas variant for each source building`);
  assert.equal(surface.kind,`photo neighborhood ${kind}`);assert(surface.imageMask);assert(surface.skinKey.startsWith(`neighborhood-${kind}-`));
  const roof=buildingRoofSurface(surface,regionalLibrary);assert.equal(roof.map,regionalRoofs[0]);assert.equal(roof.skinKey,`neighborhood-roof-${kind}`);
 }
}
const stripZone={name:'The Las Vegas Strip',kind:'resort',palette:'warm',atlas:7,skinIndex:0},stripPaletteColors=new Set();
for(let i=0;i<32;i++){
 const surface=buildingSurface(`vegas-color-${i}`,36,photos,physical,{category:'hotel'},regionalLibrary,'strip',{width:42,stripTile:true,neighborhoodZone:stripZone});
 assert([...generated.stripFacades,...(generated.stripPaintedFacades||[]),...(generated.stripVariantFacades||[]),...regionalLibrary.vegasFacades].includes(surface.map),'Strip resorts retain a dedicated photoreal elevation instead of the generic neighborhood atlas');
 assert.equal(surface.kind,'photographic Strip hotel');assert.equal(surface.imageMask,false);stripPaletteColors.add(surface.color);
}
assert([...stripPaletteColors].every(hex=>{const tint=new THREE.Color(hex);return tint.r>.75&&tint.b>.75&&Math.abs(tint.r-tint.b)<.12;}),'photographic Strip facades retain neutral photographic color');
const luxor=buildingSurface('NGA14-369223',106,photos,physical,null,generated);assert.equal(luxor.skinKey,'holy-white-pyramid');assert.equal(luxor.color,hellCityColor('NGA14-369223'));assert.equal(luxor.roughness,.42);assert.equal(luxor.imageMask,false);assert.equal(luxor.map,null);
const id='strip-shop',identity={category:'commercial'},shape={width:50,depth:60,stripTile:true};
const s=buildingSurface(id,10,photos,physical,identity,generated,'default',shape);
assert(stripFacades.includes(s.map),'the full Strip corridor receives a dedicated photographed facade');
const architectural=make(8),eight={...generated,cityFacades:architectural};
for(const [category,height,allowed] of [
 ['commercial',60,[0,1,2]],['commercial',18,[2,1,4]],['commercial',7,[4,6,2]],
 ['industrial warehouse',30,[6,2]],['apartment',32,[3,2,1]]
])for(let i=0;i<64;i++){
 const wall=buildingSurface(`eight-${category}-${height}-${i}`,height,photos,physical,{category},eight,'default',{width:50,depth:60});
 assert(allowed.includes(architectural.indexOf(wall.map)),`${category} ${height} uses an appropriate photographed wall`);
 assert(wall.imageMask&&wall.skinKey.startsWith('city-photo-'));
}
assert(homes.includes(buildingSurface('eight-house',6,photos,physical,{category:'single-family residential'},eight,'default',{width:18,depth:20}).map));
assert.equal(buildingSurface('NGA14-369223',106,photos,physical,null,eight).skinKey,'holy-white-pyramid');
const bellagio=buildingSurface('bellagio-identity',45,photos,physical,{name:'Bellagio'},generated,'default',{stripTile:true});
assert(stripFacades.includes(bellagio.map),'named resorts retain their photographic specialty facade');
assert.equal(bellagio.kind,'masked Strip resort facade');
console.log(`PASS ${checked} commercial assignments: photo skins across all heights and corridors, deterministic reuse, homes, photo fallback and holy Luxor.`);
