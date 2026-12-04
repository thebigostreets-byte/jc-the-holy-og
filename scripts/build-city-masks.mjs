import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {brotliDecompressSync,gzipSync} from 'node:zlib';
import path from 'node:path';
import {CITY_PLAY_ZONES,cityPlayZoneTiles} from '../city-play-zones.js';

const root=process.cwd();
const manifest=JSON.parse(await readFile(path.join(root,'city-manifest.json'),'utf8')).manifest;
const selected=new Map();
for(const zone of ['strip','sphere','airport','palms'].map(key=>CITY_PLAY_ZONES[key]))for(const section of cityPlayZoneTiles(zone,manifest.sections))selected.set(section.id,section);
// Extend the original coverage by twenty adjoining populated sections.
const baseSections=[...selected.values()];
const distance=s=>Math.min(...baseSections.map(b=>Math.hypot(s.column-b.column,s.row-b.row)));
const additions=manifest.sections.filter(s=>!selected.has(s.id)&&s.buildings>0)
 .sort((a,b)=>distance(a)-distance(b)||Math.hypot(a.column-15,a.row-14)-Math.hypot(b.column-15,b.row-14)||a.id.localeCompare(b.id)).slice(0,20);
for(const section of additions)selected.set(section.id,section);
for(const section of cityPlayZoneTiles(CITY_PLAY_ZONES.releaseCorridor,manifest.sections))selected.set(section.id,section);
const output=path.join(root,'data/city-masks');
await mkdir(output,{recursive:true});
let buildingCount=0;
for(const section of [...selected.values()].sort((a,b)=>a.id.localeCompare(b.id))){
 const compressed=await readFile(path.join(root,'tiles',`${section.id}.glb.br`));
 const bytes=brotliDecompressSync(compressed),jsonLength=bytes.readUInt32LE(12);
 const gltf=JSON.parse(bytes.toString('utf8',20,20+jsonLength));
 const masks=[];
 for(const node of gltf.nodes||[]){
  const collider=node.extras?.collider,translation=node.translation||[0,0,0];
  if(!collider?.min||!collider?.max)continue;
  masks.push([node.extras?.buildingId||node.name||section.id,...translation,...collider.min,...collider.max,node.extras?.heightMetres||collider.max[1]-collider.min[1]]);
 }
 buildingCount+=masks.length;
 await writeFile(path.join(output,`${section.id}.json.gz`),gzipSync(JSON.stringify({v:1,id:section.id,m:masks}),{level:9}));
}
await writeFile(path.join(output,'index.json'),JSON.stringify({version:1,tiles:[...selected.keys()].sort(),buildings:buildingCount},null,2)+'\n');
console.log(`Built ${selected.size} lightweight city-mask tiles containing ${buildingCount} buildings.`);
