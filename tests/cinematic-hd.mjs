import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createCinematicLook} from '../cinematic-look.js';
const savedWindow=globalThis.window,savedLoad=THREE.TextureLoader.prototype.load,savedWarn=console.warn;
THREE.TextureLoader.prototype.load=()=>new THREE.Texture();console.warn=()=>{};
try{
 for(const [quality,pixels,dimension]of [['balanced',2000000,2048],['hd',6000000,3840],['4k',8294400,4096]]){
  const targets=[];globalThis.window={JC_GRAPHICS_QUALITY:quality};
  const renderer={getDrawingBufferSize:v=>v.set(3840,2160),setRenderTarget:t=>{if(t)targets.push(t);},render(){},extensions:{has:()=>true}};
  const look=createCinematicLook({renderer,scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera()},false);look.render();
  const target=targets[0];assert(target.width*target.height<=pixels);assert(Math.max(target.width,target.height)<=dimension);
  if(quality==='hd')assert(target.width*target.height>5500000,'High retains detail above the old 2 MP cap');
  if(quality==='4k')assert.equal(target.width*target.height,8294400,'Ultra retains the full 4K frame');
 }
}finally{THREE.TextureLoader.prototype.load=savedLoad;console.warn=savedWarn;if(savedWindow===undefined)delete globalThis.window;else globalThis.window=savedWindow;}
console.log('PASS High and Ultra preserve requested output resolution through HDR; Balanced retains its GPU budget.');
