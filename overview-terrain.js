import * as THREE from './three.module.js';

export function overviewTerrainGeometry(bytes,{width=35000,depth=35000,step=1}={}){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);if(bytes.byteLength<16||view.getUint32(0,true)!==0x4754434a||view.getUint32(4,true)!==1)throw Error('Invalid overview terrain');
 const n=view.getUint32(8,true),scale=view.getUint32(12,true);if(n<2||n>512||!scale||bytes.byteLength!==16+n*n*2)throw Error('Incomplete overview terrain');
 const stride=step===2?2:1,size=Math.ceil((n-1)/stride)+1,positions=[],uvs=[],indices=[];
 for(let z=0;z<size;z++)for(let x=0;x<size;x++){const gx=Math.min(n-1,x*stride),gz=Math.min(n-1,z*stride),u=gx/(n-1),v=gz/(n-1);positions.push((u-.5)*width,view.getInt16(16+(gz*n+gx)*2,true)/scale,(.5-v)*depth);uvs.push(u,v);if(x<size-1&&z<size-1){const a=z*size+x;indices.push(a,a+1,a+size,a+1,a+size+1,a+size);}}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}
