import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
const files=JSON.parse(await readFile(new URL('scripts/public-assets.json',root),'utf8'));
const tileIds=files.map(path=>/^tiles\/(C\d{2}_R\d{2})\.glb\.br$/.exec(path)?.[1]).filter(Boolean);
await writeFile(new URL('city-tile-index.js',root),`// Generated from scripts/public-assets.json.\nexport const PACKAGED_CITY_TILE_IDS=new Set(${JSON.stringify(tileIds)});\n`);
const paths=[];
async function collect(path){
 const url=new URL(path,root);
 try{const children=await readdir(url,{withFileTypes:true});for(const child of children)await collect(`${path}/${child.name}`);}
 catch(error){if(error.code!=='ENOTDIR')throw error;paths.push(path);}
}
for(const path of files)await collect(path);
const assets=[];
for(const path of paths){const bytes=await readFile(new URL(path,root));assets.push({path,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}
await writeFile(new URL('scripts/game-assets-lock.json',root),JSON.stringify({version:1,origin:'https://jc-the-holy-og.ill5299.chatgpt.site/',assets},null,2)+'\n');
console.log(`Locked ${assets.length} public game assets.`);
