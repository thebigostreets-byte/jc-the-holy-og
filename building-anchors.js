import * as THREE from './three.module.js';

// Match each source footprint to its own triangulated terrain, in world metres.
// A tile origin or roof height is never used as the ground plane.
export function foundationLevel(samples,sourceBase,{maxCorrection=25,inset=.025}={}){
 const valid=samples.filter(Number.isFinite).sort((a,b)=>a-b);
 if(!valid.length)return sourceBase;
 const target=valid[Math.floor(valid.length/2)]-inset;
 return Math.abs(target-sourceBase)<=maxCorrection?target:sourceBase;
}
export function anchorBuilding(ob,sample){
 const c=ob?.userData?.collider;
 if(!ob?.userData?.buildingId||!c?.min||!c?.max||ob.userData.staticBuildingAnchor)return false;
 ob.updateWorldMatrix(true,true);
 const sourcePosition=ob.position.toArray(),points=[],center=[(c.min[0]+c.max[0])/2,(c.min[2]+c.max[2])/2];
 const base=new THREE.Vector3(center[0],c.min[1],center[1]);ob.localToWorld(base);
 for(const [x,z] of [center,[c.min[0],c.min[2]],[c.max[0],c.min[2]],[c.max[0],c.max[2]],[c.min[0],c.max[2]]]){
  const p=ob.localToWorld(new THREE.Vector3(x,c.min[1],z));points.push(sample?.(p.x,p.z));
 }
 const target=foundationLevel(points,base.y),world=ob.getWorldPosition(new THREE.Vector3());world.y+=target-base.y;
 if(ob.parent)ob.parent.worldToLocal(world);ob.position.copy(world);ob.updateWorldMatrix(true,true);
 // Source IDs and horizontal coordinates survive streaming and reloads.
 ob.userData.staticBuildingAnchor={position:ob.position.toArray(),quaternion:ob.quaternion.toArray(),sourcePosition,baseY:target,sampled:points.filter(Number.isFinite).length};
 const walls=ob.children.filter(m=>m.isMesh&&m.material?.name?.endsWith('_walls'));
 const vertices=[],seen=new Set();
 for(const wall of walls){const p=wall.geometry.getAttribute('position'),idx=wall.geometry.index;if(!p)continue;
  for(let i=0;i<(idx?.count||p.count);i+=3)for(let edge=0;edge<3;edge++){
   const a=idx?idx.getX(i+edge):i+edge,b=idx?idx.getX(i+(edge+1)%3):i+(edge+1)%3;
   if(Math.abs(p.getY(a)-c.min[1])>.03||Math.abs(p.getY(b)-c.min[1])>.03)continue;
   const av=new THREE.Vector3().fromBufferAttribute(p,a),bv=new THREE.Vector3().fromBufferAttribute(p,b);
   if(av.distanceToSquared(bv)<.01)continue;
   const key=[av.toArray().join(','),bv.toArray().join(',')].sort().join(':');if(seen.has(key))continue;seen.add(key);
   const aw=ob.localToWorld(av.clone()),bw=ob.localToWorld(bv.clone()),ay=sample?.(aw.x,aw.z),by=sample?.(bw.x,bw.z);
   if(!Number.isFinite(ay)||!Number.isFinite(by)||Math.max(aw.y-ay,bw.y-by)<.06)continue;
   const bottomA=ob.worldToLocal(new THREE.Vector3(aw.x,Math.min(aw.y,ay)-.08,aw.z)),bottomB=ob.worldToLocal(new THREE.Vector3(bw.x,Math.min(bw.y,by)-.08,bw.z));
   for(const v of [av,bv,bottomA,bv,bottomB,bottomA])vertices.push(...v.toArray());
  }
 }
 if(vertices.length){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const foundation=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({name:'terrain foundation',color:0x817d73,roughness:.96,metalness:0,side:THREE.DoubleSide}));
  foundation.name='Source footprint terrain foundation';foundation.userData={owner:ob,jcLandmarkDetail:true,staticFoundation:true};ob.add(foundation);
 }
 return true;
}
export function anchorTileBuildings(group,sample){let count=0;for(const ob of group.children)if(anchorBuilding(ob,sample))count++;return count;}
export function createBuildingAnchorGuard(buildings){let next=0,corrected=0;
 return {update(now){if(now<next)return;next=now+1000;for(const ob of buildings.values()){
  const a=ob.userData.staticBuildingAnchor;if(!a)continue;
  if(ob.position.toArray().some((v,i)=>Math.abs(v-a.position[i])>.001)||ob.quaternion.toArray().some((v,i)=>Math.abs(v-a.quaternion[i])>.00001)){
   ob.position.fromArray(a.position);ob.quaternion.fromArray(a.quaternion);ob.updateWorldMatrix(true,true);corrected++;
  }
 }},stats:()=>({anchored:[...buildings.values()].filter(o=>o.userData.staticBuildingAnchor).length,corrected})};
}
