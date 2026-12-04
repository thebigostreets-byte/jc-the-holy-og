import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm,access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {pruneShardedAssets} from '../scripts/prune-sharded-assets.mjs';
const parent=path.resolve('.sites-runtime');await mkdir(parent,{recursive:true});const root=await mkdtemp(path.join(parent,'shard-reuse-'));
const bytes=Buffer.from('verified world geometry'),asset={path:'data/world-prepared-v1/C00_R00.bin.gz',bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
try{
 await mkdir(path.join(root,'scripts'),{recursive:true});await mkdir(path.join(root,'dist/client/data/world-prepared-v1'),{recursive:true});
 const file=path.join(root,'dist/client',asset.path);await writeFile(file,bytes);
 await writeFile(path.join(root,'scripts/prepared-shard-plan.json'),JSON.stringify({schema:1,buildRevision:'old-ui',assets:[asset]}));
 await writeFile(path.join(root,'dist/client/device-assets.json'),JSON.stringify({revision:'new-ui',assets:[asset]}));
 await pruneShardedAssets(root);await assert.rejects(access(file));
 const changed=Buffer.from('changed world geometry');await writeFile(file,changed);
 await writeFile(path.join(root,'dist/client/device-assets.json'),JSON.stringify({revision:'new-world',assets:[{...asset,bytes:changed.length,sha256:createHash('sha256').update(changed).digest('hex')}]}));
 await assert.rejects(pruneShardedAssets(root),/Shard manifest mismatch/);assert((await readFile(file)).equals(changed),'failed verification retains output');
 console.log('Verified unchanged shard reuse across UI revisions and rejection of changed world data.');
}finally{if(path.dirname(path.resolve(root))!==parent)throw Error('Unexpected test directory');await rm(root,{recursive:true,force:true});}
