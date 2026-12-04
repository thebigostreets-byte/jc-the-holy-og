// Download to disk, never parse the whole city or retain its bytes in memory.
export const deviceCacheName=revision=>`jc-device-city-${revision}`;
export function validateDeviceManifest(manifest){
 if(!manifest||!/^[a-f0-9]{64}$/.test(manifest.revision)||!Array.isArray(manifest.assets)||!manifest.assets.length)throw Error('Invalid city download manifest.');
 const paths=new Set();
 for(const asset of manifest.assets){
  if(!/^[\w./-]+$/.test(asset.path)||asset.path.startsWith('/')||asset.path.split('/').includes('..')||paths.has(asset.path)||!Number.isSafeInteger(asset.bytes)||asset.bytes<0||!/^[a-f0-9]{64}$/.test(asset.sha256))throw Error('Invalid city download asset.');
  paths.add(asset.path);
 }
 return manifest;
}
export async function saveDeviceAssets(manifest,{cache,fetchAsset=fetch,digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join(''),baseUrl=location.href,signal,onProgress=()=>{},yieldWork=()=>new Promise(resolve=>setTimeout(resolve,30)),concurrency=2}={}){
 validateDeviceManifest(manifest);
 let next=0,completed=0,bytes=0,failure=null,writeQueue=Promise.resolve();
 const total=manifest.assets.length,totalBytes=manifest.assets.reduce((sum,a)=>sum+a.bytes,0);
 const batchController=new AbortController(),batchSignal=batchController.signal;
 const cancelBatch=()=>batchController.abort(signal?.reason||new DOMException('Paused','AbortError'));
 if(signal?.aborted)cancelBatch();else signal?.addEventListener('abort',cancelBatch,{once:true});
 const check=()=>{if(batchSignal.aborted)throw batchSignal.reason||new DOMException('Paused','AbortError');};
 async function putSafely(url,data,headers){
  let release;const previous=writeQueue;writeQueue=new Promise(resolve=>{release=resolve;});await previous;
  try{
   for(let attempt=0;;attempt++){
    check();try{await cache.put(url,new Response(data.slice(0),{headers}));return;}
    catch(error){
     const message=String(error?.message||error);
     if(error?.name==='QuotaExceededError'||/quota|storage full/i.test(message))throw Error(`The browser refused more city data because device storage is full. Free device storage, then resume; completed files will be kept. Failed file: ${url}. (${message})`);
     if(attempt>=2)throw Error(`Browser storage failed to save ${url}. Files already saved are preserved; resume the download or clear this site’s cached city and retry. (${message})`);
     await new Promise(resolve=>setTimeout(resolve,250*(attempt+1)));
    }
   }
  }finally{release();}
 }
 async function worker(){
  while(next<total&&!failure){
   try{
    check();const asset=manifest.assets[next++],url=new URL(asset.path,baseUrl).href;
    let cached;try{cached=await cache.match(url);}catch{cached=null;}check();
    let verified=false;
    if(cached?.headers.get('x-jc-sha256')===asset.sha256&&Number(cached.headers.get('x-jc-bytes'))===asset.bytes){
     try{const data=await cached.arrayBuffer();check();
      verified=data.byteLength===asset.bytes&&await digest(data)===asset.sha256;
     }catch{check();verified=false;}
    }
    if(!verified){
     // AbortSignal.any/timeout are absent on some older phones.
     const requestController=new AbortController(),abort=()=>requestController.abort(batchSignal.reason);
     batchSignal.addEventListener('abort',abort,{once:true});
     const timer=setTimeout(()=>requestController.abort(new DOMException('Download timed out','TimeoutError')),120000);
     let response,data;
     try{
      check();const downloadUrl=asset.path.endsWith('.br')?`${url}?jc-device-raw=1`:url;response=await fetchAsset(downloadUrl,{signal:requestController.signal,cache:'no-store'});
      if(!response.ok)throw Error(`Could not save ${asset.path}: HTTP ${response.status}`);
      data=await response.arrayBuffer();
     }finally{clearTimeout(timer);batchSignal.removeEventListener('abort',abort);}
     check();
     if(data.byteLength!==asset.bytes||await digest(data)!==asset.sha256)throw Error(`City asset changed: ${asset.path}. Reload before resuming.`);
     check();const headers=new Headers(response.headers);headers.delete('content-encoding');headers.delete('content-length');
     headers.set('x-jc-sha256',asset.sha256);headers.set('x-jc-bytes',String(asset.bytes));
     await putSafely(url,data,headers);
    }
    check();completed++;bytes+=asset.bytes;onProgress({completed,total,bytes,totalBytes,path:asset.path});await yieldWork();
   }catch(error){failure ||= error;batchController.abort(failure);}
  }
 }
 try{await Promise.all(Array.from({length:Math.max(1,Math.min(2,Math.floor(concurrency)||1))},worker));}
 finally{signal?.removeEventListener('abort',cancelBatch);}
 if(failure)throw failure;check();
 return {completed,total,bytes,totalBytes,revision:manifest.revision};
}

// Large city downloads use browser files when available. This avoids the
// Cache API's per-response write failures while retaining the same checksums.
export function deviceAssetType(path){
 const extension=path.split('.').pop().toLowerCase();
 return ({html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',geojson:'application/geo+json',svg:'image/svg+xml',webp:'image/webp',jpg:'image/jpeg',png:'image/png',gif:'image/gif',glb:'model/gltf-binary',gz:'application/gzip',mp3:'audio/mpeg',m4a:'audio/mp4',woff2:'font/woff2'})[extension]||'application/octet-stream';
}
export async function createDeviceAssetStore(manifest,{cache,storage=globalThis.navigator?.storage,baseUrl=globalThis.location?.href}={}){
 validateDeviceManifest(manifest);
 const assets=new Map(manifest.assets.map(asset=>[new URL(asset.path,baseUrl).href,asset]));
 let directory=null;
 try{directory=await (await storage?.getDirectory?.())?.getDirectoryHandle('jc-city-verified-files',{create:true});}catch{}
 const key=url=>typeof url==='string'?url:url.url;
 async function fileFor(asset){
  if(!directory||!asset)return null;
  try{const file=await (await directory.getFileHandle(asset.sha256)).getFile();return file.size===asset.bytes?file:null;}catch{return null;}
 }
 return {
  mode:directory?'browser files':'browser cache',
  // Size estimates must not reconstruct or read the body of large files.
  // This is only a storage estimate; saveDeviceAssets still hashes every byte.
  async metadata(request){
   const asset=assets.get(key(request));if(!asset)return null;
   const file=await fileFor(asset);if(file)return {bytes:asset.bytes,sha256:asset.sha256};
   let saved;try{saved=await cache.match(request);}catch{return null;}
   if(saved?.headers.get('x-jc-sha256')!==asset.sha256||Number(saved.headers.get('x-jc-bytes'))!==asset.bytes)return null;
   const parts=saved.headers.get('x-jc-parts');
   if(parts!==null&&Number(parts)!==Math.ceil(asset.bytes/(1024*1024)))return null;
   return {bytes:asset.bytes,sha256:asset.sha256};
  },
  async match(request){
   const url=key(request),asset=assets.get(url),file=await fileFor(asset);
   if(file)return new Response(file,{headers:{'content-type':deviceAssetType(asset.path),'x-jc-sha256':asset.sha256,'x-jc-bytes':String(asset.bytes)}});
   const saved=await cache.match(request),parts=Number(saved?.headers.get('x-jc-parts'));
   if(!parts)return saved;
   if(!Number.isSafeInteger(parts)||parts<1||parts>2048)return null;
   const chunks=[];for(let i=0;i<parts;i++){
    const part=await cache.match(`${url}?jc-city-part=${asset?.sha256}.${i}`);if(!part)return null;chunks.push(await part.blob());
   }
   const body=new Blob(chunks);if(body.size!==asset?.bytes)return null;
   const headers=new Headers(saved.headers);headers.delete('x-jc-parts');return new Response(body,{headers});
  },
  async put(request,response){
   const asset=assets.get(key(request));
   if(directory&&asset){
    let writer;
    try{
     const handle=await directory.getFileHandle(asset.sha256,{create:true});writer=await handle.createWritable();
     // saveDeviceAssets already bounds this to one asset, never the whole city.
     await writer.write(await response.clone().arrayBuffer());await writer.close();return;
    }catch(error){try{await writer?.abort();}catch{} // Cache storage remains a compatibility fallback.
    }
   }
   // Some browsers reject a large Cache response despite a roomy origin quota.
   // Small records also bound each disk write and make this fallback portable.
   if(asset&&asset.bytes>1024*1024){
    const data=await response.arrayBuffer(),parts=Math.ceil(data.byteLength/(1024*1024));
    for(let i=0;i<parts;i++)await cache.put(`${key(request)}?jc-city-part=${asset.sha256}.${i}`,new Response(data.slice(i*1024*1024,(i+1)*1024*1024)));
    const headers=new Headers(response.headers);headers.set('x-jc-parts',String(parts));return cache.put(request,new Response(null,{headers}));
   }
   return cache.put(request,response);
  },
  async keys(){
   const urls=new Set((await cache.keys()).map(key));
   if(directory){const names=new Set();for await(const name of directory.keys())names.add(name);for(const [url,asset] of assets)if(names.has(asset.sha256))urls.add(url);}
   return [...urls].map(url=>new Request(url));
  }
 };
}
