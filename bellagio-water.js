import * as THREE from './three.module.js';

// Periodic analytic wave slopes. A small repeatable normal texture changes the
// reflection response without adding geometry or a second scene render.
export function fountainNormalPixels(size=64){
 const data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size*Math.PI*2,v=y/size*Math.PI*2;
  const dx=.28*Math.cos(3*u+2*v)+.12*Math.cos(7*u-4*v);
  const dy=.19*Math.cos(3*u+2*v)-.16*Math.cos(7*u-4*v);
  const length=Math.hypot(dx,dy,1),i=(y*size+x)*4;
  data[i]=Math.round((-.5*dx/length+.5)*255);
  data[i+1]=Math.round((-.5*dy/length+.5)*255);
  data[i+2]=Math.round((.5/length+.5)*255);data[i+3]=255;
 }
 return data;
}
export function createBellagioWaterMaterial(){
 const normal=new THREE.DataTexture(fountainNormalPixels(),64,64,THREE.RGBAFormat);
 normal.colorSpace=THREE.NoColorSpace;normal.wrapS=normal.wrapT=THREE.RepeatWrapping;
 normal.magFilter=THREE.LinearFilter;normal.minFilter=THREE.LinearMipmapLinearFilter;
 normal.generateMipmaps=true;normal.repeat.set(24,8);normal.needsUpdate=true;
 const material=new THREE.MeshPhysicalMaterial({name:'Mirror Shores basin water',color:0x193c43,
  roughness:.19,metalness:0,ior:1.333,clearcoat:1,clearcoatRoughness:.12,
  normalMap:normal,clearcoatNormalMap:normal,normalScale:new THREE.Vector2(.28,.28),
  clearcoatNormalScale:new THREE.Vector2(.18,.18),side:THREE.DoubleSide});
 return material;
}
