import * as THREE from './three.module.js';
import {overviewTerrainGeometry} from './overview-terrain.js';
export function tilePlacement(section,origin,bounds){
 const [west,south,east,north]=section.bounds;
 return {x:(west+east)/2-origin[0],z:origin[1]-(south+north)/2,u:(west-bounds[0])/(bounds[2]-bounds[0]),v:(south-bounds[1])/(bounds[3]-bounds[1])};
}
export function createDistantCity(game){
 const root=new THREE.Group();root.name='Procedural Las Vegas ground';game.scene.add(root);
 const bounds=game.cityBounds||[0,0,35000,35000];
 const geometry=game.overviewTerrain?overviewTerrainGeometry(game.overviewTerrain,{width:bounds[2]-bounds[0],depth:bounds[3]-bounds[1],step:game.lowGpu||game.mobileMap?2:1}):new THREE.PlaneGeometry(bounds[2]-bounds[0],bounds[3]-bounds[1],1,1);
 const material=new THREE.MeshStandardMaterial({color:'#6f6452',roughness:1,metalness:0,fog:true,depthWrite:true,polygonOffset:true,polygonOffsetFactor:2});
 // Cut holes wherever real terrain exists, including land below this flat plane.
 const coverage=new Uint8Array(35*35),mask=new THREE.DataTexture(coverage,35,35,THREE.RedFormat);mask.minFilter=mask.magFilter=THREE.NearestFilter;mask.generateMipmaps=false;mask.needsUpdate=true;
 material.onBeforeCompile=shader=>{shader.uniforms.jcTerrainCoverage={value:mask};shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 jcOverviewUv;').replace('#include <begin_vertex>','#include <begin_vertex>\njcOverviewUv=uv;');shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 jcOverviewUv;uniform sampler2D jcTerrainCoverage;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(texture2D(jcTerrainCoverage,jcOverviewUv).r>.5)discard;');};
 material.customProgramCacheKey=()=> 'jc-terrain-coverage-343';
 const tiles=new THREE.Mesh(geometry,material);tiles.name='Elevation matched city overview';tiles.userData.jcTerrainCoverage=mask;if(!game.overviewTerrain){tiles.position.set(0,130.5,0);tiles.rotation.x=-Math.PI/2;}root.add(tiles);
 let revision=-1,disposed=false,overviewUnderAerial=false;
 // One aligned overview texture covers the extent without fetching 1,225 city tiles.
 const overview=new THREE.TextureLoader().load('./assets/overview.jpg',texture=>{
  if(disposed){texture.dispose();return;}
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=1;
  material.map=texture;material.color.set(0xffffff);material.needsUpdate=true;
 },undefined,error=>{game.overviewError=error?.message||'City overview could not load';});
 // Only photographed terrain covers a complete tile. A streamed building tile
 // can still lack ground, so it must not cut a hole in this fallback layer.
 function update(altitude=0){const next=game.tileRevision(),under=altitude>(overviewUnderAerial?280:320);if(next===revision&&under===overviewUnderAerial)return;revision=next;overviewUnderAerial=under;coverage.fill(0);if(!overviewUnderAerial)for(const id of game.persistentAerial?.entries.keys()||[]){const m=/^C(\d+)_R(\d+)$/.exec(id);if(m)coverage[Number(m[2])*35+Number(m[1])]=255;}mask.needsUpdate=true;}
 update();return {update,root,dispose(){disposed=true;game.scene.remove(root);overview.dispose();mask.dispose();geometry.dispose();material.dispose();}};
}
