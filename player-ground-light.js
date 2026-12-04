import * as THREE from './three.module.js';

// One nearby light, with a bounded terrain-following spill for Canvas2D.
export function createPlayerGroundLight(scene,{software=false,sampleGround=()=>NaN,documentRef=globalThis.document}={}){
 let object,texture=null,lastX=Infinity,lastZ=Infinity,nextSample=0;
 if(software){
  const canvas=documentRef.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d'),glow=ctx.createRadialGradient(32,32,0,32,32,32);
  glow.addColorStop(0,'rgba(255,218,145,.34)');glow.addColorStop(.4,'rgba(255,203,110,.17)');glow.addColorStop(1,'rgba(255,195,90,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,64,64);
  texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const geometry=new THREE.PlaneGeometry(24,24,4,4);geometry.rotateX(-Math.PI/2);
  object=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false}));
 }else{object=new THREE.PointLight(0xffdca3,110,30,2);object.castShadow=false;}
 object.name='JC nearby pavement light';object.visible=false;scene.add(object);
 return {update(position,ground,active=true,night=true,now=performance.now()){
  const height=Math.max(0,position.y-ground),fade=Math.max(0,1-height/24);
  object.visible=!!active&&!!night&&Number.isFinite(ground)&&fade>0;if(!object.visible)return;
  if(!software){object.position.set(position.x,ground+3.5,position.z);object.intensity=110*fade;return;}
  object.material.opacity=fade;
  if(now<nextSample&&Math.hypot(position.x-lastX,position.z-lastZ)<3)return;
  lastX=position.x;lastZ=position.z;nextSample=now+250;object.position.set(position.x,0,position.z);
  const points=object.geometry.attributes.position;
  for(let i=0;i<points.count;i++){const y=sampleGround(position.x+points.getX(i),position.z+points.getZ(i));points.setY(i,(Number.isFinite(y)?y:ground)+.055);}
  points.needsUpdate=true;object.geometry.computeBoundingSphere();
 },dispose(){scene.remove(object);object.geometry?.dispose();object.material?.dispose();texture?.dispose();object.dispose?.();}};
}
