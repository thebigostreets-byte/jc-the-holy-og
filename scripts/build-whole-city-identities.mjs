import fs from 'node:fs';
import {brotliDecompressSync,gzipSync,gunzipSync} from 'node:zlib';
const {manifest}=JSON.parse(fs.readFileSync('city-manifest.json')),bounds=manifest.boundsEPSG32611,origin=[(bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2],cells=new Map();
for(const section of manifest.sections){
 const raw=brotliDecompressSync(fs.readFileSync(section.uri+'.br')),g=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
 for(const node of g.nodes){
  const c=node.extras?.collider;if(!node.extras?.buildingId||!c)continue;
  const t=node.translation||[0,0,0],x=section.bounds[0]-origin[0]+t[0]+(c.min[0]+c.max[0])/2,z=origin[1]-section.bounds[1]+t[2]+(c.min[2]+c.max[2])/2,height=Math.max(1,c.max[1]-c.min[1]),key=`${Math.floor((x+17500)/150)}:${Math.floor((z+17500)/150)}`;
  if(cells.has(key)&&cells.get(key).height>=height)continue;
  cells.set(key,{height,tile:section.id,name:node.name,translation:[section.bounds[0]-origin[0]+t[0],t[1],origin[1]-section.bounds[1]+t[2]],extras:{buildingId:node.extras.buildingId,heightMetres:node.extras.heightMetres,collider:c,neighborhood:`${Math.floor(section.column/2)}:${Math.floor(section.row/2)}`}});
 }
}
const nodes=[...cells.values()],bytes=gunzipSync(fs.readFileSync('data/whole-city-v1.bin.gz'));
if(nodes.length!==bytes.readUInt32LE(8))throw Error('Representative identity count mismatch');
for(let i=0;i<nodes.length;i++){const n=nodes[i],c=n.extras.collider;for(const [j,v]of [0,1,2].map(j=>[j,n.translation[j]+(c.min[j]+c.max[j])/2]))if(Math.abs(bytes.readFloatLE(24+i*32+j*4)-v)>.003)throw Error(`Identity order mismatch at ${i}`);delete n.height;}
fs.writeFileSync('data/whole-city-identities-v1.json.gz',gzipSync(JSON.stringify({version:1,origin,nodes}),{level:9}));
console.log(`Verified and packaged ${nodes.length} source building identities for the distant city`);
