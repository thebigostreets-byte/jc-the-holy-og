import {parseLandmarkGlb,attachLandmark} from './authored-landmarks.js?v=250';
const LUXOR_BUILDING_ID='NGA14-369223';
const FILES=Object.freeze({standard:'luxor/luxor_standard.glb',heaven:'luxor/luxor_heaven.glb',hell:'luxor/luxor_hell.glb'});
export function requestedLuxorVariant(){
 const requested=new URLSearchParams(globalThis.location?.search||'').get('luxor');
 return requested==='heaven'||requested==='standard'?requested:'hell';
}
function addCylinderBetween(THREE,group,start,end,radiusAtStart,radiusAtEnd,material,name,openEnded=false){
 const delta=end.clone().sub(start),length=delta.length();if(length<.01)return null;
 const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radiusAtEnd,radiusAtStart,length,10,1,openEnded),material);
 mesh.name=name;mesh.position.copy(start).add(end).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());mesh.frustumCulled=false;mesh.renderOrder=3;group.add(mesh);return mesh;
}
function luxorPyramidBounds(THREE,building){
 const box=new THREE.Box3();building.updateMatrix();
 for(const mesh of building.children){
  if(!mesh.isMesh||!mesh.geometry||!(/glass/i.test(mesh.material?.name||'')||/pyramid/i.test(mesh.name||'')))continue;
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
  if(mesh.geometry.boundingBox)box.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix));
 }
 if(box.isEmpty()){const collider=building.userData.collider;if(collider?.min&&collider?.max)box.set(new THREE.Vector3(...collider.min),new THREE.Vector3(...collider.max));}
 return box;
}
function addLuxorEnergySet(THREE,building,variant){
 const prior=building.children.find(child=>child.userData?.jcLuxorEnergy);if(prior){building.remove(prior);prior.traverse(object=>{object.geometry?.dispose?.();if(object.material){for(const material of Array.isArray(object.material)?object.material:[object.material])material.dispose?.();}});}
 const bounds=luxorPyramidBounds(THREE,building);if(bounds.isEmpty())return null;
 const group=new THREE.Group();group.name=`Luxor ${variant} light installation`;group.userData.jcLuxorEnergy=variant;
 const center=bounds.getCenter(new THREE.Vector3()),width=bounds.max.x-bounds.min.x,depth=bounds.max.z-bounds.min.z,height=bounds.max.y-bounds.min.y;
 if(width<1||depth<1||height<2)return null;
 const gold=new THREE.MeshStandardMaterial({color:0xc8a354,metalness:.82,roughness:.24,emissive:0x4a2804,emissiveIntensity:.28});
 if(variant==='hell'){
  const red=new THREE.MeshStandardMaterial({color:0xff1830,emissive:0xff071b,emissiveIntensity:4,metalness:.35,roughness:.26});
  const white=new THREE.MeshStandardMaterial({color:0xf4f0e4,metalness:.04,roughness:.82});
  const dark=new THREE.MeshBasicMaterial({color:0x100209,transparent:true,opacity:.88,depthWrite:false,side:THREE.DoubleSide});
  const volume=new THREE.MeshBasicMaterial({color:0xff1528,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide});
  const core=new THREE.MeshBasicMaterial({color:0xff9a77,transparent:true,opacity:.62,depthWrite:false,side:THREE.DoubleSide});
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sz])=>new THREE.Vector3(center.x+sx*width*.5,bounds.min.y+1,center.z+sz*depth*.5));
  const apex=new THREE.Vector3(center.x,bounds.max.y-.4,center.z);
  corners.forEach((corner,index)=>{addCylinderBetween(THREE,group,corner,apex,.42,.18,red,`Luxor exterior red edge ${index+1}`);const lamp=new THREE.Mesh(new THREE.SphereGeometry(1.15,8,6),red);lamp.name=`Luxor red exterior lamp ${index+1}`;lamp.position.copy(corner);group.add(lamp);});
  for(let i=0;i<4;i++)addCylinderBetween(THREE,group,corners[i].clone().setY(bounds.min.y+1.2),corners[(i+1)%4].clone().setY(bounds.min.y+1.2),.34,.34,red,`Luxor red perimeter light ${i+1}`);
  const beamStart=new THREE.Vector3(center.x+width*.18,bounds.min.y+height*.71,bounds.max.z-depth*.08);
  const beamEnd=new THREE.Vector3(center.x+width*1.25,bounds.min.y+2,center.z+depth*.88);
  const beamVector=beamEnd.clone().sub(beamStart).normalize(),beamLength=beamStart.distanceTo(beamEnd);
  addCylinderBetween(THREE,group,beamStart,beamEnd,width*.075,.18,volume,'Diagonal infernal beam into the pit',true);
  addCylinderBetween(THREE,group,beamStart,beamEnd,width*.027,.08,core,'Diagonal infernal beam core',true);
  const portal=new THREE.Group();portal.name='Infernal portal at beam impact';portal.position.copy(beamEnd);portal.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),beamVector);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(width*.105,width*.012,8,36),red);ring.name='Infernal portal red rim';portal.add(ring);
  const aperture=new THREE.Mesh(new THREE.CircleGeometry(width*.094,32),dark);aperture.name='Infernal portal dark aperture';portal.add(aperture);group.add(portal);
  // The alternate white Luxor is a second, full pyramid at the white beam's
  // former ground marker. Its apex now anchors the vertical heaven beam.
  const shrineBase=new THREE.Vector3(beamEnd.x+width*.28,bounds.min.y+.15,beamEnd.z-depth*.24),shrineW=width*.28,shrineH=height*.36;
  const pedestal=new THREE.Mesh(new THREE.BoxGeometry(shrineW*1.12,Math.max(1.5,shrineH*.08),shrineW*1.12),white);pedestal.name='Alternate White Luxor foundation';pedestal.position.set(shrineBase.x,shrineBase.y+shrineH*.04,shrineBase.z);group.add(pedestal);
  const shrine=new THREE.Mesh(new THREE.ConeGeometry(shrineW*.71,shrineH,4,1).rotateY(Math.PI/4),white);shrine.name='Alternate White Luxor pyramid';shrine.position.set(shrineBase.x,shrineBase.y+shrineH*.58,shrineBase.z);group.add(shrine);
  // Subtle coursed limestone bands and a restrained electrum capstone make
  // the smaller landmark read as cut stone, rather than a glowing primitive.
  for(let course=1;course<=7;course++){
   const t=course/8,y=shrineBase.y+shrineH*t*.9,r=shrineW*.71*(1-t*.9);
   const band=new THREE.Mesh(new THREE.TorusGeometry(r,Math.max(.08,shrineW*.003),4,4),white);band.name=`White Luxor limestone course ${course}`;band.rotation.set(Math.PI/2,Math.PI/4,0);band.position.set(shrineBase.x,y,shrineBase.z);group.add(band);
  }
  const shrineTop=shrineBase.clone().add(new THREE.Vector3(0,shrineH*.58+shrineH*.5,0));
  const goldCap=new THREE.Mesh(new THREE.ConeGeometry(Math.max(.5,shrineW*.024),Math.max(1.2,shrineH*.035),4),gold);goldCap.name='White Luxor electrum capstone';goldCap.position.copy(shrineTop);group.add(goldCap);
  addCylinderBetween(THREE,group,shrineTop.clone().add(new THREE.Vector3(0,Math.max(1.2,shrineH*.035),0)),shrineTop.clone().add(new THREE.Vector3(0,Math.max(55,height*.85),0)),shrineW*.035,.12,new THREE.MeshBasicMaterial({color:0xfff9dc,transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide}),'White Luxor heaven beam rising from alternate pyramid',true);
  const goldRing=new THREE.Mesh(new THREE.TorusGeometry(shrineW*.55,Math.max(.14,shrineW*.012),6,32),gold);goldRing.name='White Luxor gold foundation trim';goldRing.rotation.x=Math.PI/2;goldRing.position.copy(shrineBase).add(new THREE.Vector3(0,shrineH*.09,0));group.add(goldRing);
  portal.userData.beamLength=beamLength;
 }else{
  const light=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide});
  const goldRim=new THREE.Mesh(new THREE.TorusGeometry(Math.min(width,depth)*.08,Math.max(.16,Math.min(width,depth)*.008),6,40),gold);goldRim.name='Heaven Luxor gold beam rim';goldRim.rotation.x=Math.PI/2;goldRim.position.set(center.x,bounds.max.y,center.z);group.add(goldRim);
  addCylinderBetween(THREE,group,new THREE.Vector3(center.x,bounds.max.y,center.z),new THREE.Vector3(center.x,bounds.max.y+Math.max(100,height*1.8),center.z),Math.min(width,depth)*.06,.12,light,'White beam above the white Luxor',true);
 }
 group.traverse(object=>{for(const material of Array.isArray(object.material)?object.material:object.material?[object.material]:[])material.userData.customTexture=true;});building.add(group);return group;
}
export async function installLuxorVariant(THREE,building,loadBytes,variant=requestedLuxorVariant()){
 if(!Object.hasOwn(FILES,variant))variant='standard';
 if(building.userData?.buildingId!==LUXOR_BUILDING_ID||building.userData.jcLuxorVariant===variant)return false;
 const model=await parseLandmarkGlb(THREE,await loadBytes(FILES[variant]));
 // The county anchor is the pyramid roof, not the whole complex footprint.
 // Align its center and height while preserving authored site proportions.
 attachLandmark(THREE,building,model,{name:`Luxor ${variant} GLB`,file:FILES[variant],up:'z',referenceHeight:1.54,pivot:[0,.23333335,0],collisionMaterials:['glass'],variant});
 for(const mesh of building.children){if(!mesh.userData.authoredLandmark||!['glass','stone'].includes(mesh.material.name))continue;
  const material=mesh.material,trim=variant==='heaven'&&/gold|trim|brass/i.test(`${mesh.name} ${material.name}`),hellGlass=variant==='hell'&&/glass/i.test(material.name);material.map=null;material.vertexColors=false;material.color.setHex(trim?0xc8a354:hellGlass?0x48101a:variant==='hell'?0x63484a:0xf7f5eb);material.roughness=trim?.24:hellGlass?.27:.38;material.metalness=trim?.82:hellGlass?.48:.14;material.emissive.setHex(trim?0x4a2804:0);material.emissiveIntensity=trim?.28:0;material.userData.jcHolyLuxor=!trim;material.userData.jcHolyLuxorGold=trim;material.needsUpdate=true;
 }
 addLuxorEnergySet(THREE,building,variant);building.userData.jcLuxorVariant=variant;return true;
}
export const LUXOR_VARIANTS=FILES;

export function alignLuxorToStreet(THREE,building,sample){
 if(building.userData.buildingId!==LUXOR_BUILDING_ID)return false;
 building.updateWorldMatrix(true,true);
 const pyramid=building.children.find(mesh=>mesh.visible&&mesh.isMesh&&(mesh.material.name==='glass'||mesh.userData.jcLandmarkDetail==='pyramid-glass'));
 if(!pyramid)return false;
 const bounds=new THREE.Box3().setFromObject(pyramid),center=bounds.getCenter(new THREE.Vector3());
 const points=[[center.x,center.z],[bounds.min.x,bounds.min.z],[bounds.min.x,bounds.max.z],[bounds.max.x,bounds.min.z],[bounds.max.x,bounds.max.z]];
 const heights=points.map(([x,z])=>sample(x,z)).filter(Number.isFinite);if(!heights.length)return false;
 const street=Math.max(...heights)+.08,delta=street-bounds.min.y;
 if(Math.abs(delta)<.001)return false;
 for(const mesh of building.children)if(mesh.userData.authoredLandmark||mesh.userData.jcLandmarkDetail||mesh.userData.jcLuxorEnergy)mesh.position.y+=delta;
 for(const collider of building.userData.authoredColliders||[]){collider.min[1]+=delta;collider.max[1]+=delta;}
 building.userData.jcStreetAlignment={street,delta};building.updateWorldMatrix(true,true);return true;
}
