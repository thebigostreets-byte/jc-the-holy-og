import * as THREE from './three.module.js';
// A leaf photograph supplies alpha and fine veins; the frond bends in actual 3D.
export function createPalmFrondGeometry(segments=12){
 const positions=[],uv=[],indices=[];
 for(let i=0;i<=segments;i++){
  const t=i/segments,x=2*(1-t)*t*(2.1/3.3)+t*t,y=-(2*(1-t)*t*(.5/2.3)+t*t);
  for(const side of [-1,1]){positions.push(x,y,side*.5);uv.push(t,side<0?0:1);}
  if(i<segments){const a=i*2;indices.push(a,a+2,a+1,a+1,a+2,a+3);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
export function setPalmFrondTransform(dummy,part){
 const end=part.d,dx=end[3]-part.p[0],dz=end[5]-part.p[2],drop=part.p[1]-end[4];
 dummy.position.fromArray(part.p);dummy.rotation.set(0,-Math.atan2(dz,dx),0);dummy.scale.set(Math.max(.01,Math.hypot(dx,dz)),Math.max(.01,drop),end[6]);dummy.updateMatrix();return dummy.matrix;
}
