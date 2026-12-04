import * as THREE from './three.module.js';

// Small cached outdoor reflection maps. No dynamic six-camera capture or per-frame allocation.
// This is an artistic sky approximation, not a measured HDR panorama.
export function skyPixels(mode='day',width=128,height=64){
 const colors=mode==='night'?[[.018,.028,.065],[.11,.10,.14],[.025,.019,.016]]:mode==='sunrise'?[[.23,.34,.55],[.94,.58,.31],[.16,.11,.08]]:[[.19,.40,.68],[.70,.78,.83],[.19,.16,.12]];
 const pixels=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const latitude=y/(height-1),upper=latitude<.5,t=upper?Math.pow(latitude*2,.65):(latitude-.5)*2;
  const a=upper?colors[0]:colors[1],b=upper?colors[1]:colors[2];
  const dx=Math.min(Math.abs(x/width-.68),1-Math.abs(x/width-.68)),dy=latitude-(mode==='sunrise'?.46:.29);
  const sun=mode==='night'?0:Math.exp(-(dx*dx+dy*dy)/.0012)*.22;
  const i=(y*width+x)*4;for(let c=0;c<3;c++)pixels[i+c]=Math.round(Math.min(1,a[c]*(1-t)+b[c]*t+sun)*255);pixels[i+3]=255;
 }
 return pixels;
}
export function createOutdoorLighting(renderer){
 const cache=new Map();let generator=null;
 function get(mode){
  if(cache.has(mode))return cache.get(mode).texture;
  const texture=new THREE.DataTexture(skyPixels(mode),128,64,THREE.RGBAFormat);
  texture.colorSpace=THREE.SRGBColorSpace;texture.mapping=THREE.EquirectangularReflectionMapping;texture.flipY=true;texture.needsUpdate=true;
  try{generator ||= new THREE.PMREMGenerator(renderer);const target=generator.fromEquirectangular(texture);texture.dispose();cache.set(mode,target);return target.texture;}
  catch(error){cache.set(mode,{texture,dispose:()=>texture.dispose()});console.warn('Using lightweight sky reflections',error);return texture;}
 }
 return {get,dispose(){for(const item of cache.values())item.dispose();cache.clear();generator?.dispose();generator=null;}};
}
