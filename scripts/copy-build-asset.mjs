import {cp,lstat,mkdir,readdir} from 'node:fs/promises';
import path from 'node:path';

// Some Windows checkouts share source/output files to conserve disk space.
// Node's cp rejects those hard links even though their contents already match.
export async function copyBuildAsset(source,destination){
 if(path.resolve(source)===path.resolve(destination))throw Error('Build source and destination must be different paths');
 const from=await lstat(source,{bigint:true});
 const to=await lstat(destination,{bigint:true}).catch(error=>{if(error.code==='ENOENT')return null;throw error});
 if(from.isFile()&&to?.isFile()&&from.ino!==0n&&from.dev===to.dev&&from.ino===to.ino)return;
 if(from.isDirectory()){
  await mkdir(destination,{recursive:true});
  for(const entry of await readdir(source))await copyBuildAsset(path.join(source,entry),path.join(destination,entry));
 }else await cp(source,destination,{recursive:true});
}
