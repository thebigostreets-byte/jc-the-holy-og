// Landmark details attach to verified GIS anchors. Several casino properties
// span multiple 2014 footprints; nearby buildings are deliberately not claimed
// as part of a property until their component footprints have been checked.
const PROFILES=Object.freeze({
 'NGA14-259847':{key:'bellagio',name:'Bellagio Las Vegas',representation:'matched-footprint'},
 'NGA14-524433':{key:'paris',name:'Paris Las Vegas',representation:'matched-footprint'},
 'NGA14-339105':{key:'caesars',name:'Caesars Palace',representation:'matched-footprint'},
 'NGA14-369223':{key:'luxor',name:'Luxor Hotel & Casino',representation:'matched-footprint'},
 'NGA14-533640':{key:'new-york',name:'New York New York Hotel & Casino',representation:'matched-footprint'}
});
export function getVegasLandmarkProfile(id){return PROFILES[id]||null;}

function detailMaterial(material){material.userData??={};material.userData.customTexture=true;return material;}
function addDetail(group,mesh,label){
 mesh.userData={...mesh.userData,jcLandmarkDetail:label,owner:group,jcBaseVisible:true};
 if(mesh.material)detailMaterial(mesh.material);
 if(mesh.geometry&&!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
 group.add(mesh);return mesh;
}
function addBeam(THREE,group,a,b,radius,material){
 const direction=b.clone().sub(a),length=direction.length();
 if(length<.01)return;
 const queue=group.userData.jcBeamQueue??(group.userData.jcBeamQueue=[]);
 queue.push({a:a.clone(),b:b.clone(),radius,material});
}
function flushBeams(THREE,group){
 const queue=group.userData.jcBeamQueue;if(!queue?.length)return;
 const buckets=new Map();
 for(const beam of queue){
  const key=`${beam.material.uuid}:${beam.radius.toFixed(3)}`;
  if(!buckets.has(key))buckets.set(key,{radius:beam.radius,material:beam.material,beams:[]});
  buckets.get(key).beams.push(beam);
 }
 for(const bucket of buckets.values()){
  const geometry=new THREE.CylinderGeometry(bucket.radius*.72,bucket.radius,1,6);
  const mesh=new THREE.InstancedMesh(geometry,detailMaterial(bucket.material),bucket.beams.length);
  const up=new THREE.Vector3(0,1,0),matrix=new THREE.Matrix4(),position=new THREE.Vector3(),direction=new THREE.Vector3(),quaternion=new THREE.Quaternion(),scale=new THREE.Vector3();
  for(let i=0;i<bucket.beams.length;i++){
   const beam=bucket.beams[i];direction.copy(beam.b).sub(beam.a);const length=direction.length();
   if(length<.01)continue;
   position.copy(beam.a).add(beam.b).multiplyScalar(.5);quaternion.setFromUnitVectors(up,direction.normalize());scale.set(1,length,1);matrix.compose(position,quaternion,scale);mesh.setMatrixAt(i,matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;
  addDetail(group,mesh,'structural-beam');
 }
 delete group.userData.jcBeamQueue;
}
function hideSourceMeshes(group){
 for(const child of group.children)if(child.isMesh){child.userData.jcLandmarkSourceHidden=true;child.visible=false;}
}
function addParisTower(THREE,ob,center,baseY,size){
  const height=165;
  const width=Math.max(42,Math.min(78,Math.max(size.x,size.z)*.46));
  const cx=center.x+size.x*.12,cz=center.z;
  const material=new THREE.MeshStandardMaterial({color:0x806a43,metalness:.68,roughness:.42,emissive:0x2e2110,emissiveIntensity:.22});
  detailMaterial(material);
  const levels=[0,.18,.34,.48,.66,.84,.97,1],widthAt=t=>width*(1-t)**.74+(.65*t);
  // Every leg segment meets the same tapered rings as the diagonal lattice.
  // Previously four straight legs crossed the curved lattice instead.
  const cornerAt=(i,t)=>{const angle=Math.PI/4+i*Math.PI/2;return new THREE.Vector3(cx+Math.cos(angle)*widthAt(t)/2,baseY+height*t,cz+Math.sin(angle)*widthAt(t)/2);};
  for(let i=0;i<4;i++)for(let level=1;level<levels.length;level++){
    addBeam(THREE,ob,cornerAt(i,levels[level-1]),cornerAt(i,levels[level]),1.15,material);
  }
  for(let level=1;level<levels.length-1;level++){
    const t=levels[level],half=widthAt(t)/2,y=baseY+height*t;
    const corners=Array.from({length:4},(_,i)=>{const a=Math.PI/4+i*Math.PI/2;return new THREE.Vector3(cx+Math.cos(a)*half,y,cz+Math.sin(a)*half);});
    for(let i=0;i<4;i++)addBeam(THREE,ob,corners[i],corners[(i+1)%4],level<3?1.05:.7,material);
    const prev=levels[level-1],prevHalf=widthAt(prev)/2,prevY=baseY+height*prev;
    const lower=Array.from({length:4},(_,i)=>{const a=Math.PI/4+i*Math.PI/2;return new THREE.Vector3(cx+Math.cos(a)*prevHalf,prevY,cz+Math.sin(a)*prevHalf);});
    for(let i=0;i<4;i++){
      addBeam(THREE,ob,lower[i],corners[(i+1)%4],.55,material);
      addBeam(THREE,ob,lower[(i+1)%4],corners[i],.55,material);
    }
  }
  for(const t of [.18,.48]){
   const radius=widthAt(t)*.48,deck=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,1.5,8),new THREE.MeshStandardMaterial({color:0x9b8158,metalness:.45,roughness:.48}));
   deck.position.set(cx,baseY+height*t,cz);addDetail(ob,deck,'observation-deck');
  }
  const tip=new THREE.Mesh(new THREE.SphereGeometry(1.35,10,8),new THREE.MeshBasicMaterial({color:0xffd17d}));
  tip.position.set(cx,baseY+height,cz);addDetail(ob,tip,'tower-beacon');
  flushBeams(THREE,ob);
  ob.userData.jcLandmarkDetail='Paris Eiffel Tower';
}
function addLuxorPyramid(THREE,ob,center,baseY,size){
  const sourceMaterial=ob.children.find(child=>child.material?.map&&!child.material.name?.endsWith('_roof'))?.material;
  hideSourceMeshes(ob);
  const height=Math.min(110,Math.max(100,size.y*1.1)),geometry=new THREE.ConeGeometry(1,height,4,1).toNonIndexed();
  // Align the unit square before scaling, so rectangular footprints retain
  // their separate X/Z dimensions and their corner ribs meet the glass.
  geometry.rotateY(Math.PI/4);
  const positions=geometry.getAttribute('position'),uv=new Float32Array(positions.count*2),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),normal=new THREE.Vector3();
  const scaledVertex=(vector,index)=>vector.fromBufferAttribute(positions,index).multiply(new THREE.Vector3(size.x/Math.SQRT2,1,size.z/Math.SQRT2));
  for(let i=0;i<positions.count;i+=3){
   scaledVertex(a,i);scaledVertex(b,i+1);scaledVertex(c,i+2);normal.subVectors(b,a).cross(new THREE.Vector3().subVectors(c,a)).normalize();
   const horizontal=Math.hypot(normal.x,normal.z),tangentX=horizontal?normal.z/horizontal:1,tangentZ=horizontal?-normal.x/horizontal:0;
   for(let j=0;j<3;j++){const vertex=scaledVertex(a,i+j);uv[(i+j)*2]=(vertex.x*tangentX+vertex.z*tangentZ)/10;uv[(i+j)*2+1]=vertex.y/13;}
  }
  geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  const body=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0xffffff,map:null,metalness:.08,roughness:.42,flatShading:true,emissive:0x25180b,emissiveIntensity:.12,side:THREE.DoubleSide}));
  body.scale.set(size.x/Math.SQRT2,1,size.z/Math.SQRT2);
  body.material.userData.jcHolyLuxor=true;body.material.emissive.setHex(0);body.material.emissiveIntensity=0;body.position.set(center.x,baseY+height/2,center.z);addDetail(ob,body,'pyramid-glass');
  const podium=new THREE.Mesh(new THREE.BoxGeometry(size.x*.78,7,size.z*.78),new THREE.MeshStandardMaterial({color:0xffffff,metalness:.08,roughness:.7}));
  podium.material.userData.jcHolyLuxor=true;podium.position.set(center.x,baseY+3.5,center.z);addDetail(ob,podium,'pyramid-podium');
  // Bronze corner ribs and horizontal panel seams give the dark glass a scale.
  const trim=detailMaterial(new THREE.MeshStandardMaterial({color:0xe6bd52,metalness:.72,roughness:.32,emissive:0x38250b,emissiveIntensity:.16}));
  const top=new THREE.Vector3(center.x,baseY+height,center.z);
  for(let i=0;i<4;i++){
    const sx=i===0||i===3?-1:1,sz=i<2?-1:1;
    const foot=new THREE.Vector3(center.x+sx*size.x/2,baseY,center.z+sz*size.z/2);
    addBeam(THREE,ob,foot,top,.9,trim);
  }
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(const t of [.16,.32,.48,.64,.8,.92]){
   const y=baseY+height*t,halfX=size.x*.5*(1-t),halfZ=size.z*.5*(1-t);
   const ring=corners.map(([sx,sz])=>new THREE.Vector3(center.x+sx*halfX,y,center.z+sz*halfZ));
   for(let i=0;i<4;i++)addBeam(THREE,ob,ring[i],ring[(i+1)%4],.34,trim);
  }
  flushBeams(THREE,ob);
  ob.userData.jcLandmarkDetail='Luxor Pyramid';
}
function addCaesarsPortico(THREE,ob,center,baseY,size){
 const width=Math.max(size.x,size.z),depth=Math.min(size.x,size.z),alongX=size.x>=size.z;
 const columnCount=Math.max(6,Math.min(12,Math.round(width/10))),columnHeight=Math.min(6.5,Math.max(4.5,size.y*.17)),span=width*.68;
 const stone=detailMaterial(new THREE.MeshStandardMaterial({color:0xd4c09d,metalness:.12,roughness:.78}));
 const radius=Math.max(.42,Math.min(.82,depth*.022));
 const columnGeometry=new THREE.CylinderGeometry(radius*.72,radius,columnHeight,8,1);
 const columns=new THREE.InstancedMesh(columnGeometry,stone,columnCount),matrix=new THREE.Matrix4(),position=new THREE.Vector3(),quaternion=new THREE.Quaternion(),scale=new THREE.Vector3(1,1,1);
 const front=alongX?new THREE.Vector3(center.x,baseY,center.z-depth*.39):new THREE.Vector3(center.x-depth*.39,baseY,center.z);
 for(let i=0;i<columnCount;i++){
  const u=columnCount===1?.5:i/(columnCount-1),offset=(u-.5)*span;
  position.copy(front);if(alongX)position.x+=offset;else position.z+=offset;position.y+=columnHeight/2;
  matrix.compose(position,quaternion,scale);columns.setMatrixAt(i,matrix);
 }
 columns.instanceMatrix.needsUpdate=true;addDetail(ob,columns,'limestone-colonnade');
 const lintel=new THREE.Mesh(new THREE.BoxGeometry(alongX?span+2:1.8,columnHeight*.22,alongX?1.8:span+2),stone);
 lintel.position.copy(front);lintel.position.y=baseY+columnHeight*.94;addDetail(ob,lintel,'portico-lintel');
 const pedimentY=baseY+columnHeight*1.08,frontZ=alongX?front.z-.25:front.z,frontX=alongX?front.x-.25:front.x;
 const left=alongX?new THREE.Vector3(center.x-span/2,pedimentY,frontZ):new THREE.Vector3(frontX,pedimentY,center.z-span/2);
 const right=alongX?new THREE.Vector3(center.x+span/2,pedimentY,frontZ):new THREE.Vector3(frontX,pedimentY,center.z+span/2);
 const apex=alongX?new THREE.Vector3(center.x,pedimentY+Math.min(4,columnHeight*.55),frontZ):new THREE.Vector3(frontX,pedimentY+Math.min(4,columnHeight*.55),center.z);
 addBeam(THREE,ob,left,apex,.52,stone);addBeam(THREE,ob,apex,right,.52,stone);addBeam(THREE,ob,right,left,.38,stone);
 flushBeams(THREE,ob);
 ob.userData.jcLandmarkDetail='Caesars Palace stone colonnade';
}
function sourceWallSegments(THREE,ob){
 const segments=new Map(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),normal=new THREE.Vector3();
 const keyPoint=v=>`${Math.round(v.x*100)},${Math.round(v.z*100)}`;
 for(const child of ob.children){
  if(!child.isMesh||child.userData.jcLandmarkDetail||child.userData.jcLandmarkSourceHidden)continue;
  const positions=child.geometry?.getAttribute('position'),indices=child.geometry?.index;if(!positions)continue;
  child.updateMatrix();const count=indices?.count??positions.count;
  for(let i=0;i+2<count;i+=3){
   const vertices=[a,b,c];for(let j=0;j<3;j++)vertices[j].fromBufferAttribute(positions,indices?indices.getX(i+j):i+j).applyMatrix4(child.matrix);
   normal.subVectors(b,a).cross(new THREE.Vector3().subVectors(c,a)).normalize();
   if(Math.abs(normal.y)>.1)continue;
   for(let j=0;j<3;j++){
    const start=vertices[j],end=vertices[(j+1)%3];if(Math.abs(start.y-end.y)>.01)continue;
    const length=Math.hypot(end.x-start.x,end.z-start.z);if(length<2)continue;
    const keys=[keyPoint(start),keyPoint(end)].sort(),key=keys.join('|'),record=segments.get(key);
    if(record){record.minY=Math.min(record.minY,start.y);record.maxY=Math.max(record.maxY,start.y);}
    else segments.set(key,{start:start.clone(),end:end.clone(),minY:start.y,maxY:start.y,length});
   }
  }
 }
 return [...segments.values()].filter(edge=>edge.maxY-edge.minY>3).sort((a,b)=>b.length-a.length);
}
function addFacadeRelief(THREE,ob,profile){
 if(profile.key==='luxor'||profile.key==='mgm')return;
 const edges=sourceWallSegments(THREE,ob);if(!edges.length)return;
 const existing=ob.children.reduce((sum,child)=>sum+(child.isInstancedMesh?child.count:0),0),budget=Math.max(0,128-existing);
 if(!budget)return;
 const panel=profile.key==='mgm',levels=Math.min(panel?4:3,Math.floor(budget/edges.length));
 const selected=edges.slice(0,budget),bands=Math.max(1,levels),count=Math.min(budget,selected.length*bands);
 const colors={bellagio:0xdbc6a1,paris:0xddcbaa,caesars:0xe2d1b4,mgm:0x426552,'new-york':0xa9856c};
 const material=detailMaterial(new THREE.MeshStandardMaterial({color:colors[profile.key],metalness:panel?.35:.08,roughness:panel?.48:.75}));
 const relief=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,count);
 const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),quaternion=new THREE.Quaternion(),scale=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
 let index=0;
 for(let level=0;level<bands;level++)for(const edge of selected){
  if(index===count)break;
  const cornice=level===0,height=edge.maxY-edge.minY;
  position.set((edge.start.x+edge.end.x)/2,cornice?edge.maxY-.2:edge.minY+height*level/bands,(edge.start.z+edge.end.z)/2);
  quaternion.setFromAxisAngle(up,-Math.atan2(edge.end.z-edge.start.z,edge.end.x-edge.start.x));
  scale.set(edge.length,panel?.16:cornice?.4:.22,panel?.24:cornice?.65:.4);
  matrix.compose(position,quaternion,scale);relief.setMatrixAt(index++,matrix);
 }
 relief.instanceMatrix.needsUpdate=true;relief.userData.proceduralArt=true;
 addDetail(ob,relief,panel?'procedural-panel-bands':'procedural-stringcourses');
 // Add restrained, real-depth facade piers only to the Bellagio-to-Paris
 // benchmark hotels. Their positions come from the source wall edges, and a
 // single instanced batch keeps the extra geometry inexpensive on mobile.
 if(['bellagio','paris'].includes(profile.key)){
  const used=ob.children.reduce((sum,child)=>sum+(child.isInstancedMesh?child.count:0),0),pierBudget=Math.max(0,128-used),placements=[];
  for(const edge of edges){
   if(edge.length<14||edge.maxY-edge.minY<12)continue;
   const intervals=Math.floor(edge.length/12);
   for(let i=1;i<intervals&&placements.length<pierBudget;i++){
    const t=i/intervals;placements.push({x:edge.start.x+(edge.end.x-edge.start.x)*t,y:(edge.minY+edge.maxY)/2,z:edge.start.z+(edge.end.z-edge.start.z)*t,height:edge.maxY-edge.minY,angle:-Math.atan2(edge.end.z-edge.start.z,edge.end.x-edge.start.x)});
   }
   if(placements.length>=pierBudget)break;
  }
  if(placements.length){
   const color=profile.key==='paris'?0xd9c8a8:0xcdb994;
   const material=detailMaterial(new THREE.MeshStandardMaterial({color,metalness:.16,roughness:.64}));
   const piers=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,placements.length),matrix=new THREE.Matrix4(),position=new THREE.Vector3(),quaternion=new THREE.Quaternion(),scale=new THREE.Vector3();
   for(let i=0;i<placements.length;i++){const p=placements[i];position.set(p.x,p.y,p.z);quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),p.angle);scale.set(.34,p.height,.42);matrix.compose(position,quaternion,scale);piers.setMatrixAt(i,matrix);}
   piers.instanceMatrix.needsUpdate=true;addDetail(ob,piers,'benchmark-facade-piers');
  }
 }
 ob.userData.jcLandmarkDetail??=`${profile.name} procedural facade relief`;
}
export function addVegasLandmark(THREE,ob){
  const id=ob.userData?.buildingId;
  const profile=PROFILES[id];
  if(ob.userData?.jcLandmarkDetail||ob.userData?.jcLandmarkProfile||!profile)return false;
  ob.userData.jcLandmarkProfile=profile.key;
  ob.updateWorldMatrix(true,true);
  const bounds=new THREE.Box3().setFromObject(ob);if(bounds.isEmpty())return false;
  const size=bounds.getSize(new THREE.Vector3()),worldCenter=bounds.getCenter(new THREE.Vector3());
  const center=ob.worldToLocal(worldCenter.clone());
  const base=ob.worldToLocal(new THREE.Vector3(worldCenter.x,bounds.min.y,worldCenter.z)).y;
  if(id==='NGA14-524433')addParisTower(THREE,ob,center,base,size);
  else if(id==='NGA14-369223')addLuxorPyramid(THREE,ob,center,base,size);
  else if(id==='NGA14-339105')addCaesarsPortico(THREE,ob,center,base,size);
  addFacadeRelief(THREE,ob,profile);
  return !!ob.userData.jcLandmarkDetail;
}
