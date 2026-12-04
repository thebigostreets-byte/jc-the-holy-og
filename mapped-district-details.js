// OpenStreetMap footprints are rendered in the same UTM frame as city buildings.
// Heights and equipment are illustrative; plan positions follow mapped features.
let manifestPromise;
export async function attachMappedDistrictDetails(THREE,group,tile,sample){
 manifestPromise??=fetch('./data/district-details/manifest.json').then(r=>{if(!r.ok)throw Error('District manifest unavailable');return r.json();}).catch(error=>{manifestPromise=null;throw error;});
 const manifest=await manifestPromise;if(!manifest.tiles.includes(tile))return;
 const response=await fetch(`./data/district-details/${tile}.json`);if(!response.ok)throw Error(`District detail ${tile} unavailable`);
 const features=await response.json(),root=new THREE.Group();root.name='Mapped community facilities and amenities';root.userData.source=manifest.source;
 const materials=new Map(),textures=[],boxes=new Map();
 const material=(color,water=false)=>{const key=color+water;if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color,roughness:water?.22:.94,metalness:water?.18:0,side:THREE.DoubleSide}));return materials.get(key);};
 const height=(x,z)=>sample?.(x,z);
 function box(parent,x,y,z,w,h,d,color){if(!boxes.has(color))boxes.set(color,[]);boxes.get(color).push([x,y,z,w,h,d]);}
 function surface(feature,color,lift=.12){
  const points=feature.p;if(points.length<4)return;
  const closed=points[0][0]===points.at(-1)[0]&&points[0][1]===points.at(-1)[1];if(!closed)return;
  const ring=points.slice(0,-1).map(p=>new THREE.Vector2(...p)),holes=(feature.holes||[]).map(r=>r.slice(0,-1).map(p=>new THREE.Vector2(...p))),flat=ring.concat(...holes),triangles=THREE.ShapeUtils.triangulateShape(ring,holes),vertices=[];
  function add(triangle){const ys=triangle.map(p=>height(p.x,p.y));if(ys.some(y=>!Number.isFinite(y)))return;for(let k=0;k<3;k++){const {x,y:z}=triangle[k];vertices.push(x-group.position.x,ys[k]+lift-group.position.y,z-group.position.z);}}
  for(const indices of triangles){const [a,b,c]=indices.map(i=>flat[i]),steps=Math.max(1,Math.min(32,Math.ceil(Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))/20))),at=(i,j)=>new THREE.Vector2(a.x+(b.x-a.x)*i/steps+(c.x-a.x)*j/steps,a.y+(b.y-a.y)*i/steps+(c.y-a.y)*j/steps);for(let i=0;i<steps;i++)for(let j=0;j<steps-i;j++){add([at(i,j),at(i+1,j),at(i,j+1)]);if(i+j<steps-1)add([at(i+1,j),at(i+1,j+1),at(i,j+1)]);}}
  if(!vertices.length)return;
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,material(color,feature.kind==='pool'));mesh.name=feature.name||feature.kind;mesh.userData={osmId:feature.id,kind:feature.kind};root.add(mesh);
 }
 function label(parent,text,x,y,z,width){
  if(!text||typeof document==='undefined')return;
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;const c=canvas.getContext('2d');c.fillStyle='#1c3037';c.fillRect(0,0,512,96);c.fillStyle='#f4ead3';c.font='bold 37px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,48,490);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.push(texture);
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,width*96/512),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));mesh.position.set(x,y,z);parent.add(mesh);
 }
 for(const feature of features){
  const count=feature.p.length,x=feature.p.reduce((n,p)=>n+p[0],0)/count,z=feature.p.reduce((n,p)=>n+p[1],0)/count,y=height(x,z),lx=x-group.position.x,lz=z-group.position.z,ly=y-group.position.y;
  if(!Number.isFinite(y))continue;
  if(feature.kind==='pool')surface(feature,'#2aadb9',.18);
  else if(['fairway','green','tee','bunker','water_hazard','lateral_water_hazard','rough','driving_range'].includes(feature.kind))surface(feature,({fairway:'#617e43',green:'#7e9b50',tee:'#6c8b49',bunker:'#d8c99c',water_hazard:'#44858b',lateral_water_hazard:'#44858b',rough:'#7b8052',driving_range:'#6c814d'})[feature.kind]);
  else if(feature.kind==='fuel'){
   const station=new THREE.Group();station.name=feature.name||'Mapped fuel station';station.userData={osmId:feature.id,kind:'fuel',address:feature.address};root.add(station);
   // Compact equipment footprint centered on the mapped site; source buildings remain authoritative.
   box(station,lx,ly+4.4,lz,12,.5,8,'#e5e1d9');box(station,lx,ly+4.08,lz,12,.22,8,'#ad3930');
   for(const dx of [-4,4])for(const dz of [-2,2]){box(station,lx+dx,ly+2,lz+dz,.24,4,.24,'#d2d0c8');box(station,lx+dx,ly+.75,lz+dz,.65,1.5,.45,'#ddd7ca');box(station,lx+dx,ly+1,lz+dz-.24,.42,.4,.03,'#17292f');}
   label(station,feature.name,lx,ly+4.5,lz-4.02,10);
  }else if(feature.kind==='church'){
   const title=feature.name||'Church';
   box(root,lx,ly+1.8,lz,3.8,3.6,3.2,'#dfd1b4');box(root,lx,ly+3.8,lz,4.2,.42,3.6,'#874d3e');
   box(root,lx,ly+5.3,lz,1.1,2.8,1.1,'#dfd1b4');box(root,lx,ly+7.2,lz,.28,1.5,.28,'#b08c4d');
   box(root,lx,ly+7.45,lz,.95,.24,.24,'#b08c4d');label(root,title,lx,ly+9.2,lz-1.7,16);
  }else if(feature.kind==='police'){
   const title=feature.name||'Police Station';
   box(root,lx,ly+1.1,lz,4.8,2.2,1.4,'#e7e5dc');box(root,lx,ly+2.35,lz,5,.42,1.6,'#294b75');
   box(root,lx,ly+2.36,lz-.84,.55,.72,.08,'#f3f0e6');box(root,lx,ly+2.36,lz-.87,.12,.48,.06,'#294b75');
   label(root,title,lx,ly+4,lz-1.05,20);
  }else if(feature.kind==='hospital'){
   const title=feature.name||'Hospital';
   box(root,lx,ly+1.1,lz,5,2.2,1.5,'#f1f0e9');box(root,lx,ly+2.35,lz,5.2,.42,1.7,'#bd343a');
   box(root,lx,ly+2.36,lz-.9,.84,.84,.08,'#f8f5ec');box(root,lx,ly+2.36,lz-.96,.22,.62,.06,'#bd343a');
   box(root,lx,ly+2.36,lz-.96,.62,.22,.06,'#bd343a');label(root,title,lx,ly+4,lz-1.05,20);
  }else if(['shopping','neighborhood','course','school','college'].includes(feature.kind))label(root,feature.name,lx,ly+(['neighborhood','school','college'].includes(feature.kind)?12:6),lz,['neighborhood','school','college'].includes(feature.kind)?26:18);
 }
 for(const [color,parts]of boxes){const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material(color),parts.length),dummy=new THREE.Object3D();for(let i=0;i<parts.length;i++){dummy.position.set(...parts[i].slice(0,3));dummy.scale.set(...parts[i].slice(3));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.computeBoundingSphere();mesh.name='Mapped amenity markers';root.add(mesh);}
 group.add(root);group.userData.textures??=[];group.userData.textures.push(...textures);group.userData.mappedDistrictDetails={tile,features:features.length,source:manifest.source};
 return root;
}
