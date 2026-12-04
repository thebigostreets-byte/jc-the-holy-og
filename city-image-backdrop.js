import * as THREE from './three.module.js';
import {createStripTerrainSampler} from './strip-road-layout.js';

const GRID_SIZE=35;
const SURFACE_SAMPLES=5;
const COLOR_WITHOUT_PHOTO=0x756859;

function worldTiles(bounds){
 const [west,south,east,north]=bounds;
 const tileWidth=(east-west)/GRID_SIZE,tileHeight=(north-south)/GRID_SIZE;
 return Array.from({length:GRID_SIZE**2},(_,index)=>{
  const column=index%GRID_SIZE,row=Math.floor(index/GRID_SIZE);
  const id='C'+String(column).padStart(2,'0')+'_R'+String(row).padStart(2,'0');
  return {id,column,row,bounds:[west+column*tileWidth,south+row*tileHeight,west+(column+1)*tileWidth,south+(row+1)*tileHeight]};
 });
}

function terrainGeometry(tiles,origin,bounds,sample){
 const positions=[],uvs=[],coverageUvs=[],indices=[];
 const [worldWest,worldSouth,worldEast,worldNorth]=bounds;
 for(const tile of tiles){
  const [west,south,east,north]=tile.bounds;
  const start=positions.length/3;
  for(let row=0;row<SURFACE_SAMPLES;row++){
   const northing=south+(north-south)*row/(SURFACE_SAMPLES-1);
   const z=origin[1]-northing;
   for(let column=0;column<SURFACE_SAMPLES;column++){
    const easting=west+(east-west)*column/(SURFACE_SAMPLES-1);
    const x=easting-origin[0];
    positions.push(x,sample(x,z)-.3,z);
    uvs.push((easting-worldWest)/(worldEast-worldWest),(northing-worldSouth)/(worldNorth-worldSouth));
    coverageUvs.push((tile.column+.5)/GRID_SIZE,(tile.row+.5)/GRID_SIZE);
    if(column<SURFACE_SAMPLES-1&&row<SURFACE_SAMPLES-1){
     const index=start+row*SURFACE_SAMPLES+column;
     indices.push(index,index+1,index+SURFACE_SAMPLES,index+1,index+SURFACE_SAMPLES+1,index+SURFACE_SAMPLES);
    }
   }
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 geometry.setAttribute('jcTileUv',new THREE.Float32BufferAttribute(coverageUvs,2));
 geometry.setIndex(indices);
 geometry.computeBoundingSphere();
 return geometry;
}

export function createCityImageBackdrop({scene,origin,bounds,terrain,aerial,renderer,loaded,sections,loadTexture=(url)=>new THREE.TextureLoader().loadAsync(url)}){
 const corridor=Array.isArray(sections);
 const software=!!renderer.isCPURenderer;
 if(software&&!corridor)return {update(){},dispose(){}};
 const sample=createStripTerrainSampler(terrain,aerial,{origin,bounds});
 const tiles=sections??worldTiles(bounds);
 const material=new THREE.MeshBasicMaterial({color:corridor?COLOR_WITHOUT_PHOTO:0xffffff,side:THREE.DoubleSide});
 let mesh;
 let coverage;
 let values;
 const tileMeshes=new Map();
 if(software){
  // One cullable mesh per section keeps the canvas renderer's triangle budget
  // focused on visible terrain. Each shares the same photograph and material.
  mesh=new THREE.Group();
  mesh.name='Persistent photographed Las Vegas corridor';
  for(const tile of tiles){
   const child=new THREE.Mesh(terrainGeometry([tile],origin,bounds,sample),material);
   child.name='Aerial terrain '+tile.id;
   tileMeshes.set(tile.id,child);
   mesh.add(child);
  }
 }else{
  values=new Uint8Array(GRID_SIZE**2*4);
  coverage=new THREE.DataTexture(values,GRID_SIZE,GRID_SIZE);
  coverage.magFilter=coverage.minFilter=THREE.NearestFilter;
  coverage.generateMipmaps=false;
  coverage.needsUpdate=true;
  material.onBeforeCompile=shader=>{
   shader.uniforms.jcCoverage={value:coverage};
   shader.vertexShader='attribute vec2 jcTileUv; varying vec2 vJcTileUv;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvJcTileUv=jcTileUv;');
   shader.fragmentShader='uniform sampler2D jcCoverage; varying vec2 vJcTileUv;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
float coverage=texture2D(jcCoverage,vJcTileUv).r;
float pattern=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
if(coverage>pattern)discard;`);
  };
  material.customProgramCacheKey=()=>'jc-image-backdrop-v1';
  mesh=new THREE.Mesh(terrainGeometry(tiles,origin,bounds,sample),material);
  mesh.name='Continuous photographed Las Vegas backdrop';
 }
 mesh.visible=corridor;
 scene.add(mesh);
 let disposed=false;
 const ready=Promise.resolve().then(()=>loadTexture('./assets/city-backdrop.webp')).then(texture=>{
  if(disposed){texture.dispose();return;}
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=1;
  material.map=texture;
  material.color.set(0xffffff);
  material.needsUpdate=true;
  mesh.visible=true;
 }).catch(error=>console.warn('City image backdrop unavailable',error.message));

 const tileOffsets=new Map(tiles.map(tile=>[tile.id,(tile.row*GRID_SIZE+tile.column)*4]));
 const detailed=new Set();
 let previousUpdate=0;
 function update(now){
  if(disposed)return;
  if(software){
   for(const [id,child] of tileMeshes)child.visible=!loaded.get(id)?.visible;
   return;
  }
  const step=Math.min(1,Math.max(0,now-previousUpdate)/450);
  previousUpdate=now;
  let dirty=false;
  for(const id of detailed){
   if(loaded.get(id)?.visible)continue;
   values[tileOffsets.get(id)]=0;
   detailed.delete(id);
   dirty=true;
  }
  for(const [id,tile] of loaded){
   if(!tile.visible)continue;
   const offset=tileOffsets.get(id);
   if(offset===undefined)continue;
   detailed.add(id);
   const next=Math.min(255,values[offset]+Math.ceil(step*255));
   if(next===values[offset])continue;
   values[offset]=next;
   dirty=true;
  }
  if(dirty)coverage.needsUpdate=true;
 }
 return {ready,mesh,sample,update,dispose(){
  disposed=true;
  mesh.removeFromParent();
  if(software)for(const child of tileMeshes.values())child.geometry.dispose();
  else mesh.geometry.dispose();
  material.map?.dispose();
  material.dispose();
  coverage?.dispose();
 }};
}
