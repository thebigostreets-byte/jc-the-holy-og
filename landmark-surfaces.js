import {getFacadeEmissiveMap} from './photo-facades.js?v=291';

// Art-directed finishes for recovered geometry, using the shared 512px pool.
// These are material photographs, not a survey of each property's exterior.
export function landmarkSurface(buildingId,mesh,library){
 const {photos=[],physical=[],generated={}}=library;
 const name=mesh.name.toLowerCase(),material=mesh.material.name.toLowerCase();
 const pick=(map,scale,roughness,metalness=0,tint=null,windows=false,maskType='photo',emissiveColor='#ffffff')=>({map,scale,roughness,metalness,tint,windows,maskType,emissiveColor});
 if(/water|lava|molten_pool|light_trim/.test(material))return null;
 if(material==='road'||/ground_slab|^site$/.test(name))return pick(generated.asphalt,[8,8],.96);
 if(material==='sidewalk')return pick(generated.sidewalk||physical[1],[4,4],.94);
 if(buildingId==='NGA14-536631'&&/glass|hell_stone/.test(material)&&generated.infernal){
  const map=/podium|base|entry/.test(name)?generated.infernalPodium||generated.infernal:/wing/.test(name)?generated.infernalMural||generated.infernal:generated.infernal;
  return pick(map,[1,1],.42,.08,'#ffffff',true,'image','#ff805c');
 }
 if(buildingId==='NGA14-369223'){
  if(material==='glass')return pick(generated.obsidian||photos[5],[12,12],.24,.22,'#ffffff',!!generated.obsidian,generated.obsidian?'image':'photo');
  if(material==='stone')return pick(physical[3],[5,5],.87);
 }
 if(buildingId==='NGA14-395311'&&/glass/.test(material))return pick(generated.bloodbay||generated.bronze||photos[5],[25,23],.3,.22,'#ffffff',!!generated.bloodbay,generated.bloodbay?'image':'photo','#ff3748');
 if(buildingId==='NGA14-509292'){
  if(/shaft_|pedestal|pod_support/.test(name))return pick(physical[1],[4,4],.88,0,'#eeeae2');
  if(/^(main|upper|lower)_pod$|^hotel_/.test(name))return pick(generated.scarletspire||photos[5],[12,12],.28,.18,'#ffffff',true,generated.scarletspire?'image':'photo');
  if(/mast|antenna|roof_detail|canopy/.test(name))return pick(physical[5],[3,3],.4,.65,'#d7dce0');
  return pick(physical[1],[5,5],.84,0,'#e8e3d9');
 }
 if(buildingId==='NGA14-536759'&&material==='hell_stone')return pick(generated.ashenkeep||physical[3],[5,5],.88,0,'#ffffff',false,generated.ashenkeep?'image':'photo');
 if(/glass/.test(material)){
  if(buildingId==='NGA14-536631')return pick(photos[5],[18,16],.28,.2,'#b91f2f',true);
  return pick(generated.bronze||photos[5],[22,26],.3,.3,'#ffffff',true);
 }
 if(buildingId==='NGA14-533640'&&/^sky_/.test(name)){
  const slot=Number(name.split('_')[1])%3;
  return pick(photos[[4,1,3][slot]],[10,13],.8,0,'#ffffff',true);
 }
 if(material==='hell_stone')return pick(physical[3],[5,5],.88);
 if(material==='bronze')return pick(physical[5],[3,3],.38,.68);
 // Castle roofs, sculpture and other colored accents keep authored paint.
 return null;
}

// Triangle-local planar UVs avoid shared-corner seams and stretched windows.
// Sloping pyramid faces measure along the slope; horizontal roofs use X/Z.
export function landmarkUV(THREE,source,scale,cylindrical=false){
 const geometry=source.index?source.toNonIndexed():source.clone();
 const positions=geometry.getAttribute('position'),uv=new Float32Array(positions.count*2);
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),normal=new THREE.Vector3(),edge=new THREE.Vector3();
 geometry.computeBoundingBox();
 const center=geometry.boundingBox.getCenter(new THREE.Vector3()),size=geometry.boundingBox.getSize(new THREE.Vector3()),radius=(size.x+size.z)/4;
 for(let i=0;i<positions.count;i+=3){
  a.fromBufferAttribute(positions,i);b.fromBufferAttribute(positions,i+1);c.fromBufferAttribute(positions,i+2);
  normal.crossVectors(edge.subVectors(b,a),c.sub(a)).normalize();
  const horizontal=Math.hypot(normal.x,normal.z);
  const angles=cylindrical&&horizontal>.15?[0,1,2].map(k=>Math.atan2(positions.getZ(i+k)-center.z,positions.getX(i+k)-center.x)):null;
  if(angles)for(let k=1;k<3;k++){while(angles[k]-angles[0]>Math.PI)angles[k]-=2*Math.PI;while(angles[k]-angles[0]<-Math.PI)angles[k]+=2*Math.PI;}
  for(let k=0;k<3;k++){
   const x=positions.getX(i+k),y=positions.getY(i+k),z=positions.getZ(i+k);
   uv[(i+k)*2]=angles?angles[k]*radius/scale[0]:horizontal>.15?(x*normal.z-z*normal.x)/(horizontal*scale[0]):x/scale[0];
   uv[(i+k)*2+1]=angles?y/scale[1]:horizontal>.15?y/(horizontal*scale[1]):z/scale[1];
  }
 }
 geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
 geometry.computeBoundingBox();geometry.computeBoundingSphere();return geometry;
}

// Project one photographic image across a set of authored facade meshes.
// Mesh membership is the mask: non-facade geometry never receives these UVs
// or the image. Coordinates use the complete facade group so adjacent model
// pieces meet without restarting a repeating texture on each piece.
export function imageMaskedFacadeUV(THREE,building,meshes){
 if(!meshes?.length)return new Map();
 building.updateWorldMatrix(true,true);
 const inverseRoot=new THREE.Matrix4().copy(building.matrixWorld).invert();
 const projections=new Map(),bounds=new THREE.Box3();
 for(const mesh of meshes){
  mesh.updateWorldMatrix(true,false);
  const toRoot=new THREE.Matrix4().multiplyMatrices(inverseRoot,mesh.matrixWorld);
  const source=mesh.geometry,positions=source.getAttribute('position');if(!positions)continue;
  const geometry=source.index?source.toNonIndexed():source.clone(),local=geometry.getAttribute('position');
  const points=new Array(local.count);
  for(let i=0;i<local.count;i++){const p=new THREE.Vector3().fromBufferAttribute(local,i).applyMatrix4(toRoot);points[i]=p;bounds.expandByPoint(p);}
  projections.set(mesh,{geometry,points});
 }
 const size=bounds.getSize(new THREE.Vector3()),height=Math.max(size.y,1),out=new Map();
 for(const [mesh,{geometry,points}] of projections){
  const uv=new Float32Array(points.length*2);
  for(let i=0;i<points.length;i+=3){
   const a=points[i],b=points[i+1],c=points[i+2];if(!a||!b||!c)continue;
   const normal=new THREE.Vector3().crossVectors(new THREE.Vector3().subVectors(b,a),new THREE.Vector3().subVectors(c,a)).normalize();
   const useX=Math.abs(normal.z)>=Math.abs(normal.x),flip=useX?normal.z<0:normal.x>0,span=useX?Math.max(size.x,1):Math.max(size.z,1),minimum=useX?bounds.min.x:bounds.min.z;
   for(let k=0;k<3;k++){
    const p=points[i+k],coordinate=useX?p.x:p.z;
    let u=(coordinate-minimum)/span;if(flip)u=1-u;
    uv[(i+k)*2]=THREE.MathUtils.clamp(u,0,1);
    uv[(i+k)*2+1]=THREE.MathUtils.clamp((p.y-bounds.min.y)/height,0,1);
   }
  }
  geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.computeBoundingBox();geometry.computeBoundingSphere();out.set(mesh,geometry);
 }
 return out;
}

export function applyLandmarkSurfaces(THREE,building,library){
 if(!building.userData.authoredLandmark)return 0;
 let count=0;const imageMeshes=[];
 for(const mesh of building.children){
  if(!mesh.isMesh||!mesh.userData.authoredLandmark||mesh.material.userData.landmarkSurface||mesh.material.userData.jcHolyLuxor)continue;
  const surface=landmarkSurface(building.userData.buildingId,mesh,library);
  if(!surface?.map)continue; // Optional texture failure keeps the colored model.
  const material=mesh.material;mesh.userData.jcSurface=surface;
  if(surface.maskType==='image')imageMeshes.push(mesh);
 }
 const imageUVs=imageMaskedFacadeUV(THREE,building,imageMeshes);
 for(const mesh of building.children){
  const surface=mesh.userData.jcSurface;if(!surface?.map)continue;
  const cylindrical=building.userData.buildingId==='NGA14-509292'&&/shaft_|^(main|upper|lower)_pod$/.test(mesh.name);
  const previous=mesh.geometry;mesh.geometry=imageUVs.get(mesh)||landmarkUV(THREE,previous,surface.scale,cylindrical);previous.dispose();
  const material=mesh.material;material.map=surface.map;material.roughness=surface.roughness;material.metalness=surface.metalness;
  if(surface.maskType==='image'){surface.map.wrapS=THREE.ClampToEdgeWrapping;surface.map.wrapT=THREE.ClampToEdgeWrapping;surface.map.repeat.set(1,1);surface.map.needsUpdate=true;}
  if(surface.tint){material.color.set(surface.tint);material.vertexColors=false;}
  const glow=surface.windows?getFacadeEmissiveMap(surface.map,{generated:surface.maskType==='generated'||surface.maskType==='red'||surface.maskType==='image',allowRed:surface.maskType==='red'||surface.maskType==='image'}):null;
  if(glow){material.emissiveMap=glow;material.emissive.set(surface.emissiveColor||'#ffffff');material.emissiveIntensity=.75;}
  else{material.emissive.setHex(0);material.emissiveIntensity=0;}
  material.userData.jcNightIntensity=glow?.75:0;
  material.userData.landmarkSurface={scale:surface.scale,windows:!!glow,imageMasked:surface.maskType==='image'};
  material.needsUpdate=true;count++;
  delete mesh.userData.jcSurface;
 }
 return count;
}
