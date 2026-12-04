import * as THREE from './three.module.js';
import {loadPhotoFacades} from './photo-facades.js?v=angelic-stadium-v1';
export const ANGELIC_STADIUM={easting:663555.2045,northing:3995558.3932,tile:'C14_R11'};
export function createAngelicStadium(game,sample){
 const {easting,northing}=ANGELIC_STADIUM,x=easting-game.origin[0],z=game.origin[1]-northing,y=sample(x,z);
 if(!Number.isFinite(y))return null;
 const root=new THREE.Group();root.name='Angelic Stadium';root.position.set(x,y,z);
 const white=new THREE.MeshStandardMaterial({color:0xf2eee2,roughness:.68}),gold=new THREE.MeshStandardMaterial({color:0xd3af52,metalness:.65,roughness:.32,emissive:0x5d390c,emissiveIntensity:.18}),glass=new THREE.MeshStandardMaterial({color:0x63838f,metalness:.42,roughness:.3});
 const shell=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,48,1,true),glass);shell.scale.set(145,42,115);shell.position.y=24;root.add(shell);
 const stone=new THREE.MeshStandardMaterial({color:0xe6ded0,roughness:.87});
 const plinth=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,48,1,true),stone);
 plinth.scale.set(145.5,4,115.5);plinth.position.y=2;root.add(plinth);
 const roof=new THREE.Mesh(new THREE.SphereGeometry(1,48,12,0,Math.PI*2,0,Math.PI/2),white);roof.scale.set(146,19,116);roof.position.y=45;root.add(roof);
 for(const level of [4,44]){
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1,.012,6,64),gold);ring.rotation.x=Math.PI/2;ring.scale.set(146,116,146);ring.position.y=level;root.add(ring);
 }
 const halo=new THREE.Mesh(new THREE.TorusGeometry(80,.7,6,64),gold);halo.rotation.x=Math.PI/2;halo.position.y=72;root.add(halo);
 const posts=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),gold,48),dummy=new THREE.Object3D();
 for(let i=0;i<48;i++){const a=i/48*Math.PI*2;dummy.position.set(Math.cos(a)*145,24,Math.sin(a)*115);dummy.scale.set(.6,40,.6);dummy.updateMatrix();posts.setMatrixAt(i,dummy.matrix);}posts.computeBoundingSphere();root.add(posts);
 // Shared artwork remains available as a reference through the stadium sign.
 if(globalThis.document){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=64;const ctx=canvas.getContext('2d');ctx.fillStyle='#eee9da';ctx.fillRect(0,0,512,64);ctx.fillStyle='#967020';ctx.font='bold 42px serif';ctx.textAlign='center';ctx.fillText('ANGELIC STADIUM',256,48);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(80,10),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));sign.position.set(0,38,116);root.add(sign);root.userData.disposeTextures=[texture];
 }
 root.userData.tileId=ANGELIC_STADIUM.tile;
 root.userData.heightMetres=72;
 if(globalThis.document){
  root.userData.finishReady=loadPhotoFacades('./facades/angelic-stadium-v1.webp').then(maps=>{
   if(!root.parent||maps.length!==4)return false;
   for(const [material,map] of [[glass,maps[0]],[white,maps[1]],[gold,maps[2]],[stone,maps[3]]]){
    material.map=map;material.color.setHex(0xffffff);material.needsUpdate=true;
   }
   maps[0].wrapS=maps[3].wrapS=THREE.RepeatWrapping;
   maps[0].needsUpdate=maps[3].needsUpdate=true;
   const stoneUv=plinth.geometry.attributes.uv;
   for(let i=0;i<stoneUv.count;i++)stoneUv.setX(i,stoneUv.getX(i)*48);
   stoneUv.needsUpdate=true;
   // Repeat the glass bays around the bowl and project roof ribs from above.
   const sideUv=shell.geometry.attributes.uv,roofUv=roof.geometry.attributes.uv;
   const positions=roof.geometry.attributes.position;
   for(let i=0;i<sideUv.count;i++)sideUv.setX(i,sideUv.getX(i)*12);
   for(let i=0;i<roofUv.count;i++)roofUv.setXY(i,(positions.getX(i)+1)*.5,(positions.getZ(i)+1)*.5);
   sideUv.needsUpdate=roofUv.needsUpdate=true;
   return true;
  }).catch(()=>false);
 }
 root.userData.stadiumCollision={x,y,z};
 return root;
}
export function stadiumBlocked(s,x,y,z,r=1.2){
 if(!s||y>=s.y+65||y+3.6<=s.y)return false;
 return ((x-s.x)/(146+r))**2+((z-s.z)/(116+r))**2<1;
}
