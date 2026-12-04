import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {brotliDecompressSync,gunzipSync} from 'node:zlib';
import * as THREE from '../three.module.js';
import {homeRoadIndex,homeWallFront,homeWallAttributes} from '../home-frontage.js';
import {generatedBuildingKind} from '../generated-materials.js';

const manifest=JSON.parse(readFileSync('city-manifest.json','utf8')).manifest;
const origin=[(manifest.boundsEPSG32611[0]+manifest.boundsEPSG32611[2])/2,(manifest.boundsEPSG32611[1]+manifest.boundsEPSG32611[3])/2];
let homes=0,withFront=0,withoutFront=0,markedVertices=0;
for(const tile of ['C09_R14','C01_R15','C25_R05']){
 const raw=brotliDecompressSync(readFileSync(`tiles/${tile}.glb.br`)),view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),length=view.getUint32(12,true),g=JSON.parse(raw.toString('utf8',20,20+length)),bin=28+length;
 const roadAt=homeRoadIndex(JSON.parse(gunzipSync(readFileSync(`data/roads/${tile}.json.gz`))),origin);
 function attribute(i){
  const a=g.accessors[i],b=g.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],types={5120:[1,'getInt8'],5121:[1,'getUint8'],5122:[2,'getInt16'],5123:[2,'getUint16'],5125:[4,'getUint32'],5126:[4,'getFloat32']},[size,method]=types[a.componentType],values=new Float32Array(a.count*n);
  for(let j=0;j<a.count;j++)for(let k=0;k<n;k++){
   let value=view[method](bin+(b.byteOffset||0)+(a.byteOffset||0)+j*(b.byteStride||n*size)+k*size,true);
   if(a.extras?.jcEncoding==='position16')value=a.extras.sourceMin[k]+value/65535*(a.extras.sourceMax[k]-a.extras.sourceMin[k]);
   if(a.extras?.jcEncoding==='normal8')value/=127;
   values[j*n+k]=value;
  }
  return new THREE.BufferAttribute(values,n);
 }
 for(const node of g.nodes){
  const c=node.extras?.collider;if(!c||node.mesh===undefined)continue;
  const width=c.max[0]-c.min[0],depth=c.max[2]-c.min[2];
  if(generatedBuildingKind(null,node.extras.heightMetres,{width,depth})!=='residential')continue;
  const primitive=g.meshes[node.mesh].primitives.find(p=>g.materials[p.material]?.name.endsWith('_walls'));if(!primitive)continue;
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',attribute(primitive.attributes.POSITION));geometry.setAttribute('normal',attribute(primitive.attributes.NORMAL));if(primitive.indices!==undefined)geometry.setIndex(Array.from(attribute(primitive.indices).array));
  const offset={x:g.asset.extras.originEasting-origin[0]+node.translation[0],z:origin[1]-g.asset.extras.originNorthing+node.translation[2]},front=homeWallFront(geometry,offset,roadAt),attrs=homeWallAttributes(geometry,front),n=geometry.getAttribute('normal'),p=geometry.getAttribute('position');
  homes++;
  const marked=Array.from(attrs.mask,(v,i)=>v?i:-1).filter(i=>i>=0);
  if(front){withFront++;assert.ok(marked.length>=3,JSON.stringify({id:node.name,front,marked:marked.length,normal:Array.from(n.array).slice(0,12)}));
   for(const i of marked){assert.ok(n.getX(i)*front.x+n.getZ(i)*front.z>.99);assert.ok(Math.abs(p.getX(i)*front.x+p.getZ(i)*front.z-front.d)<.04);}
  }else {withoutFront++;assert.equal(marked.length,0,'unmapped fronts do not invent entries');}
  markedVertices+=marked.length;geometry.dispose();
 }
}
assert.ok(homes>500&&withFront>300,'exercise actual residential source meshes across three geographic tiles');
console.log(JSON.stringify({tiles:3,inferredHomeCandidates:homes,oneSourceFront:withFront,noEligibleFront:withoutFront,markedVertices,scope:'source mesh consistency only; no surveyed doorway comparison'},null,2));
