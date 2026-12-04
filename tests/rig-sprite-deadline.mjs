import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../three.module.js';
import {loadRigSpriteSheets} from '../jc-rig-sprites.js';
const originalFetch=globalThis.fetch,originalLoad=THREE.TextureLoader.prototype.loadAsync;
try{
 let signal;
 globalThis.fetch=async(_,options)=>{signal=options.signal;return new Promise(()=>{});};
 const errors=[];await loadRigSpriteSheets('satan',()=>assert.fail('hung metadata cannot install'),{timeoutMs:15,onError:e=>errors.push(e)});
 assert.equal(errors.length,1);assert(signal.aborted,'hung metadata fetch is cancelled');
 globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(url.replace('./','')))});
 let resolveImage,disposed=0;
 THREE.TextureLoader.prototype.loadAsync=()=>new Promise(resolve=>{resolveImage=resolve;});
 await loadRigSpriteSheets('satan',()=>assert.fail('expired image cannot install'),{timeoutMs:15,onError:()=>{}});
 resolveImage({dispose(){disposed++;}});await new Promise(resolve=>setImmediate(resolve));assert.equal(disposed,1,'late image textures are released');
 THREE.TextureLoader.prototype.loadAsync=async()=>({image:{width:1,height:1},dispose(){disposed++;}});
 await loadRigSpriteSheets('satan',()=>assert.fail('invalid image cannot install'),{onError:()=>{}});
 assert.equal(disposed,5,'each invalid atlas is released');
 const valid=[];let rejectedTextures=0;
 THREE.TextureLoader.prototype.loadAsync=async url=>{const spec=JSON.parse(fs.readFileSync(url.replace('./','').replace('.webp','.json')));return {image:{width:spec.cell*spec.columns,height:spec.cell*spec.rows},dispose(){rejectedTextures++;}};};
 await loadRigSpriteSheets('satan',(spec,frames)=>valid.push([spec.view,frames.length]),{onError:e=>assert.fail(e)});
 assert.deepEqual(valid,[['front',55],['rear',55],['left',55],['right',55]]);
 await loadRigSpriteSheets('satan',()=>{throw Error('installation failed');},{onError:()=>{}});assert.equal(rejectedTextures,4,'failed installations release their decoded textures');
 console.log('PASS rig metadata/image deadline, fetch cancellation, late image disposal, invalid image disposal and four directional sheets');
}finally{globalThis.fetch=originalFetch;THREE.TextureLoader.prototype.loadAsync=originalLoad;}
