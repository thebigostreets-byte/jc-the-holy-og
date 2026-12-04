// Memoize terrain probes on an 8 m grid and bound retained results.
export function cachedGroundSample(x,z,cache,raycast,fallback,{cellSize=8,maxEntries=512}={}){
  const gx=Math.round(x/cellSize),gz=Math.round(z/cellSize),key=`${gx}:${gz}`;
  if(cache.has(key)){const height=cache.get(key);cache.delete(key);cache.set(key,height);return height;}
  const sx=gx*cellSize,sz=gz*cellSize,result=raycast(sx,sz);
  const height=Number.isFinite(result)?result:fallback(sx,sz);
  cache.set(key,height);
  if(cache.size>maxEntries)cache.delete(cache.keys().next().value);
  return height;
}

export function decodeGlbAttribute(raw,offset,count,itemSize,ArrayType,componentBytes,stride,getter){
  const packed=itemSize*componentBytes;
  if(stride===packed&&offset%componentBytes===0){
    const bytes=raw.slice(offset,offset+count*packed);
    return new ArrayType(bytes.buffer,bytes.byteOffset,count*itemSize);
  }
  const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),out=new ArrayType(count*itemSize);
  for(let row=0;row<count;row++)for(let column=0;column<itemSize;column++)out[row*itemSize+column]=view[getter](offset+row*stride+column*componentBytes,true);
  return out;
}

// Reuse one downloaded overview while retaining an explicit distinction from a
// real per-tile image. A failed overview request remains retryable.
export function createAerialOverviewFallback(loadOverview){
  const fallbackBytes=new WeakSet();let pending=null;
  return {
    get(){
      if(!pending)pending=Promise.resolve().then(loadOverview).then(bytes=>{if(!ArrayBuffer.isView(bytes))throw Error('City overview imagery is invalid.');fallbackBytes.add(bytes);return bytes;}).catch(error=>{pending=null;throw error;});
      return pending;
    },
    isFallback:bytes=>!!bytes&&fallbackBytes.has(bytes)
  };
}

// Tile UVs cover one kilometre; the fallback photograph covers the full city.
// Produce new UVs so every missing tile can share the same overview texture.
export function remapAerialOverviewUvs(uv,section,cityBounds){
  const tile=section?.bounds;
  if(!Array.isArray(tile)||tile.length!==4||!Array.isArray(cityBounds)||cityBounds.length!==4||![...tile,...cityBounds].every(Number.isFinite))throw Error('City overview imagery requires valid tile and city bounds.');
  const [west,south,east,north]=cityBounds,width=east-west,height=north-south;
  if(width<=0||height<=0||tile[2]<=tile[0]||tile[3]<=tile[1]||tile[0]<west||tile[2]>east||tile[1]<south||tile[3]>north)throw Error('City overview imagery has invalid geographic bounds.');
  const offsetU=(tile[0]-west)/width,offsetV=(north-tile[3])/height,scaleU=(tile[2]-tile[0])/width,scaleV=(tile[3]-tile[1])/height,result=new Float32Array(uv.count*2);
  for(let i=0;i<uv.count;i++){result[i*2]=offsetU+uv.getX(i)*scaleU;result[i*2+1]=offsetV+uv.getY(i)*scaleV;}
  return result;
}

// The streamed overview UVs are projected into the whole city. Restore the
// original one-kilometre tile coordinates before installing a detailed image.
export function remapOverviewToTileUvs(uv,section,cityBounds){
  const tile=section?.bounds;
  if(!Array.isArray(tile)||tile.length!==4||!Array.isArray(cityBounds)||cityBounds.length!==4||![...tile,...cityBounds].every(Number.isFinite))throw Error('City aerial imagery requires valid tile and city bounds.');
  const [west,south,east,north]=cityBounds,width=east-west,height=north-south;
  if(width<=0||height<=0||tile[2]<=tile[0]||tile[3]<=tile[1]||tile[0]<west||tile[2]>east||tile[1]<south||tile[3]>north)throw Error('City aerial imagery has invalid geographic bounds.');
  const offsetU=(tile[0]-west)/width,offsetV=(north-tile[3])/height,scaleU=(tile[2]-tile[0])/width,scaleV=(tile[3]-tile[1])/height,result=new Float32Array(uv.count*2);
  for(let i=0;i<uv.count;i++){result[i*2]=(uv.getX(i)-offsetU)/scaleU;result[i*2+1]=(uv.getY(i)-offsetV)/scaleV;}
  return result;
}

// Some NAIP responses include a small trailer after the JPEG end marker. Reject
// empty, truncated or non-JPEG responses before decoding or caching their bytes.
export function validateAerialJpeg(bytes){
  if(!(bytes instanceof Uint8Array)||bytes.length<10000||bytes.length>12*1024*1024||bytes[0]!==0xff||bytes[1]!==0xd8||bytes[2]!==0xff)throw Error('Invalid aerial JPEG.');
  let end=-1;for(let i=bytes.length-2;i>=Math.max(3,bytes.length-1024);i--)if(bytes[i]===0xff&&bytes[i+1]===0xd9){end=i+2;break;}
  if(end<0)throw Error('Incomplete aerial JPEG.');
  return bytes.subarray(0,end);
}

// A valid JPEG can still contain a blank no-data response from the service.
// Require some visible pixel variation before replacing the working overview.
export function aerialPixelsHaveDetail(pixels){
  if(!pixels||pixels.length<4||pixels.length%4)return false;
  const low=[255,255,255],high=[0,0,0];let visible=0;
  for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]<8)continue;visible++;for(let c=0;c<3;c++){low[c]=Math.min(low[c],pixels[i+c]);high[c]=Math.max(high[c],pixels[i+c]);}}
  return visible>0&&high.some((value,index)=>value-low[index]>2);
}

// Use a successfully decoded cached image even when it is old. It remains a
// useful offline view and a cache hit must not require the upstream service.
export async function loadCachedAerialTexture({request,signal,cache=null,fetchBytes,decode,isOnline=()=>true,maxEntries=72,onCacheError=()=>{}}){
  const aborted=()=>{if(signal?.aborted)throw Error('Aerial request cancelled.');};
  async function decodeBytes(data){
    aborted();const bytes=validateAerialJpeg(data),texture=await decode(bytes);
    if(signal?.aborted){texture?.dispose?.();aborted();}
    if(!texture)throw Error('Aerial image did not decode.');
    return {bytes,texture};
  }
  aborted();let cached=null;
  if(cache)try{cached=await cache.match(request);}catch{cache=null;}
  if(cached){
    try{return (await decodeBytes(new Uint8Array(await cached.arrayBuffer()))).texture;}
    catch(error){if(signal?.aborted)throw error;}
  }
  if(!isOnline())throw Error('Aerial imagery is offline.');
  const result=await decodeBytes(await fetchBytes(signal));
  if(cache&&maxEntries>0)try{
    await cache.put(request,new Response(result.bytes.slice(),{headers:{'content-type':'image/jpeg','x-jc-cached-at':String(Date.now())}}));
    const keys=await cache.keys();while(keys.length>maxEntries)await cache.delete(keys.shift());
  }catch(error){try{onCacheError(error);}catch{}}
  if(signal?.aborted){result.texture.dispose?.();aborted();}
  return result.texture;
}

// Requests never hold up tile geometry. Queued and in-flight work belongs to a
// specific group, so an unloaded or replaced group cannot receive a late image.
export function createAerialUpgradeQueue({load,apply,isCurrent=()=>true,onError=()=>{},concurrency=2,maxQueued=32,retryDelayMs=20000,retryMaxMs=120000}){
  const limit=Math.max(1,Math.floor(concurrency)||1),queueLimit=Math.max(0,Math.floor(maxQueued)||0),jobs=new Map(),queue=[];
  let active=0,disposed=false;
  function retry(job){
    if(disposed||job.cancelled||!isCurrent(job.id,job.group))return;
    job.retries++;
    const delay=Math.min(Math.max(1,retryMaxMs),Math.max(1,retryDelayMs)*2**Math.min(8,job.retries-1));
    job.timer=setTimeout(()=>{
      job.timer=null;
      if(disposed||job.cancelled||!isCurrent(job.id,job.group)){if(jobs.get(job.group)===job)jobs.delete(job.group);return;}
      if(active>=limit&&queue.length>=queueLimit){retry(job);return;}
      job.started=false;queue.push(job);pump();
    },delay);
    job.timer?.unref?.();
  }
  function pump(){
    while(!disposed&&active<limit&&queue.length){
      const job=queue.shift();if(job.cancelled||jobs.get(job.group)!==job)continue;
      if(!isCurrent(job.id,job.group)){jobs.delete(job.group);continue;}
      job.started=true;active++;
      Promise.resolve().then(()=>load(job.id,job.controller.signal)).then(texture=>{
        if(!texture)throw Error('Aerial image did not decode.');
        let installed=false;
        try{if(!disposed&&!job.cancelled&&!job.controller.signal.aborted&&isCurrent(job.id,job.group))installed=apply(job.id,job.group,texture)!==false;}
        finally{if(!installed)texture.dispose?.();}
      }).catch(error=>{if(!disposed&&!job.cancelled&&!job.controller.signal.aborted){try{onError(error,job.id);}catch{}retry(job);}}).finally(()=>{
        active--;if(!job.timer&&jobs.get(job.group)===job)jobs.delete(job.group);pump();
      });
    }
  }
  function enqueue(id,group){
    if(disposed||!group||jobs.has(group)||queue.length>=queueLimit&&active>=limit)return false;
    const job={id,group,controller:new AbortController(),started:false,cancelled:false,retries:0,timer:null};jobs.set(group,job);queue.push(job);pump();return true;
  }
  function cancel(group){
    const job=jobs.get(group);if(!job)return false;job.cancelled=true;clearTimeout(job.timer);job.timer=null;job.controller.abort();jobs.delete(group);
    if(!job.started){const i=queue.indexOf(job);if(i>=0)queue.splice(i,1);}
    return true;
  }
  function retryNow(){
    if(disposed)return 0;let moved=0;
    for(const job of jobs.values()){
      if(!job.timer)continue;clearTimeout(job.timer);job.timer=null;
      if(job.cancelled||!isCurrent(job.id,job.group)){jobs.delete(job.group);continue;}
      if(active>=limit&&queue.length>=queueLimit){retry(job);continue;}
      job.started=false;queue.push(job);moved++;
    }
    pump();return moved;
  }
  function dispose(){disposed=true;for(const group of [...jobs.keys()])cancel(group);}
  return {enqueue,cancel,retryNow,dispose,stats:()=>({active,queued:queue.length,pending:jobs.size,limit,queueLimit})};
}

// Only swap materials that still refer to the fallback; edited/plain materials
// retain their current appearance while their original map is updated.
export function installAerialTileTexture(group,section,cityBounds,texture,makeAttribute){
  const meshes=[],materials=new Set();
  group.traverse(mesh=>{
    const material=mesh?.material,geometry=mesh?.geometry,uv=geometry?.getAttribute?.('uv');
    const fallback=material?.map?.userData?.jcSharedAerialOverview?material.map:material?.userData?.original?.map;
    const persistent=material?.userData?.jcPersistentAerialTile===section.id;
    if(!mesh.isMesh||!uv||!fallback?.userData?.jcSharedAerialOverview&&!persistent)return;
    meshes.push({geometry,uv:persistent?uv:makeAttribute(remapOverviewToTileUvs(uv,section,cityBounds),2)});materials.add(material);
  });
  if(!meshes.length)return false;
  for(const item of meshes)item.geometry.setAttribute('uv',item.uv);
  for(const material of materials){
    if(material.map?.userData?.jcSharedAerialOverview||material.userData?.jcPersistentAerialTile===section.id)material.map=texture;
    if(material.userData.original?.map?.userData?.jcSharedAerialOverview)material.userData.original.map=texture;
    if(material.userData.jcAerialGroundDetail?.enabled)material.userData.jcAerialGroundDetail.enabled.value=0;
  }
  texture.userData ||= {};texture.userData.jcDetailAerialTile=section.id;
  group.userData.jcDetailAerialTile=section.id;
  group.userData.textures ||= [];group.userData.textures.push(texture);return true;
}

// The persistent image terrain sits below source GLB terrain. Put the same
// photographed tile on the GLB's inferred ground mesh so its coarser overview
// cannot occlude the detailed ground layer. Building and road materials are
// deliberately left untouched.
export function installPersistentAerialGroundTexture(group,section,cityBounds,texture,makeAttribute){
 const ground=group?.children?.find(child=>child.name==='ground_inferred');if(!ground||!texture)return [];
 const targets=[];
 ground.traverse(mesh=>{
  const material=mesh?.material,uv=mesh?.geometry?.getAttribute?.('uv');
  if(!mesh.isMesh||material?.name!=='NAIP_ground'||!uv||!material.map||material.map.userData?.jcDetailAerialTile)return;
  if(material.map.userData?.jcSharedAerialOverview)mesh.geometry.setAttribute('uv',makeAttribute(remapOverviewToTileUvs(uv,section,cityBounds),2));
  material.map=texture;material.color.set(0xffffff);material.needsUpdate=true;
  if(material.userData.jcAerialGroundDetail?.enabled)material.userData.jcAerialGroundDetail.enabled.value=0;
  material.userData.jcPersistentAerialTile=section.id;targets.push(material);
 });
 return targets;
}
