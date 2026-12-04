import * as THREE from './three.module.js';
import {stripCorridorAt} from './strip-corridor-v290.js';
import {isStripBenchmark} from './strip-benchmark-materials.js';

// The two named Bellagio / Paris source meshes are low-rise in the GIS data
// (23.22 m and 19.58 m). Keep them eligible even though the surrounding
// skyline detail pass normally ignores short buildings.
export function stripDetailEligible(id,height,region){
 return !!region&&Number.isFinite(Number(height))&&(Number(height)>=24||isStripBenchmark(id));
}

// Extract horizontal wall edges from the actual GIS wall mesh, not a box
// approximation. Texture pictures never supply silhouette or ground geometry.
export function stripWallEdges(geometry){
 const p=geometry.getAttribute('position'),normal=geometry.getAttribute('normal'),index=geometry.index;
 if(!p||!normal)return [];
 const edges=new Map(),count=index?.count||p.count;
 for(let i=0;i<count;i+=3){const ids=[0,1,2].map(j=>index?index.getX(i+j):i+j);if(Math.abs(normal.getY(ids[0]))>.15)continue;
  for(let j=0;j<3;j++){const a=ids[j],b=ids[(j+1)%3];if(Math.abs(p.getY(a)-p.getY(b))>.05)continue;
   const x=p.getX(a),z=p.getZ(a),dx=p.getX(b)-x,dz=p.getZ(b)-z,length=Math.hypot(dx,dz);if(length<4)continue;
   const key=[[x,z],[x+dx,z+dz]].map(q=>q.map(v=>v.toFixed(2)).join(',')).sort().join(':');
   const old=edges.get(key),y=p.getY(a);if(old){old.low=Math.min(old.low,y);old.high=Math.max(old.high,y);}else edges.set(key,{x,z,dx,dz,length,low:y,high:y,nx:normal.getX(a),nz:normal.getZ(a)});
  }
 }
 return [...edges.values()].filter(e=>e.high-e.low>2.5);
}
export function stripDetailPlan(edges,{limit=120}={}){
 const rows=[];
 for(const e of edges){
  const height=e.high-e.low,angle=-Math.atan2(e.dz,e.dx);
  // Fine, restrained belt courses reinforce the real source facade's floor
  // rhythm. The geometry remains additive and stays inside the GIS footprint.
  const floors=Math.min(18,Math.max(1,Math.floor((height-.5)/4.1)));
  for(let floor=1;floor<=floors;floor++){
   const y=e.low+Math.min(height-.35,floor*4.1);
   rows.push({x:e.x+e.dx/2+e.nx*.13,y,z:e.z+e.dz/2+e.nz*.13,w:e.length,h:.075,d:.18,angle});
  }
  rows.push({x:e.x+e.dx/2+e.nx*.16,y:e.high-.22,z:e.z+e.dz/2+e.nz*.16,w:e.length,h:.14,d:.28,angle});
  const steps=Math.min(10,Math.floor(e.length/12));
  for(let n=1;n<=steps;n++){const t=n/(steps+1);rows.push({x:e.x+e.dx*t+e.nx*.1,y:e.low+height/2,z:e.z+e.dz*t+e.nz*.1,w:.14,h:height,d:.2,angle});}
  if(rows.length>=limit)break;
 }
 return rows.slice(0,limit);
}
export function createStripMasterDetail(game,{mobile=false}={}){
 const active=new Map(),maps={},loader=new THREE.TextureLoader();let disposed=false,last=-Infinity,knownCount=-1,cached=[];
 const invalidate=()=>{knownCount=-1;};globalThis.window?.addEventListener?.("jc-tiles-loaded",invalidate);
 const maxBuildings=mobile?6:14,maxDistance=mobile?230:380;
 // Settle the complete map set before the startup shader warm-up. Assigning
 // maps one at a time after Play creates new shader variants during movement.
 const ready=typeof document==='undefined'?Promise.resolve():Promise.all(['basecolor','normal','orm'].map(key=>new Promise(resolve=>{
  let settled=false;const finish=texture=>{if(settled){texture?.dispose();return;}settled=true;clearTimeout(timer);if(texture){if(disposed)texture.dispose();else{texture.colorSpace=key==='basecolor'?THREE.SRGBColorSpace:THREE.NoColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=2;maps[key]=texture;for(const row of active.values())apply(row.mesh.material);}}resolve();};
  const timer=setTimeout(()=>finish(),12000);try{loader.load(`./assets/master-v9/travertine_${key}.webp`,finish,undefined,()=>finish());}catch{finish();}
 })));
 function apply(m){m.map=maps.basecolor||null;m.normalMap=maps.normal||null;m.roughnessMap=maps.orm||null;m.normalScale.set(.14,.14);m.userData.original={color:m.color.clone(),map:m.map,bumpMap:null,roughness:m.roughness};m.needsUpdate=true;}
 function release(id){const row=active.get(id);if(!row)return;row.mesh.removeFromParent();row.mesh.geometry.dispose();row.mesh.material.dispose();active.delete(id);}
 function update(now,focus=game.camera.position,force=false){if(disposed||!force&&now-last<500)return;last=now;
  if(knownCount!==game.buildings.size){knownCount=game.buildings.size;cached=[];
   for(const [id,ob]of game.buildings){const p=ob.getWorldPosition(new THREE.Vector3()),region=stripCorridorAt(p.x+game.origin[0],game.origin[1]-p.z),height=Number(ob.userData.heightMetres);if(!stripDetailEligible(id,height,region))continue;
    const walls=ob.children.find(m=>m.isMesh&&m.material?.name?.endsWith('_walls')&&!m.userData.jcLandmarkSourceHidden);if(walls)cached.push({id,ob,walls,p,region,benchmark:isStripBenchmark(id)});
   }
  }
  const candidates=[];
  for(const row of cached){const {p,ob,walls}=row;if(!walls.visible||game.buildings.get(row.id)!==ob)continue;
   const distance=Math.hypot(p.x-focus.x,p.z-focus.z);if(distance>maxDistance||focus.y>p.y+Number(ob.userData.heightMetres)+400)continue;
   candidates.push({...row,distance});
  }
  candidates.sort((a,b)=>Number(b.benchmark)-Number(a.benchmark)||a.distance-b.distance);const selected=candidates.slice(0,maxBuildings),keep=new Set(selected.map(r=>r.id));
  for(const [id,row]of active)if(!keep.has(id)||game.buildings.get(id)!==row.ob)release(id);
  for(const row of selected){if(active.has(row.id))continue;const plan=stripDetailPlan(stripWallEdges(row.walls.geometry),{limit:mobile?72:120});if(!plan.length)continue;
   const material=new THREE.MeshStandardMaterial({color:0xe4d8bb,roughness:.82,metalness:0});apply(material);
   material.onBeforeCompile=shader=>{shader.vertexShader='attribute vec3 jcSurfaceSize;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
vec2 jcScale=abs(normal.y)>.5?jcSurfaceSize.xz:(abs(normal.x)>.5?jcSurfaceSize.zy:jcSurfaceSize.xy);
#ifdef USE_MAP
vMapUv*=jcScale;
#endif
#ifdef USE_NORMALMAP
vNormalMapUv*=jcScale;
#endif
#ifdef USE_ROUGHNESSMAP
vRoughnessMapUv*=jcScale;
#endif
`);};material.customProgramCacheKey=()=>"master-v9-metric-trim-uv";
   const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,plan.length),dummy=new THREE.Object3D();
   mesh.geometry.setAttribute('jcSurfaceSize',new THREE.InstancedBufferAttribute(new Float32Array(plan.flatMap(p=>[p.w,p.h,p.d])),3));
   mesh.name='Master Texture Engine v9 · physical facade trim';mesh.userData={owner:row.ob,stripSegment:row.region.segment,approximateArchitecture:true};
   plan.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.angle,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();row.ob.add(mesh);active.set(row.id,{ob:row.ob,mesh});
  }
 }
 return {ready,update,stats:()=>({activeBuildings:active.size,maxBuildings,instances:[...active.values()].reduce((n,r)=>n+r.mesh.count,0),coverage:'all 11 Strip segments; proximity streamed'}),dispose(){disposed=true;globalThis.window?.removeEventListener?.("jc-tiles-loaded",invalidate);for(const id of [...active.keys()])release(id);Object.values(maps).forEach(t=>t.dispose());}};
}
