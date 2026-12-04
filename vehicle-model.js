import * as THREE from './three.module.js';
import {surfaceMaterial} from './volume-surfaces.js';

// Shared metre-scale low-poly vehicle kit. Bevelled body profiles, glazing,
// wheel/rim assemblies and lamps read clearly at game distance without adding
// one draw call per vehicle part to streamed traffic.
export function createVehicleModelKit(){
  const profile=(points,depth,bevel=.04)=>{
    const shape=new THREE.Shape();shape.moveTo(points[0][0],points[0][1]);
    for(const [x,y] of points.slice(1))shape.lineTo(x,y);shape.closePath();
    const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,steps:1,curveSegments:4});
    geometry.translate(0,0,-depth/2);geometry.computeVertexNormals();return geometry;
  };
  const body=profile([[-2.2,.14],[-2.22,.56],[-1.9,.78],[-1.15,.91],[1.35,.88],[2.08,.69],[2.22,.48],[2.12,.14]],1.86,.055);
  const cabin=profile([[-1.25,.82],[-.78,1.48],[-.43,1.56],[.62,1.53],[1.26,.82]],1.56,.035);
  const window=new THREE.BoxGeometry(.72,.43,.035);
  const windshield=new THREE.BoxGeometry(.05,.5,1.38);
  const bumper=new THREE.BoxGeometry(.16,.2,1.72);
  const headlamp=new THREE.BoxGeometry(.08,.15,.34);
  const tailLamp=new THREE.BoxGeometry(.08,.18,.36);
  const tire=new THREE.CylinderGeometry(.37,.37,.22,20,1,false);
  tire.rotateX(Math.PI/2);tire.computeVertexNormals();
  const rim=new THREE.CylinderGeometry(.205,.205,.235,16,1,false);
  rim.rotateX(Math.PI/2);rim.computeVertexNormals();
  const hub=new THREE.CylinderGeometry(.09,.09,.245,12,1,false);
  hub.rotateX(Math.PI/2);hub.computeVertexNormals();
  const materials={
    body:surfaceMaterial(4,0xffffff,{physical:true}),
    glass:new THREE.MeshStandardMaterial({color:0x243747,metalness:0,roughness:.16}),
    tire:new THREE.MeshStandardMaterial({color:0x101214,metalness:.02,roughness:.94}),
    rim:new THREE.MeshStandardMaterial({color:0xaeb8be,metalness:.82,roughness:.25}),
    hub:new THREE.MeshStandardMaterial({color:0x59616a,metalness:.8,roughness:.24}),
    headlamp:new THREE.MeshStandardMaterial({color:0xf4e7c2,emissive:0xffd87c,emissiveIntensity:.24,roughness:.22}),
    tailLamp:new THREE.MeshStandardMaterial({color:0x8e1016,emissive:0xff1424,emissiveIntensity:.32,roughness:.3}),
    bumper:new THREE.MeshStandardMaterial({color:0x262b30,metalness:.65,roughness:.32})
  };
  const detailTextures=[];
  if(globalThis.document&&!globalThis.matchMedia?.('(pointer:coarse)').matches){
    const loader=new THREE.TextureLoader();
    for(const [key,file,scale] of [['body','paint-normal.png',.15],['tire','tire-normal.png',.4]]){
      const map=loader.load('./assets/pbr-v15/'+file);map.colorSpace=THREE.NoColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(4,4);detailTextures.push(map);
      materials[key].normalMap=map;materials[key].normalScale.set(scale,scale);materials[key].needsUpdate=true;
    }
  }
  return {geometries:{body,cabin,window,windshield,bumper,headlamp,tailLamp,tire,rim,hub},materials,dispose(){detailTextures.forEach(t=>t.dispose());Object.values(this.geometries).forEach(g=>g.dispose());Object.values(materials).forEach(m=>m.dispose());}};
}

export const TRAFFIC_TYPES=Object.freeze([
  Object.freeze({id:'sedan',scale:[1,1,1],roof:[1,1,1]}),
  Object.freeze({id:'suv',scale:[1.04,1.06,1.05],roof:[1.04,1.14,1.04]}),
  Object.freeze({id:'van',scale:[1.08,1.12,1.04],roof:[1.15,1.25,1.04]}),
  Object.freeze({id:'compact',scale:[.88,.94,.94],roof:[.9,.91,.95]})
]);
