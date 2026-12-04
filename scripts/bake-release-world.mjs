import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {brotliDecompressSync,gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=path.resolve(process.argv[2]||process.cwd());
const {buildFullWorldTile}=await import(pathToFileURL(path.join(root,'full-world-tile.js')));
const {encodeWorldPack,decodeWorldPack}=await import(pathToFileURL(path.join(root,'world-pack.js')));
const payload=JSON.parse(await fs.readFile(path.join(root,'city-manifest.json'),'utf8'));
const sections=payload.manifest.sections,output=path.join(root,'data/world-prepared-v1');
await fs.mkdir(output,{recursive:true});
const records=[];let totalBytes=0,triangles=0,buildings=0,residentBytes=0;
const started=performance.now();
for(const section of sections){
 let source=section.uri+'.br';if(section.id==='C15_R14')source='tiles/C15_R14-blender.glb.br';
 const compressed=await fs.readFile(path.join(root,source)),raw=brotliDecompressSync(compressed);
 const packed=await buildFullWorldTile(raw),encoded=encodeWorldPack(packed),saved=gzipSync(encoded,{level:6});
 const restored=decodeWorldPack(gunzipSync(saved));
 if(restored.sourceBuildings!==section.buildings||restored.triangles!==packed.triangles)throw Error('Incomplete prepared world: '+section.id);
 if(new Set(restored.batches.flatMap(batch=>batch.featureRanges.map(([id])=>id))).size!==section.buildings)throw Error('Prepared world is missing editable building ranges: '+section.id);
 // Compare every geometry array byte for byte, for all 1,225 sections.
 for(let i=0;i<packed.batches.length;i++)for(const key of ['positions','normals','uvs','colors','indices']){
  const a=packed.batches[i][key],b=restored.batches[i][key];
  if(!Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength)))throw Error('World geometry changed during preparation: '+section.id+' '+key);
 }
 if(JSON.stringify(packed.batches.map(batch=>batch.featureRanges))!==JSON.stringify(restored.batches.map(batch=>batch.featureRanges)))throw Error('World building ranges changed during preparation: '+section.id);
 const uri='data/world-prepared-v1/'+section.id+'.bin.gz';await fs.writeFile(path.join(root,uri),saved);
 records.push({id:section.id,uri,source,sha256:createHash('sha256').update(saved).digest('hex'),sourceSha256:createHash('sha256').update(compressed).digest('hex'),bytes:saved.length,sourceBuildings:packed.sourceBuildings,triangles:packed.triangles,residentBytes:encoded.length});
 totalBytes+=saved.length;triangles+=packed.triangles;buildings+=packed.sourceBuildings;residentBytes+=encoded.length;
 if(records.length%50===0||records.length===sections.length)console.log(JSON.stringify({prepared:records.length,total:sections.length,triangles,buildings,bytes:totalBytes,elapsedSeconds:Math.round((performance.now()-started)/1000)}));
}
if(sections.length!==1225||buildings!==payload.manifest.buildingCount)throw Error('Prepared world does not cover the complete manifest.');
const index={version:1,sections:sections.length,sourceBuildings:buildings,triangles,bytes:totalBytes,residentBytes,geometry:'every source triangle, prebatched without simplification',tiles:records};
await fs.writeFile(path.join(output,'index.json'),JSON.stringify(index));
const assetsPath=path.join(root,'scripts/public-assets.json'),assets=JSON.parse(await fs.readFile(assetsPath,'utf8'));
for(const uri of ['world-pack.js','data/world-prepared-v1/index.json',...records.map(r=>r.uri)])if(!assets.includes(uri))assets.push(uri);
await fs.writeFile(assetsPath,JSON.stringify(assets,null,2)+'\n');
console.log('PREPARED_WORLD_VERIFIED '+JSON.stringify({sections:index.sections,sourceBuildings:buildings,triangles,bytes:totalBytes,residentBytes}));
