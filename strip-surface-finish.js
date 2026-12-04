import * as THREE from './three.module.js';

// Bellagio and Paris both resolve to this surveyed 1 km GIS tile. Keep the
// night road finish confined to their shared benchmark corridor.
export const BELLAGIO_PARIS_TILE='C15_R14';
export function isBellagioParisTile(tileId){return tileId===BELLAGIO_PARIS_TILE;}
// The southern Strip core begins in these first two 1 km source sections.
// Keep their finished frontage pavement separate from the Bellagio/Paris QA tile.
export const FIRST_TWO_STRIP_BLOCK_TILES=Object.freeze(['C15_R11','C15_R12']);
export function isFirstTwoStripBlocksTile(tileId){return FIRST_TWO_STRIP_BLOCK_TILES.includes(tileId);}
export function createNightAsphalt(source){
 const material=new THREE.MeshPhysicalMaterial({
  color:source.color.clone(),map:source.map,normalMap:source.normalMap,
  roughnessMap:source.roughnessMap,bumpMap:source.bumpMap,
  bumpScale:source.bumpScale,normalScale:source.normalScale.clone(),
  roughness:.52,metalness:0,clearcoat:.68,clearcoatRoughness:.3,
  clearcoatRoughnessMap:source.roughnessMap,clearcoatNormalMap:source.normalMap,
  clearcoatNormalScale:source.normalScale.clone().multiplyScalar(.65),
  side:source.side
 });
 material.name='Bellagio–Paris damp asphalt';
 material.userData={...source.userData,stripBenchmarkWetFinish:true};
 return material;
}
export function createFirstTwoStripBlocksAsphalt(source){
 const material=new THREE.MeshPhysicalMaterial({
  color:source.color.clone(),map:source.map,normalMap:source.normalMap,
  roughnessMap:source.roughnessMap,bumpMap:source.bumpMap,
  bumpScale:source.bumpScale,normalScale:source.normalScale.clone(),
  roughness:.76,metalness:0,clearcoat:.2,clearcoatRoughness:.56,
  clearcoatNormalMap:source.normalMap,
  clearcoatNormalScale:source.normalScale.clone().multiplyScalar(.45),
  side:source.side
 });
 material.name='South Strip first two blocks asphalt';
 material.userData={...source.userData,stripFrontageFinish:'first-two-blocks'};
 return material;
}

export function createFullStripAsphalt(source){
 const material=new THREE.MeshPhysicalMaterial({color:source.color.clone(),map:source.map,normalMap:source.normalMap,roughnessMap:source.roughnessMap,bumpMap:source.bumpMap,bumpScale:source.bumpScale,normalScale:source.normalScale.clone(),roughness:.84,metalness:0,clearcoat:.08,clearcoatRoughness:.72,side:source.side});
 material.name='Full Strip metric asphalt';material.userData={...source.userData,roadSurface:'asphalt',stripFrontageFinish:'full-strip'};return material;
}
