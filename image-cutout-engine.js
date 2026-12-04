import * as THREE from './three.module.js';

/** Shared renderer primitives for photographic cutouts and directional atlases.
 * Geometry remains visual-only: callers own gameplay, collision and simulation.
 */
export function installAtlasMaterial(material,{columns,rows,attribute='jcAtlasCell',key='photo-cutout-atlas-v1'}){
  if(!material||!Number.isInteger(columns)||!Number.isInteger(rows)||columns<1||rows<1)throw new TypeError('A material and positive integer atlas grid are required.');
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>\nattribute vec2 ${attribute};`)
      .replace('#include <uv_vertex>',`#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = (vMapUv + ${attribute}) / vec2(${columns.toFixed(1)}, ${rows.toFixed(1)});\n#endif`);
  };
  material.customProgramCacheKey=()=>`${key}:${columns}x${rows}:${attribute}`;
  material.userData ||= {};material.userData.imageCutoutAtlas={columns,rows,attribute};
  return material;
}

export function createAtlasBatch({texture,material=null,columns,rows,capacity,width=1,height=1,name='photographic cutout',attribute='jcAtlasCell',kind='sprite'}){
  if(!texture||!Number.isInteger(capacity)||capacity<1)throw new TypeError('An atlas texture and positive instance capacity are required.');
  if(!Number.isInteger(columns)||!Number.isInteger(rows)||columns<1||rows<1)throw new TypeError('Atlas columns and rows must be positive integers.');
  const mat=material||new THREE.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.12,side:THREE.DoubleSide});
  installAtlasMaterial(mat,{columns,rows,attribute,key:`${kind}-cutout-v1`});
  const geometry=new THREE.PlaneGeometry(width,height),cells=new THREE.InstancedBufferAttribute(new Float32Array(capacity*2),2);
  cells.setUsage(THREE.DynamicDrawUsage);geometry.setAttribute(attribute,cells);
  const mesh=new THREE.InstancedMesh(geometry,mat,capacity);mesh.name=name;mesh.count=0;mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.userData.photoAtlas={texture,columns,rows,capacity,attribute,cells,kind};
  return mesh;
}

export function atlasCellForFrame(frame,{columns,rows}){
  const total=columns*rows,index=((Math.trunc(frame)%total)+total)%total,row=Math.floor(index/columns);
  return [index%columns,rows-1-row];
}

export function writeAtlasFrame(mesh,index,frame){
  const atlas=mesh?.userData?.photoAtlas;if(!atlas)throw new TypeError('Mesh is not an image-cutout atlas batch.');
  const cells=atlas.cells||atlas.atlasCells;if(!cells)throw new TypeError('Atlas batch has no per-instance cell buffer.');
  const [x,y]=atlasCellForFrame(frame,atlas);cells.setXY(index,x,y);return [x,y];
}

export function directionalFrame(relativeYaw,directions=36){
  if(!Number.isInteger(directions)||directions<1)throw new TypeError('Directions must be a positive integer.');
  const step=Math.PI*2/directions,wrapped=Math.atan2(Math.sin(relativeYaw),Math.cos(relativeYaw));
  return ((Math.round(wrapped/step)%directions)+directions)%directions;
}

export function updateBillboardMatrix(dummy,mesh,index,position,cameraPosition,{height=1,width=height*.45,yawOffset=0}={}){
  const dx=cameraPosition.x-position.x,dz=cameraPosition.z-position.z;
  const yaw=Math.atan2(dx,dz)+yawOffset;dummy.position.set(position.x,position.y,position.z);dummy.scale.set(width,height,1);dummy.rotation.set(0,yaw,0);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);return yaw;
}

export function lodBand(distance,{near=48,mid=220,far=1200}={}){
  if(!Number.isFinite(distance)||distance<0)return 'near';
  return distance<near?'near':distance<mid?'mid':distance<far?'far':'culled';
}

/** Small, explicit batch owner shared by cutout-based gameplay renderers.
 * Begin each visual update, submit sprites, then flush once per layer.
 */
export function createImageCutoutEngine({scene=null}={}){
  const layers=new Map(),dummy=new THREE.Object3D();let frame=0,disposed=false;
  function createLayer(options){
    if(disposed)throw new Error('Image cutout engine is disposed.');
    const batch=createAtlasBatch(options);if(scene)scene.add(batch);
    const layer={id:options.id||options.name||`cutout-layer-${layers.size}`,batch,cursor:0,frame:-1};
    layers.set(layer.id,layer);return layer;
  }
  function beginFrame(){if(disposed)return;frame++;for(const layer of layers.values())layer.cursor=0;}
  function submit(layer,{position,cameraPosition,frame:atlasFrame=0,width,height,yawOffset=0,color=null}={}){
    if(disposed||!layer?.batch||!position||!cameraPosition) return false;
    if(layer.cursor>=layer.batch.userData.photoAtlas.capacity)return false;
    const index=layer.cursor++;
    writeAtlasFrame(layer.batch,index,atlasFrame);
    updateBillboardMatrix(dummy,layer.batch,index,position,cameraPosition,{width:width||layer.batch.geometry.parameters.width,height:height||layer.batch.geometry.parameters.height,yawOffset});
    if(color&&layer.batch.instanceColor)layer.batch.setColorAt(index,new THREE.Color(color));
    layer.frame=frame;return true;
  }
  function flush(){
    if(disposed)return;
    for(const layer of layers.values()){
      layer.batch.count=layer.cursor;
      if(layer.cursor){layer.batch.instanceMatrix.needsUpdate=true;layer.batch.userData.photoAtlas.cells.needsUpdate=true;if(layer.batch.instanceColor)layer.batch.instanceColor.needsUpdate=true;}
    }
  }
  function dispose(){if(disposed)return;disposed=true;for(const layer of layers.values()){scene?.remove(layer.batch);layer.batch.geometry.dispose();if(layer.batch.material!==undefined)layer.batch.material.dispose();}layers.clear();}
  return {createLayer,beginFrame,submit,flush,dispose,stats:()=>({layers:layers.size,drawBatches:[...layers.values()].filter(layer=>layer.batch.count>0).length,instances:[...layers.values()].reduce((sum,layer)=>sum+layer.batch.count,0),frame})};
}
