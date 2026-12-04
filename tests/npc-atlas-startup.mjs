import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createNpcSystem,npcAtlasFrame,npcSpriteAssets,rebuildNpcPhotoBatches} from '../jc-npcs.js';
import {atlasCellForFrame} from '../image-cutout-engine.js';

const saved=new Map(['document','Image','fetch','matchMedia','localStorage','JC_LOW_GPU'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
const contexts=new WeakMap(),images=[];
const contextFor=canvas=>{
  const context={draws:[],clearRect(){},drawImage(...args){this.draws.push(args);},createRadialGradient(){return {addColorStop(){}};}};
  const proxy=new Proxy(context,{get(target,key){return key in target?target[key]:(()=>{});}});
  contexts.set(canvas,context);return proxy;
};
class TestImage{
  naturalWidth=256;naturalHeight=384;listeners=new Map();
  constructor(){images.push(this);}
  addEventListener(name,fn){this.listeners.set(name,fn);}
  removeEventListener(name){this.listeners.delete(name);}
}
try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>null,setItem(){}}});
  globalThis.fetch=undefined;
  globalThis.Image=TestImage;
  globalThis.document={hidden:false,createElement(name){assert.equal(name,'canvas');const canvas={width:0,height:0};canvas.getContext=()=>canvas.context??=contextFor(canvas);return canvas;},createElementNS(){return new TestImage();}};
  for(const {mobile,lowGpu} of [{mobile:true,lowGpu:false},{mobile:false,lowGpu:false},{mobile:false,lowGpu:true}]){
    globalThis.JC_LOW_GPU=lowGpu;const constrained=mobile||lowGpu;
    globalThis.matchMedia=()=>({matches:mobile});
    images.length=0;
    const scene=new THREE.Scene(),player={position:new THREE.Vector3()},camera={position:new THREE.Vector3(0,2,10)};
    const system=createNpcSystem({scene,player,camera,groundAt:()=>0,isSafe:()=>true,count:mobile?180:500});
    const batches=scene.children[0].children.filter(mesh=>mesh.userData.photoAtlas);
    assert.equal(batches.length,2,'the real constructor creates two crowd draw batches');
    const [idle,walk]=batches,idleCanvas=idle.material.map.image,walkCanvas=walk.material.map.image;
    assert.equal(walk.userData.photoAtlas.gaitFrames,8,'all eight walking poses reach the runtime renderer');
    for(const batch of batches){
      const {image}=batch.material.map,{columns,rows}=batch.userData.photoAtlas;
      assert.equal(image.width/columns,constrained?64:128);
      assert.equal(image.height/rows,constrained?96:192,'texture and shader agree on cell dimensions');
      assert.ok(image.width<=8192&&image.height<=8192,'each texture fits an 8192px device limit');
      if(constrained)assert.ok(image.width<=4096&&image.height<=4096,'mobile and low GPU atlases fit 4096px devices');
      assert.equal(batch.material.map.generateMipmaps,false,'crowd atlases do not allocate an additional mip chain');
    }
    const textureBytes=(idleCanvas.width*idleCanvas.height+walkCanvas.width*walkCanvas.height)*4;
    assert.equal(textureBytes,constrained?7077888:28311552,'mobile and low GPU atlases use one quarter of desktop base texture memory');
    const identityImages=images.filter(image=>image.onload);
    assert.equal(identityImages.length,48,'each of 24 identities loads once for each batch');
    for(const image of identityImages)image.onload();
    const idleDraws=contexts.get(idleCanvas).draws,walkDraws=contexts.get(walkCanvas).draws;
    assert.equal(idleDraws.length,24);
    assert.equal(walkDraws.length,24*8*3,'every identity has eight actual painted walking poses');
    const walkCells=new Set();
    for(const [image,x,y] of walkDraws.filter((_,index)=>index%3===0)){
      const filename=image.src.split('/').at(-1),faction=filename.split('-')[0],variant=npcSpriteAssets[faction].indexOf(filename);
      const column=Math.floor(x/(constrained?64:128)),row=Math.floor(y/(constrained?96:192));
      walkCells.add(`${column},${row}`);
      const matchingGait=[0,1,2,3,4,5,6,7].find(gait=>npcAtlasFrame(faction,variant,{moving:true,gaitFrame:gait})===row*8+column);
      assert.notEqual(matchingGait,undefined,'painted pixels match the selected faction, identity and gait');
      const npc={faction,spriteVariant:variant,moving:true,gait:(matchingGait+.25)*Math.PI/4,sprite:{},position:new THREE.Vector3()};
      rebuildNpcPhotoBatches({npcs:[npc],batches,cameraPosition:camera.position});
      assert.deepEqual(Array.from(walk.geometry.getAttribute('jcAtlasCell').array.slice(0,2)),atlasCellForFrame(row*8+column,walk.userData.photoAtlas),'runtime UV selects the painted cell');
    }
    assert.equal(walkCells.size,192,'all walking identities and poses occupy unique cells');
    system.update(.016,0);
    system.dispose();
    assert.equal(scene.children.length,0,'full constructor, first frame and teardown succeed');
  }
}finally{
  for(const [key,descriptor] of saved)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];
}
console.log('PASS actual mobile, desktop and low GPU startup: 24 identities, eight poses, matching UVs and 75% less atlas data on constrained devices.');
