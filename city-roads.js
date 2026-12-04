import * as THREE from './three.module.js';
import {widthForRoadKind,roadCrossSection,buildMetricRoadGeometry,createStripTerrainSampler,isStripBoulevard} from './strip-road-layout.js?v=county-pavement-v361';
import {craterDepth} from './crater-system.js';
import {loadGeneratedMaterials} from './generated-materials.js?v=227';
import {createNightAsphalt,isBellagioParisTile,createFirstTwoStripBlocksAsphalt,isFirstTwoStripBlocksTile,createFullStripAsphalt} from './strip-surface-finish.js?v=first-two-strip-blocks-v358';
// The shipped terrain uses a regular grid, triangulated along b--c.
// Sample its triangles rather than nearby building foundations.
export function terrainSampler(group){
 const ground=group.children.find(o=>o.name==='ground_inferred');
 const mesh=ground?.children.find(o=>o.isMesh),p=(mesh?.userData.jcCraterBase||mesh?.geometry)?.getAttribute('position');
 if(!p)return null;
 const n=Math.round(Math.sqrt(p.count));if(n*n!==p.count||n<2)return null;
 const dx=p.getX(1)-p.getX(0),dz=p.getZ(n)-p.getZ(0);if(!dx||!dz)return null;
 const ox=group.position.x+ground.position.x,oy=group.position.y+ground.position.y,oz=group.position.z+ground.position.z;
 return (x,z)=>{
  const u=(x-ox-p.getX(0))/dx,v=(z-oz-p.getZ(0))/dz;
  if(u<-.001||v<-.001||u>n-1+.001||v>n-1+.001)return NaN;
  const ix=Math.max(0,Math.min(n-2,Math.floor(u))),iz=Math.max(0,Math.min(n-2,Math.floor(v))),a=iz*n+ix;
  const fx=Math.max(0,Math.min(1,u-ix)),fz=Math.max(0,Math.min(1,v-iz));
  return oy+(fx+fz<=1?p.getY(a)*(1-fx-fz)+p.getY(a+1)*fx+p.getY(a+n)*fz:p.getY(a+n+1)*(fx+fz-1)+p.getY(a+1)*(1-fz)+p.getY(a+n)*(1-fx))-craterDepth(x,z,mesh.userData.craters||[]);
 };
}
// Keep software road cells below its per-mesh triangle ceiling. Every source
// triangle and UV survives; this only changes culling and scheduling units.
export function partitionSoftwareRoad(mesh,{cellSize=160,triangleLimit=128}={}){
 const geometry=mesh.geometry,positions=geometry.attributes.position,uv=geometry.attributes.uv;
 if(!positions||geometry.index||positions.count<=triangleLimit*3)return [mesh];
 const buckets=new Map();
 for(let i=0;i<positions.count;i+=3){
  const x=(positions.getX(i)+positions.getX(i+1)+positions.getX(i+2))/3,z=(positions.getZ(i)+positions.getZ(i+1)+positions.getZ(i+2))/3,key=`${Math.floor(x/cellSize)}:${Math.floor(z/cellSize)}`;
  let chunks=buckets.get(key);if(!chunks){chunks=[];buckets.set(key,chunks);}
  let chunk=chunks.at(-1);if(!chunk||chunk.p.length>=triangleLimit*9){chunk={p:[],uv:[]};chunks.push(chunk);}
  for(let n=0;n<3;n++){chunk.p.push(positions.getX(i+n),positions.getY(i+n),positions.getZ(i+n));if(uv)chunk.uv.push(uv.getX(i+n),uv.getY(i+n));}
 }
 const meshes=[];for(const chunks of buckets.values())for(const chunk of chunks){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(chunk.p,3));if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(chunk.uv,2));g.computeVertexNormals();g.computeBoundingSphere();
  const part=new THREE.Mesh(g,mesh.material);part.name=mesh.name;part.userData={...mesh.userData,roadCoverageCell:true};part.renderOrder=mesh.renderOrder;meshes.push(part);
 }
 geometry.dispose();return meshes;
}

export function roadWidth(kind){return typeof kind==='object'?roadCrossSection(kind,kind.points?.[0]?.[1]).width:widthForRoadKind(kind);}

export async function buildParkingGeometry(records,sample,{origin=[0,0],maxEdge=28,height=.12,yieldEvery=36}={}){
 const positions=[],uvs=[],markPositions=[];let areas=0,triangleCount=0;
 const pointIn=(p,ring)=>{let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if(((a[1]>p[1])!==(b[1]>p[1]))&&(p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]))inside=!inside;}return inside;};
 for(const area of records){
  if(!Array.isArray(area.rings)||!area.rings[0]?.length)continue;
  const rings=area.rings.map(r=>r.map(([x,y])=>[x-origin[0],origin[1]-y]));
  const outer=rings[0],holes=rings.slice(1).filter(r=>r.length>=4);
  const contour=outer.slice(0,-1).map(p=>new THREE.Vector2(...p)),holeContours=holes.map(r=>r.slice(0,-1).map(p=>new THREE.Vector2(...p)));
  if(contour.length<3)continue;
  let triangles;try{triangles=THREE.ShapeUtils.triangulateShape(contour,holeContours);}catch{continue;}
  const flat=contour.concat(...holeContours),vertices=triangles.map(tri=>tri.map(i=>flat[i]));
  for(const tri of vertices){const a=tri[0],b=tri[1],c=tri[2],edgeLength=Math.max(Math.hypot(a.x-b.x,a.y-b.y),Math.hypot(b.x-c.x,b.y-c.y),Math.hypot(c.x-a.x,c.y-a.y)),steps=Math.max(1,Math.min(8,Math.ceil(edgeLength/maxEdge)));
   for(let i=0;i<steps;i++)for(let j=0;j<steps-i;j++){
    const point=(u,v)=>new THREE.Vector2(a.x+(b.x-a.x)*u/steps+(c.x-a.x)*v/steps,a.y+(b.y-a.y)*u/steps+(c.y-a.y)*v/steps),p0=point(i,j),p1=point(i+1,j),p2=point(i,j+1);
    const addTriangle=points=>{const ys=points.map(p=>sample(p.x,p.y));if(ys.some(y=>!Number.isFinite(y)))return;for(let n=0;n<3;n++){const p=points[n];positions.push(p.x,ys[n]+height,p.y);uvs.push(p.x/5,p.y/5);}};
    addTriangle([p0,p2,p1]);
    if(i+j<steps-1){const p3=point(i+1,j+1);addTriangle([p1,p2,p3]);}
    if(yieldEvery&&++triangleCount%yieldEvery===0)await new Promise(resolve=>setTimeout(resolve,0));
   }
  }
  // Add subtle stall dividers to broad parcels, aligned with the longest boundary edge.
  const worldOuter=area.rings[0].slice(0,-1),worldHoles=area.rings.slice(1).map(r=>r.slice(0,-1));let edge=null;
  for(let i=0;i<worldOuter.length;i++){const a=worldOuter[i],b=worldOuter[(i+1)%worldOuter.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!edge||len>edge.len)edge={a,b,len};}
  const extent=worldOuter.reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],[Infinity,Infinity,-Infinity,-Infinity]);
  if(edge&&edge.len>22&&(extent[2]-extent[0])*(extent[3]-extent[1])>550){
   const ux=(edge.b[0]-edge.a[0])/edge.len,uy=(edge.b[1]-edge.a[1])/edge.len,vx=-uy,vy=ux,projected=worldOuter.map(([x,y])=>[x*ux+y*uy,x*vx+y*vy]),u0=Math.min(...projected.map(p=>p[0])),u1=Math.max(...projected.map(p=>p[0])),v0=Math.min(...projected.map(p=>p[1])),v1=Math.max(...projected.map(p=>p[1]));let made=0;
   const inside=(p)=>pointIn(p,worldOuter)&&!worldHoles.some(r=>pointIn(p,r));
   for(let v=v0+1.2;v<v1-1.4&&made<360;v+=5.7)for(let u=u0+1.2;u<u1-1.1&&made<360;u+=2.55){
    const p0=[u*ux+(v+.55)*vx,u*uy+(v+.55)*vy],p1=[u*ux+(v+4.45)*vx,u*uy+(v+4.45)*vy];if(!inside(p0)||!inside(p1))continue;let fits=true;for(let q=1;q<4;q++){const t=q/4;if(!inside([p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t])){fits=false;break;}}if(!fits)continue;
    const dx=p1[0]-p0[0],dy=p1[1]-p0[1],len=Math.hypot(dx,dy),nx=-dy/len*.065,ny=dx/len*.065,pts=[[p0[0]-nx,p0[1]-ny],[p0[0]+nx,p0[1]+ny],[p1[0]-nx,p1[1]-ny],[p1[0]+nx,p1[1]+ny]],ys=pts.map(p=>sample(p[0]-origin[0],origin[1]-p[1]));if(ys.some(y=>!Number.isFinite(y)))continue;
    for(const i of [0,1,2,1,3,2]){const p=pts[i];markPositions.push(p[0]-origin[0],ys[i]+height+.012,origin[1]-p[1]);}made++;
   }
  }
  areas++;
 }
 return {positions:new Float32Array(positions),uv:new Float32Array(uvs),markPositions:new Float32Array(markPositions),areas};
}
export async function buildParkingGarageGeometry(records,sample,{origin=[0,0],floorHeight=3.15,yieldEvery=24}={}){
 const deckPositions=[],columnPositions=[],trimPositions=[];let garages=0,steps=0;
 const pushBox=(center,tangent,width,depth,y0,y1,target=columnPositions)=>{const [tx,tz]=tangent,nx=-tz,nz=tx,corners=[];for(const y of [y0,y1])for(const [u,v]of [[-width/2,-depth/2],[width/2,-depth/2],[width/2,depth/2],[-width/2,depth/2]])corners.push([center[0]+tx*u+nx*v,y,center[1]+tz*u+nz*v]);for(const f of [[0,1,2,0,2,3],[4,6,5,4,7,6],[0,4,5,0,5,1],[1,5,6,1,6,2],[2,6,7,2,7,3],[3,7,4,3,4,0]])for(const i of f)target.push(...corners[i]);};
 for(const area of records){
  const rings=area.rings?.map(r=>r.map(([x,y])=>[x-origin[0],origin[1]-y]));if(!rings?.[0]?.length)continue;
  const outer=rings[0],contour=outer.slice(0,-1).map(p=>new THREE.Vector2(...p)),holes=rings.slice(1).filter(r=>r.length>=4).map(r=>r.slice(0,-1).map(p=>new THREE.Vector2(...p)));let triangles;try{triangles=THREE.ShapeUtils.triangulateShape(contour,holes);}catch{continue;}const flat=contour.concat(...holes),samples=outer.slice(0,-1).map(p=>sample(p[0],p[1])).filter(Number.isFinite),base=samples.length?samples.reduce((a,b)=>a+b,0)/samples.length:0,levels=Math.max(2,Math.min(12,Math.round(area.levels||4)));
  for(let floor=1;floor<=levels;floor++){const y=base+floorHeight*floor;for(const tri of triangles)for(const i of [0,2,1]){const p=flat[tri[i]];deckPositions.push(p.x,y,p.y);}if(yieldEvery&&++steps%yieldEvery===0)await new Promise(resolve=>setTimeout(resolve,0));}
  for(const ring of rings){const pts=ring.slice(0,-1);for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<2)continue;const tangent=[dx/length,dz/length],count=Math.max(1,Math.ceil(length/8));for(let n=0;n<=count;n++){const t=n/count,x=a[0]+dx*t,z=a[1]+dz*t,ground=sample(x,z);if(!Number.isFinite(ground))continue;pushBox([x,z],tangent,.68,.72,ground,ground+floorHeight*levels);for(let floor=1;floor<=levels;floor++)pushBox([x,z],tangent,1,.45,ground+floorHeight*floor-.18,ground+floorHeight*floor+.12);}const ground=sample((a[0]+b[0])/2,(a[1]+b[1])/2);if(Number.isFinite(ground))for(let floor=1;floor<=levels;floor++)pushBox([(a[0]+b[0])/2,(a[1]+b[1])/2],tangent,length,.12,ground+floorHeight*floor-.34,ground+floorHeight*floor-.26,trimPositions);}}
  garages++;
 }
 return {deckPositions:new Float32Array(deckPositions),columnPositions:new Float32Array(columnPositions),trimPositions:new Float32Array(trimPositions),garages};
}
export function isPointWithinRoadway(segment,x,z,margin=1.4){const dx=segment.x2-segment.x1,dz=segment.z2-segment.z1,length=dx*dx+dz*dz,t=length?THREE.MathUtils.clamp(((x-segment.x1)*dx+(z-segment.z1)*dz)/length,0,1):0;return Math.hypot(x-(segment.x1+t*dx),z-(segment.z1+t*dz))<segment.width/2+margin;}
export async function buildRoadGeometry(...args){return buildMetricRoadGeometry(...args);}

export async function buildCountyPavementGeometry(records,sample,{origin=[0,0],height=.04,uvBounds=null,yieldEvery=600}={}){
 const positions=[],uvs=[];let surfaces=0;
 for(const row of records){
  const rings=row.rings;if(!Array.isArray(rings)||!rings.length||rings[0].length<4)continue;
  const contour=rings[0].slice(0,-1).map(p=>new THREE.Vector2(p[0]-origin[0],origin[1]-p[1]));
  const holes=rings.slice(1).filter(r=>r.length>=4).map(r=>r.slice(0,-1).map(p=>new THREE.Vector2(p[0]-origin[0],origin[1]-p[1])));
  let triangles;try{triangles=THREE.ShapeUtils.triangulateShape(contour,holes);}catch{continue;}
  const flat=contour.concat(...holes);
  function emit(a,b,c,depth){
   const points=[a,b,c],heights=points.map(p=>sample(p.x,p.y));
   if(!heights.every(Number.isFinite))return;
   let split=-1,worst=.04;
   if(depth<12)for(let i=0;i<3;i++){
    const j=(i+1)%3;
    if(points[i].distanceToSquared(points[j])<=36)continue;
    const mid=points[i].clone().lerp(points[j],.5);
    const error=Math.abs(sample(mid.x,mid.y)-(heights[i]+heights[j])*.5);
    if(error>worst){split=i;worst=error;}
   }
   if(split>=0){
    const p=points[split],q=points[(split+1)%3],r=points[(split+2)%3],mid=p.clone().lerp(q,.5);
    emit(p,mid,r,depth+1);emit(mid,q,r,depth+1);return;
   }
   for(let i=0;i<3;i++){
    const p=points[i];positions.push(p.x,heights[i]+height,p.y);
    if(uvBounds)uvs.push((p.x+origin[0]-uvBounds[0])/(uvBounds[2]-uvBounds[0]),(uvBounds[3]-origin[1]+p.y)/(uvBounds[3]-uvBounds[1]));
    else uvs.push(p.x/4,p.y/4);
   }
  }
  for(const indices of triangles)emit(...indices.map(i=>flat[i]),0);
  surfaces++;if(surfaces%yieldEvery===0)await new Promise(resolve=>setTimeout(resolve,0));
 }
 return {positions:new Float32Array(positions),uvs:new Float32Array(uvs),surfaces};
}

export function createRoadNetwork(game,{loadStripSources=null}={}){
 const active=new Map(),pending=new Set(),roadFailures=new Map(),parkingPending=new Set(),samplers=new WeakMap(),roadCells=new Map(),roadTileCells=new Map(),corridorRoadMaterials=new Map(),cellSize=48;let revision=0,disposed=false,parkingManifest=null,stripData=null,stripError=null,fallbackSample=null;
 const persistentSources=new Map(),persistentRows=new Map();
 const surfaceManifests=new Map();
 const tileBounds=(id)=>{const match=/^C(\d{2})_R(\d{2})$/.exec(id);if(!match)return null;const b=game.cityBounds||[648949.782,3983561.814,683949.782,4018561.814],west=b[0]+Number(match[1])*1000,south=b[1]+Number(match[2])*1000;return [west,south,west+1000,south+1000];};
 function photoSurfaceInfo(group,id){let info=null;group?.traverse?.(object=>{if(info||!object.isMesh)return;const materials=Array.isArray(object.material)?object.material:[object.material];for(const material of materials){const map=material?.map;if(material?.name!=='NAIP_ground'||!map)continue;const bounds=map.userData?.jcSharedAerialOverview?game.cityBounds||[648949.782,3983561.814,683949.782,4018561.814]:tileBounds(id);if(bounds)info={map,bounds};break;}});if(!info){const map=game.persistentAerial?.entries?.get(id)?.nearTexture,bounds=tileBounds(id);if(map&&bounds)info={map,bounds};}return info;}
 function aerialPhotoMaterial(map,name){return new THREE.MeshStandardMaterial({name,map,color:0xffffff,roughness:1,metalness:0,side:THREE.DoubleSide});}
 function mapAerialUvs(mesh,id,bounds){if(!bounds)return;const position=mesh.geometry.getAttribute('position');if(!position)return;const tile=tileBounds(id),isTile=mesh.material?.map?.userData?.jcDetailAerialTile===id||mesh.material?.userData?.jcPersistentAerialTile===id,b=isTile&&tile?tile:bounds,uv=new Float32Array(position.count*2);for(let i=0;i<position.count;i++){const e=position.getX(i)+game.origin[0],n=game.origin[1]-position.getZ(i);uv[i*2]=(e-b[0])/(b[2]-b[0]);uv[i*2+1]=(b[3]-n)/(b[3]-b[1]);}mesh.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));}
 function refreshAerialTile(event){const id=event?.detail?.tile,root=active.get(id);if(!id||!root)return;const info=photoSurfaceInfo(root.userData.sourceGroup,id);if(!info)return;for(const mesh of root.children){if(!mesh.userData.aerialPhotoEligible)continue;if(!sharedMaterials.has(mesh.material))mesh.material.dispose();mesh.material=aerialPhotoMaterial(info.map,`Photographed ${mesh.userData.surface} ${id}`);mesh.userData.aerialPhotoSurface=true;mapAerialUvs(mesh,id,info.bounds);}}
 const mats=[
  new THREE.MeshStandardMaterial({name:'Strip asphalt',color:0x343638,roughness:.9,side:THREE.DoubleSide}),
  new THREE.MeshStandardMaterial({name:'Strip sidewalk',color:0xb7afa0,roughness:.94,side:THREE.DoubleSide}),
  new THREE.MeshStandardMaterial({name:'Yellow road paint',color:0xd7b34c,roughness:.76,side:THREE.DoubleSide}),
  new THREE.MeshStandardMaterial({name:'White road paint',color:0xe5e3d9,roughness:.78,side:THREE.DoubleSide}),
  new THREE.MeshStandardMaterial({name:'Precast curb',color:0xb6b1a5,roughness:.92,side:THREE.DoubleSide}),
  new THREE.MeshStandardMaterial({name:'Concrete gutter',color:0x8f908b,roughness:.88,side:THREE.DoubleSide})
 ],parkingMat=new THREE.MeshStandardMaterial({color:0x444648,roughness:.95,side:THREE.DoubleSide}),parkingMarkMat=new THREE.MeshBasicMaterial({color:0xd8d4c9,side:THREE.DoubleSide}),garageTrimMat=new THREE.MeshStandardMaterial({color:0x84dfff,emissive:0x174b65,emissiveIntensity:.8,roughness:.4,side:THREE.DoubleSide});
 const sharedMaterials=new Set([...mats,parkingMat,parkingMarkMat,garageTrimMat]);
 const surfaceMaterials={asphalt:mats[0],sidewalk:mats[1],curb:mats[4],gutter:mats[5],parking:parkingMat,corridor:corridorRoadMaterials};
 for(const [key,value]of Object.entries(surfaceMaterials))if(value?.isMaterial)value.userData.roadSurface=key;

 loadGeneratedMaterials(['asphalt','sidewalk']).then(maps=>{if(disposed)return;for(const [i,key]of [[0,'asphalt'],[1,'sidewalk']]){if(!maps[key]||mats[i].userData.stripPhotorealSurface||mats[i].map?.userData?.masterEngine)continue;const map=maps[key].clone();map.needsUpdate=true;map.anisotropy=Math.min(8,game.renderer?.capabilities?.getMaxAnisotropy?.()||2);mats[i].map=map;mats[i].color.set('#ffffff');mats[i].roughness=i===0?.82:.96;const relief=map.clone();relief.colorSpace=THREE.NoColorSpace;relief.needsUpdate=true;mats[i].bumpMap=relief;mats[i].bumpScale=i===0?.012:.018;mats[i].needsUpdate=true;}
  for(const material of corridorRoadMaterials.values()){if(material.userData.stripPhotorealSurface)continue;material.map=mats[0].map;material.bumpMap=mats[0].bumpMap;material.needsUpdate=true;}
 }).catch(()=>{});
 const engineLoader=new THREE.TextureLoader();
 const engineMaps=[];
 if(typeof document!=='undefined')for(const [name,targets] of [['asphalt',[mats[0],parkingMat]],['concrete',[mats[1],mats[4],mats[5]]]])for(const channel of ['basecolor','normal','orm'])engineLoader.load(`./assets/master-v9/${name}_${channel}.webp`,texture=>{
  if(disposed){texture.dispose();return;}engineMaps.push(texture);texture.userData.masterEngine=true;texture.colorSpace=channel==='basecolor'?THREE.SRGBColorSpace:THREE.NoColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=2;
  for(const mat of targets){if(mat.userData.stripPhotorealSurface)continue;if(channel==='basecolor'){mat.map=texture;mat.color.set(0xffffff);}else if(channel==='normal'){mat.normalMap=texture;mat.normalScale.set(.22,.22);}else mat.roughnessMap=texture;mat.needsUpdate=true;}
  if(name==='asphalt')for(const material of corridorRoadMaterials.values()){if(material.userData.stripPhotorealSurface)continue;if(channel==='basecolor')material.map=texture;else if(channel==='normal'){material.normalMap=texture;material.clearcoatNormalMap=texture;material.normalScale.set(.22,.22);material.clearcoatNormalScale.set(.14,.14);}else{material.roughnessMap=texture;material.clearcoatRoughnessMap=texture;}material.needsUpdate=true;}
 },undefined,()=>{});
 function sample(x,z){for(const group of game.loaded.values()){let fn=samplers.get(group);if(!fn){fn=terrainSampler(group);if(fn)samplers.set(group,fn);}const value=fn?.(x,z);if(Number.isFinite(value))return value;}return fallbackSample?.(x,z)??NaN;}
 function sampleSurface(x,z){
  const y=sample(x,z);if(!Number.isFinite(y))return y;
  const candidates=roadCells.get(`${Math.floor(x/cellSize)}:${Math.floor(z/cellSize)}`)||[];
  let sidewalk=0;
  for(const segment of candidates){const dx=segment.x2-segment.x1,dz=segment.z2-segment.z1,len=dx*dx+dz*dz,t=len?THREE.MathUtils.clamp(((x-segment.x1)*dx+(z-segment.z1)*dz)/len,0,1):0,distance=Math.hypot(x-segment.x1-t*dx,z-segment.z1-t*dz);
   if(distance<=segment.width/2)return y+.1;
   if(distance<=segment.width/2+segment.curb+segment.sidewalk)sidewalk=Math.max(sidewalk,segment.sidewalkHeight);
  }
  return y+sidewalk;
 }

 function removeRoadTile(id){const cells=roadTileCells.get(id);if(!cells)return;for(const [key,segments] of cells){const all=roadCells.get(key);if(!all)continue;const keep=all.filter(segment=>!segments.includes(segment));if(keep.length)roadCells.set(key,keep);else roadCells.delete(key);}roadTileCells.delete(id);}
 function indexRoads(id,rows){removeRoadTile(id);const tileCells=new Map();for(const road of rows){const points=road.points;if(!Array.isArray(points)||points.length<2)continue;const profile=roadCrossSection(road,points.reduce((n,p)=>n+p[1],0)/points.length),width=profile.width;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(!Array.isArray(a)||!Array.isArray(b))continue;const s={x1:a[0]-game.origin[0],z1:game.origin[1]-a[1],x2:b[0]-game.origin[0],z2:game.origin[1]-b[1],width,sidewalk:profile.sidewalk,curb:profile.curb,sidewalkHeight:profile.height,strip:profile.strip,name:String(road.name||'Unnamed street').trim()||'Unnamed street',kind:road.kind};if(![s.x1,s.z1,s.x2,s.z2].every(Number.isFinite))continue;const pad=width/2+profile.curb+profile.sidewalk+1;for(let ix=Math.floor((Math.min(s.x1,s.x2)-pad)/cellSize);ix<=Math.floor((Math.max(s.x1,s.x2)+pad)/cellSize);ix++)for(let iz=Math.floor((Math.min(s.z1,s.z2)-pad)/cellSize);iz<=Math.floor((Math.max(s.z1,s.z2)+pad)/cellSize);iz++){const key=`${ix}:${iz}`;if(!roadCells.has(key))roadCells.set(key,[]);if(!tileCells.has(key))tileCells.set(key,[]);roadCells.get(key).push(s);tileCells.get(key).push(s);}}}roadTileCells.set(id,tileCells);}
 function applyCountyPavementWidths(rows,pavementRows){const candidates=new Map();for(const row of pavementRows){if(!row.name||!Number.isFinite(row.widthFt)||row.widthFt<=0)continue;const key=row.name.trim().toUpperCase(),ring=row.rings?.[0]||[];if(ring.length<4)continue;const center=ring.slice(0,-1).reduce((p,q)=>[p[0]+q[0]/(ring.length-1),p[1]+q[1]/(ring.length-1)],[0,0]);if(!candidates.has(key))candidates.set(key,[]);candidates.get(key).push({center,width:row.widthFt*.3048});}for(const road of rows){if(isStripBoulevard(road))continue;const list=candidates.get(String(road.name||'').trim().toUpperCase());if(!list?.length)continue;const center=road.points.reduce((p,q)=>[p[0]+q[0]/road.points.length,p[1]+q[1]/road.points.length],[0,0]);let nearest=null;for(const candidate of list){const d=Math.hypot(center[0]-candidate.center[0],center[1]-candidate.center[1]);if(!nearest||d<nearest.d)nearest={d,width:candidate.width};}if(nearest&&nearest.d<80)road.pavementWidth=nearest.width;}}
 async function mappedSurfaceTile(kind,id){const key=kind==='sidewalk'?'sidewalk':'pavement',manifestPath=`./data/${key}-network-v1.json`,directory=kind==='sidewalk'?'sidewalks':'pavement';if(!surfaceManifests.has(key))surfaceManifests.set(key,fetch(manifestPath).then(r=>{if(!r.ok)throw Error(key+' index '+r.status);return r.json();}));const manifest=await surfaceManifests.get(key);if(!manifest.tiles.includes(id))return [];const response=await fetch(`./data/${directory}/${id}.json.gz`,{signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error(key+' tile '+response.status);let bytes=new Uint8Array(await response.arrayBuffer());if(bytes[0]===31&&bytes[1]===139)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());return JSON.parse(new TextDecoder().decode(bytes));}
 function applyCountyPavementWidths(rows,pavementRows){const candidates=new Map();for(const row of pavementRows){if(!row.name||!Number.isFinite(row.widthFt)||row.widthFt<=0)continue;const key=row.name.trim().toUpperCase(),ring=row.rings?.[0]||[];if(ring.length<4)continue;const center=ring.slice(0,-1).reduce((p,q)=>[p[0]+q[0]/(ring.length-1),p[1]+q[1]/(ring.length-1)],[0,0]);if(!candidates.has(key))candidates.set(key,[]);candidates.get(key).push({center,width:row.widthFt*.3048});}for(const road of rows){if(isStripBoulevard(road))continue;const list=candidates.get(String(road.name||'').trim().toUpperCase());if(!list?.length)continue;const center=road.points.reduce((p,q)=>[p[0]+q[0]/road.points.length,p[1]+q[1]/road.points.length],[0,0]);let nearest=null;for(const candidate of list){const d=Math.hypot(center[0]-candidate.center[0],center[1]-candidate.center[1]);if(!nearest||d<nearest.d)nearest={d,width:candidate.width};}if(nearest&&nearest.d<80)road.pavementWidth=nearest.width;}}
 async function mappedSurfaceTile(kind,id){const key=kind==='sidewalk'?'sidewalk':'pavement',manifestPath=`./data/${key}-network-v1.json`,directory=kind==='sidewalk'?'sidewalks':'pavement';if(!surfaceManifests.has(key))surfaceManifests.set(key,fetch(manifestPath).then(r=>{if(!r.ok)throw Error(key+' index '+r.status);return r.json();}));const manifest=await surfaceManifests.get(key);if(!manifest.tiles.includes(id))return [];const response=await fetch(`./data/${directory}/${id}.json.gz`,{signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error(key+' tile '+response.status);let bytes=new Uint8Array(await response.arrayBuffer());if(bytes[0]===31&&bytes[1]===139)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());return JSON.parse(new TextDecoder().decode(bytes));}
 function isRoadway(x,z){const candidates=roadCells.get(`${Math.floor(x/cellSize)}:${Math.floor(z/cellSize)}`)||[];return candidates.some(segment=>isPointWithinRoadway(segment,x,z));}
 function nearestRoad(x,z,maxDistance=90){const ix=Math.floor(x/cellSize),iz=Math.floor(z/cellSize),candidates=[];for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)candidates.push(...(roadCells.get(`${ix+dx}:${iz+dz}`)||[]));let best=null,bestDistance=maxDistance;for(const segment of candidates){const dx=segment.x2-segment.x1,dz=segment.z2-segment.z1,len=Math.hypot(dx,dz),t=len?THREE.MathUtils.clamp(((x-segment.x1)*dx+(z-segment.z1)*dz)/(len*len),0,1):0,px=segment.x1+t*dx,pz=segment.z1+t*dz,d=Math.hypot(x-px,z-pz);if(d<bestDistance){bestDistance=d;const tx=len?dx/len:1,tz=len?dz/len:0,sideX=x-px,sideZ=z-pz,sideLength=Math.hypot(sideX,sideZ)||1,sign=(sideX*(-tz)+sideZ*tx)>=0?1:-1;best={name:segment.name,kind:segment.kind,distance:d,width:segment.width,point:{x:px,z:pz},tangent:{x:tx,z:tz},normal:{x:-tz*sign,z:tx*sign}};}}return best;}
 async function parkingFor(id,group,root){
  if(parkingPending.has(id))return;parkingPending.add(id);
  try{
   parkingManifest ||= await fetch('./data/parking-network.json').then(r=>{if(!r.ok)throw Error('Parking index '+r.status);return r.json();});
   if(parkingManifest.tiles.includes(id)){
    const response=await fetch(`./data/parking-lots/${id}.json.gz`,{signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('Parking tile '+response.status);
    let bytes=new Uint8Array(await response.arrayBuffer());if(bytes[0]===31&&bytes[1]===139)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const records=JSON.parse(new TextDecoder().decode(bytes)),geometry=await buildParkingGeometry(records,(x,z)=>sample(x,z),{origin:game.origin});
    if(!disposed&&game.loaded.get(id)===group&&geometry.positions.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(geometry.positions,3));g.setAttribute('uv',new THREE.BufferAttribute(geometry.uv,2));g.computeVertexNormals();g.computeBoundingSphere();const mesh=new THREE.Mesh(g,parkingMat);mesh.name='Satellite-aligned parking-lot pavement';mesh.renderOrder=1;mesh.userData={surface:'parking-lot',walkable:true,driveable:true,areaCount:geometry.areas};root.add(mesh);if(geometry.markPositions.length){const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(geometry.markPositions,3));mg.computeVertexNormals();mg.computeBoundingSphere();const markings=new THREE.Mesh(mg,parkingMarkMat);markings.name='Painted parking stall dividers';markings.renderOrder=2;root.add(markings);}root.userData.parkingAreas=geometry.areas;}
   }
   if(parkingManifest.garageTiles?.includes(id)){
    const response=await fetch(`./data/parking-garages/${id}.json.gz`,{signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('Garage tile '+response.status);
    let bytes=new Uint8Array(await response.arrayBuffer());if(bytes[0]===31&&bytes[1]===139)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const records=JSON.parse(new TextDecoder().decode(bytes)),geometry=await buildParkingGarageGeometry(records,(x,z)=>sample(x,z),{origin:game.origin});
    if(!disposed&&game.loaded.get(id)===group&&geometry.garages){const addMesh=(positions,material,name)=>{if(!positions.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(positions,3));g.computeVertexNormals();g.computeBoundingSphere();const mesh=new THREE.Mesh(g,material);mesh.name=name;mesh.userData={surface:'parking-garage',levels:'mapped'};root.add(mesh);};addMesh(geometry.deckPositions,mats[1],'Open parking garage decks');addMesh(geometry.columnPositions,mats[1],'Open-sided parking garage columns');addMesh(geometry.trimPositions,garageTrimMat,'Parking garage neon level bands');root.userData.parkingGarages=geometry.garages;}
   }
  }catch(error){console.warn('Mapped parking unavailable for '+id,error.message);}finally{parkingPending.delete(id);}
 }
 async function sync(){
  if(disposed)return;
  const token=++revision,wanted=new Map(persistentSources);for(const [id,group]of game.loaded)wanted.set(id,group);
  for(const [id,root]of active)if(wanted.get(id)!==root.userData.sourceGroup||persistentRows.has(id)&&root.userData.stripDataRevision!==1){game.scene.remove(root);root.children.forEach(m=>{m.geometry.dispose();if(!sharedMaterials.has(m.material))m.material.dispose();});corridorRoadMaterials.delete(id);active.delete(id);removeRoadTile(id);}
  for(const [id,group]of wanted){
   if(active.has(id)||pending.has(id))continue;
   pending.add(id);roadFailures.delete(id);
   try{
    const persistent=!!group.userData?.persistentStripRoads,strip=persistentRows.get(id);let rows;
    if(persistent)rows=strip.roads;else{
     const response=await fetch(`./data/roads/${id}.json.gz`,{signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('Road tile '+response.status);
     let bytes=new Uint8Array(await response.arrayBuffer());if(bytes[0]===31&&bytes[1]===139)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());rows=JSON.parse(new TextDecoder().decode(bytes));
     if(strip){const ids=new Set(strip.roads.map(road=>road.id));rows=rows.filter(road=>!ids.has(road.id)).concat(strip.roads);}
    }
    const fn=persistent?fallbackSample:terrainSampler(group);if(!fn)throw Error('Terrain is unavailable for mapped roads');
    let pavementRows=[],sidewalkRows=[];const [pavementResult,sidewalkResult]=await Promise.allSettled([mappedSurfaceTile('pavement',id),mappedSurfaceTile('sidewalk',id)]);if(pavementResult.status==='fulfilled')pavementRows=pavementResult.value;else console.warn('County pavement unavailable for '+id,pavementResult.reason?.message);if(sidewalkResult.status==='fulfilled')sidewalkRows=sidewalkResult.value;else console.warn('County sidewalk unavailable for '+id,sidewalkResult.reason?.message);
    applyCountyPavementWidths(rows,pavementRows);
    const photoInfo=photoSurfaceInfo(group,id);
    const geometry=await buildRoadGeometry(rows,(x,z)=>{const value=sample(x,z);for(const group of game.loaded.values()){const mesh=group.children.find(o=>o.name==='ground_inferred')?.children.find(o=>o.isMesh);if(mesh?.userData.craters?.length&&Number.isFinite(terrainSampler(group)?.(x,z)))return value+craterDepth(x,z,mesh.userData.craters);}return value;},{origin:game.origin,junctionRecords:rows.concat(strip?.junctionRecords||[])});
    const pavementGeometry=pavementRows.length?await buildCountyPavementGeometry(pavementRows,(x,z)=>sample(x,z),{origin:game.origin,uvBounds:photoInfo?.bounds}):null,sidewalkGeometry=sidewalkRows.length?await buildCountyPavementGeometry(sidewalkRows,(x,z)=>sample(x,z),{origin:game.origin,height:.18,uvBounds:photoInfo?.bounds}):null;
    if(disposed||(game.loaded.get(id)||persistentSources.get(id))!==group)continue;
    indexRoads(id,rows);
    const root=new THREE.Group();root.name='Mapped roads '+id;
    geometry.layers.forEach((layer,i)=>{
     if(!layer.positions.length)return;
     const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(layer.positions,3));g.setAttribute('uv',new THREE.BufferAttribute(layer.uv,2));g.computeVertexNormals();g.computeBoundingSphere();let material=mats[i];
     if(i===0&&isBellagioParisTile(id)){material=createNightAsphalt(mats[0]);corridorRoadMaterials.set(id,material);}else if(i===0&&isFirstTwoStripBlocksTile(id)){material=createFirstTwoStripBlocksAsphalt(mats[0]);corridorRoadMaterials.set(id,material);}else if(i===0&&strip){material=createFullStripAsphalt(mats[0]);corridorRoadMaterials.set(id,material);}
     const surface=['roadway','sidewalk','centerline','lane-marking','curb','gutter'][i],aerialPhotoEligible=i===0&&!strip&&!isBellagioParisTile(id)&&!isFirstTwoStripBlocksTile(id);
     if(aerialPhotoEligible&&photoInfo)material=aerialPhotoMaterial(photoInfo.map,`Photographed roadway ${id}`);
     const mesh=new THREE.Mesh(g,material);mesh.receiveShadow=i<=1||i>=4;mesh.castShadow=i===4;
     if(aerialPhotoEligible&&photoInfo)mapAerialUvs(mesh,id,photoInfo.bounds);
     mesh.userData={surface,walkable:i<=1||i>=4,driveable:i===0||i===5,stripBenchmark:isBellagioParisTile(id),stripFirstTwoBlocks:isFirstTwoStripBlocksTile(id),aerialPhotoEligible,aerialPhotoSurface:aerialPhotoEligible&&!!photoInfo};for(const part of game.renderer?.isCPURenderer?partitionSoftwareRoad(mesh):[mesh])root.add(part);
    });
    if(sidewalkGeometry?.positions.length){const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sidewalkGeometry.positions,3));sg.setAttribute('uv',new THREE.BufferAttribute(sidewalkGeometry.uvs,2));sg.computeVertexNormals();sg.computeBoundingSphere();const sidewalks=new THREE.Mesh(sg,photoInfo?aerialPhotoMaterial(photoInfo.map,`Photographed sidewalks ${id}`):mats[1]);sidewalks.name='County-mapped sidewalk footprints';sidewalks.renderOrder=2;sidewalks.receiveShadow=true;sidewalks.userData={surface:'county-sidewalk',walkable:true,source:'Clark County GISMO sidewalk inventory',features:sidewalkGeometry.surfaces,aerialPhotoEligible:true};root.add(sidewalks);}
    if(pavementGeometry?.positions.length){const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pavementGeometry.positions,3));pg.setAttribute('uv',new THREE.BufferAttribute(pavementGeometry.uvs,2));pg.computeVertexNormals();pg.computeBoundingSphere();const pavement=new THREE.Mesh(pg,photoInfo?aerialPhotoMaterial(photoInfo.map,`Photographed pavement ${id}`):mats[0]);pavement.name='County-mapped pavement footprints';pavement.renderOrder=3;pavement.receiveShadow=true;pavement.userData={surface:'county-pavement',walkable:true,driveable:true,source:'Clark County GISMO pavement polygons',features:pavementGeometry.surfaces,aerialPhotoEligible:true};root.add(pavement);}
    root.userData.sourceGroup=group;root.userData.roadRecords=rows.length;root.userData.pavementSurfaces=pavementGeometry?.surfaces||0;root.userData.sidewalkSurfaces=sidewalkGeometry?.surfaces||0;root.userData.persistentStripRoads=persistent;root.userData.stripMetres=geometry.stripMetres;root.userData.stripDataRevision=strip?1:0;game.scene.add(root);active.set(id,root);if(!persistent)parkingFor(id,group,root);window.dispatchEvent(new CustomEvent('jc-roads-loaded',{detail:{tile:id,records:rows}}));
   }catch(error){if((game.loaded.get(id)||persistentSources.get(id))===group)roadFailures.set(id,error.message);console.warn('Mapped roads unavailable for '+id,error.message);}finally{pending.delete(id);}
   if(token!==revision)break;
  }
 }
 const ready=(loadStripSources?Promise.resolve().then(loadStripSources):typeof document!=='undefined'?Promise.all([
  fetch('./data/strip-boulevard-roads-v1.json').then(r=>{if(!r.ok)throw Error('Strip road coverage '+r.status);return r.json();}),
  fetch('./data/city-terrain-v344.bin').then(r=>{if(!r.ok)throw Error('Strip terrain '+r.status);return r.arrayBuffer();}).then(b=>new Uint8Array(b)),
  fetch('./data/aerial-terrain-v343.json').then(r=>{if(!r.ok)throw Error('Strip detail terrain '+r.status);return r.json();})
 ]).then(([data,terrain,aerial])=>({data,terrain,aerial})):Promise.resolve(null)).then(async sources=>{
  if(!sources||disposed)return;
  stripData=sources.data;if(stripData.version!==1||!Array.isArray(stripData.tiles))throw Error('Invalid Strip road coverage');
  fallbackSample=createStripTerrainSampler(sources.terrain,sources.aerial,{origin:game.origin,bounds:Array.isArray(game.cityBounds)?game.cityBounds:undefined});
  for(const tile of stripData.tiles){persistentRows.set(tile.id,tile);persistentSources.set(tile.id,{userData:{persistentStripRoads:true},name:'Persistent source roads '+tile.id});}
  await sync();
 }).catch(error=>{stripError=error.message;console.warn('Persistent Strip paving unavailable',error.message);});

 function isTileReady(id){const group=game.loaded.get(id);return !disposed&&!!group&&active.get(id)?.userData.sourceGroup===group;}
 async function whenTileReady(id,{timeoutMs=60000}={}){
  const group=game.loaded.get(id);if(!group)throw Error(`Destination tile ${id} is not loaded`);
  const deadline=performance.now()+Math.max(1,Number(timeoutMs)||60000);roadFailures.delete(id);sync();
  while(true){
   if(disposed)throw Error('Road network was disposed');
   if(game.loaded.get(id)!==group)throw Error(`Destination tile ${id} changed before its roads were ready`);
   if(isTileReady(id))return;
   if(!pending.has(id)&&roadFailures.has(id)){const message=roadFailures.get(id);roadFailures.delete(id);throw Error(`Roads for ${id} failed: ${message}`);}
   if(performance.now()>=deadline)throw Error(`Roads for ${id} did not finish loading`);
   await new Promise(resolve=>setTimeout(resolve,100));
  }
 }
 const timer=setInterval(sync,1500);window.addEventListener('jc-tiles-loaded',sync);window.addEventListener('jc-aerial-ground-ready',refreshAerialTile);sync();
 return {sample:sampleSurface,sync,whenTileReady,isTileReady,isRoadway,nearestRoad,surfaceMaterials,ready,stats:()=>({tiles:active.size,stripTiles:persistentSources.size,renderedStripTiles:[...persistentSources.keys()].filter(id=>active.has(id)).length,pendingTiles:pending.size,persistentTiles:[...active.values()].filter(root=>root.userData.persistentStripRoads).length,stripMetres:[...active.values()].reduce((n,root)=>n+(root.userData.stripMetres||0),0),pavementSurfaces:[...active.values()].reduce((n,g)=>n+(g.userData.pavementSurfaces||0),0),sidewalkSurfaces:[...active.values()].reduce((n,g)=>n+(g.userData.sidewalkSurfaces||0),0),stripError,roads:[...active.values()].reduce((n,g)=>n+g.userData.roadRecords,0),parkingAreas:[...active.values()].reduce((n,g)=>n+(g.userData.parkingAreas||0),0),parkingGarages:[...active.values()].reduce((n,g)=>n+(g.userData.parkingGarages||0),0),drawCalls:[...active.values()].reduce((n,g)=>n+g.children.length,0)}),dispose(){disposed=true;clearInterval(timer);window.removeEventListener('jc-tiles-loaded',sync);window.removeEventListener('jc-aerial-ground-ready',refreshAerialTile);revision++;for(const root of active.values()){game.scene.remove(root);root.children.forEach(m=>{m.geometry.dispose();if(!sharedMaterials.has(m.material))m.material.dispose();});}active.clear();roadFailures.clear();corridorRoadMaterials.clear();roadCells.clear();roadTileCells.clear();mats[0].map?.dispose();mats[1].map?.dispose();mats[0].bumpMap?.dispose();mats[1].bumpMap?.dispose();mats.forEach(m=>m.dispose());parkingMat.dispose();parkingMarkMat.dispose();garageTrimMat.dispose();engineMaps.forEach(t=>t.dispose());}};
}
