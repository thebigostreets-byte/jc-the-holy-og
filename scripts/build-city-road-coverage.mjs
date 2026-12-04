import fs from 'node:fs';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import {roadCrossSection,createStripTerrainSampler} from '../strip-road-layout.js';
const root=path.resolve(import.meta.dirname,'..');
const origin=[666449.782,4001061.814],bounds=[648949.782,3983561.814,683949.782,4018561.814];
const sample=createStripTerrainSampler(fs.readFileSync(path.join(root,'data/city-terrain-v344.bin')),JSON.parse(fs.readFileSync(path.join(root,'data/aerial-terrain-v343.json'))),{origin,bounds});
const cells=new Map(),segments=new Set();let records=0,parts=0,tiles=0;
for(const file of fs.readdirSync(path.join(root,'data/roads')).filter(n=>/^C\d{2}_R\d{2}\.json$/.test(n)).sort()){
 const rows=JSON.parse(fs.readFileSync(path.join(root,'data/roads',file)));if(rows.length)tiles++;
 for(const road of rows){records++;for(let i=1;i<road.points.length;i++){
  const a=road.points[i-1],b=road.points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<.01)continue;
  const key=[a.join(','),b.join(',')].sort().join('|');if(segments.has(key))continue;segments.add(key);
  const nx=-(b[1]-a[1])/length,nz=-(b[0]-a[0])/length,width=roadCrossSection(road,(a[1]+b[1])/2).width/2;
  const count=Math.ceil(length/40);
  for(let j=0;j<count;j++){
   const p=[a[0]+(b[0]-a[0])*j/count-origin[0],origin[1]-a[1]-(b[1]-a[1])*j/count],q=[a[0]+(b[0]-a[0])*(j+1)/count-origin[0],origin[1]-a[1]-(b[1]-a[1])*(j+1)/count];
   const id=`${Math.floor((p[0]+q[0])/500)}:${Math.floor((p[1]+q[1])/500)}`;let cell=cells.get(id);if(!cell){cell=[];cells.set(id,cell);}
   for(const [point,side] of [[p,-1],[p,1],[q,-1],[q,1]]){
    const x=Math.max(-17499.99,Math.min(17499.99,point[0]+nx*width*side)),z=Math.max(-17499.99,Math.min(17499.99,point[1]+nz*width*side)),y=sample(x,z);
    if(!Number.isFinite(y))throw Error(`Road terrain unavailable ${file} ${road.id}`);cell.push(x,y+.025,z);
   }
   parts++;
  }
 }}
}
const metadata={version:1,origin,tiles,sourceRecords:records,sourceSegments:segments.size,quads:parts,cellSize:250,cells:[...cells].map(([id,p])=>({id,vertices:p.length/3}))};
const header=Buffer.from(JSON.stringify(metadata)),padding=(4-header.length%4)%4,raw=Buffer.alloc(8+header.length+padding+parts*48);raw.writeUInt32LE(0x5243434a,0);raw.writeUInt32LE(header.length,4);header.copy(raw,8);let offset=8+header.length+padding;
for(const values of cells.values()){const array=Float32Array.from(values);Buffer.from(array.buffer).copy(raw,offset);offset+=array.byteLength;}
const output=path.join(root,'data/city-road-coverage-v1.bin.gz'),compressed=gzipSync(raw,{level:9});fs.writeFileSync(output,compressed);
console.log(JSON.stringify({...metadata,cells:metadata.cells.length,rawBytes:raw.length,gzipBytes:compressed.length,output}));
