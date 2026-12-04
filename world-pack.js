// Prebatched source geometry. Arrays retain the source Float32 coordinates,
// triangle indices, normals and colors; no buildings or triangles are sampled.
const MAGIC=0x4a435750,VERSION=1;
const fields={positions:Float32Array,normals:Int8Array,uvs:Float32Array,colors:Uint8Array};
const align=n=>Math.ceil(n/4)*4;
export function encodeWorldPack(packed){
 const chunks=[];let offset=0;
 const batches=packed.batches.map(batch=>{
  const {positions,normals,uvs,colors,indices,...settings}=batch;
  const arrays={};
  for(const [key,array]of Object.entries({positions,normals,uvs,colors,indices})){
   offset=align(offset);arrays[key]={offset,length:array.length,type:array.constructor.name};
   chunks.push({offset,bytes:new Uint8Array(array.buffer,array.byteOffset,array.byteLength)});offset+=array.byteLength;
  }
  return {...settings,arrays};
 });
 const metadata={version:VERSION,origin:packed.origin,sourceBuildings:packed.sourceBuildings,renderedBuildings:packed.renderedBuildings??packed.sourceBuildings,triangles:packed.triangles,batches};
 const json=new TextEncoder().encode(JSON.stringify(metadata)),start=align(12+json.length),out=new Uint8Array(start+offset),view=new DataView(out.buffer);
 view.setUint32(0,MAGIC,true);view.setUint32(4,VERSION,true);view.setUint32(8,json.length,true);out.set(json,12);
 for(const chunk of chunks)out.set(chunk.bytes,start+chunk.offset);
 return out;
}
export function decodeWorldPack(input){
 let bytes=input instanceof Uint8Array?input:new Uint8Array(input);
 if(bytes.byteOffset%4)bytes=bytes.slice();
 if(bytes.length<12)throw Error('World pack is truncated.');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(view.getUint32(0,true)!==MAGIC||view.getUint32(4,true)!==VERSION)throw Error('Unsupported world pack.');
 const length=view.getUint32(8,true),start=align(12+length);
 if(start>bytes.length)throw Error('World pack metadata is truncated.');
 const metadata=JSON.parse(new TextDecoder().decode(bytes.subarray(12,12+length)));
 if(metadata.version!==VERSION||!Array.isArray(metadata.origin)||metadata.origin.length!==2||!metadata.origin.every(Number.isFinite)||!Number.isSafeInteger(metadata.sourceBuildings)||metadata.sourceBuildings<0||metadata.renderedBuildings!==undefined&&(!Number.isSafeInteger(metadata.renderedBuildings)||metadata.renderedBuildings<0||metadata.renderedBuildings>metadata.sourceBuildings)||!Number.isSafeInteger(metadata.triangles)||metadata.triangles<0||!Array.isArray(metadata.batches))throw Error('Invalid world pack metadata.');
 let triangles=0;
 const batches=metadata.batches.map(row=>{
  const {arrays,...settings}=row,batch={...settings};
  if(!['walls','roofs','ground'].includes(row.kind)||!row.bounds?.min?.every(Number.isFinite)||!row.bounds?.max?.every(Number.isFinite)||row.bounds.min.length!==3||row.bounds.max.length!==3)throw Error('Invalid world pack surface.');
  for(const key of ['positions','normals','uvs','colors','indices']){
   const a=arrays?.[key],Type=key==='indices'?(a?.type==='Uint16Array'?Uint16Array:a?.type==='Uint32Array'?Uint32Array:null):fields[key];
   if(!Type||a?.type!==Type.name||!Number.isSafeInteger(a.offset)||a.offset<0||a.offset%4||!Number.isSafeInteger(a.length)||a.length<0||start+a.offset+a.length*Type.BYTES_PER_ELEMENT>bytes.length)throw Error('World pack geometry is truncated or invalid.');
   batch[key]=new Type(bytes.buffer,bytes.byteOffset+start+a.offset,a.length);
  }
  if(batch.positions.length%3||batch.normals.length!==batch.positions.length||batch.colors.length!==batch.positions.length||batch.uvs.length*3!==batch.positions.length*2||batch.indices.length%3)throw Error('World pack vertex attributes do not match.');
  let previousEnd=0;
  if(batch.featureRanges!==undefined){
   if(!Array.isArray(batch.featureRanges))throw Error('Invalid world pack building ranges.');
   for(const range of batch.featureRanges){
    const [id,start,count]=Array.isArray(range)?range:[];
    if(typeof id!=='string'||!id||range.length!==3||!Number.isSafeInteger(start)||start<previousEnd||start%3||!Number.isSafeInteger(count)||count<3||count%3||start+count>batch.indices.length)throw Error('Invalid world pack building range.');
    previousEnd=start+count;
   }
  }
  const vertices=batch.positions.length/3;
  for(const index of batch.indices)if(index>=vertices)throw Error('World pack triangle references a missing vertex.');
  triangles+=batch.indices.length/3;return batch;
 });
 if(triangles!==metadata.triangles)throw Error('World pack triangle count is incomplete.');
 return {origin:metadata.origin,sourceBuildings:metadata.sourceBuildings,renderedBuildings:metadata.renderedBuildings??metadata.sourceBuildings,triangles,batches};
}
export async function unpackWorldTile(input){
 let bytes=input instanceof Uint8Array?input:new Uint8Array(input);
 if(bytes[0]===0x1f&&bytes[1]===0x8b){
  if(typeof DecompressionStream!=='function')throw Error('This browser needs gzip decompression to load the prepared world.');
  bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 }
 return decodeWorldPack(bytes);
}
