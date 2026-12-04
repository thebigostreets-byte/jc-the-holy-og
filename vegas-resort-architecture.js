import * as THREE from './three.module.js';
import {VEGAS_RESORT_PROFILES} from './vegas-resort-profiles.js';
import {getFacadeEmissiveMap} from './photo-facades.js';
import {requestGeneratedResortDetail} from './generated-resort-detail.js';
import {applyObsidianLuxorMaterial,addInfernalLuxor} from './luxor-afterlife.js?v=356';

// Distinct physical silhouettes, real-scale windows and restrained signs.
// Merge each material bucket: trim/columns do not become hundreds of draws.
function meshBuckets(){
 const buckets=new Map();let minimumY=-Infinity;
 function add(geometry,material,position=[0,0,0],rotation=[0,0,0],scale=[1,1,1]){
  const matrix=new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),new THREE.Vector3(...scale));
  const flat=(geometry.index?geometry.toNonIndexed():geometry.clone()).applyMatrix4(matrix);geometry.dispose();
  flat.computeBoundingBox();if(flat.boundingBox.max.y<minimumY){flat.dispose();return;}
  const p=flat.getAttribute('position'),n=flat.getAttribute('normal'),entry=buckets.get(material)||{p:[],n:[],uv:[]};
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=Math.max(minimumY,p.getY(i)),z=p.getZ(i),nx=n?.getX(i)||0,ny=n?.getY(i)||0,nz=n?.getZ(i)||0;
   entry.p.push(x,y,z);entry.n.push(nx,ny,nz);
   const scale=material.userData.metricScale||[24,32];
   if(Math.abs(ny)>.65)entry.uv.push(x/scale[0],z/scale[0]);
   else {const h=Math.hypot(nx,nz)||1;entry.uv.push((x*nz-z*nx)/h/scale[0],y/scale[1]);}
  }
  flat.dispose();buckets.set(material,entry);
 }
 return {add,setMinimumY(y){minimumY=y;},finish(root){for(const [material,data]of buckets){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.p,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(data.n,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(data.uv,2));geometry.setAttribute('uv1',new THREE.Float32BufferAttribute(data.uv,2));geometry.setIndex(Array.from({length:data.p.length/3},(_,i)=>i));geometry.computeBoundingSphere();geometry.computeBoundingBox();const mesh=new THREE.Mesh(geometry,material);root.add(mesh);}return root;}};
}
function arcWing(width,depth,height,bend=.22){
 const shape=new THREE.Shape(),count=24;
 for(let i=0;i<=count;i++){const t=i/count,x=(t-.5)*width,z=bend*width*(1-(2*t-1)**2)-depth/2;i?shape.lineTo(x,-z):shape.moveTo(x,-z);}
 for(let i=count;i>=0;i--){const t=i/count,x=(t-.5)*width,z=bend*width*(1-(2*t-1)**2)+depth/2;shape.lineTo(x,-z);}shape.closePath();
 return new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,steps:1,curveSegments:12}).rotateX(-Math.PI/2);
}
function signTexture(label,profile){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=128;const c=canvas.getContext('2d');
 const tint='#'+new THREE.Color(profile.neon||0xffd89d).getHexString();
 c.fillStyle='#15191b';c.fillRect(0,0,2048,128);c.strokeStyle=tint;c.lineWidth=3;c.strokeRect(4,4,2040,120);
 c.fillStyle=tint;c.textAlign='center';c.textBaseline='middle';c.font=/prism|horizon|azure|festival/.test(profile.lighting||'')?'600 62px Arial,sans-serif':'500 62px Georgia,serif';c.fillText(label.toUpperCase(),1024,51,1940);
 c.fillStyle='#bbb39e';c.font='14px Arial,sans-serif';c.fillText('HOTEL  ·  CASINO  ·  LAS VEGAS',1024,102);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
export function setVegasResortNightMode(root,active){
 root?.traverse?.(mesh=>{for(const material of (Array.isArray(mesh.material)?mesh.material:[mesh.material])){
  if(!material?.userData?.vegasArchitecture||!material.emissive)continue;
  material.emissiveIntensity=active?(material.userData.jcNightIntensity||0):(material.userData.jcDayIntensity||0);
 }});
}
export function carveEntranceColliders(colliders,opening){
 if(!opening)return colliders;
 const result=[];
 for(const box of colliders){const lo=box.min.map((v,i)=>Math.max(v,opening.min[i])),hi=box.max.map((v,i)=>Math.min(v,opening.max[i]));if(lo.some((v,i)=>v>=hi[i])){result.push(box);continue;}
  const min=[...box.min],max=[...box.max];
  for(let axis=0;axis<3;axis++){if(min[axis]<lo[axis]){const end=[...max];end[axis]=lo[axis];result.push({min:[...min],max:end});min[axis]=lo[axis];}if(max[axis]>hi[axis]){const start=[...min];start[axis]=hi[axis];result.push({min:start,max:[...max]});max[axis]=hi[axis];}}
 }
 return result;
}
export function buildVegasResort(profile,footprint,{generated={},photos=[],physical=[]}={}, {signs=true}={}){
 const root=new THREE.Group();root.name=profile.name;root.userData={vegasResort:true,fictionalName:profile.name,style:profile.kind,lightingIdentity:profile.lighting};
 const w=profile.width||Math.max(footprint.width,footprint.depth),d=profile.depth||Math.min(footprint.width,footprint.depth),h=profile.height;
 const surfaces=generated.vegasFacades||[],map=surfaces[profile.slot]||generated.photorealHotel||photos[5]||null;
 const material=(color,roughness=.8,metalness=0,texture=null,glow=0)=>{
  const m=new THREE.MeshStandardMaterial({color,roughness,metalness,map:texture});m.userData={customTexture:true,vegasArchitecture:true,metricScale:[24,32]};
  if(texture&&glow){m.emissiveMap=getFacadeEmissiveMap(texture,{generated:true});m.emissive.set(0xffe2ad);m.emissiveIntensity=glow;m.userData.jcNightIntensity=glow;}
  return m;
 };
 const glass=material('#ffffff',profile.slot===2?.22:.34,.12,map,profile.kind==='pyramid'?0:.9),stone=material('#e7ddc8',.85,0,physical[3]||null),gold=material('#b49b64',.34,.7),roof=material('#656766',.92),dark=material('#202a32',.42,.2),pink=material('#b66483',.5,.12);
 glass.userData.metricScale=[12,16];if(profile.kind==='pyramid')applyObsidianLuxorMaterial(glass);else requestGeneratedResortDetail(glass,profile);
 if(profile.kind==='pink-resort'){pink.userData.metricScale=[12,16];pink.emissive.set(0xffe2ad);pink.userData.jcNightIntensity=.9;pink.emissiveIntensity=.9;requestGeneratedResortDetail(pink,profile);}
 // Each fictional resort carries its own neon signature, keeping the skyline
 // unmistakably Vegas instead of a uniform downtown block.
 // Dedicated light fittings retain their own material. Door handles, columns
 // and bronze tower structure stay reflective metal rather than emitting light.
 const neon=material(0xffffff,.3,.12);neon.emissive.set(profile.kind==='pyramid'?0xff240c:profile.neon||0x67dfff);neon.emissiveIntensity=2.6;neon.userData.jcNightIntensity=2.6;neon.userData.jcDayIntensity=.025;neon.userData.vegasNeon=true;neon.userData.lightingIdentity=profile.lighting;
 stone.userData.metricScale=[3,3];stone.bumpMap=physical[3]||null;stone.bumpScale=.008;roof.userData.metricScale=[3,3];
 if(generated.premiumSurfaces?.length===4){stone.map=stone.bumpMap=generated.premiumSurfaces[0];stone.color.set(0xffffff);stone.userData.metricScale=[2,2];gold.map=gold.bumpMap=generated.premiumSurfaces[3];gold.bumpScale=.0008;gold.color.set(0xffffff);gold.roughness=.28;gold.metalness=.9;gold.userData.metricScale=[1,1];}
 roof.bumpMap=physical[4]||null;roof.bumpScale=.025;
 const b=meshBuckets(),box=(x,y,z,sx,sy,sz,m=glass,ry=0)=>b.add(new THREE.BoxGeometry(sx,sy,sz),m,[x,y,z],[0,ry,0]);
 const cylinder=(x,y,z,r,hh,m=stone,top=r)=>b.add(new THREE.CylinderGeometry(top,r,hh,16),m,[x,y,z]);
 const wing=(width,depth,height,x=0,z=0,m=glass,bend=.14)=>b.add(arcWing(width,depth,height,bend),m,[x,0,z]);
 const lightLine=(from,to,size=.12)=>{const a=new THREE.Vector3(...from),z=new THREE.Vector3(...to),delta=z.clone().sub(a),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());b.add(new THREE.CylinderGeometry(size*.5,size*.5,delta.length(),6,1,true),neon,a.add(z).multiplyScalar(.5).toArray(),new THREE.Euler().setFromQuaternion(q).toArray().slice(0,3));};
 const lightRing=(x,y,z,r,size=.1)=>b.add(new THREE.TorusGeometry(r,size,4,48),neon,[x,y,z],[Math.PI/2,0,0]);
 const curvedLights=(y,bend=.18,back=false)=>{const width=w*.96,depth=Math.max(12,d*.23),side=back?-1:1;for(let i=0;i<24;i++){const point=t=>[(t-.5)*width,y,bend*width*(1-(2*t-1)**2)+side*(depth/2+.07)-d*.18];lightLine(point(i/24),point((i+1)/24));}};
 const slab=(y,ww=w,dd=d)=>box(0,y,0,ww,.8,dd,stone);
 const podiumH=profile.kind==='pyramid'?8:Math.min(13,h*.13);
 const entryW=Math.min(profile.kind==='pyramid'?30:54,w*.53),entryDepth=Math.min(15,d*.3),entryBack=d/2-entryDepth,doorZ=d/2-2.6;
 if(profile.kind!=='observation-tower'){
  // Leave an actual street-level recess instead of burying the canopy and
  // its columns inside one solid podium box.
  box(0,podiumH/2,-entryDepth/2,w,podiumH,d-entryDepth,stone);
  const side=(w-entryW)/2;for(const sign of [-1,1])box(sign*(entryW+side)/2,podiumH/2,d/2-entryDepth/2,side,podiumH,entryDepth,stone);
  box(0,(podiumH+5.2)/2,d/2-entryDepth/2,entryW,podiumH-5.2,entryDepth,stone);
 }
 b.setMinimumY(profile.kind==='observation-tower'?0:podiumH);
 switch(profile.kind){
  case 'pyramid':{
   const geometry=new THREE.ConeGeometry(Math.SQRT1_2*w,h,4,1).rotateY(Math.PI/4);
   b.add(geometry,glass,[0,podiumH+h/2,0]);
   const rib=new THREE.CylinderGeometry(.55,.75,1,6),up=new THREE.Vector3(0,1,0),peak=new THREE.Vector3(0,podiumH+h,0);
   for(const [x,z]of [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]){const a=new THREE.Vector3(x,podiumH,z),delta=peak.clone().sub(a),q=new THREE.Quaternion().setFromUnitVectors(up,delta.clone().normalize()),g=rib.clone().applyMatrix4(new THREE.Matrix4().compose(a.add(peak).multiplyScalar(.5),q,new THREE.Vector3(1,delta.length(),1)));b.add(g,gold);}
   rib.dispose();
   for(const [x,z]of [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]])lightLine([x,podiumH+.2,z],[0,podiumH+h+.15,0],.16);
   for(let level=1;level<14;level++){const t=level/14,span=w*(1-t),y=podiumH+h*t;box(0,y,span/2,span,.18,.25,gold);box(0,y,-span/2,span,.18,.25,gold);box(span/2,y,0,.25,.18,span,gold);box(-span/2,y,0,.25,.18,span,gold);}
   break;
  }
  case 'curved-gold':case 'curved-blue':{
   wing(w*.96,Math.max(12,d*.23),h,0,-d*.18,glass,.18);
   for(const side of [-1,1])box(side*w*.48,h*.49,-d*.18,1.8,h*.98,Math.max(13,d*.23),stone);
   const steps=Math.floor(h/4.1);for(let i=1;i<steps;i++)b.add(arcWing(w*.965,Math.max(12,d*.235),.28,.18),gold,[0,i*4.1,-d*.18]);
   curvedLights(h-.35);curvedLights(h-.35,.18,true);
   if(profile.lighting==='double-crown')curvedLights(h-4.2);
   if(profile.lighting==='azure-crown'){curvedLights(h-2);for(const side of [-1,1])box(side*w*.48,h+1.2,-d*.18,2.4,3,Math.max(13,d*.23),stone);}
   if(profile.lighting==='prism-fins'||profile.lighting==='horizon-blades')for(const t of (profile.lighting==='prism-fins'?[.13,.35,.65,.87]:[.08,.92])){const x=(t-.5)*w*.96,z=.18*w*.96*(1-(2*t-1)**2)+Math.max(12,d*.23)/2-d*.18+.1;lightLine([x,podiumH+1,z],[x,h-.5,z],.13);}
   break;
  }
  case 'gold-fan':{
   const span=Math.min(w,d)*.44;
   for(const angle of [0,Math.PI*2/3,-Math.PI*2/3]){const g=new THREE.BoxGeometry(Math.max(18,d*.16),h,Math.max(36,span));b.add(g,glass,[Math.sin(angle)*span*.33,h/2,Math.cos(angle)*span*.33],[0,angle,0]);}
   cylinder(0,h*.5,0,Math.max(10,Math.min(w,d)*.13),h,glass);
   for(const angle of [0,Math.PI*2/3,-Math.PI*2/3]){const span=Math.min(w,d)*.44,len=Math.max(36,span)/2;lightLine([Math.sin(angle)*(span*.33-len),h+.08,Math.cos(angle)*(span*.33-len)],[Math.sin(angle)*(span*.33+len),h+.08,Math.cos(angle)*(span*.33+len)],.16);}
   lightRing(0,h+.1,0,Math.max(10,Math.min(w,d)*.13),.13);
   break;
  }
  case 'lake-palace':{
   wing(w*.94,Math.max(14,d*.55),h*.88,0,-d*.12,glass,.085);
   box(0,h*.49,-d*.1,w*.18,h*.98,d*.65,glass);
   box(0,h*.985,-d*.1,w*.2,3.5,d*.7,stone);
   for(const side of [-1,1]){box(side*w*.39,h*.46,-d*.08,w*.14,h*.92,d*.62,glass);box(side*w*.39,h*.93,-d*.08,w*.16,2.2,d*.65,stone);}
   for(const [x,y,ww,z,dd]of [[0,h*.985+1.8,w*.2,-d*.1,d*.7],[-w*.39,h*.93+1.15,w*.16,-d*.08,d*.65],[w*.39,h*.93+1.15,w*.16,-d*.08,d*.65]]){box(x,y,z+dd/2+.04,ww,.12,.12,neon);box(x,y,z-dd/2-.04,ww,.12,.12,neon);}
   break;
  }
  case 'roman-palace':case 'canal-palace':case 'italian-tower':{
   box(0,h*.48,-d*.12,w*.7,h*.96,d*.52,glass);
   for(const side of [-1,1]){box(side*w*.36,h*.35,-d*.12,w*.23,h*.7,d*.62,glass);box(side*w*.36,h*.7,-d*.12,w*.25,2,d*.66,stone);}
   for(let y=podiumH+6;y<h;y+=16)box(0,y,-d*.12,w*.73,1.1,d*.55,stone);
   for(let x=-w*.4;x<=w*.4;x+=Math.max(6,w/12))cylinder(x,podiumH+4,d*.35,Math.max(.7,w/150),8,stone);
   box(0,podiumH+8.5,d*.35,w*.88,1.5,d*.17,stone);
   if(profile.kind==='roman-palace'){const g=new THREE.ConeGeometry(w*.14,6,4).rotateY(Math.PI/4);b.add(g,stone,[0,podiumH+11,d*.35],[0,0,0],[1,.55,.27]);}
   if(profile.kind==='canal-palace'){const x=-w*.4,z=-d*.1;box(x,h*.61,z,w*.12,h*.78,d*.22,stone);box(x,h*1.01,z,w*.16,2,d*.28,gold);b.add(new THREE.ConeGeometry(w*.09,14,4).rotateY(Math.PI/4),dark,[x,h*1.01+8,z]);}
   box(0,h*.96-.2,d*.14+.06,w*.7,.13,.13,neon);
   if(profile.kind==='roman-palace')for(let x=-w*.4;x<=w*.4;x+=Math.max(6,w/12))lightLine([x,podiumH+.2,d*.35+.8],[x,podiumH+7.8,d*.35+.8],.09);
   if(profile.kind==='canal-palace'){box(-w*.4,h*1.01+1.05,-d*.1+d*.14,w*.16,.12,.12,neon);for(let x=-w*.36;x<=w*.36;x+=Math.max(8,w/8))box(x,podiumH+8.6,d*.435+.05,Math.min(4,w/16),.15,.12,neon);}
   if(profile.kind==='italian-tower')for(const y of [h*.96-2,h*.96-4.5])box(0,y,d*.14+.06,w*.7,.12,.12,neon);
   break;
  }
  case 'chateau-tower':{
   box(0,h*.47,-d*.18,w*.68,h*.94,d*.3,glass);box(0,h*.96,-d*.18,w*.7,5,d*.32,dark);
   for(const side of [-1,1]){const x=side*w*.3;cylinder(x,h*.5,-d*.18,Math.min(13,d*.12),h,stone);b.add(new THREE.ConeGeometry(Math.min(15,d*.14),12,12),dark,[x,h+6,-d*.18]);}
   // Physical lattice tower in the forecourt; no photographed tower on a box.
   const towerH=164,tw=Math.min(45,w*.25),tx=-w*.27,tz=d*.24,up=new THREE.Vector3(0,1,0);
   const beam=(a,z,r=.5)=>{const delta=z.clone().sub(a),geometry=new THREE.CylinderGeometry(r,r,delta.length(),6),q=new THREE.Quaternion().setFromUnitVectors(up,delta.clone().normalize());b.add(geometry,gold,a.clone().add(z).multiplyScalar(.5).toArray(),new THREE.Euler().setFromQuaternion(q).toArray().slice(0,3));};
   const corner=(i,t)=>new THREE.Vector3(tx+(i%2?1:-1)*tw*.5*(1-t)**.72,podiumH+t*towerH,tz+(i<2?-1:1)*tw*.5*(1-t)**.72);
   for(let level=0;level<8;level++){const a=level/8,t=(level+1)/8;for(let i=0;i<4;i++){beam(corner(i,a),corner(i,t),.65);if(level<7){const j=[1,3,0,2][i];beam(corner(i,a),corner(j,t),.27);beam(corner(i,t),corner(j,t),.35);}}}
   for(const t of [.2,.48])box(tx,podiumH+t*towerH,tz,tw*(1-t),1.5,tw*(1-t),dark);
   for(const t of [.2,.48]){const a=tw*(1-t)/2,y=podiumH+t*towerH+.8;for(const side of [-1,1]){lightLine([tx-a,y,tz+side*a],[tx+a,y,tz+side*a],.1);lightLine([tx+side*a,y,tz-a],[tx+side*a,y,tz+a],.1);}}
   for(const side of [-1,1])lightRing(side*w*.3,h+.1,-d*.18,Math.min(13,d*.12),.1);
   break;
  }
  case 'castle':{
   box(0,h*.42,0,w*.77,h*.84,d*.72,glass);
   for(const [x,z,slot]of [[-w*.39,-d*.36,0],[w*.39,-d*.36,1],[-w*.39,d*.36,1],[w*.39,d*.36,0]]){const turret=slot?gold:dark;cylinder(x,h*.49,z,Math.min(10,w*.1),h*.98,stone);b.add(new THREE.ConeGeometry(Math.min(13,w*.12),18,12),turret,[x,h+8,z]);}
   for(let x=-w*.36;x<=w*.36;x+=7)box(x,h*.87,d*.36,3,3.5,3,stone);
   for(const x of [-w*.39,w*.39])for(const z of [-d*.36,d*.36])lightRing(x,h*.98+.08,z,Math.min(10,w*.1)+.08,.12);
   break;
  }
  case 'skyline-cluster':{
   // A broad casino campus with stepped wings, not a row of Manhattan spires.
   for(let i=0;i<5;i++){const xx=(i-2)*w*.16,hh=h*[.62,.84,1,.77,.56][i],ww=w*.2,z=-d*.08+(i%2)*d*.08;box(xx,hh/2,z,ww,hh,d*.48,glass);box(xx,hh-.7,z,ww+1,1.4,d*.49,stone);for(const y of [hh-.04,hh-4])box(xx,y,z+d*.245+.04,ww+1,.12,.12,neon);}
   break;
  }
  case 'terrace-towers':case 'ruby-tower':case 'pink-resort':{
   const facade=profile.kind==='pink-resort'?pink:glass;
   for(const side of [-1,1]){const hh=side<0?h:h*.87;box(side*w*.25,hh/2,-d*.1,w*.42,hh,d*.4,facade);for(let y=12;y<hh;y+=7)box(side*w*.25,y,d*.11,w*.44,.7,1.5,profile.kind==='ruby-tower'?dark:stone);}
   if(profile.kind==='ruby-tower'){for(const x of [-w*.47,0,w*.47])box(x,h*.5,-d*.1,3,h,d*.46,pink);box(0,h*.99,-d*.1,w,.9,d*.48,pink);}
   for(const side of [-1,1]){const hh=side<0?h:h*.87,x=side*w*.25;
    if(profile.kind==='terrace-towers')for(let y=19;y<hh;y+=21)box(x,y,d*.11+.81,w*.44,.12,.12,neon);
    if(profile.kind==='pink-resort')for(let y=19;y<hh;y+=14)for(const dx of [-.12,.12])box(x+w*dx,y,d*.11+.81,w*.13,.14,.12,neon);
    if(profile.kind==='ruby-tower'){const xx=side<0?-w*.47:w*.47;lightLine([xx,podiumH+1,d*.13+.1],[xx,hh-.5,d*.13+.1],.15);box(x,hh-.4,d*.13+.1,w*.42,.15,.15,neon);}
   }
   break;
  }
  case 'observation-tower':{
   cylinder(0,h*.36,0,9,h*.72,stone,4.2);cylinder(0,h*.78,0,32,14,gold,24);cylinder(0,h*.82,0,28,12,glass,18);cylinder(0,h*.86,0,21,9,stone,12);cylinder(0,h*.93,0,3,h*.14,gold,.65);cylinder(0,8,0,23,16,stone,16);
   lightRing(0,h*.78-7.05,0,32,.13);lightRing(0,h*.82-6.05,0,28,.13);lightLine([0,h*.93-h*.07,3.05],[0,h-.3,.8],.12);break;
  }
 }
 b.setMinimumY(-Infinity);
 if(profile.kind!=='observation-tower'){
  const canopyW=entryW+6,canopyFront=d/2+5,canopyDepth=canopyFront-entryBack;
  box(0,5.8,(entryBack+canopyFront)/2,canopyW,.5,canopyDepth,stone);
  box(0,5.57,canopyFront-.12,canopyW,.14,.22,gold);
  for(const sign of [-1,1]){cylinder(sign*(canopyW/2-1),2.8,canopyFront-1.2,.27,5.6,gold);cylinder(sign*(canopyW/2-1),2.8,entryBack+1,.27,5.6,gold);}
  for(const side of [-1,1])box(side*(entryW/2+.42),3.15,doorZ+.16,.08,5.9,.08,neon);
  box(0,2.4,entryBack+.06,entryW,4.8,.12,dark);
  box(0,.015,canopyFront-canopyDepth/2,canopyW,.03,canopyDepth,stone);
  const entryGlass=new THREE.MeshPhysicalMaterial({color:0x38535a,roughness:.075,metalness:0,clearcoat:1,clearcoatRoughness:.04,ior:1.5,thickness:.04,attenuationColor:new THREE.Color(0xe8f1ee),attenuationDistance:8});entryGlass.userData={vegasArchitecture:true,customTexture:true,architecturalGlass:true,metricScale:[4,4],targetTransmission:.88};
  const glow=material(0xffe4b2,.65);glow.emissive.set(0xffc67e);glow.emissiveIntensity=.55;glow.userData.jcNightIntensity=.55;glow.userData.jcDayIntensity=.06;
  const panes=Math.max(4,Math.floor(entryW/3.5)),bay=entryW/panes;
  // Furnished depth behind the glazing: the transmission pass sees geometry,
  // rather than another picture pasted onto the door surface.
  box(0,.62,entryBack+2.2,entryW*.42,1.2,1.25,stone);box(0,1.25,entryBack+2.2,entryW*.44,.12,1.4,gold);
  box(0,3.7,entryBack+.17,entryW*.55,.34,.12,glow);
  for(const sign of [-1,1]){box(sign*entryW*.34,.7,entryBack+4.2,3,1.35,1.5,dark);box(sign*entryW*.34,1.05,entryBack+3.65,3,.5,.22,dark);box(sign*entryW*.43,2.4,entryBack+.2,.25,2.7,.18,glow);}
  for(let i=0;i<panes;i++){const x=(i+.5)*bay-entryW/2;box(x,2.2,doorZ,bay-.12,4.35,.06,entryGlass);box(x-bay/2,2.2,doorZ+.07,.075,4.4,.1,gold);box(x,4.4,doorZ+.07,bay,.09,.1,gold);box(x,1.7,doorZ+.13,.045,.75,.045,gold);box(x,5.49,doorZ-1.2,Math.min(1.1,bay*.45),.035,.24,glow);}
  for(const sign of [-1,1])for(let i=0;i<3;i++)cylinder(sign*(entryW/2+1.7),.55,d/2+7+i*2.6,.13,1.1,gold);
  root.userData.streetEntrance={width:entryW,depth:entryDepth,doorHeight:4.4,doorZ,canopyFront,canopyHeight:5.8,opening:{min:[-entryW/2+.5,-.2,doorZ+.2],max:[entryW/2-.5,5.2,d/2+16]}};
 }
 if(profile.kind!=='pyramid'&&profile.kind!=='observation-tower'){
  for(let i=0;i<Math.min(10,Math.floor(w/14));i++){const x=(i-Math.min(10,Math.floor(w/14))/2)*12;box(x,h+1,-d*.12,3,2,2.5,roof);}
 }
 b.finish(root);
 // Doorway fittings are the nearby light sources. Keep source positions in
 // model space so skyline and streamed architecture share the same lighting.
 root.userData.neonEmitters=[-1,1].map(side=>({position:[side*(entryW/2+.42),3.15,doorZ+.35],material:neon}));
 if(profile.kind==='pyramid')addInfernalLuxor(root,{width:w,depth:d,height:h,podium:podiumH});
 // Long resort elevations follow the long axis of the source footprint.
 const rotate=!profile.width&&footprint.depth>footprint.width;
 if(rotate)root.rotation.y=Math.PI/2;
 if(signs){const texture=signTexture(profile.name,profile);if(texture){const sign=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(entryW*.8,28),1.5),new THREE.MeshStandardMaterial({map:texture,roughness:.5,emissive:0xffffff,emissiveMap:texture,emissiveIntensity:.55,side:THREE.DoubleSide}));sign.material.userData={vegasArchitecture:true,jcNightIntensity:.55,jcDayIntensity:.015};sign.name=profile.name+' entrance sign';sign.position.set(0,profile.kind==='observation-tower'?9:6,profile.kind==='observation-tower'?23.1:d*.5+5.13);sign.userData.vegasSign=true;root.add(sign);}}
 root.updateMatrixWorld(true);return root;
}

export function installVegasResort(building,library){
 const id=building.userData.buildingId,profile=VEGAS_RESORT_PROFILES[id],c=building.userData.collider;
 if(!profile||!c?.min||!c?.max||building.userData.vegasResort)return false;
 const center=new THREE.Vector3(...c.min).add(new THREE.Vector3(...c.max)).multiplyScalar(.5),footprint={width:c.max[0]-c.min[0],depth:c.max[2]-c.min[2]};
 const model=buildVegasResort(profile,footprint,library);model.position.set(center.x,c.min[1],center.z);model.updateWorldMatrix(true,true);
 building.userData.neonEmitters=model.userData.neonEmitters.map(source=>({...source,position:new THREE.Vector3(...source.position).applyMatrix4(model.matrixWorld).toArray()}));
 const effects=model.children.find(child=>child.userData.jcLuxorEffects);if(effects)model.remove(effects);
 const localBounds=new THREE.Box3().setFromObject(model),wallMin=new THREE.Vector3(localBounds.min.x,c.min[1],localBounds.min.z),wallMax=localBounds.max.clone();
 for(const child of building.children)if(child.isMesh){child.visible=false;child.userData.jcLandmarkSourceHidden=true;}
 const meshes=[];model.traverse(m=>{if(m.isMesh)meshes.push(m);});
 for(const mesh of meshes){const prior=mesh.geometry;mesh.geometry=prior.clone().applyMatrix4(mesh.matrixWorld);prior.dispose();mesh.position.set(0,0,0);mesh.quaternion.identity();mesh.scale.set(1,1,1);mesh.name=profile.name+(mesh.userData.vegasSign?' sign':' architecture');mesh.material.name=id+(mesh.material.roughness>=.9?'_roof':'_walls');mesh.userData={...mesh.userData,owner:building,jcLandmarkDetail:profile.name,jcBaseVisible:true,vegasResort:true};building.add(mesh);}
 building.userData.sourceHeightMetres=building.userData.heightMetres;building.userData.heightMetres=wallMax.y-c.min[1];building.userData.authoredHeightMetres=wallMax.y-c.min[1];
 const portal=model.userData.streetEntrance?.opening,opening=portal?new THREE.Box3(new THREE.Vector3(...portal.min),new THREE.Vector3(...portal.max)).applyMatrix4(model.matrixWorld):null;
 building.userData.collider={type:'AABB',min:wallMin.toArray(),max:wallMax.toArray()};building.userData.authoredColliders=carveEntranceColliders(meshes.filter(m=>!m.userData.vegasSign).map(m=>{m.geometry.computeBoundingBox();return {min:m.geometry.boundingBox.min.toArray(),max:m.geometry.boundingBox.max.toArray()};}),opening?{min:opening.min.toArray(),max:opening.max.toArray()}:null);
 if(opening)building.userData.streetEntrance={min:opening.min.toArray(),max:opening.max.toArray()};
 if(effects){effects.position.copy(model.position);effects.quaternion.copy(model.quaternion);effects.traverse(item=>{item.userData.owner=building;});building.add(effects);}
 building.userData.vegasResort=profile.kind;building.userData.authoredLandmark='vegas-resort:'+profile.kind;building.userData.jcLandmarkDetail=profile.name;
 return true;
}

export function createVegasResortSkyline(game,anchors,library){
 const root=new THREE.Group();root.name='Permanent fictional Vegas resort skyline';game.scene.add(root);const records=new Map();let next=0,night=true;
 for(const anchor of anchors){const profile=VEGAS_RESORT_PROFILES[anchor.id];if(!profile)continue;const model=buildVegasResort(profile,anchor.footprint,library);model.position.fromArray(anchor.position);model.userData.buildingId=anchor.id;root.add(model);records.set(anchor.id,{model,anchor});}
 return {root,update(now=0){if(now<next)return;next=now+250;root.visible=true;
  for(const [id,row]of records){const building=game.buildings.get(id),destroyed=game.chunks?.has(id)||!!game.edits?.get(id)?.state;
   let detailed=!!building?.visible&&!!building?.userData?.vegasResort;
   for(let p=building?.parent;p;p=p.parent)if(!p.visible)detailed=false;
   if(building?.userData.vegasResort){row.model.position.copy(building.getWorldPosition(new THREE.Vector3()));}
   row.model.visible=!destroyed&&!detailed;
   // Newly streamed detailed meshes receive the current lighting state too.
   // Existing generic city theme passes may run after a mode toggle, so the
   // paced skyline update keeps both representations in agreement.
   setVegasResortNightMode(row.model,night);if(building?.userData.vegasResort)setVegasResortNightMode(building,night);
  }
 },setNightMode(active){night=!!active;setVegasResortNightMode(root,night);for(const building of game.buildings.values())if(building.userData.vegasResort)setVegasResortNightMode(building,night);},
 stats:()=>({resorts:records.size,visible:[...records].filter(([,r])=>r.model.visible).map(([id,r])=>({id,name:r.model.name,kind:r.model.userData.style})),persistent:root.visible}),
 dispose(){root.removeFromParent();root.traverse(m=>{m.geometry?.dispose();if(m.material){if(m.userData.vegasSign)m.material.map?.dispose();m.material.dispose();}});}};
}
