import * as THREE from './three.module.js';
let pending;
export const PREMIUM_SURFACE_NAMES=Object.freeze(['ivory travertine','brushed gunmetal','stippled grip polymer','champagne bronze']);
export function loadPremiumSurfaceTextures(){
 return pending ||= new Promise((resolve,reject)=>{
  const image=new Image(),timer=setTimeout(()=>reject(Error('Premium material atlas timed out')),12000);
  image.onerror=()=>{clearTimeout(timer);reject(Error('Premium material atlas unavailable'));};
  image.onload=()=>{clearTimeout(timer);try{const size=globalThis.JC_LOW_GPU||globalThis.matchMedia?.('(pointer:coarse)').matches?256:512,maps=[];
   for(let i=0;i<4;i++){const canvas=document.createElement('canvas');canvas.width=canvas.height=size;canvas.getContext('2d').drawImage(image,(i%2)*image.width/2,Math.floor(i/2)*image.height/2,image.width/2,image.height/2,0,0,size,size);const map=new THREE.CanvasTexture(canvas);map.name=PREMIUM_SURFACE_NAMES[i];map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=size===256?1:4;map.userData.premiumSurface=i;maps.push(map);}resolve(maps);
  }catch(error){reject(error);}};image.src='./assets/premium-surfaces-v348.jpg';
 });
}
export function applyPremiumWeaponSurface(material,map,{roughness=.28,metalness=.9,bumpScale=.0007}={}){
 material.map=map;material.bumpMap=map;material.bumpScale=bumpScale;material.roughness=roughness;material.metalness=metalness;material.color.set(0xffffff);material.userData.bakedSurface=false;material.userData.premiumSurface=map.userData.premiumSurface;
 material.onBeforeCompile=()=>{};material.customProgramCacheKey=()=> 'jc-premium-surface-348';material.needsUpdate=true;return material;
}
