import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createWeaponProps,WEAPON_IDS,WEAPON_SURFACE_REGIONS,loadWeaponSurfaceTextures,applyWeaponSurfaceMaps} from '../volume-weapons.js';
const descriptors=Object.fromEntries(['Image','document'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)])),crops=[];let loads=0;
try{
 Object.defineProperty(globalThis,'Image',{configurable:true,value:class{constructor(){this.width=this.height=1024;}set src(_url){loads++;queueMicrotask(()=>this.onload());}}});
 Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement(type){assert.equal(type,'canvas');return {width:0,height:0,getContext(){return {drawImage(...args){crops.push(args.slice(1));}};}};}}});
 const maps=await loadWeaponSurfaceTextures({url:'test:weapon-materials',cell:256});
 assert.equal(maps.length,4);assert.equal(loads,1);assert.deepEqual(maps.map(map=>map.userData.weaponSurface),WEAPON_SURFACE_REGIONS);
 for(let index=0;index<crops.length;index++){
  const [x,y,width,height,dx,dy,dw,dh]=crops[index],col=index%2,row=Math.floor(index/2);
  assert(x>col*512&&y>row*512,'source crop starts inside its own material tile');assert(x+width<(col+1)*512&&y+height<(row+1)*512,'source crop ends before its neighboring material tile');assert.deepEqual([dx,dy,dw,dh],[0,0,256,256]);
  assert.equal(maps[index].image.width,256);assert.equal(maps[index].image.height,256);assert.equal(maps[index].wrapS,THREE.RepeatWrapping);
 }
 assert.equal(await loadWeaponSurfaceTextures({url:'test:weapon-materials',cell:256}),maps,'material decoding is shared between actor weapon rigs');assert.equal(loads,1);
}finally{for(const [key,descriptor]of Object.entries(descriptors))if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}
const maps=WEAPON_SURFACE_REGIONS.map(region=>{const map=new THREE.Texture();map.userData.weaponSurface=region;return map;});
assert.throws(()=>applyWeaponSurfaceMaps({},maps.slice(0,3)),/Four valid/);
const parent=new THREE.Group(),props=createWeaponProps(parent,{loadSurfaces:async()=>maps}),root=parent.children[0],before=new Map();root.traverse(mesh=>{if(mesh.isMesh)before.set(mesh.uuid,mesh.geometry.uuid);});
assert.equal(await props.surfacesReady,true);assert.equal(root.userData.weaponSurfacesReady,true);
const expected={sidearm:['steel'],rod:['wood','gold'],sword:['steel','gold','wood'],sling:['wood'],peterSword:['steel','wood'],edenSword:['steel','gold','wood'],ark:['gold','wood'],pitchfork:['infernal','gold']};
for(const id of WEAPON_IDS){
 props.update(id,true,1000,{faction:'jc'});const form=root.children.find(child=>child.name===id+' 3D weapon'),regions=new Set();form.traverse(mesh=>{if(mesh.material?.userData.weaponSurface){regions.add(mesh.material.userData.weaponSurface);assert.equal(mesh.material.map,maps[WEAPON_SURFACE_REGIONS.indexOf(mesh.material.userData.weaponSurface)]);const shader={vertexShader:'native UVs',fragmentShader:'native fragment'};mesh.material.onBeforeCompile(shader);assert.equal(shader.fragmentShader,'native fragment','photographic maps use the geometry native UVs');}});
 for(const region of expected[id])assert(regions.has(region),id+' has its authored '+region+' surface');
}
props.update('sidearm',true,1000,{faction:'satan'});const sidearm=root.children.find(child=>child.name==='sidearm 3D weapon'),slide=sidearm.getObjectByName('sidearm slide');assert.equal(slide.material.userData.weaponSurface,'infernal');props.update('sidearm',true,1000,{faction:'jc'});assert.equal(slide.material.userData.weaponSurface,'steel');
let count=0;root.traverse(mesh=>{if(mesh.isMesh){count++;assert.equal(mesh.geometry.uuid,before.get(mesh.uuid),'surface painting preserves every original 3D mesh');}});assert.equal(count,before.size,'surface painting adds no covering billboard');props.dispose();assert.equal(parent.children.length,0);
console.log('PASS all eight weapons retain native geometry with generated material maps, infernal faction switching, safe tile crops and one shared decode.');
