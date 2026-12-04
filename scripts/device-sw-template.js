// Activate fixes promptly, then fetch application code from the current
// deployment while retaining saved tiles and an offline code fallback.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
// Never intercept live APIs, writes, external services, or files outside the build.
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==self.location.origin||event.request.cache==='no-store')return;
 let path=url.pathname==='/'?'/index.html':['/map','/map/'].includes(url.pathname)?'/map.html':url.pathname;
 // Music normally passes through a Worker route. Serve the same saved audio
 // offline, including byte ranges used by media controls for seeking.
 if(/^\/api\/music\/[a-z0-9-]+\.(m4a|mp3)$/.test(path))path=path.replace('/api/music/','/music/');
 if(typeof ASSET_ALIASES!=='undefined')path=ASSET_ALIASES[path]||path;
 if(!ASSETS.has(path)&&path!=='/device-assets.json')return;
 event.respondWith((async()=>{
  const applicationCode=/\.(?:html|js|css)$/.test(path)||path==='/device-assets.json';
  let networkError;
  // Current code must not wait for cached file assembly or manifest scans.
  if(applicationCode){
   try{const current=await fetch(event.request,{cache:'no-store'});if(current.ok)return current;networkError=current;}catch(error){networkError=error;}
  }
  let cache;
  try{cache=await caches.open(`jc-device-city-${REVISION}`);}catch(error){
   if(networkError instanceof Response)return networkError;
   if(applicationCode)throw networkError||error;
   return fetch(event.request);
  }
  let saved;
  try{
  saved=await cache.match(new URL(path,url.origin).href);
  if(saved?.headers.has('x-jc-parts')){
   const count=Number(saved.headers.get('x-jc-parts')),hash=saved.headers.get('x-jc-sha256');
   if(Number.isSafeInteger(count)&&count>0&&count<=2048){
    const chunks=[];for(let i=0;i<count;i++){const chunk=await cache.match(`${new URL(path,url.origin).href}?jc-city-part=${hash}.${i}`);if(!chunk){chunks.length=0;break;}chunks.push(await chunk.blob());}
    if(chunks.length===count){
     const body=new Blob(chunks),expected=saved.headers.get('x-jc-bytes');
     if(expected!==null&&(!Number.isSafeInteger(Number(expected))||Number(expected)!==body.size))saved=null;
     else{const headers=new Headers(saved.headers);headers.delete('x-jc-parts');saved=new Response(body,{headers});}
    }else saved=null;
   }else saved=null;
  }
  }catch{saved=null;} // Failed cache reads must not block the network fallback.
  // Browser-file downloads share the verified manifest with the Cache fallback.
  if(!saved&&self.navigator?.storage?.getDirectory){
   try{
    const index=await cache.match(new URL('/device-assets.json',url.origin).href);
    const asset=index&&(await index.json()).assets.find(asset=>'/'+asset.path===path);
    if(asset){
     const directory=await (await self.navigator.storage.getDirectory()).getDirectoryHandle('jc-city-verified-files');
     const file=await (await directory.getFileHandle(asset.sha256)).getFile();
     if(file.size===asset.bytes){
      const extension=asset.path.split('.').pop().toLowerCase();
      const type=({html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',webp:'image/webp',jpg:'image/jpeg',png:'image/png',gif:'image/gif',m4a:'audio/mp4',mp3:'audio/mpeg',woff2:'font/woff2'})[extension]||'application/octet-stream';
      saved=new Response(file,{headers:{'content-type':type,'x-jc-sha256':asset.sha256}});
     }
    }
   }catch{} // An incomplete or unavailable offline file falls back to network.
  }
  if(applicationCode){if(saved)return saved;if(networkError instanceof Response)return networkError;throw networkError;}
  if(!saved)return fetch(event.request);
  const range=event.request.headers.get('range');
  if(range&&/^bytes=(?:\d+-\d*|-\d+)$/.test(range)){
   const data=await saved.blob(),size=data.size;
   const [first,last]=range.slice(6).split('-');
   const start=first?Number(first):Math.max(0,size-Number(last)),end=first?(last?Math.min(size-1,Number(last)):size-1):size-1;
   if(start>end||start>=size)return new Response(null,{status:416,headers:{'content-range':`bytes */${size}`}});
   const headers=new Headers(saved.headers);headers.delete('content-length');headers.delete('content-encoding');
   headers.set('content-range',`bytes ${start}-${end}/${size}`);headers.set('accept-ranges','bytes');
   return new Response(data.slice(start,end+1),{status:206,headers});
  }
  return saved;
 })());
});
