import {hasVegasPlanSourceReplacement} from './vegas-authentic-coverage.js';
import * as THREE from './three.module.js';
import {createTileProxyAsync} from './city-proxy-tiles.js';
import {decodeWholeCity} from './whole-city.js';
import {selectCityRepresentatives} from './low-gpu.js';
import {createDistantMirage} from './distant-mirage.js';
export async function createMatchedWholeCity(game,loadBytes){
 const [bytes,metadataBytes,skins]=await Promise.all([loadBytes('data/whole-city-v1.bin.gz'),loadBytes('data/whole-city-identities-v1.json.gz'),game.loadWholeCitySkins()]);
 const data=decodeWholeCity(bytes),metadata=JSON.parse(new TextDecoder().decode(metadataBytes));
 if(metadata.version!==1||metadata.nodes.length!==data.count)throw Error('Distant building identity data is incomplete');
 const indices=game.lowGpu?selectCityRepresentatives(data,6000):Array.from({length:data.count},(_,i)=>i),nodes=indices.map(i=>metadata.nodes[i]);
 const report=({completed,total})=>{if(typeof window==='undefined')return;const detail={completed,total,sections:data.sections};window.JC_WHOLE_CITY_PROGRESS=detail;window.dispatchEvent(new CustomEvent('jc:whole-city-progress',{detail}));};
 report({completed:0,total:nodes.length*3});
 const root=await createTileProxyAsync(THREE,{id:'whole-city',bounds:metadata.origin,column:0,row:0},metadata.origin,{nodes},skins,game.edits||new Map(),report);
 root.name='Identity-matched distant Las Vegas';
 const authoredHidden=Uint8Array.from(nodes,node=>Number(hasVegasPlanSourceReplacement(node.extras.buildingId)));
 let replacementsReady=!!game.authenticVegasReplacementReady;
 const coverage=Float32Array.from(authoredHidden,hidden=>Number(!hidden||!replacementsReady)),tiles=new Map();
 nodes.forEach((node,i)=>{if(!tiles.has(node.tile))tiles.set(node.tile,[]);tiles.get(node.tile).push(i);});
 for(const mesh of root.children){
  mesh.geometry.setAttribute('jcCityCoverage',new THREE.InstancedBufferAttribute(coverage,1).setUsage(THREE.DynamicDrawUsage));
  const compile=mesh.material.onBeforeCompile,key=mesh.material.customProgramCacheKey;
  mesh.material.onBeforeCompile=function(shader,...args){compile.call(this,shader,...args);shader.vertexShader='attribute float jcCityCoverage;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','transformed *= jcCityCoverage;\n#include <project_vertex>');};
  mesh.material.customProgramCacheKey=()=>key.call(mesh.material)+'-whole-city-identity-v1';
 }
 const mirage=createDistantMirage(root.children.find(mesh=>mesh.name==='whole-city simplified buildings'),game);
 game.scene.add(root);let previous=new Set(),nextUpdate=0,wholeCityEnabled=true;
 function update(now,aerial=false){
  root.visible=wholeCityEnabled||aerial||!!game.skyViewActive;
  if(now<nextUpdate)return;nextUpdate=now+250;
  // Detail/proxy replacements cover these tiles even in sky and whole-city mode.
  const hidden=new Set([...(game.lowGpu?[]:game.loaded.keys()),...(game.proxyCoverage?.()||[])]);let changed=false;
  const ready=!!game.authenticVegasReplacementReady;
  if(ready!==replacementsReady){replacementsReady=ready;for(let i=0;i<nodes.length;i++)coverage[i]=Number(!replacementsReady||!authoredHidden[i]||hidden.has(nodes[i].tile));changed=true;}
  for(const tile of previous)if(!hidden.has(tile)){for(const i of tiles.get(tile)||[])coverage[i]=Number(!authoredHidden[i]||!replacementsReady);changed=true;}
  for(const tile of hidden)if(!previous.has(tile)){for(const i of tiles.get(tile)||[])coverage[i]=0;changed=true;}
  // Low-GPU detail replaces individual buildings, never an entire tile.
  const detail=game.lowGpu?(game.visibleDetailIds||new Set()):new Set();
  if(game.lowGpu){for(let i=0;i<nodes.length;i++){const id=nodes[i].extras.buildingId,hide=!!authoredHidden[i]&&replacementsReady||hidden.has(nodes[i].tile)||detail.has(id);if(coverage[i]!==Number(!hide)){coverage[i]=Number(!hide);changed=true;}}}
  if(changed)for(const mesh of root.children)mesh.geometry.getAttribute('jcCityCoverage').needsUpdate=true;
  previous=hidden;
 }
 update(0);
 return {update,setWholeCityEnabled(enabled){wholeCityEnabled=!!enabled;root.visible=wholeCityEnabled;nextUpdate=-Infinity;},get wholeCityEnabled(){return wholeCityEnabled;},stats:()=>({sections:data.sections,sourceFeatures:data.features,representativeBuildings:nodes.length,drawBatches:root.children.length,texturedBuildings:nodes.length,buildingCutouts:0,facadeAtlas:'shared-near-far-building-library',identityMatched:true,mirage:mirage.stats()}),dispose(){mirage.dispose();game.scene.remove(root);for(const mesh of root.children){mesh.geometry.dispose();mesh.material.dispose();}}};
}
