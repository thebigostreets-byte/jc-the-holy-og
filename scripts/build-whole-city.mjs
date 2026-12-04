import fs from 'node:fs';
import {brotliDecompressSync,gzipSync} from 'node:zlib';
const {manifest}=JSON.parse(fs.readFileSync('city-manifest.json','utf8')),bounds=manifest.boundsEPSG32611,origin=[(bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2],grid=150,cells=new Map();
let sections=0,features=0;
for(const section of manifest.sections){
 const raw=brotliDecompressSync(fs.readFileSync(section.uri+'.br')),length=raw.readUInt32LE(12),g=JSON.parse(raw.subarray(20,20+length));
 for(const node of g.nodes){
  const c=node.extras?.collider;if(!node.extras?.buildingId||!c)continue;features++;
  const t=node.translation||[0,0,0],x=section.bounds[0]-origin[0]+t[0]+(c.min[0]+c.max[0])/2,z=origin[1]-section.bounds[1]+t[2]+(c.min[2]+c.max[2])/2;
  const height=Math.max(1,c.max[1]-c.min[1]),key=`${Math.floor((x+17500)/grid)}:${Math.floor((z+17500)/grid)}`;
  if(cells.has(key)&&cells.get(key)[4]>=height)continue;
  cells.set(key,[x,t[1]+(c.min[1]+c.max[1])/2,z,Math.max(1,c.max[0]-c.min[0]),height,Math.max(1,c.max[2]-c.min[2]),section.column,section.row]);
 }
 if(++sections%200===0)console.log(`Whole map: ${sections}/${manifest.sections.length} sections`);
}
const bytes=Buffer.alloc(24+cells.size*32);[0x4a434d50,1,cells.size,sections,features,grid].forEach((v,i)=>bytes.writeUInt32LE(v,i*4));
let offset=24;for(const row of cells.values())for(const value of row){bytes.writeFloatLE(value,offset);offset+=4;}
fs.writeFileSync('data/whole-city-v1.bin.gz',gzipSync(bytes,{level:9}));
fs.writeFileSync('data/whole-city-v1.json',JSON.stringify({bounds,sectionCount:sections,sourceFeatures:features,representativeBuildings:cells.size,gridMetres:grid,rawBytes:bytes.length,policy:'Single full-extent distant city layer; highest building per 150 m cell; detailed nearby geometry remains streamed.'},null,2)+'\n');
console.log(JSON.stringify({sections,features,representativeBuildings:cells.size,rawBytes:bytes.length,compressedBytes:fs.statSync('data/whole-city-v1.bin.gz').size}));
