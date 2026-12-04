import {readFile,realpath} from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {packedPath,packedType} from '../worker/main-packed-config.mjs';

const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.geojson':'application/geo+json','.gz':'application/gzip','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.m4a':'audio/mp4','.woff2':'font/woff2'};
// Local QA uses the same built bytes as production, with source fallbacks for
// assets removed from the package because production serves them from shards.
export function createLocalCityAssetsMiddleware({sourceRoot=process.cwd(),clientRoot=path.join(sourceRoot,'dist/client')}={}){
 const declarations=readFile(path.join(sourceRoot,'scripts/public-assets.json'),'utf8').then(JSON.parse);
 async function file(root,name){
  try{
   const base=await realpath(root),target=await realpath(path.join(base,name));
   if(!target.startsWith(base+path.sep))return null;
   return await readFile(target);
  }catch(error){if(['ENOENT','EISDIR','ENOTDIR'].includes(error.code))return null;throw error;}
 }
 return async function cityAssets(req,res,next){
  try{
   const raw=(req.url||'/').split(/[?#]/)[0];let route;
   try{route=decodeURIComponent(raw);}catch{res.statusCode=400;res.end('Invalid asset path');return;}
   if(route.includes('\\')||route.includes('\0')||route.split('/').includes('..')){res.statusCode=403;res.end('Invalid asset path');return;}
   if(route.startsWith('/@')||route.startsWith('/node_modules/'))return next();
   if(!['GET','HEAD'].includes(req.method))return next();
   const name=route==='/'?'index.html':route.replace(/^\//,'');
   const declared=(await declarations).some(item=>name===item||name.startsWith(item+'/'));
   if(!declared){res.statusCode=404;res.setHeader('content-type','text/plain');res.end('Asset not found');return;}
   let bytes=await file(clientRoot,name),packed=false;
   if(!bytes&&packedType('/'+name)){
    const stored=await file(clientRoot,packedPath('/'+name).slice(1));
    if(stored){bytes=gunzipSync(stored);packed=true;}
   }
   if(!bytes)bytes=await file(sourceRoot,name);
   if(!bytes){res.statusCode=404;res.setHeader('content-type','text/plain');res.end('Asset not found');return;}
   const brotli=name.endsWith('.glb.br');
   res.setHeader('content-type',brotli?'model/gltf-binary':types[path.extname(name)]||'application/octet-stream');
   if(brotli&&!packed&&!new URL(req.url,'http://localhost').searchParams.has('jc-device-raw'))res.setHeader('content-encoding','br');
   res.setHeader('cache-control','no-cache');
   res.statusCode=200;res.end(req.method==='HEAD'?undefined:bytes);
  }catch(error){next(error);}
 };
}
