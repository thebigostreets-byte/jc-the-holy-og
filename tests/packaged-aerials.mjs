import assert from 'node:assert/strict';import {readFile,stat} from 'node:fs/promises';
const root=new URL('../',import.meta.url),manifest=JSON.parse(await readFile(new URL('city-manifest.json',root))),assets=JSON.parse(await readFile(new URL('scripts/public-assets.json',root)));
const core=['C15_R12','C15_R13','C15_R14','C15_R15','C15_R16','C16_R14','C16_R15','C16_R16','C16_R17','C16_R18','C17_R18'];
for(const tile of core){const path=`assets/imagery/${tile}.jpg`;assert.equal(manifest.resources[path],path,'loader must select local aerial instead of overview fallback');assert(assets.includes(path));const data=await readFile(new URL(path,root));assert.equal(data[0],255);assert.equal(data[1],216);assert(data.length>100000);}
const paths=await Promise.all(assets.map(async p=>(await stat(new URL(p,root))).size));assert(paths.reduce((a,b)=>a+b,0)<265000000,'published game remains below the archive limit with header allowance');
console.log('PASS core Strip and north resort tiles select real packaged aerials with JPEG signatures and deployment size headroom');
