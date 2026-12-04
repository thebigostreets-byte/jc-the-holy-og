import {createHash} from 'node:crypto';
import {readFile, unlink} from 'node:fs/promises';
import path from 'node:path';

export async function pruneShardedAssets(root) {
  const plan=JSON.parse(await readFile(path.join(root,'scripts/prepared-shard-plan.json'),'utf8'));
  const client=path.join(root,'dist/client');
  const device=JSON.parse(await readFile(path.join(client,'device-assets.json'),'utf8'));
  if(plan.schema!==1||!Array.isArray(plan.assets))throw Error('Invalid prepared-world shard plan.');
  // The device revision covers UI and optional city detail too. A new revision
  // can reuse the deployed shard only when every individual file still matches
  // the manifest and byte hashes below; changed world files still fail closed.
  const byPath=new Map(device.assets.map(asset=>[asset.path,asset]));
  const paths=[];const seen=new Set();
  for(const asset of plan.assets){
    if(!/^data\/world-prepared-v1\/C\d{2}_R\d{2}\.bin\.gz$/.test(asset.path)||seen.has(asset.path))throw Error('Invalid prepared-world shard path.');
    seen.add(asset.path);
    const expected=byPath.get(asset.path);
    if(!expected||expected.bytes!==asset.bytes||expected.sha256!==asset.sha256)throw Error(`Shard manifest mismatch: ${asset.path}`);
    const filename=path.join(client,...asset.path.split('/'));
    const bytes=await readFile(filename);
    if(bytes.length!==asset.bytes||createHash('sha256').update(bytes).digest('hex')!==asset.sha256)throw Error(`Shard input mismatch: ${asset.path}`);
    paths.push(filename);
  }
  if(!paths.length)throw Error('Prepared-world shard contains no files.');
  // Only generated build outputs are removed; source data and offline manifest remain intact.
  for(const filename of paths)await unlink(filename);
  console.log(`Prepared deployment output: ${paths.length} verified assets served by the world shard.`);
}
