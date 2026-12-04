import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {prunePublicAssets} from '../scripts/public-asset-pruner.mjs';

const root=await mkdtemp(path.join(os.tmpdir(),'jc-public-assets-'));
try{
 await mkdir(path.join(root,'data/parking-lots/C01'),{recursive:true});
 await mkdir(path.join(root,'assets/master-v9'),{recursive:true});
 await mkdir(path.join(root,'npc-avatars'),{recursive:true});
 await writeFile(path.join(root,'data/parking-lots/C01/lot.json.gz'),'keep-directory-tree');
 await writeFile(path.join(root,'assets/master-v9/manifest.json'),'keep-allowlisted-directory');
 await writeFile(path.join(root,'npc-avatars/civilian-01.webp'),'keep-exact-file');
 await writeFile(path.join(root,'npc-avatars/old.webp'),'remove-stale-file');
 await writeFile(path.join(root,'old-root.json'),'remove-stale-root-file');
 await prunePublicAssets(root,['data/parking-lots','assets/master-v9','npc-avatars/civilian-01.webp']);
 assert.equal(await readFile(path.join(root,'data/parking-lots/C01/lot.json.gz'),'utf8'),'keep-directory-tree');
 assert.equal(await readFile(path.join(root,'assets/master-v9/manifest.json'),'utf8'),'keep-allowlisted-directory');
 assert.equal(await readFile(path.join(root,'npc-avatars/civilian-01.webp'),'utf8'),'keep-exact-file');
 await assert.rejects(readFile(path.join(root,'npc-avatars/old.webp')));
 await assert.rejects(readFile(path.join(root,'old-root.json')));
 console.log('PASS allowlisted asset directories retain their full contents while stale files are pruned.');
}finally{await rm(root,{recursive:true,force:true});}
