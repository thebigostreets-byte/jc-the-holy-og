import {readdir,rm,unlink} from 'node:fs/promises';
import path from 'node:path';

export async function prunePublicAssets(directory,assets){
 const allowed=new Set(assets),allowedDirectories=new Set();
 for(const asset of allowed){const parts=asset.split('/');for(let length=1;length<parts.length;length++)allowedDirectories.add(parts.slice(0,length).join('/'));}
 async function prune(folder,prefix=''){
  for(const entry of await readdir(folder,{withFileTypes:true})){
   const relative=prefix+entry.name,target=path.join(folder,entry.name);
   if(entry.isDirectory()){
    if(allowed.has(relative))continue;
    if(allowedDirectories.has(relative))await prune(target,relative+'/');
    else await rm(target,{recursive:true,force:true});
   }else if(!allowed.has(relative))await unlink(target);
  }
 }
 await prune(directory);
}
