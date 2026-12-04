import * as THREE from './three.module.js';

export function decodeCityRoadCoverage(input){
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length<8||view.getUint32(0,true)!==0x5243434a)throw Error('Invalid city roadway coverage');
 const length=view.getUint32(4,true);if(length>bytes.length-8)throw Error('Incomplete roadway coverage header');
 const metadata=JSON.parse(new TextDecoder().decode(bytes.subarray(8,8+length)));
 if(metadata.version!==1||!Array.isArray(metadata.cells)||metadata.cells.length>25000||!Array.isArray(metadata.origin)||!metadata.origin.every(Number.isFinite))throw Error('Unsupported city roadway coverage');
 let offset=8+length+(4-length%4)%4;const cells=[];let vertices=0;
 for(const cell of metadata.cells){
  if(!Number.isSafeInteger(cell.vertices)||cell.vertices<=0||cell.vertices%4||offset+cell.vertices*12>bytes.length)throw Error('Incomplete roadway surface');
  // Copy into aligned cell-local buffers so released input storage can be reclaimed.
  const positions=new Float32Array(cell.vertices*3);for(let i=0;i<positions.length;i++){const value=view.getFloat32(offset+i*4,true);if(!Number.isFinite(value))throw Error('Nonfinite roadway coordinate');positions[i]=value;}
  cells.push({id:cell.id,positions});offset+=positions.byteLength;vertices+=cell.vertices;
 }
 if(offset!==bytes.length||vertices!==metadata.quads*4)throw Error('Roadway coverage count mismatch');
 return {metadata,cells};
}

// Permanent background street surfaces stay attached while detailed districts
// stream. Detailed roads keep their higher surfaces and gameplay collision.
export async function createCityRoadCoverage(game,{loadBytes,yieldWork=()=>new Promise(resolve=>setTimeout(resolve,0))}={}){
 const bytes=await loadBytes('data/city-road-coverage-v1.bin.gz'),{metadata,cells}=decodeCityRoadCoverage(bytes);
 const root=new THREE.Group();root.name='Persistent full-city street surfaces';root.position.set(metadata.origin[0]-game.origin[0],0,game.origin[1]-metadata.origin[1]);
 const material=new THREE.MeshBasicMaterial({color:0x444a50,side:THREE.DoubleSide});let triangles=0,meshes=0,nextYield=performance.now()+8;
 const software=!!game.renderer?.isCPURenderer,tileCells=new Map();
 for(const cell of cells){const [x,z]=cell.id.split(':').map(Number),key=`C${String(Math.floor(17.5+(x+.5)/4)).padStart(2,"0")}_R${String(Math.floor(17.5-(z+.5)/4)).padStart(2,"0")}`;if(!tileCells.has(key))tileCells.set(key,[]);tileCells.get(key).push(cell);}
 try{
  for(const [key,rows] of tileCells){
   let target=root,parts;
   if(software){
    target=new THREE.Group();target.name='Persistent street district '+key;target.userData.coverageTile=key;target.matrixAutoUpdate=false;target.userData.cpuRoadBounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};root.add(target);
    parts=rows.flatMap(cell=>Array.from({length:Math.ceil(cell.positions.length/768)},(_,index)=>({id:cell.id+':'+index,positions:cell.positions.subarray(index*768,(index+1)*768)})));
   }else{
    const positions=new Float32Array(rows.reduce((n,cell)=>n+cell.positions.length,0));let offset=0;for(const row of rows){positions.set(row.positions,offset);offset+=row.positions.length;}parts=[{id:key,positions}];
   }
   for(const cell of parts){
    const geometry=new THREE.BufferGeometry(),count=cell.positions.length/3,indices=count<=65535?new Uint16Array(count/4*6):new Uint32Array(count/4*6);
    for(let i=0,k=0;i<count;i+=4){indices.set([i,i+2,i+1,i+1,i+2,i+3],k);k+=6;}
    geometry.setAttribute('position',new THREE.BufferAttribute(cell.positions,3));geometry.setIndex(new THREE.BufferAttribute(indices,1));geometry.computeBoundingSphere();
    const mesh=new THREE.Mesh(geometry,material);mesh.name='Persistent street cell '+cell.id;mesh.userData.coverageTile=key;mesh.userData.persistentRoadSurface=true;mesh.matrixAutoUpdate=false;target.add(mesh);triangles+=indices.length/3;meshes++;
    if(software){geometry.computeBoundingBox();const bounds=target.userData.cpuRoadBounds;for(let axis=0;axis<3;axis++){bounds.min[axis]=Math.min(bounds.min[axis],geometry.boundingBox.min.getComponent(axis));bounds.max[axis]=Math.max(bounds.max[axis],geometry.boundingBox.max.getComponent(axis));}}
    if(performance.now()>=nextYield){await yieldWork();nextYield=performance.now()+8;}
   }
  }
  game.scene.add(root);root.updateWorldMatrix(true,true);
 }catch(error){root.traverse(object=>object.geometry?.dispose());material.dispose();throw error;}
 const refresh=()=>{for(const district of root.children)district.visible=!game.roads?.isTileReady?.(district.userData.coverageTile);};
 const events=['jc-tiles-loaded','jc-roads-loaded'];
 for(const event of events)globalThis.window?.addEventListener(event,refresh);
 refresh();
 return {root,stats:()=>({ready:true,cells:metadata.cells.length,districts:tileCells.size,meshes,renderer:software?'cpu':'gpu',sourceTiles:metadata.tiles,sourceRecords:metadata.sourceRecords,sourceSegments:metadata.sourceSegments,triangles,vertices:metadata.quads*4,mode:'persistent-full-city',collision:'existing detailed road network'}),dispose(){for(const event of events)globalThis.window?.removeEventListener(event,refresh);root.removeFromParent();root.traverse(object=>object.geometry?.dispose());material.dispose();}};
}
