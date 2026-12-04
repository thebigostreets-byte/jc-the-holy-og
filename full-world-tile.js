import {shouldRenderSourceFeature} from './source-feature-decisions.js';

// Combine the actual source triangles, retaining every mesh and node transform.
// A tile has a few shared materials instead of two materials per source feature.
const widths={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
const readers={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'};
const components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const identity=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function multiply(a,b){const c=new Array(16).fill(0);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c;}
function localMatrix(n){
 if(n.matrix){if(n.matrix.length!==16)throw Error('Invalid city node matrix.');return n.matrix;}
 const [x,y,z,w]=n.rotation||[0,0,0,1],[sx,sy,sz]=n.scale||[1,1,1],t=n.translation||[0,0,0];
 return [(1-2*y*y-2*z*z)*sx,(2*x*y+2*z*w)*sx,(2*x*z-2*y*w)*sx,0,(2*x*y-2*z*w)*sy,(1-2*x*x-2*z*z)*sy,(2*y*z+2*x*w)*sy,0,(2*x*z+2*y*w)*sz,(2*y*z-2*x*w)*sz,(1-2*x*x-2*y*y)*sz,0,t[0],t[1],t[2],1];
}
function normalMatrix(m){
 const a=m[0],b=m[4],c=m[8],d=m[1],e=m[5],f=m[9],g=m[2],h=m[6],i=m[10];
 const det=a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g);if(!Number.isFinite(det)||Math.abs(det)<1e-12)throw Error('Singular city node transform.');
 return [(e*i-f*h)/det,(f*g-d*i)/det,(d*h-e*g)/det,(c*h-b*i)/det,(a*i-c*g)/det,(b*g-a*h)/det,(b*f-c*e)/det,(c*d-a*f)/det,(a*e-b*d)/det];
}
export async function buildFullWorldTile(raw,{yieldWork=async()=>{},onProgress=()=>{}}={}){
 const bytes=raw instanceof Uint8Array?raw:new Uint8Array(raw),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length<28||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)>bytes.length)throw Error('Invalid complete-world GLB.');
 const jsonBytes=view.getUint32(12,true),binStart=28+jsonBytes;
 if(view.getUint32(16,true)!==0x4e4f534a||binStart>bytes.length||view.getUint32(24+jsonBytes,true)!==0x004e4942)throw Error('City GLB is missing its geometry buffer.');
 const g=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jsonBytes))),nodes=g.nodes||[],parents=new Map(),matrices=new Map();
 for(let i=0;i<nodes.length;i++)for(const child of nodes[i].children||[]){if(!nodes[child]||parents.has(child))throw Error('Invalid city node hierarchy.');parents.set(child,i);}
 function nodeMatrix(i,visiting=new Set()){
  if(matrices.has(i))return matrices.get(i);if(visiting.has(i))throw Error('Cyclic city node hierarchy.');visiting.add(i);
  const m=parents.has(i)?multiply(nodeMatrix(parents.get(i),visiting),localMatrix(nodes[i])):localMatrix(nodes[i]);visiting.delete(i);matrices.set(i,m);return m;
 }
 function accessor(index){
  const a=g.accessors?.[index],v=g.bufferViews?.[a?.bufferView],width=widths[a?.componentType],size=components[a?.type];
  if(!a||!v||!width||!size||a.sparse||v.buffer!==undefined&&v.buffer!==0)throw Error('Unsupported city geometry accessor.');
  const start=binStart+(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||width*size,end=start+(a.count?((a.count-1)*stride+size*width):0);
  if(start<binStart||end>bytes.length||stride<width*size)throw Error('City geometry accessor exceeds its buffer.');
  return {count:a.count,size,get(row,col){
   if(row<0||row>=a.count)throw Error('City triangle references a missing vertex.');
   let value=view[readers[a.componentType]](start+row*stride+col*width,true);const encoding=a.extras?.jcEncoding;
   if(encoding==='normal8')return value/127;
   if(encoding){if(!a.extras.sourceMin||!a.extras.sourceMax)throw Error('Missing city accessor range.');return a.extras.sourceMin[col]+value/65535*(a.extras.sourceMax[col]-a.extras.sourceMin[col]);}
   if(a.normalized){if(a.componentType===5120)value=Math.max(-1,value/127);else if(a.componentType===5121)value/=255;else if(a.componentType===5122)value=Math.max(-1,value/32767);else if(a.componentType===5123)value/=65535;}
   return value;
  }};
 }
 const groups=new Map(),sourceFeatureIds=new Set(),featureIds=new Set();let triangles=0,lastProgressAt=-Infinity;
 for(let nodeIndex=0;nodeIndex<nodes.length;nodeIndex++){
  const node=nodes[nodeIndex];if(node.mesh===undefined)continue;
  if(node.extras?.buildingId)sourceFeatureIds.add(node.extras.buildingId);
  if(!shouldRenderSourceFeature(node.extras?.buildingId))continue;
  const source=g.meshes?.[node.mesh];if(!source)throw Error('City node references a missing mesh.');
  if(node.extras?.buildingId)featureIds.add(node.extras.buildingId);
  const matrix=nodeMatrix(nodeIndex),normal=normalMatrix(matrix),reflected=matrix[0]*(matrix[5]*matrix[10]-matrix[9]*matrix[6])-matrix[4]*(matrix[1]*matrix[10]-matrix[9]*matrix[2])+matrix[8]*(matrix[1]*matrix[6]-matrix[5]*matrix[2])<0;
  for(const primitive of source.primitives||[]){
   if((primitive.mode??4)!==4)throw Error('Complete world contains a nontriangle primitive.');
   const position=accessor(primitive.attributes?.POSITION),norm=primitive.attributes?.NORMAL===undefined?null:accessor(primitive.attributes.NORMAL),uv=primitive.attributes?.TEXCOORD_0===undefined?null:accessor(primitive.attributes.TEXCOORD_0),index=primitive.indices===undefined?null:accessor(primitive.indices),count=index?.count??position.count;
   if(count%3)throw Error('City triangle index count is invalid.');
   const material=g.materials?.[primitive.material]||{},pbr=material.pbrMetallicRoughness||{},color=pbr.baseColorFactor||[1,1,1,1];
   const texture=g.textures?.[pbr.baseColorTexture?.index],image=g.images?.[texture?.source];
   const kind=material.name?.endsWith('_walls')?'walls':material.name?.endsWith('_roof')?'roofs':'ground',imageUri=image?.uri||null;
   if(image?.bufferView!==undefined)throw Error('Embedded full-world imagery requires a texture URI.');
   const key=JSON.stringify([kind,imageUri,pbr.roughnessFactor??.88,pbr.metallicFactor??0,!!material.doubleSided]);
   let batch=groups.get(key);if(!batch){batch={kind,imageUri,roughness:pbr.roughnessFactor??.88,metalness:pbr.metallicFactor??0,doubleSided:!!material.doubleSided,bounds:{min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]},parts:[],vertices:0,indexCount:0};groups.set(key,batch);}
   const remap=new Int32Array(position.count);remap.fill(-1);const used=[];const indices=new Uint32Array(count);
   for(let j=0;j<count;j++){const sourceIndex=index?index.get(j,0):j;if(!Number.isInteger(sourceIndex)||sourceIndex<0||sourceIndex>=position.count)throw Error('Invalid city geometry index.');if(remap[sourceIndex]<0){remap[sourceIndex]=used.length;used.push(sourceIndex);}indices[j]=remap[sourceIndex];if(j&&j%8192===0)await yieldWork();}
   const positions=new Float32Array(used.length*3),normals=new Int8Array(used.length*3),uvs=new Float32Array(used.length*2),colors=new Uint8Array(used.length*3);
   for(let j=0;j<used.length;j++){
    const sourceIndex=used[j],x=position.get(sourceIndex,0),y=position.get(sourceIndex,1),z=position.get(sourceIndex,2),offset=j*3;
    positions[offset]=matrix[0]*x+matrix[4]*y+matrix[8]*z+matrix[12];positions[offset+1]=matrix[1]*x+matrix[5]*y+matrix[9]*z+matrix[13];positions[offset+2]=matrix[2]*x+matrix[6]*y+matrix[10]*z+matrix[14];
    if(!Number.isFinite(positions[offset]+positions[offset+1]+positions[offset+2]))throw Error('City geometry contains a nonfinite position.');
    for(let c=0;c<3;c++){batch.bounds.min[c]=Math.min(batch.bounds.min[c],positions[offset+c]);batch.bounds.max[c]=Math.max(batch.bounds.max[c],positions[offset+c]);}
    const nx=norm?norm.get(sourceIndex,0):0,ny=norm?norm.get(sourceIndex,1):1,nz=norm?norm.get(sourceIndex,2):0;
    const tx=normal[0]*nx+normal[1]*ny+normal[2]*nz,ty=normal[3]*nx+normal[4]*ny+normal[5]*nz,tz=normal[6]*nx+normal[7]*ny+normal[8]*nz,length=Math.hypot(tx,ty,tz)||1;
    normals[offset]=Math.round(tx/length*127);normals[offset+1]=Math.round(ty/length*127);normals[offset+2]=Math.round(tz/length*127);
    if(uv){uvs[j*2]=uv.get(sourceIndex,0);uvs[j*2+1]=uv.get(sourceIndex,1);}
    for(let c=0;c<3;c++)colors[offset+c]=Math.round(Math.max(0,Math.min(1,color[c]))*255);
    if(j&&j%4096===0)await yieldWork();
   }
   if(reflected)for(let j=0;j<count;j+=3){const swap=indices[j+1];indices[j+1]=indices[j+2];indices[j+2]=swap;}
   batch.parts.push({positions,normals,uvs,colors,indices,buildingId:node.extras?.buildingId});batch.vertices+=used.length;batch.indexCount+=count;triangles+=count/3;await yieldWork();
  }
  if(nodeIndex%128===0&&performance.now()-lastProgressAt>=250){lastProgressAt=performance.now();onProgress({workCompleted:nodeIndex+1,workTotal:nodes.length});}
 }
 const batches=[];
 for(const batch of groups.values()){
  const positions=new Float32Array(batch.vertices*3),normals=new Int8Array(batch.vertices*3),uvs=new Float32Array(batch.vertices*2),colors=new Uint8Array(batch.vertices*3),indices=batch.vertices<=65535?new Uint16Array(batch.indexCount):new Uint32Array(batch.indexCount);
  const featureRanges=[];
  let vertex=0,indexOffset=0;for(const part of batch.parts){positions.set(part.positions,vertex*3);normals.set(part.normals,vertex*3);uvs.set(part.uvs,vertex*2);colors.set(part.colors,vertex*3);for(let j=0;j<part.indices.length;j++){indices[indexOffset+j]=part.indices[j]+vertex;if(j&&j%8192===0)await yieldWork();}if(part.buildingId)featureRanges.push([part.buildingId,indexOffset,part.indices.length]);indexOffset+=part.indices.length;vertex+=part.positions.length/3;await yieldWork();}
  const {parts,vertices,indexCount,...settings}=batch;batches.push({...settings,featureRanges,positions,normals,uvs,colors,indices});
 }
 const extras=g.asset?.extras;if(!Number.isFinite(extras?.originEasting)||!Number.isFinite(extras?.originNorthing))throw Error('City tile has no geographic origin.');
 return {batches,origin:[extras.originEasting,extras.originNorthing],sourceBuildings:sourceFeatureIds.size,renderedBuildings:featureIds.size,triangles};
}
