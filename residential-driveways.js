// Lightweight, walkable driveway surfaces for photo-cutout homes. The city
// terrain remains the ground/collision authority; these meshes sit just above it.
function validBounds(bounds){return bounds&&[bounds.minX,bounds.maxX,bounds.minZ,bounds.maxZ].every(Number.isFinite)&&bounds.maxX>bounds.minX&&bounds.maxZ>bounds.minZ;}
function sameBounds(a,b){return a===b||a&&b&&['minX','maxX','minZ','maxZ'].every(key=>Math.abs(a[key]-b[key])<.001);}
// Separating-axis test includes the full driveway width, not just its center
// line. A neighboring roof footprint touching the drive blocks that candidate.
function intersectsBounds(points,bounds){
 const rectangle=[{x:bounds.minX,z:bounds.minZ},{x:bounds.maxX,z:bounds.minZ},{x:bounds.maxX,z:bounds.maxZ},{x:bounds.minX,z:bounds.maxZ}],axes=[{x:1,z:0},{x:0,z:1}];
 for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];axes.push({x:-(b.z-a.z),z:b.x-a.x});}
 for(const axis of axes){const a=points.map(p=>p.x*axis.x+p.z*axis.z),b=rectangle.map(p=>p.x*axis.x+p.z*axis.z);if(Math.max(...a)<Math.min(...b)-.0001||Math.max(...b)<Math.min(...a)-.0001)return false;}
 return true;
}
export function drivewayQuad({bounds,center,frontage,road,sample,rootPosition={x:0,y:0,z:0},width=2.8,lift=.08,obstacles=[]}){
 if(!validBounds(bounds)||!center||!road?.point||!road?.normal||typeof sample!=='function'||!Number.isFinite(road.width)||road.width<=0||road.width>60)return null;
 if(![center.x,center.z,road.point.x,road.point.z,road.normal.x,road.normal.z,rootPosition.x,rootPosition.y,rootPosition.z,width,lift].every(Number.isFinite)||width<=0||width>12||Math.abs(lift)>.5)return null;
 const roadNormalLength=Math.hypot(road.normal.x,road.normal.z);if(roadNormalLength<.001)return null;
 const roadNormal={x:road.normal.x/roadNormalLength,z:road.normal.z/roadNormalLength};
 const dx=road.point.x-center.x,dz=road.point.z-center.z,distance=Math.hypot(dx,dz);
 if(distance<1||distance>70)return null;
 if((-dx*roadNormal.x-dz*roadNormal.z)/distance<.5)return null;
 const sx=Math.abs(dx)>=Math.abs(dz)?Math.sign(dx||1):0,sz=sx?0:Math.sign(dz||1);
 const start=frontage?{x:frontage.x,z:frontage.z}:{x:sx<0?bounds.minX:sx>0?bounds.maxX:center.x,z:sz<0?bounds.minZ:sz>0?bounds.maxZ:center.z};
 if(![start.x,start.z].every(Number.isFinite))return null;
 const end={x:road.point.x+roadNormal.x*(road.width/2+1),z:road.point.z+roadNormal.z*(road.width/2+1)};
 const vx=end.x-start.x,vz=end.z-start.z,length=Math.hypot(vx,vz);if(length<.5||length>75)return null;
 const px=-vz/length*width/2,pz=vx/length*width/2;let startX=px,startZ=pz;
 if(frontage){
  const nx=frontage.normal?.x,nz=frontage.normal?.z,normalLength=Math.hypot(nx,nz);
  if(!Number.isFinite(normalLength)||normalLength<.001||(vx*nx+vz*nz)/(length*normalLength)<.5)return null;
  if(frontage.width!==undefined&&(!Number.isFinite(frontage.width)||frontage.width<width))return null;
  // The start cross-section lies on the selected wall, even on rotated homes.
  startX=-nz/normalLength*width/2;startZ=nx/normalLength*width/2;
 }
 const points=[{x:start.x+startX,z:start.z+startZ},{x:start.x-startX,z:start.z-startZ},{x:end.x+px,z:end.z+pz},{x:end.x-px,z:end.z-pz}];
 const polygon=[points[0],points[1],points[3],points[2]];
 if(obstacles.some(obstacle=>validBounds(obstacle?.bounds)&&!sameBounds(obstacle.bounds,bounds)&&intersectsBounds(polygon,obstacle.bounds)))return null;
 // A terrain hole must omit the inferred drive; substituting sea level creates
 // floating or buried slabs. Check both edges along the complete route.
 const steps=Math.ceil(length/3);
 for(let i=0;i<=steps;i++)for(const side of [[0,2],[1,3]]){const a=points[side[0]],b=points[side[1]],t=i/steps;if(!Number.isFinite(sample(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)))return null;}
 const local=p=>[p.x-rootPosition.x,sample(p.x,p.z)+lift-rootPosition.y,p.z-rootPosition.z];
 const a=local(points[0]),b=local(points[1]),c=local(points[2]),d=local(points[3]);
 // Reverse winding so the surface normal points upward for the common
 // double-sided sidewalk/ground lighting path.
 return new Float32Array([...a,...c,...b,...b,...c,...d]);
}

export function buildResidentialDrivewayGeometry(THREE,buildings,roadAt,sample,rootPosition={x:0,y:0,z:0},obstacles=[]){
 if(typeof roadAt!=='function'||typeof sample!=='function')return null;
 const vertices=[];
 for(const building of buildings){
  const {bounds,center,frontage}=building||{};if(!bounds||!center)continue;
  const query=frontage||center,road=roadAt(query.x,query.z,90),quad=drivewayQuad({bounds,center,frontage,road,sample,rootPosition,obstacles});
  if(quad)vertices.push(...quad);
 }
 if(!vertices.length)return null;
 const geometry=new THREE.BufferGeometry(),uv=[];geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 for(let i=0;i<vertices.length;i+=3)uv.push(vertices[i]/3,vertices[i+2]/3);
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();geometry.computeBoundingSphere();geometry.userData={walkable:true,surface:'residential-driveway'};return geometry;
}
