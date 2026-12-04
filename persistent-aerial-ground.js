import * as THREE from './three.module.js';

export function aerialTerrainGeometry(tile){
 const n=tile.samples;if(n<2||tile.heights.length!==n*n||tile.xs.length!==n||tile.zs.length!==n)throw Error('Invalid aerial terrain grid');
 const positions=[],uvs=[],indices=[];
 for(let z=0;z<n;z++)for(let x=0;x<n;x++){positions.push(tile.xs[x],tile.heights[z*n+x],tile.zs[z]);uvs.push(x/(n-1),1-z/(n-1));if(x<n-1&&z<n-1){const a=z*n+x;indices.push(a,a+1,a+n,a+1,a+n+1,a+n);}}
 // Close the edge above coarse surrounding terrain; oblique views must not see
 // sky through a gap between a real hillside and the flat distant overview.
 const perimeter=[...Array.from({length:n},(_,x)=>x),...Array.from({length:n-1},(_,z)=>(z+1)*n+n-1),...Array.from({length:n-1},(_,x)=>n*n-2-x),...Array.from({length:n-2},(_,z)=>(n-2-z)*n)];
 const bottom=Math.min(...tile.heights)-40,start=positions.length/3;
 for(const i of perimeter){const x=positions[i*3],y=positions[i*3+1],z=positions[i*3+2],u=uvs[i*2],v=uvs[i*2+1];positions.push(x,y,z,x,bottom,z);uvs.push(u,v,u,v);}
 for(let i=0;i<perimeter.length;i++){const a=start+i*2,b=start+((i+1)%perimeter.length)*2;indices.push(a,b,a+1,b,b+1,a+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}

export function createPersistentAerialGround(game,data,{loadImage=null,makeLowResolutionTexture=null,imageTimeoutMs=12000}={}){
 const root=new THREE.Group();root.name='Persistent photographed Strip terrain';game.scene.add(root);
 // Retain a 256 px far tier on constrained devices. A desktop's 512 px tier
 // costs about 1 MiB per decoded far tile (27 MiB for today's 27 images) and
 // preserves more source detail during low-altitude flight.
 const entries=new Map(),small=game.lowGpu||game.mobileMap,limit=small?512:1024,farLimit=small?256:512;let disposed=false,images=0,failures=0,farTiles=0,farMode=false;
 for(const tile of data.tiles){const material=new THREE.MeshStandardMaterial({color:0x79705b,roughness:1,metalness:0,side:THREE.DoubleSide});const mesh=new THREE.Mesh(aerialTerrainGeometry(tile),material);mesh.position.set(tile.bounds[0]-game.origin[0],0,game.origin[1]-tile.bounds[1]);mesh.name='Aerial terrain '+tile.id;mesh.userData.tileId=tile.id;root.add(mesh);entries.set(tile.id,{tile,mesh,nearTexture:null,farTexture:null,groundMaterials:[]});}
 const groundListeners=new Map();
 function detachGround(entry,material){
  const index=entry.groundMaterials.indexOf(material);
  if(index>=0)entry.groundMaterials.splice(index,1);
  const binding=groundListeners.get(material);
  if(binding){material.removeEventListener('dispose',binding.listener);groundListeners.delete(material);}
 }
 function attachGround(tileId,materials){
  const entry=entries.get(tileId);if(disposed||!entry)return false;
  let attached=0;
  for(const material of materials){
   if(entry.groundMaterials.includes(material))continue;
   const previous=groundListeners.get(material);
   if(previous)detachGround(previous.entry,material);
   const listener=()=>detachGround(entry,material);
   material.addEventListener('dispose',listener);groundListeners.set(material,{entry,listener});entry.groundMaterials.push(material);
   const texture=entry.nearTexture;
   if(texture&&!material.map?.userData?.jcDetailAerialTile)material.map=texture;
   material.transparent=false;material.depthWrite=true;material.needsUpdate=true;attached++;
  }
  return attached>0;
 }
 async function loadTileImage(path){
  let expired=false,timer;
  const image=Promise.resolve().then(()=>loadImage?loadImage(path):new THREE.TextureLoader().loadAsync('./'+path));
  image.then(texture=>{if(expired)texture?.dispose?.();},()=>{});
  try{
   return await Promise.race([image,new Promise((_,reject)=>{
    timer=setTimeout(()=>{expired=true;reject(Error('Persistent aerial image timed out'));},Math.max(1,imageTimeoutMs));
   })]);
  }finally{clearTimeout(timer);}
 }
 async function load(){
  if(!globalThis.document&&!loadImage)return;
  // Decode/resize one photograph at a time, avoiding a large startup allocation.
  for(const entry of entries.values()){
   const {tile,mesh}=entry;
   if(disposed)return;
   try{const texture=await loadTileImage(tile.image);
    if(disposed){texture.dispose();return;}
    if(texture.image&&Math.max(texture.image.width,texture.image.height)>limit){const canvas=document.createElement('canvas');canvas.width=canvas.height=limit;canvas.getContext('2d').drawImage(texture.image,0,0,limit,limit);texture.image=canvas;}
    texture.flipY=false;texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=small?1:Math.min(4,game.renderer?.capabilities?.getMaxAnisotropy?.()||1);texture.needsUpdate=true;
    entry.nearTexture=texture;
    if(makeLowResolutionTexture)entry.farTexture=makeLowResolutionTexture(texture,farLimit);
    else if(texture.image&&globalThis.document){const canvas=document.createElement('canvas');canvas.width=canvas.height=farLimit;const context=canvas.getContext('2d');context.drawImage(texture.image,0,0,farLimit,farLimit);const pixels=context.getImageData(0,0,farLimit,farLimit),fade=32;for(let y=0;y<farLimit;y++)for(let x=0;x<farLimit;x++){const edge=Math.min(x,y,farLimit-1-x,farLimit-1-y),t=Math.max(0,Math.min(1,edge/fade)),alpha=t*t*(3-2*t),i=(y*farLimit+x)*4+3;pixels.data[i]=Math.round(pixels.data[i]*alpha);}context.putImageData(pixels,0,0);const far=new THREE.CanvasTexture(canvas);far.flipY=false;far.colorSpace=THREE.SRGBColorSpace;far.anisotropy=texture.anisotropy;far.minFilter=texture.minFilter;far.magFilter=texture.magFilter;far.generateMipmaps=true;entry.farTexture=far;}
    mesh.material.map=farMode&&entry.farTexture?entry.farTexture:texture;mesh.material.color.set(0xffffff);mesh.material.needsUpdate=true;for(const ground of entry.groundMaterials){if(!ground.map?.userData?.jcDetailAerialTile)ground.map=texture;ground.transparent=false;ground.depthWrite=true;ground.needsUpdate=true;}images++;
    if(entry.farTexture)farTiles++;
    await new Promise(resolve=>setTimeout(resolve,0));
   }catch(error){failures++;console.warn('Persistent aerial photograph unavailable',tile.id,error.message);}
  }
 }
 // The photographed terrain is the ground layer beneath streamed buildings and
 // roads. Keep it visible when a detailed city tile loads; those features draw
 // above it and do not provide continuous ground coverage themselves.
 function update(altitude=0,inFlight=true){const nextFar=inFlight&&altitude>(farMode?280:320);if(nextFar===farMode)return;farMode=nextFar;for(const entry of entries.values()){const {mesh}=entry;mesh.visible=true;const material=mesh.material,texture=farMode?entry.farTexture:entry.nearTexture;if(texture&&material.map!==texture)material.map=texture;material.transparent=farMode;material.depthWrite=!farMode;material.needsUpdate=true;for(const ground of entry.groundMaterials){if(entry.nearTexture&&!ground.map?.userData?.jcDetailAerialTile)ground.map=entry.nearTexture;ground.transparent=false;ground.depthWrite=true;ground.needsUpdate=true;}}}
 update(0);const ready=load();
 return {root,entries,ready,update,attachGround,stats:()=>({tiles:entries.size,images,failures,textureLimit:limit,farTextureLimit:farLimit,farTextureTiles:farTiles,farMode,visible:[...entries.values()].filter(e=>e.mesh.visible).length,triangles:[...entries.values()].reduce((n,e)=>n+e.mesh.geometry.index.count/3,0)}),dispose(){disposed=true;for(const entry of entries.values())for(const material of [...entry.groundMaterials])detachGround(entry,material);game.scene.remove(root);for(const entry of entries.values()){entry.mesh.geometry.dispose();entry.nearTexture?.dispose();entry.farTexture?.dispose();entry.mesh.material.dispose();}entries.clear();}};
}
