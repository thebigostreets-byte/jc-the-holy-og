import {packMainAssets} from './pack-main-assets.mjs';
import {pruneShardedAssets} from './prune-sharded-assets.mjs';
import {execFileSync} from 'node:child_process';
import {gzipSync} from 'node:zlib';
import {mkdir, readFile, writeFile, rm, stat} from 'node:fs/promises';
import path from 'node:path';
import {prunePublicAssets} from './public-asset-pruner.mjs';
import {copyBuildAsset} from './copy-build-asset.mjs';
import {minifyProduction,minifyFile} from './minify-production.mjs';
const root = process.cwd();
await writeFile(path.join(root,'map.html.gz'),gzipSync(await readFile(path.join(root,'map.html')),{level:9,mtime:0}));
execFileSync(process.execPath,[path.join(root,'tests/render-lifecycle.mjs')],{cwd:root,stdio:'inherit'});

const assets = JSON.parse(await readFile(path.join(root, 'scripts/public-assets.json'), 'utf8'));
await mkdir(path.join(root, 'dist/client'), {recursive: true});
await prunePublicAssets(path.join(root, 'dist/client'), assets);
for (const asset of assets) {
  await mkdir(path.dirname(path.join(root, 'dist/client', asset)), {recursive: true});
  await copyBuildAsset(path.join(root, asset), path.join(root, 'dist/client', asset));
}
await mkdir(path.join(root, 'dist/server'), {recursive: true});
await rm(path.join(root, 'dist/aerial-imagery.js'), {force: true});
await copyBuildAsset(path.join(root, 'worker/index.js'), path.join(root, 'dist/server/index.js'));
await copyBuildAsset(path.join(root, 'worker/aerial-imagery.js'), path.join(root, 'dist/server/aerial-imagery.js'));
await copyBuildAsset(path.join(root, 'worker/npc-router.js'), path.join(root, 'dist/server/npc-router.js'));
await copyBuildAsset(path.join(root, 'worker/npc-planner.js'), path.join(root, 'dist/server/npc-planner.js'));
await copyBuildAsset(path.join(root,'worker/prepared-shard.mjs'),path.join(root,'dist/server/prepared-shard.mjs'));
await copyBuildAsset(path.join(root,'worker/prepared-shard-config.mjs'),path.join(root,'dist/server/prepared-shard-config.mjs'));
await copyBuildAsset(path.join(root,'worker/main-packed-worker.mjs'),path.join(root,'dist/server/main-packed-worker.mjs'));
await copyBuildAsset(path.join(root,'worker/main-packed-config.mjs'),path.join(root,'dist/server/main-packed-config.mjs'));
await copyBuildAsset(path.join(root,'worker/lossless-images.mjs'),path.join(root,'dist/server/lossless-images.mjs'));
await mkdir(path.join(root, 'dist/.openai'), {recursive: true});
await writeFile(path.join(root, 'dist/.openai/hosting.json'), await readFile(path.join(root, '.openai/hosting.json')));
await minifyProduction(path.join(root,'dist'));
// Previous packed outputs can leave holes in a reused dist tree. Rehydrate only
// declared files that are missing before hashing the complete device manifest.
for (const asset of assets) {
  const output=path.join(root,'dist/client',asset);
  try { await stat(output); }
  catch(error) {
    if(error.code!=='ENOENT')throw error;
    await mkdir(path.dirname(output),{recursive:true});
    await copyBuildAsset(path.join(root,asset),output);
    await minifyFile(output);
  }
}
execFileSync(process.execPath,[path.join(root,'scripts/generate-device-assets.mjs'),path.join(root,'dist/client')],{cwd:root,stdio:'inherit'});
await minifyFile(path.join(root,'dist/client/device-sw.js'));
execFileSync(process.execPath,['--experimental-vm-modules',path.join(root,'scripts/check-module-graph.mjs')],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--experimental-vm-modules',path.join(root,'tests/production-minification.mjs')],{cwd:root,stdio:'inherit'});
const deviceManifest=JSON.parse(await readFile(path.join(root,'dist/client/device-assets.json'),'utf8'));
const preparedAssets=deviceManifest.assets.filter(asset=>/^data\/world-prepared-v1\/C\d{2}_R\d{2}\.bin\.gz$/.test(asset.path));
if(preparedAssets.length!==1225)throw Error(`Expected 1,225 prepared world shards in device manifest; found ${preparedAssets.length}.`);
await writeFile(path.join(root,'scripts/prepared-shard-plan.json'),JSON.stringify({schema:1,buildRevision:deviceManifest.revision,bytes:preparedAssets.reduce((sum,asset)=>sum+asset.bytes,0),assets:preparedAssets},null,2)+'\n');
await pruneShardedAssets(root);
await packMainAssets(root);
await rm(path.join(root,'dist/client/__jc_packed/tiles'),{recursive:true,force:true});
console.log('JC game and integrated NPC route built and module graph verified.');
