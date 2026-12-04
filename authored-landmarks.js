import {decodeGlbAttribute} from './ground-sampling.js';
export const AUTHORED_LANDMARKS=Object.freeze({
 // Operator's full tower height: 1,149 ft × 0.3048 m/ft. The authored model
 // spans ground slab to antenna tip, so normalize its entire vertical extent.
 // https://thestrat.com/attractions/tower/observation-decks
 'NGA14-509292':{name:'Scarlet Spire',file:'landmarks/strat.glb',up:'z',nativeHeight:350.2152},
 'NGA14-395311':{name:'Blood Bay',file:'landmarks/sunset-bay.glb',up:'y'},
 'NGA14-536759':{name:'Ashen Keep',file:'landmarks/crown-quest.glb',up:'y'},
 'NGA14-536631':{name:'666',file:'landmarks/666.glb',up:'y',red:true},
 'NGA14-533640':{name:'New York–New York · Liberty Loop',file:'landmarks/liberty-loop.glb',up:'y'}
});

// Recovered packs embed geometry/colors and have no texture images.
// Read every primitive and node, including normalized vertex colors.
export async function parseLandmarkGlb(THREE,raw){
 const dv=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
 if(raw.byteLength<20||dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==raw.byteLength)throw Error('Invalid landmark GLB');
 let json,binOffset;
 for(let offset=12;offset<raw.byteLength;){
  const length=dv.getUint32(offset,true),type=dv.getUint32(offset+4,true),start=offset+8;
  if(start+length>raw.byteLength)throw Error('Truncated landmark GLB');
  if(type===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(raw.subarray(start,start+length)));
  if(type===0x004e4942)binOffset=start;
  offset=start+length;
 }
 if(!json||binOffset===undefined||json.extensionsRequired?.length)throw Error('Unsupported landmark GLB layout');
 const cache=new Map(),components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},types={5120:[Int8Array,1,'getInt8'],5121:[Uint8Array,1,'getUint8'],5122:[Int16Array,2,'getInt16'],5123:[Uint16Array,2,'getUint16'],5125:[Uint32Array,4,'getUint32'],5126:[Float32Array,4,'getFloat32']};
 const textures=[];
 function attribute(index){
  if(cache.has(index))return cache.get(index);
  const a=json.accessors[index],v=json.bufferViews[a.bufferView],type=types[a.componentType],n=components[a.type];
  if(!type||!n||a.sparse)throw Error('Unsupported landmark accessor');
  const array=decodeGlbAttribute(raw,binOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count,n,type[0],type[1],v.byteStride||n*type[1],type[2]);
  const result=new THREE.BufferAttribute(array,n,!!a.normalized);cache.set(index,result);return result;
 }
 async function loadTexture(info,colorSpace=THREE.NoColorSpace){
  if(!info||!Number.isInteger(info.index))return null;
  const entry=json.textures?.[info.index],image=entry&&json.images?.[entry.source];if(!image)throw Error('Landmark GLB texture source is missing');
  let blob;if(Number.isInteger(image.bufferView)){const view=json.bufferViews[image.bufferView];if(!view||!image.mimeType)throw Error('Unsupported embedded landmark image');const start=binOffset+(view.byteOffset||0);blob=new Blob([raw.subarray(start,start+view.byteLength)],{type:image.mimeType});}
  else if(typeof image.uri==='string'&&image.uri.startsWith('data:')){const response=await fetch(image.uri);blob=await response.blob();}
  else throw Error('Landmark GLB images must be embedded');
  const bitmap=await createImageBitmap(blob),texture=new THREE.Texture(bitmap),sampler=json.samplers?.[entry.sampler]||{};
  const filters={9728:THREE.NearestFilter,9729:THREE.LinearFilter,9984:THREE.NearestMipmapNearestFilter,9985:THREE.LinearMipmapNearestFilter,9986:THREE.NearestMipmapLinearFilter,9987:THREE.LinearMipmapLinearFilter},wraps={33071:THREE.ClampToEdgeWrapping,33648:THREE.MirroredRepeatWrapping,10497:THREE.RepeatWrapping};
  texture.flipY=false;texture.colorSpace=colorSpace;texture.wrapS=wraps[sampler.wrapS]||THREE.RepeatWrapping;texture.wrapT=wraps[sampler.wrapT]||THREE.RepeatWrapping;
  texture.magFilter=filters[sampler.magFilter]||THREE.LinearFilter;texture.minFilter=filters[sampler.minFilter]||THREE.LinearMipmapLinearFilter;texture.generateMipmaps=texture.minFilter!==THREE.NearestFilter&&texture.minFilter!==THREE.LinearFilter;texture.anisotropy=4;texture.needsUpdate=true;textures.push(texture);return texture;
 }
 const materials=await Promise.all((json.materials||[]).map(async m=>{
  const p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1],e=m.emissiveFactor||[0,0,0];
  const [map,metalRough,normal,occlusion,emissiveMap]=await Promise.all([
   loadTexture(p.baseColorTexture,THREE.SRGBColorSpace),loadTexture(p.metallicRoughnessTexture),loadTexture(m.normalTexture),loadTexture(m.occlusionTexture),loadTexture(m.emissiveTexture,THREE.SRGBColorSpace)
  ]);
  const material=new THREE.MeshStandardMaterial({name:m.name||'authored-material',color:new THREE.Color(...c.slice(0,3)),map,metalness:p.metallicFactor??1,metalnessMap:metalRough,roughness:p.roughnessFactor??1,roughnessMap:metalRough,normalMap:normal,aoMap:occlusion,emissive:new THREE.Color(...e),emissiveMap,side:m.doubleSided?THREE.DoubleSide:THREE.FrontSide,transparent:m.alphaMode==='BLEND'||(c[3]??1)<1,opacity:c[3]??1,alphaTest:m.alphaMode==='MASK'?(m.alphaCutoff??.5):0});
  if(normal&&m.normalTexture?.scale!==undefined)material.normalScale.setScalar(m.normalTexture.scale);
  if(occlusion&&m.occlusionTexture?.strength!==undefined)material.aoMapIntensity=m.occlusionTexture.strength;
  return material;
 }));
 const nodes=(json.nodes||[]).map(n=>{
  const node=new THREE.Group();node.name=n.name||'authored-node';
  if(n.matrix)node.applyMatrix4(new THREE.Matrix4().fromArray(n.matrix));
  else{node.position.fromArray(n.translation||[0,0,0]);node.quaternion.fromArray(n.rotation||[0,0,0,1]);node.scale.fromArray(n.scale||[1,1,1]);}
  if(n.mesh!==undefined)for(const p of json.meshes[n.mesh].primitives){
   if(p.mode!==undefined&&p.mode!==4)throw Error('Landmark must use triangle geometry');
   const position=attribute(p.attributes.POSITION),indices=p.indices===undefined?Array.from({length:position.count},(_,i)=>i):Array.from(attribute(p.indices).array);
   const unique=[...new Set(indices)],remap=new Map(unique.map((old,i)=>[old,i])),geometry=new THREE.BufferGeometry();
   for(const [semantic,i]of Object.entries(p.attributes)){
    const key={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',COLOR_0:'color'}[semantic];if(!key)continue;
    const a=attribute(i),packed=new a.array.constructor(unique.length*a.itemSize);
    unique.forEach((old,next)=>{if(old>=a.count)throw Error('Landmark index exceeds vertices');for(let k=0;k<a.itemSize;k++)packed[next*a.itemSize+k]=a.array[old*a.itemSize+k];});
    geometry.setAttribute(key,new THREE.BufferAttribute(packed,a.itemSize,a.normalized));
   }
   geometry.setIndex(indices.map(i=>remap.get(i)));if(!geometry.getAttribute('normal'))geometry.computeVertexNormals();
   if(geometry.getAttribute('uv')&&!geometry.getAttribute('uv2'))geometry.setAttribute('uv2',geometry.getAttribute('uv').clone());
   geometry.computeBoundingBox();geometry.computeBoundingSphere();
   const material=(materials[p.material]||new THREE.MeshStandardMaterial({color:0xffffff,metalness:0,roughness:.7})).clone();
   material.vertexColors=!!geometry.getAttribute('color');material.userData={customTexture:true,authoredLandmark:true};
   const mesh=new THREE.Mesh(geometry,material);mesh.name=n.name||material.name;node.add(mesh);
  }
  return node;
 });
 json.nodes.forEach((n,i)=>{for(const child of n.children||[])nodes[i].add(nodes[child]);});
 const root=new THREE.Group();root.userData.textures=textures;for(const i of json.scenes?.[json.scene||0]?.nodes||[])root.add(nodes[i]);
 if(!root.children.length)throw Error('Landmark has no scene');root.updateWorldMatrix(true,true);return root;
}

export function attachLandmark(THREE,building,model,profile){
 const c=building.userData.collider;
 building.updateWorldMatrix(true,true);
 const target=c?.min&&c?.max?new THREE.Box3(new THREE.Vector3(...c.min),new THREE.Vector3(...c.max)):new THREE.Box3().setFromObject(building).applyMatrix4(new THREE.Matrix4().copy(building.matrixWorld).invert());
 if(target.isEmpty())throw Error('Landmark GIS anchor has no bounds');
 if(profile.up==='z')model.rotation.x=-Math.PI/2;
 model.updateWorldMatrix(true,true);
 const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
 if(!(size.y>0))throw Error('Landmark has no height');
 const height=profile.nativeHeight||Math.max(target.max.y-target.min.y,size.y),scale=height/(profile.referenceHeight||size.y);
 model.scale.setScalar(scale);
 const pivot=new THREE.Vector3(...(profile.pivot||[0,0,0])).applyQuaternion(model.quaternion).multiplyScalar(scale);
 const center=target.getCenter(new THREE.Vector3());model.position.set(center.x-pivot.x,target.min.y-bounds.min.y*scale,center.z-pivot.z);
 model.updateWorldMatrix(true,true);
 const meshes=[];model.traverse(mesh=>{if(mesh.isMesh)meshes.push(mesh);});
 const colliders=[];
 const authoredBounds=new THREE.Box3();
 for(const mesh of meshes){
  // Anchor-local direct meshes support existing selection, destruction,
  // rebuild and tile disposal without an independent world lifecycle.
  const geometry=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);geometry.computeBoundingBox();geometry.computeBoundingSphere();
  mesh.geometry.dispose();mesh.geometry=geometry;mesh.position.set(0,0,0);mesh.quaternion.identity();mesh.scale.set(1,1,1);
  if(profile.red){
   const colors=geometry.getAttribute('color');
   if(colors)for(let i=0;i<colors.count;i++){const light=Math.max(.08,colors.getX(i)*.3+colors.getY(i)*.6+colors.getZ(i)*.1);colors.setXYZ(i,Math.min(1,light*1.4),light*.13,light*.2);}
   else if(/glass/i.test(mesh.material.name))mesh.material.color.setHex(0xb91f2f);
  }
  mesh.userData={owner:building,jcLandmarkDetail:profile.name,jcBaseVisible:true,authoredLandmark:true,...(profile.variant?{jcLuxorVariant:profile.variant}:{})};
  const box=geometry.boundingBox,h=box.max.y-box.min.y;
  authoredBounds.union(box);
  const decorative=/site|ground|pool|palm|coaster/i.test(mesh.name)||/light_trim|road|sidewalk|water|lava|molten_pool/i.test(mesh.material.name)||(profile.collisionMaterials&&!profile.collisionMaterials.includes(mesh.material.name));
  if(!decorative&&h>3)colliders.push({min:box.min.toArray(),max:box.max.toArray()});
 }
 for(const child of building.children)if(child.isMesh){child.visible=false;child.userData.jcLandmarkSourceHidden=true;}
 for(const mesh of meshes)building.add(mesh);
 building.userData.authoredColliders=colliders;
 building.userData.authoredHeightMetres=authoredBounds.max.y-authoredBounds.min.y;
 building.userData.authoredLandmark=profile.file;building.userData.jcLandmarkDetail=profile.name;
 return meshes;
}

export async function installAuthoredLandmark(THREE,building,loadBytes){
 const profile=AUTHORED_LANDMARKS[building.userData.buildingId];
 if(!profile||building.userData.authoredLandmark===profile.file)return false;
 const model=await parseLandmarkGlb(THREE,await loadBytes(profile.file));attachLandmark(THREE,building,model,profile);
 const tile=building.parent;if(tile){tile.userData.textures||=[];tile.userData.textures.push(...(model.userData.textures||[]));}
 return true;
}
