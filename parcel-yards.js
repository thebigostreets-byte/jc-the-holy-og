// Yard boundaries follow county parcels; ground appearance stays on the source aerial map.
export function buildParcelYards(THREE,group,features,sample){
 const ground=group.children.find(o=>o.name==='ground_inferred'),source=ground?.children.find(o=>o.isMesh),p=source?.geometry.getAttribute('position'),uv=source?.geometry.getAttribute('uv');
 if(!p||!source.material)return null;
 const n=Math.round(Math.sqrt(p.count));if(n*n!==p.count||n<2)return null;
 const dx=p.getX(1)-p.getX(0),dz=p.getZ(n)-p.getZ(0),gx=group.position.x+ground.position.x,gz=group.position.z+ground.position.z;if(!dx||!dz)return null;
 const root=new THREE.Group(),buckets=new Map();root.name='County parcel front and back yards';root.userData.yardParcels=new Set(features.map(f=>f.parcel)).size;
 function mappedUV(x,z){if(!uv)return [0,0];const u=(x-gx-p.getX(0))/dx,v=(z-gz-p.getZ(0))/dz,ix=Math.max(0,Math.min(n-2,Math.floor(u))),iz=Math.max(0,Math.min(n-2,Math.floor(v))),a=iz*n+ix,fx=u-ix,fz=v-iz,indices=fx+fz<=1?[a,a+1,a+n]:[a+n+1,a+1,a+n],weights=fx+fz<=1?[1-fx-fz,fx,fz]:[fx+fz-1,1-fz,1-fx];return [indices.reduce((s,i,k)=>s+uv.getX(i)*weights[k],0),indices.reduce((s,i,k)=>s+uv.getY(i)*weights[k],0)];}
 for(const feature of features){
  const outer=feature.outer.slice(0,-1).map(p=>new THREE.Vector2(...p)),holes=feature.holes.map(r=>r.slice(0,-1).map(p=>new THREE.Vector2(...p))),points=outer.concat(...holes),triangles=THREE.ShapeUtils.triangulateShape(outer,holes);
  if(!buckets.has(feature.kind))buckets.set(feature.kind,{vertices:[],uvs:[],details:[],parcels:new Set()});const bucket=buckets.get(feature.kind);bucket.parcels.add(feature.parcel);
  function add(tri){const heights=tri.map(point=>sample(point.x,point.y));if(heights.some(y=>!Number.isFinite(y)))return;for(let j=0;j<3;j++){const point=tri[j],x=point.x-group.position.x,z=point.y-group.position.z;bucket.vertices.push(x,heights[j]+.035-group.position.y,z);bucket.uvs.push(...mappedUV(point.x,point.y));bucket.details.push(x/2,z/2);}}
  for(const indices of triangles){const [a,b,c]=indices.map(i=>points[i]),steps=Math.max(1,Math.min(6,Math.ceil(Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))/12))),at=(i,j)=>new THREE.Vector2(a.x+(b.x-a.x)*i/steps+(c.x-a.x)*j/steps,a.y+(b.y-a.y)*i/steps+(c.y-a.y)*j/steps);for(let i=0;i<steps;i++)for(let j=0;j<steps-i;j++){add([at(i,j),at(i+1,j),at(i,j+1)]);if(i+j<steps-1)add([at(i+1,j),at(i+1,j+1),at(i,j+1)]);}}
 }
 for(const [kind,bucket]of buckets){if(!bucket.vertices.length)continue;const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(bucket.vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(bucket.uvs,2));geometry.setAttribute('uv1',new THREE.Float32BufferAttribute(bucket.details,2));geometry.computeVertexNormals();const material=source.material.clone();material.side=THREE.DoubleSide;material.roughness=kind==='frontyard'?.98:.92;material.name=kind;const mesh=new THREE.Mesh(geometry,material);mesh.name=kind==='frontyard'?'Front yards':'Back yards';mesh.userData={kind,parcels:[...bucket.parcels],source:'Clark County parcel and NGA footprint'};root.add(mesh);}
 group.add(root);return root;
}
let manifestPromise;
export async function attachParcelYards(THREE,group,tile,sample){
 manifestPromise??=fetch('./data/parcel-yards/manifest.json').then(r=>{if(!r.ok)throw Error('Parcel yard manifest unavailable');return r.json();}).catch(e=>{manifestPromise=null;throw e;});
 const manifest=await manifestPromise;if(!manifest.tiles.includes(tile))return;
 const response=await fetch(`./data/parcel-yards/${tile}.json`);if(!response.ok)throw Error('Parcel yards unavailable');return buildParcelYards(THREE,group,await response.json(),sample);
}
