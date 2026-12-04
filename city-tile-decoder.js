let decoder;
export function isGlb(bytes){return bytes.length>=12&&bytes[0]===103&&bytes[1]===108&&bytes[2]===84&&bytes[3]===70;}
export async function decodeCityTileLocally(bytes){
 if(isGlb(bytes))return bytes;
 if(!decoder){
  const loading=import('./vendor/brotli/brotli_dec_wasm.js').then(async module=>{await module.default();return module;});
  decoder=loading;
  loading.catch(()=>{if(decoder===loading)decoder=null;});
 }
 let decoded;
 try{decoded=(await decoder).decompress(bytes);}catch(error){throw new Error('City tile decoding failed: '+error.message);}
 if(!isGlb(decoded))throw new Error('City tile response is not valid 3D data.');
 return decoded;
}

let worker,workerFailed=false,nextId=0,idleTimer;
const pending=new Map();
function stopWorker(error){
 worker?.terminate();worker=null;clearTimeout(idleTimer);
 for(const job of pending.values()){clearTimeout(job.timer);job.reject(error);}
 pending.clear();
}
export async function decodeCityTile(bytes){
 if(isGlb(bytes))return bytes;
 if(typeof Worker==='undefined'||workerFailed)return decodeCityTileLocally(bytes);
 try{
  clearTimeout(idleTimer);
  if(!worker){
   worker=new Worker(new URL('./city-tile-decode-worker.js',import.meta.url),{type:'module'});
   worker.onmessage=({data})=>{
    const job=pending.get(data.id);if(!job)return;
    pending.delete(data.id);clearTimeout(job.timer);
    data.error?job.reject(Error(data.error)):job.resolve(data.bytes);
    if(!pending.size)idleTimer=setTimeout(()=>stopWorker(Error('Decoder idle')),10000);
   };
   worker.onerror=worker.onmessageerror=()=>{workerFailed=true;stopWorker(Error('Tile decode worker unavailable'));};
  }
  const input=bytes.slice(),id=nextId++;
  return await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{workerFailed=true;stopWorker(Error('Tile decode worker timed out'));},30000);
   pending.set(id,{resolve,reject,timer});
   try{worker.postMessage({id,bytes:input},[input.buffer]);}
   catch(error){workerFailed=true;stopWorker(error);}
  });
 }catch{
  // Older browsers and blocked module workers retain the existing decoder.
  return decodeCityTileLocally(bytes);
 }
}
