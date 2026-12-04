import * as T from './three.module.js';

// A fixed pool of real, inverse-square lights: neon can illuminate clothing,
// stone and pavement without adding a light (or shadow map) for every fitting.
export function createNeonLighting(game,{count=game.lowGpu?1:game.mobileMap?2:4,range=42}={}){
 const {scene,renderer,camera}=game;
 if(renderer?.isCPURenderer)return {update(){},stats:()=>({enabled:false,lights:0}),dispose(){}};
 const pool=Array.from({length:count},()=>{const light=new T.PointLight(0xffffff,0,range,2);light.name='Nearby neon light spill';light.castShadow=false;scene.add(light);return {light,source:null};});
 const eye=new T.Vector3(),point=new T.Vector3(),sources=[];let nextScan=0,nextSelect=0,active=0,disposed=false;
 function visible(object){for(let p=object;p;p=p.parent)if(!p.visible)return false;return true;}
 function scan(){sources.length=0;scene.traverse(object=>{
  for(const source of object.userData.neonEmitters||[])sources.push({object,...source,world:new T.Vector3(),distance:0});
 });}
 function update(now=0){if(disposed)return;
  if(now>=nextScan){scan();nextScan=now+1500;}
  if(now<nextSelect)return;nextSelect=now+80;camera.getWorldPosition(eye);active=0;
  const nearest=[];
  for(const source of sources){const id=source.object.userData.buildingId;if(!visible(source.object)||source.material.emissiveIntensity<.1||id&&(game.chunks?.has(id)||game.edits?.get(id)?.state))continue;
   point.fromArray(source.position).applyMatrix4(source.object.matrixWorld);source.distance=point.distanceToSquared(eye);if(source.distance>(range+30)**2)continue;source.world.copy(point);
   let i=0;while(i<nearest.length&&nearest[i].distance<=source.distance)i++;nearest.splice(i,0,source);if(nearest.length>count)nearest.pop();
  }
  // Retain each selected emitter's slot so two nearby fittings cannot swap
  // colors as their distance order crosses at the doorway.
  for(const row of pool)if(row.source&&!nearest.includes(row.source))row.source=null;
  for(const source of nearest)if(!pool.some(row=>row.source===source)){const empty=pool.find(row=>!row.source);if(empty)empty.source=source;}
  for(const row of pool){const source=row.source;if(!source){row.light.intensity=0;continue;}
   row.light.position.copy(source.world);row.light.color.copy(source.material.emissive);
   row.light.intensity=Math.min(160,source.material.emissiveIntensity*42);active++;
  }
 }
 return {update,stats:()=>({enabled:true,lights:pool.length,active,emitters:sources.length,range,shadowMaps:0,source:'actual resort neon fittings'}),dispose(){disposed=true;for(const row of pool){row.light.removeFromParent();row.light.dispose();}sources.length=0;}};
}
