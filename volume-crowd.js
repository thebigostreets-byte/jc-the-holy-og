import * as THREE from './three.module.js';
import {surfaceMaterial} from './volume-surfaces.js';
const colors={civilian:0x6382aa,authority:0x253d62,angel:0xfff1cd,demon:0x482238};
const skinTones=[0xf1c6a3,0xd9a77c,0xb87c55,0x83543a,0x5a382b,0xe2b797],clothing=[0x34627c,0xb76243,0x6b547b,0x3e765e,0xc3a06b,0x434953,0xa66c79,0x548e9b],hairColors=[0x211b1b,0x48342b,0x8b623d,0x392b27,0xb9a071];
export function crowdAppearance(npc){const slot=Math.abs(Math.trunc(npc.slot||0));return {skin:skinTones[(slot*7+Math.floor(slot/5))%skinTones.length],shirt:clothing[(slot*5+Math.floor(slot/8))%clothing.length],hair:hairColors[(slot*3+Math.floor(slot/7))%hairColors.length],height:.87+(slot%7)*.035,build:.78+(Math.floor(slot/7)%7)*.07,hairStyle:slot%4};}
export function createVolumeCrowd(root,{capacity=48}={}){
 const mobile=!!globalThis.matchMedia?.('(pointer:coarse)').matches;
 const budget=Math.max(1,Math.min(capacity,mobile?24:48)),radius=mobile?55:85;
 const torso=new THREE.SphereGeometry(1,8,6),head=new THREE.SphereGeometry(1,8,6),limb=new THREE.CylinderGeometry(1,1,1,6,1),shoe=new THREE.BoxGeometry(1,1,1);
 const parts=[['torso',torso,[0,1.8,0],[.39,.54,.24]],['head',head,[0,2.64,0],[.24,.29,.24]],['hair',head,[0,2.86,0],[.25,.13,.25]],['armL',limb,[-.48,1.63,0],[.14,.92,.14]],['armR',limb,[.48,1.63,0],[.14,.92,.14]],['legL',limb,[-.2,.84,0],[.17,1.13,.17]],['legR',limb,[.2,.84,0],[.17,1.13,.17]],['shoeL',shoe,[-.2,.18,.1],[.3,.2,.47]],['shoeR',shoe,[.2,.18,.1],[.3,.2,.47]],['sidearm',shoe,[.57,1.35,.32],[.12,.16,.42]]];
 const material=surfaceMaterial(0,0xffffff,{instanced:true}),meshes=[];
 for(const [name,source,offset,scale] of parts){const geometry=source.clone();const cells=new THREE.InstancedBufferAttribute(new Float32Array(capacity),1);geometry.setAttribute('jcSurfaceCell',cells);const mesh=new THREE.InstancedMesh(geometry,material,capacity);mesh.name=`volumetric NPC ${name}`;mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.userData.solidNearCrowd=true;root.add(mesh);meshes.push({mesh,cells,name,offset,scale});}
 const dummy=new THREE.Object3D(),yawQ=new THREE.Quaternion(),swingQ=new THREE.Quaternion(),yAxis=new THREE.Vector3(0,1,0),xAxis=new THREE.Vector3(1,0,0),color=new THREE.Color();let last=-Infinity,previous='',active=0;
 return {update(npcs,center,now){
  if(now-last<50)return false;last=now;
  const visible=npcs.filter(n=>n.sprite&&!n.inVehicle&&!n.collapse&&n.position.distanceToSquared(center)<radius*radius).sort((a,b)=>a.position.distanceToSquared(center)-b.position.distanceToSquared(center)).slice(0,budget),selected=new Set(visible);active=visible.length;
  for(const npc of npcs)npc.volumeVisible=selected.has(npc);
  for(const {mesh,cells,name,offset,scale} of meshes){
   mesh.count=visible.length;
   visible.forEach((npc,i)=>{const appearance=crowdAppearance(npc),skin=name==='head',hair=name==='hair',dark=npc.faction==='demon',side=name.endsWith('L')?-1:1,leg=name.startsWith('leg')||name.startsWith('shoe'),arm=name.startsWith('arm');
    const swing=npc.moving?Math.sin(npc.gait+(side>0?Math.PI:0))*(leg?.42:arm?-.4:0):0;
    const [ox,oy,oz]=offset,cy=Math.cos(npc.sprite.rotation.y),sy=Math.sin(npc.sprite.rotation.y),pivot=leg?1.4:2.15,dy=oy-pivot;
    const py=leg||arm?pivot+dy*Math.cos(swing):oy,pz=oz+(leg||arm?dy*Math.sin(swing):0);
    dummy.position.set(npc.position.x+ox*appearance.build*cy+pz*sy,npc.position.y-1.55+py*appearance.height,npc.position.z-ox*appearance.build*sy+pz*cy);dummy.scale.set(scale[0]*appearance.build,scale[1]*appearance.height,scale[2]*appearance.build);if(name==='sidearm'&&!npc.hasWeapon)dummy.scale.setScalar(.0001);if(hair){dummy.scale.y*=appearance.hairStyle===0?.45:appearance.hairStyle===3?2.4:1;dummy.position.y+=appearance.hairStyle===3?.07:0;}
    yawQ.setFromAxisAngle(yAxis,npc.sprite.rotation.y);swingQ.setFromAxisAngle(xAxis,swing);dummy.quaternion.copy(yawQ).multiply(swingQ);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    cells.setX(i,skin?(dark?3:2):hair?0:name.startsWith('shoe')||name==='sidearm'?1:dark?1:0);
    color.setHex(skin?(dark?0x9e574c:appearance.skin):hair?appearance.hair:name==='sidearm'?0x34383c:name.startsWith('shoe')?0x373339:npc.faction==='civilian'?appearance.shirt:colors[npc.faction]||0x6382aa);mesh.setColorAt(i,color);
   });
   mesh.instanceMatrix.needsUpdate=true;cells.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
  const key=visible.map(n=>n.id).join(',');const changed=key!==previous;previous=key;return changed;
 },stats:()=>({drawBatches:meshes.length,capacity:budget,active,radius,trianglesPerPerson:meshes.reduce((n,{mesh})=>n+(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)/3,0)}),dispose(){for(const {mesh} of meshes){root.remove(mesh);mesh.geometry.dispose();}material.dispose();[torso,head,limb,shoe].forEach(g=>g.dispose());}};
}
