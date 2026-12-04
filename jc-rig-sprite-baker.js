import * as THREE from './three.module.js';
import {createCharacter3D} from './jc-character3d.js';
export const RIG_SPRITE_VIEWS=Object.freeze({front:[0,0,8],rear:[0,0,-8],left:[-8,0,0],right:[8,0,0]});
export const RIG_SPRITE_INDICES=Object.freeze(Array.from({length:67},(_,i)=>i));
// Authoring only: render native geometry into transparent, padded atlas cells.
// Frame metadata preserves the actor pivot and weapon hand in camera space.
export async function bakeRigSpriteAtlas({faction='satan',view='front',cell=256}={}){
 if(!['jc','satan'].includes(faction)||!RIG_SPRITE_VIEWS[view])throw Error('Unknown character or view');
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(cell,cell);renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
 const scene=new THREE.Scene(),body=createCharacter3D({faction,player:true});scene.add(body);
 scene.add(new THREE.HemisphereLight(0xffffff,0x758099,2));
 const key=new THREE.DirectionalLight(0xfff2df,3);key.position.set(4,6,5);scene.add(key);
 const rim=new THREE.DirectionalLight(0xaacbff,2);rim.position.set(-4,3,-5);scene.add(rim);
 const maps=new Set();body.traverse(o=>{if(o.material?.map)maps.add(o.material.map);});
 await Promise.all([...maps].map(texture=>new Promise((resolve,reject)=>{
  if(texture.image?.complete&&texture.image.naturalWidth)return resolve();
  const started=performance.now(),poll=()=>{if(texture.image?.complete&&texture.image.naturalWidth)resolve();else if(performance.now()-started>15000)reject(Error('Material atlas failed to load'));else setTimeout(poll,30);};poll();
 })));
 const columns=8,rows=Math.ceil(RIG_SPRITE_INDICES.length/columns);
 const atlas=document.createElement('canvas');atlas.width=cell*columns;atlas.height=cell*rows;const ctx=atlas.getContext('2d');
 const camera=new THREE.OrthographicCamera(-2.6,2.6,2.6,-2.6,.01,40),frames=[];
 for(const index of RIG_SPRITE_INDICES){
  body.rotation.set(0,0,0);body.userData.character.clearWeaponAim();
  const walking=index>=23&&index<=38,flight=index>=14&&index<=22;
  body.userData.character.setPose(index,walking?(index-(index>=31?31:23)):0,flight?75:walking?5:0,1000,flight);
  body.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(body),center=bounds.getCenter(new THREE.Vector3());
  camera.position.copy(center).add(new THREE.Vector3(...RIG_SPRITE_VIEWS[view]));camera.lookAt(center);camera.updateMatrixWorld(true);
  renderer.render(scene,camera);ctx.drawImage(renderer.domElement,index%8*cell,Math.floor(index/8)*cell);
  const pivot=body.getWorldPosition(new THREE.Vector3()).project(camera),hand=body.userData.character.getWeaponGripWorld().project(camera);
  frames.push({index,offset:[index%8/8,1-(Math.floor(index/8)+1)/rows],repeat:[1/8,1/rows],aspect:1,height:5.2,pivot:[(pivot.x+1)/2,(pivot.y+1)/2],weaponAnchor:[hand.x/2,(hand.y+1)/2]});
  await new Promise(resolve=>setTimeout(resolve,0));
 }
 const dataUrl=atlas.toDataURL('image/webp',.95);renderer.dispose();body.userData.dispose();
 return {dataUrl,metadata:{version:2,faction,view,cell,columns,rows,frames}};
}
