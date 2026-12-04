import * as THREE from './three.module.js';
const pending=new Map(),emissiveMaps=new WeakMap();
const imageQueue=[];
let activeImages=0,peakImages=0,imageRetries=0;
export function facadeLoadingStats(){return {active:activeImages,queued:imageQueue.length,peak:peakImages,retries:imageRetries,cached:pending.size};}
// Bound concurrent downloads/decodes AND total waiting time. An offline queue
// must not turn the existing eight-second fallback into many serial timeouts.
function pumpImages(){
 const limit=facadeTextureSize()===256?2:4;
 while(activeImages<limit&&imageQueue.length){
  const start=imageQueue.shift();activeImages++;peakImages=Math.max(peakImages,activeImages);
  start(()=>{activeImages--;pumpImages();});
 }
}
function cachedFacadeImage(key,src,timeout,label,build){
 if(pending.has(key))return pending.get(key);
 const promise=new Promise((resolve,reject)=>{
  let image=null,releaseSlot=null,finished=false,attempt=0;
  function detach(){if(image){image.onload=image.onerror=null;image.removeAttribute?.('src');image=null;}}
  function finish(error,result){
   if(finished)return;finished=true;clearTimeout(timer);
   if(error)detach();else if(image){image.onload=image.onerror=null;image=null;}
   const queued=imageQueue.indexOf(start);if(queued>=0)imageQueue.splice(queued,1);
   if(error)reject(error);else resolve(result);
   if(releaseSlot)releaseSlot();
  }
  function load(){
   try{
    const candidate=new Image();image=candidate;
    candidate.onerror=()=>{
     if(finished||image!==candidate)return;
     detach();
     if(attempt++===0){imageRetries++;load();}else finish(Error(`${label} unavailable`));
    };
    candidate.onload=()=>{
     if(finished||image!==candidate)return;
     const allocated=[];
     try{finish(null,build(candidate,texture=>{allocated.push(texture);return texture;}));}
     catch(error){for(const texture of allocated)texture.dispose();finish(error);}
    };
    candidate.src=src;
   }catch(error){finish(error);}
  }
  function start(release){releaseSlot=release;load();}
  const timer=setTimeout(()=>finish(Error(`${label} timed out`)),timeout);
  imageQueue.push(start);pumpImages();
 }).catch(error=>{if(pending.get(key)===promise)pending.delete(key);throw error;});
 pending.set(key,promise);return promise;
}
// Keep all shared wall/material crops within the selected device budget.
export function facadeTextureSize({quality,coarse,memory}={}){
 let saved;try{saved=globalThis.localStorage?.getItem('jc-graphics-quality');}catch{}
 quality ||= new URLSearchParams(globalThis.location?.search||'').get('quality')||saved;
 coarse ??= !!globalThis.matchMedia?.('(pointer:coarse), (max-width:800px)').matches;
 memory ??= Number(globalThis.navigator?.deviceMemory)||0;
 return coarse||globalThis.JC_LOW_GPU||['mobile','performance','integrated','cpu'].includes(quality)||memory>0&&memory<=4?256:512;
}

// Shared cropped textures avoid atlas bleeding and per-building GPU copies.
// The atlas is photographed in daylight: its dark cool/neutral panes, rather
// than its bright masonry, supply the night window mask. Three bays/four floors per
// cell keep occupancy coherent inside panes instead of creating pixel noise.
export function makeWindowGlowPixels(rgba,threshold=70,range=145,width=0){
 const out=new Uint8ClampedArray(rgba.length);
 const height=width?Math.ceil(rgba.length/4/width):0;
 for(let i=0;i<rgba.length;i+=4){
  const r=rgba[i],g=rgba[i+1],b=rgba[i+2],peak=Math.max(r,g,b),low=Math.min(r,g,b);
  const light=(r*.2126+g*.7152+b*.0722);
  let glass=light>=26&&light<=Math.min(125,threshold+range*.38)&&r<=Math.max(g,b)*1.12+3&&peak-low<75;
  // Thin mortar joints and pane frames should not become luminous lines.
  if(glass&&width){const x=(i/4)%width,y=Math.floor(i/4/width);for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2]]){if(x+dx<0||x+dx>=width||y+dy<0||y+dy>=height)continue;const j=i+(dx+dy*width)*4;if(j<0||j+2>=rgba.length)continue;const rr=rgba[j],gg=rgba[j+1],bb=rgba[j+2],ll=rr*.2126+gg*.7152+bb*.0722;if(ll<26||ll>125||rr>Math.max(gg,bb)*1.12+3){glass=false;break;}}}
  let occupancy=1;
  if(width){const pixel=i/4,x=pixel%width,y=Math.floor(pixel/width),bay=Math.floor(x/width*3),floor=Math.floor(y/height*4);occupancy=((bay*7+floor*11+3)%5===0)?0:1;}
  const strength=glass?occupancy*Math.min(1,(light-18)/34):0;
  out[i]=Math.round(255*strength);out[i+1]=Math.round(188*strength);out[i+2]=Math.round(105*strength);out[i+3]=255;
 }
 return out;
}
export function getFacadeEmissiveMap(texture,options={}){
 const existing=emissiveMaps.get(texture);if(existing)return existing;
 if(!options.generated||!texture?.image||typeof document==='undefined')return null;
 try{
  const image=texture.image;
  if(!image.width||!image.height)return null;
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
  const context=canvas.getContext('2d');context.drawImage(image,0,0);const pixels=context.getImageData(0,0,canvas.width,canvas.height);
  pixels.data.set(makeWindowGlowPixels(pixels.data,70,145,canvas.width));context.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=texture.wrapS;map.wrapT=texture.wrapT;map.anisotropy=texture.anisotropy||2;map.repeat.copy(texture.repeat);map.offset.copy(texture.offset);map.center.copy(texture.center);map.rotation=texture.rotation;
  emissiveMaps.set(texture,map);return map;
 }catch{return null;}
}
export function loadPhotoFacades(src='./facades/photographic-atlas-v4.webp'){
 return cachedFacadeImage('atlas:'+src,src,8000,'Photographic facades',(image,track)=>{
    const textures=[],cell=facadeTextureSize(),legacy=/photographic-atlas-v[12]\.webp(?:[?#]|$)|residential-(?:atlas|cutout)|vegas-photo-finishes-v1|angelic-stadium-v1|strip-evening-finishes-v1/.test(src),architectural=/whole-city-building-atlas-v324\.webp(?:[?#]|$)/.test(src),columns=architectural?4:legacy?2:3,count=architectural?8:legacy?4:6;
    for(let i=0;i<count;i++){
     const canvas=document.createElement('canvas');canvas.width=canvas.height=cell;
     canvas.getContext('2d').drawImage(image,(i%columns)*image.width/columns,Math.floor(i/columns)*image.height/2,image.width/columns,image.height/2,0,0,cell,cell);
     const texture=track(new THREE.CanvasTexture(canvas));texture.colorSpace=THREE.SRGBColorSpace;
     // These are facade photographs projected once onto a building mask, not
     // repeating material tiles. Clamp avoids seams at the projected edges.
     texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;texture.anisotropy=4;
     const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=cell;const glowContext=glowCanvas.getContext('2d');glowContext.drawImage(canvas,0,0);const pixels=glowContext.getImageData(0,0,cell,cell);pixels.data.set(makeWindowGlowPixels(pixels.data,70,145,cell));glowContext.putImageData(pixels,0,0);
     const glowMap=track(new THREE.CanvasTexture(glowCanvas));glowMap.colorSpace=THREE.SRGBColorSpace;glowMap.wrapS=glowMap.wrapT=THREE.ClampToEdgeWrapping;glowMap.anisotropy=4;emissiveMaps.set(texture,glowMap);
     Object.defineProperties(texture.userData,{daySurface:{value:texture},nightSurface:{value:texture}});
     textures.push(texture);
    }
    return textures;
 });
}

export function loadFacadeImage(src){
 return cachedFacadeImage('surface:'+src,src,8000,'Facade',(image,track)=>{
   const cell=facadeTextureSize(),canvas=document.createElement('canvas');canvas.width=canvas.height=cell;
   const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,cell,cell);
   const texture=track(new THREE.CanvasTexture(canvas));texture.name=src;texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;
   const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=cell;
   const pixels=ctx.getImageData(0,0,cell,cell);pixels.data.set(makeWindowGlowPixels(pixels.data,70,145,cell));glowCanvas.getContext('2d').putImageData(pixels,0,0);
   const glow=track(new THREE.CanvasTexture(glowCanvas));glow.colorSpace=THREE.SRGBColorSpace;glow.wrapS=glow.wrapT=THREE.RepeatWrapping;emissiveMaps.set(texture,glow);return texture;
 });
}

export function loadMobileFacades(){
 const src='./facades/mobile-day-night-atlas.webp';
 return cachedFacadeImage('mobile:'+src,src,5000,'Mobile facades',(image,track)=>{const maps=[];for(let i=0;i<4;i++){const canvas=document.createElement('canvas');canvas.width=canvas.height=256;canvas.getContext('2d').drawImage(image,i%2*image.width/2,Math.floor(i/2)*image.height/2,image.width/2,image.height/2,0,0,256,256);const texture=track(new THREE.CanvasTexture(canvas));texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;texture.anisotropy=1;maps.push(texture);}for(const i of [0,2]){const day=maps[i],night=maps[i+1];for(const map of [day,night])Object.defineProperties(map.userData,{daySurface:{value:day},nightSurface:{value:night}});}return maps;
 });
}

export function loadProjectedFacade(src){
 return cachedFacadeImage('projected:'+src,src,8000,'Projected facade',(image,track)=>{
   const max=matchMedia('(pointer:coarse), (max-width:800px)').matches?384:640,ratio=Math.min(1,max/Math.max(image.width,image.height));
   const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
   const map=track(new THREE.CanvasTexture(canvas));map.name=src;map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.ClampToEdgeWrapping;map.generateMipmaps=false;map.minFilter=THREE.LinearFilter;map.anisotropy=2;
   const glow=getFacadeEmissiveMap(map,{generated:true});if(glow)track(glow);Object.defineProperties(map.userData,{daySurface:{value:map},nightSurface:{value:map}});return map;
 });
}
