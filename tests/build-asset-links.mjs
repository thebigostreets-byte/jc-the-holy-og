import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,link,lstat,rm} from 'node:fs/promises';
import path from 'node:path';
import {copyBuildAsset} from '../scripts/copy-build-asset.mjs';
const workspace=path.resolve(process.cwd()),temporary=await mkdtemp(path.join(workspace,'.build-copy-test-'));
assert.ok(temporary.startsWith(workspace+path.sep));
try{
 const source=path.join(temporary,'source'),output=path.join(temporary,'output');
 await mkdir(path.join(source,'nested'),{recursive:true});await mkdir(path.join(output,'nested'),{recursive:true});
 await writeFile(path.join(source,'game.js'),'current source');await link(path.join(source,'game.js'),path.join(output,'game.js'));
 await writeFile(path.join(source,'nested','asset.txt'),'updated asset');await writeFile(path.join(output,'nested','asset.txt'),'old output');
 await copyBuildAsset(source,output);
 assert.equal(await readFile(path.join(output,'game.js'),'utf8'),'current source');
 assert.equal(await readFile(path.join(output,'nested','asset.txt'),'utf8'),'updated asset');
 assert.equal((await lstat(path.join(source,'game.js'))).nlink,2,'existing shared source remains intact');
 await assert.rejects(copyBuildAsset(source,source),/different paths/);
 console.log('PASS build copies distinct and nested assets while safely retaining shared source/output files.');
}finally{await rm(temporary,{recursive:true,force:true})}
