// Road-facing entrances are inferred from mapped roads and source wall geometry.
// This is not a surveyed doorway record. Missing roads leave every wall on its
// construction finish instead of inventing a front on an arbitrary side.
const roadLoads=new Map();
export function homeRoadIndex(records,origin){
 const cells=new Map(),size=100;
 for(const row of records||[]){
  if(!['LOCAL','COLLECTOR','MAJOR STREET'].includes(row.kind))continue;
  for(let i=1;i<(row.points?.length||0);i++){
   const a=row.points[i-1],b=row.points[i];
   if(![...a,...b].every(Number.isFinite))continue;
   const segment={x1:a[0]-origin[0],z1:origin[1]-a[1],x2:b[0]-origin[0],z2:origin[1]-b[1],kind:row.kind,name:row.name};
   for(let x=Math.floor(Math.min(segment.x1,segment.x2)/size);x<=Math.floor(Math.max(segment.x1,segment.x2)/size);x++)for(let z=Math.floor(Math.min(segment.z1,segment.z2)/size);z<=Math.floor(Math.max(segment.z1,segment.z2)/size);z++){
    const key=`${x}:${z}`;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(segment);
   }
  }
 }
 return (x,z,maxDistance=90)=>{
  let best=null,distance=maxDistance;const seen=new Set(),cx=Math.floor(x/size),cz=Math.floor(z/size),radius=Math.ceil(maxDistance/size);
  for(let ix=cx-radius;ix<=cx+radius;ix++)for(let iz=cz-radius;iz<=cz+radius;iz++)for(const s of cells.get(`${ix}:${iz}`)||[]){
   if(seen.has(s))continue;seen.add(s);const dx=s.x2-s.x1,dz=s.z2-s.z1,len2=dx*dx+dz*dz;if(len2<.01)continue;
   const t=Math.max(0,Math.min(1,((x-s.x1)*dx+(z-s.z1)*dz)/len2)),px=s.x1+t*dx,pz=s.z1+t*dz,d=Math.hypot(x-px,z-pz);
   if(d<distance){distance=d;best={point:{x:px,z:pz},distance:d,kind:s.kind,name:s.name};}
  }
  return best;
 };
}
export function loadHomeRoads(tile,origin,loadBytes){
 const key=`${tile}:${origin.join(':')}`;
 if(!roadLoads.has(key))roadLoads.set(key,(async()=>{
  try{
   const path=`data/roads/${tile}.json.gz`;
   let bytes=loadBytes?await loadBytes(path):new Uint8Array(await (await fetch('./'+path,{signal:AbortSignal.timeout(8000)})).arrayBuffer());
   if(bytes[0]===31&&bytes[1]===139)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
   return homeRoadIndex(JSON.parse(new TextDecoder().decode(bytes)),origin);
  }catch{return ()=>null;}
 })());
 return roadLoads.get(key);
}
export function proxyHomeFront(center,road){
 if(!road?.point)return null;
 const dx=road.point.x-center.x,dz=road.point.z-center.z;
 if(!Number.isFinite(dx+dz)||Math.hypot(dx,dz)<.5)return null;
 return Math.abs(dx)>Math.abs(dz)?{x:Math.sign(dx),z:0}:{x:0,z:Math.sign(dz)};
}

// Group coplanar source wall triangles into connected horizontal spans. Only
// one span receives the entrance image, including on stepped/L-shaped homes.
export function homeWallFront(geometry,offset,roadAt){
 const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal');if(!p||!n||!roadAt)return null;
 const index=geometry.index,planes=new Map(),count=index?.count||p.count;
 for(let i=0;i+2<count;i+=3){
  const ids=[0,1,2].map(k=>index?index.getX(i+k):i+k),[a,b,c]=ids;
  const ux=p.getX(b)-p.getX(a),uy=p.getY(b)-p.getY(a),uz=p.getZ(b)-p.getZ(a),vx=p.getX(c)-p.getX(a),vy=p.getY(c)-p.getY(a),vz=p.getZ(c)-p.getZ(a);
  // The shipped normals are quantized to signed bytes. Derive the wall plane
  // from positions: even a small angular normal error drifts across long walls.
  const nx=uy*vz-uz*vy,nz=ux*vy-uy*vx,length=Math.hypot(nx,nz);
  if(length<1e-6||Math.abs(uz*vx-ux*vz)/length>.15)continue;
  const sign=nx*n.getX(a)+nz*n.getZ(a)<0?-1:1,x=nx/length*sign,z=nz/length*sign,d=x*p.getX(a)+z*p.getZ(a),key=[x,z,d].map(v=>Math.round(v*100)).join(':');
  if(!planes.has(key))planes.set(key,{x,z,d,spans:[]});
  const us=ids.map(j=>p.getX(j)*z-p.getZ(j)*x),ys=ids.map(j=>p.getY(j));
  planes.get(key).spans.push({min:Math.min(...us),max:Math.max(...us),low:Math.min(...ys),high:Math.max(...ys)});
 }
 let best=null,score=Infinity;
 for(const plane of planes.values()){
  const merged=[];
  for(const span of plane.spans.sort((a,b)=>a.min-b.min)){const last=merged.at(-1);if(last&&span.min<=last.max+.04){last.max=Math.max(last.max,span.max);last.low=Math.min(last.low,span.low);last.high=Math.max(last.high,span.high);}else merged.push({...span});}
  for(const span of merged){
   if(span.max-span.min<1.8||span.high-span.low<1.8)continue;
   const u=(span.min+span.max)/2,center={x:offset.x+plane.x*plane.d+plane.z*u,z:offset.z+plane.z*plane.d-plane.x*u},road=roadAt(center.x,center.z,70);
   if(!road)continue;const dx=road.point.x-center.x,dz=road.point.z-center.z,distance=Math.hypot(dx,dz),facing=(dx*plane.x+dz*plane.z)/(distance||1);
   if(facing<.6||distance<.5)continue;
   const candidateScore=distance+(1-facing)*30;
   if(candidateScore<score){score=candidateScore;best={...plane,...span,center,road,provenance:'inferred-source-wall-and-road'};}
  }
 }
 return best;
}
export function homeWallAttributes(geometry,front){
 const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal'),mask=new Float32Array(p.count),uv=new Float32Array(p.count*2),sideUv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n.getX(i),nz=n.getZ(i);
  sideUv[i*2]=(x*nz-z*nx)/3;sideUv[i*2+1]=y/3;
  if(!front)continue;const u=x*front.z-z*front.x;
  if(nx*front.x+nz*front.z>.99&&Math.abs(x*front.x+z*front.z-front.d)<.04&&u>=front.min-.04&&u<=front.max+.04){mask[i]=1;uv[i*2]=(u-front.min)/(front.max-front.min);uv[i*2+1]=(y-front.low)/(front.high-front.low);}
 }
 return {mask,uv,sideUv};
}

// One source wall draw, two shared textures; side/back walls never sample the
// door/garage image. Composite cutout alpha over solid construction material.
export function installHomeFacade(material,sideMap){
 const previous=material.onBeforeCompile,baseKey=material.customProgramCacheKey();
 material.userData.homeFrontage=true;
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);shader.uniforms.jcHomeSideMap={value:sideMap};shader.uniforms.jcHomeHasSide={value:sideMap?1:0};
  shader.vertexShader='attribute float jcHomeFront;\nattribute vec2 jcHomeSideUv;\nvarying float vJcHomeFront;\nvarying vec2 vJcHomeSideUv;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvJcHomeFront=jcHomeFront;vJcHomeSideUv=jcHomeSideUv;');
  shader.fragmentShader='uniform sampler2D jcHomeSideMap;\nuniform float jcHomeHasSide;\nvarying float vJcHomeFront;\nvarying vec2 vJcHomeSideUv;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
vec4 jcHomeSide=mix(vec4(0.78,0.74,0.66,1.0),texture2D(jcHomeSideMap,vJcHomeSideUv),jcHomeHasSide);
vec4 jcHomePhoto=texture2D(map,vMapUv);
vec4 sampledDiffuseColor=vec4(mix(jcHomeSide.rgb,jcHomePhoto.rgb,jcHomePhoto.a*vJcHomeFront),1.0);
diffuseColor*=sampledDiffuseColor;
#endif`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vJcHomeFront;');
 };
 material.customProgramCacheKey=()=>`jc-single-home-front-v1:${baseKey}`;
}
