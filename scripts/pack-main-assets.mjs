import {gzipSync, gunzipSync} from 'node:zlib';
import {mkdir, readFile, readdir, unlink, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {PACKED_MAIN, packedPath, packedType} from '../worker/main-packed-config.mjs';

export async function packMainAssets(root) {
  const client = path.join(root, 'dist/client');
  const tiles = (await readdir(path.join(client, 'tiles'))).map(name => '/tiles/' + name).filter(name => packedType(name));
  if (!tiles.length) throw Error('No city tiles found to pack');
  const geography=[];
  for(const folder of ['data/district-details','data/parcel-yards'])for(const name of await readdir(path.join(client,folder))){const filename='/'+folder+'/'+name;if(packedType(filename))geography.push(filename);}
  const files = [...new Set([...Object.keys(PACKED_MAIN), ...tiles,...geography])];
  let original = 0, packed = 0;
  for (const filename of files) {
    const source = path.join(client, ...filename.slice(1).split('/'));
    const destination = path.join(client, ...packedPath(filename).slice(1).split('/'));
    const bytes = await readFile(source);
    const compressed = gzipSync(bytes, {level: 9, mtime: 0});
    if (!gunzipSync(compressed).equals(bytes)) throw Error(`Packed bytes differ for ${filename}`);
    await mkdir(path.dirname(destination), {recursive: true});
    await writeFile(destination, compressed);
    original += bytes.length; packed += compressed.length;
  }
  // Only delete originals after every file has been compressed and validated.
  for (const filename of files) await unlink(path.join(client, ...filename.slice(1).split('/'))).catch(error=>{
    if(error.code!=='ENOENT')throw error;
  });
  console.log(`Packed ${files.length} main assets, saving ${original-packed} bytes; original URLs and bytes remain unchanged.`);
}
