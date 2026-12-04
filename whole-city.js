import {createMatchedWholeCity} from './whole-city-matched.js';
import {selectCityRepresentatives} from './low-gpu.js';
import * as THREE from './three.module.js';
import {createWorkBudget} from './frame-work.js';
export function decodeWholeCity(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.byteLength<24||view.getUint32(0,true)!==0x4a434d50||view.getUint32(4,true)!==1)throw Error('Invalid whole-city layer');
 const count=view.getUint32(8,true),sections=view.getUint32(12,true),features=view.getUint32(16,true);
 if(sections!==1225||count>60000||bytes.byteLength!==24+count*32)throw Error('Incomplete whole-city layer');
 return {count,sections,features,view};
}
function loadCityImage(path){
 if(typeof document==='undefined')return Promise.resolve(new THREE.Texture());
 return new Promise(resolve=>{
  let settled=false;
  const fallback=()=>new THREE.Texture();
  const finish=texture=>{
   if(settled){texture?.dispose?.();return;}
   settled=true;clearTimeout(timeout);resolve(texture||fallback());
  };
  // A stalled image request must not hold the entire city startup open.
  const timeout=setTimeout(()=>finish(fallback()),12000);
  const loader=new THREE.TextureLoader();
  loader.load(path,texture=>{
   texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;
   texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.anisotropy=1;texture.userData.jcCityImageLoaded=true;
   finish(texture);
  },undefined,()=>finish(fallback()));
 });
}
function loadFacadeAtlas(){return loadCityImage('./facades/whole-city-building-atlas-v324.webp');}
function loadFacadeCutouts(){return loadCityImage('./facades/whole-city-building-cutouts-v1.webp');}
function reportOverviewProgress(completed,total,sections){
 if(typeof window==='undefined'||typeof window.dispatchEvent!=='function'||typeof CustomEvent==='undefined')return;
 const detail={completed,total,sections};window.JC_WHOLE_CITY_PROGRESS=detail;window.dispatchEvent(new CustomEvent('jc:whole-city-progress',{detail}));
}
function facadeCell(column,row,width,height,depth){
 let seed=Math.imul((column+31)|0,0x45d9f3b)^Math.imul((row+17)|0,0x119de1f3);
 seed^=seed>>>16;seed=Math.imul(seed,0x45d9f3b);seed^=seed>>>16;
 const h=Math.max(width,height,depth),foot=Math.max(width,depth),choice=(seed>>>0)%3;
 if(h>=65)return choice;                 // resort / glass / concrete towers
 if(h>=24)return 1+choice;               // hotel, office and civic mid-rises
 if(h>=8)return 4+(seed>>>4)%3;          // apartments, homes and storefronts
 return foot<15?5+(seed>>>4)%2:4+(seed>>>4)%3;
}
function installCityBatchShader(material,key){
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float jcCityFacade;\nattribute float jcCityCoverage;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
#ifdef USE_MAP
 float jcFaceCell=normal.y>.5?7.0:floor(jcCityFacade+.5);
 vec2 jcFaceTile=vec2(mod(jcFaceCell,4.0),floor(jcFaceCell/4.0));
 vMapUv=(jcFaceTile+vec2(.012)+fract(vMapUv)*.976)/vec2(4.0,2.0);
#endif`);
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed *= jcCityCoverage;');
 };
 material.customProgramCacheKey=()=>`jc-whole-city-${key}-v3`;
}
function makeCutoutGeometry(){
 const p=[],uv=[],n=[],index=[];
 const faces=[
  {normal:[0,0,1],points:[[-.5,-.5,.505],[.5,-.5,.505],[.5,.5,.505],[-.5,.5,.505]]},
  {normal:[0,0,-1],points:[[.5,-.5,-.505],[-.5,-.5,-.505],[-.5,.5,-.505],[.5,.5,-.505]]},
  {normal:[1,0,0],points:[[.505,-.5,.5],[.505,-.5,-.5],[.505,.5,-.5],[.505,.5,.5]]},
  {normal:[-1,0,0],points:[[-.505,-.5,-.5],[-.505,-.5,.5],[-.505,.5,.5],[-.505,.5,-.5]]}
 ];
 for(let f=0;f<faces.length;f++){
  const base=f*4,face=faces[f];
  for(const point of face.points){p.push(...point);n.push(...face.normal);}
  uv.push(0,0,1,0,1,1,0,1);index.push(base,base+1,base+2,base,base+2,base+3);
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(index);return geometry;
}
export async function createWholeCity(game,loadBytes,loadAtlas=loadFacadeAtlas,loadCutouts=loadFacadeCutouts){
 if(game.loadWholeCitySkins)return createMatchedWholeCity(game,loadBytes);
 const [bytes,atlas,cutouts]=await Promise.all([loadBytes('data/whole-city-v1.bin.gz'),loadAtlas(),game.lowGpu?Promise.resolve(new THREE.Texture()):loadCutouts()]);
 const data=decodeWholeCity(bytes),indices=game.lowGpu?selectCityRepresentatives(data,6000):Array.from({length:data.count},(_,i)=>i),count=indices.length;
 const geometry=new THREE.BoxGeometry(1,1,1),coverage=new Float32Array(count);coverage.fill(1);
 const facadeCells=new Float32Array(count);
 const coverageAttribute=()=>new THREE.InstancedBufferAttribute(coverage,1).setUsage(THREE.DynamicDrawUsage),facadeAttribute=()=>new THREE.InstancedBufferAttribute(facadeCells,1);
 geometry.setAttribute('jcCityCoverage',coverageAttribute());geometry.setAttribute('jcCityFacade',facadeAttribute());
 const material=new THREE.MeshStandardMaterial({color:atlas.userData.jcCityImageLoaded?0xffffff:0x8b887e,map:atlas,roughness:.83,metalness:0});
 installCityBatchShader(material,'facades');
 const mesh=new THREE.InstancedMesh(geometry,material,count);mesh.name='single full Las Vegas city layer';
 const cutoutGeometry=makeCutoutGeometry();cutoutGeometry.setAttribute('jcCityCoverage',coverageAttribute());cutoutGeometry.setAttribute('jcCityFacade',facadeAttribute());
 const cutoutMaterial=new THREE.MeshBasicMaterial({map:cutouts,color:0xffffff,alphaTest:.22,side:THREE.DoubleSide,depthWrite:true,toneMapped:false});installCityBatchShader(cutoutMaterial,'cutouts');
 const cutoutMesh=new THREE.InstancedMesh(cutoutGeometry,cutoutMaterial,count);cutoutMesh.name='photoreal city building cutouts';cutoutMesh.visible=!game.lowGpu&&!!cutouts.userData.jcCityImageLoaded;
 const matrix=new THREE.Matrix4(),tileIndices=new Map(),checkpoint=createWorkBudget({items:256});
 reportOverviewProgress(0,count,data.sections);
 for(let i=0;i<count;i++){
  const offset=24+indices[i]*32,x=data.view.getFloat32(offset,true),y=data.view.getFloat32(offset+4,true),z=data.view.getFloat32(offset+8,true),w=data.view.getFloat32(offset+12,true),h=data.view.getFloat32(offset+16,true),d=data.view.getFloat32(offset+20,true);
  if(![x,y,z,w,h,d].every(Number.isFinite)||w<=0||h<=0||d<=0)throw Error('Invalid whole-city building');
  matrix.makeScale(w,h,d);matrix.setPosition(x,y,z);mesh.setMatrixAt(i,matrix);cutoutMesh.setMatrixAt(i,matrix);
  const column=data.view.getFloat32(offset+24,true),row=data.view.getFloat32(offset+28,true);
  facadeCells[i]=facadeCell(column,row,w,h,d);
  const id=`C${String(column).padStart(2,'0')}_R${String(row).padStart(2,'0')}`;
  if(!tileIndices.has(id))tileIndices.set(id,[]);tileIndices.get(id).push(i);await checkpoint();if((i&1023)===1023||i===count-1)reportOverviewProgress(i+1,count,data.sections);
 }
 mesh.instanceMatrix.needsUpdate=true;cutoutMesh.instanceMatrix.needsUpdate=true;geometry.getAttribute('jcCityFacade').needsUpdate=true;cutoutGeometry.getAttribute('jcCityFacade').needsUpdate=true;mesh.computeBoundingSphere();cutoutMesh.computeBoundingSphere();game.scene.add(mesh,cutoutMesh);
 let previous=new Set(),nextUpdate=0,wasSky=false,wholeCityEnabled=true;
 function update(now,aerial=false){
  mesh.visible=wholeCityEnabled||aerial||!!game.skyViewActive;
  cutoutMesh.visible=mesh.visible&&!game.lowGpu&&!!cutouts.userData.jcCityImageLoaded;
  const sky=!!game.skyViewActive;if(now<nextUpdate&&sky===wasSky)return;nextUpdate=now+350;wasSky=sky;
  // The one-tile view keeps a low-cost, city-wide layer visible beneath nearby
  // streamed detail. Sky view also always needs the complete mapped extent.
  // Hide the low-cost overview in tiles that already have local detail too.
  // Skipping this mask on low-GPU devices left two city layers in the same
  // space, producing gray/flickering overlaps across the playable Strip.
  const hidden=new Set([...game.loaded.keys(),...(game.proxyCoverage?.()||[])]);
  let changed=false;
  for(const id of previous)if(!hidden.has(id)){for(const index of tileIndices.get(id)||[])coverage[index]=1;changed=true;}
  for(const id of hidden)if(!previous.has(id)){for(const index of tileIndices.get(id)||[])coverage[index]=0;changed=true;}
  if(changed){geometry.getAttribute('jcCityCoverage').needsUpdate=true;cutoutGeometry.getAttribute('jcCityCoverage').needsUpdate=true;}previous=hidden;
 }
 return {update,setWholeCityEnabled(enabled){wholeCityEnabled=!!enabled;mesh.visible=wholeCityEnabled;cutoutMesh.visible=wholeCityEnabled&&!game.lowGpu&&!!cutouts.userData.jcCityImageLoaded;nextUpdate=-Infinity;},get wholeCityEnabled(){return wholeCityEnabled;},stats:()=>({sections:data.sections,sourceFeatures:data.features,representativeBuildings:count,drawBatches:game.lowGpu?1:2,texturedBuildings:count,buildingCutouts:game.lowGpu?0:count,facadeAtlas:'whole-city-building-atlas-v324',cutoutAtlas:'whole-city-building-cutouts-v1'}),dispose(){game.scene.remove(mesh,cutoutMesh);geometry.dispose();cutoutGeometry.dispose();material.dispose();cutoutMaterial.dispose();atlas.dispose();cutouts.dispose();}};
}
