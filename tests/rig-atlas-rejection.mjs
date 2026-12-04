import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import * as THREE from '../three.module.js';
import {loadRigSpriteSheets,validateRigSpriteSpec} from '../jc-rig-sprites.js';
import {resolvePoseVisual} from '../jc-character-pose.js';

const views=['front','rear','left','right'],metadata=new Map();
let avoidedImageBytes=0;
for(const view of views){
 const base=`./character-art/jc-reference-${view}-v5`;
 const spec=JSON.parse(readFileSync(`${base}.json`,'utf8'));
 metadata.set(`${base}.json`,spec);avoidedImageBytes+=statSync(`${base}.webp`).size;
 assert.equal(spec.validation.runtimeApproved,false);
 assert.throws(()=>validateRigSpriteSpec(spec,'jc',view),/withheld after visual review/);
 // Grid validity and visual review are independent: the original grid is valid.
 assert.equal(validateRigSpriteSpec({...spec,validation:undefined},'jc',view).frames.length,67);
}
const oldFetch=globalThis.fetch,oldLoad=THREE.TextureLoader.prototype.loadAsync;
const requests=[],images=[],sheets=[],warnings=[];
try{
 globalThis.fetch=async url=>{requests.push(url);return {ok:true,json:async()=>metadata.get(url)};};
 THREE.TextureLoader.prototype.loadAsync=async url=>{images.push(url);throw Error('Rejected atlas image must never be requested');};
 await loadRigSpriteSheets('jc',(...args)=>sheets.push(args),{onError:message=>warnings.push(message)});
 assert.equal(requests.length,4);assert.equal(warnings.length,4);
 assert.equal(images.length,0,'rejection precedes image download/decode/upload');
 assert.equal(sheets.length,0,'rejected frames cannot override any working pose');
 // Existing rear photographic frames, front masked frames and physical fallback
 // remain selectable for every flight pose, including during progressive loads.
 for(let index=14;index<=22;index++){
  const rear={source:'real-life',texture:{}},front={texture:{}};
  const legacy=[];legacy[index]=rear;const frames={front:[],rear:[]};frames.front[index]=front;
  assert.equal(resolvePoseVisual(frames,legacy,index,'rear',null).frame,rear);
  assert.equal(resolvePoseVisual(frames,legacy,index,'front',null).frame,front);
  assert.equal(resolvePoseVisual({front:[],rear:[]},[],index,'front',null),null);
 }
 // Unrejected faction sheets still follow the normal progressive loading path.
 requests.length=0;warnings.length=0;
 globalThis.fetch=async url=>{requests.push(url);const view=views.find(v=>url.includes(`-${v}-`));return {ok:true,json:async()=>({...metadata.get(`./character-art/jc-reference-${view}-v5.json`),faction:'satan',validation:undefined})};};
 THREE.TextureLoader.prototype.loadAsync=async()=>new THREE.Texture({width:2048,height:2304});
 await loadRigSpriteSheets('satan',(spec,frames)=>{assert.equal(spec.faction,'satan');assert.equal(frames.length,67);frames[0].texture.dispose();sheets.push(spec);},{onError:message=>warnings.push(message)});
 assert.equal(sheets.length,4);assert.equal(warnings.length,0);
}finally{globalThis.fetch=oldFetch;THREE.TextureLoader.prototype.loadAsync=oldLoad;}
console.log(`PASS visual rejection prevents 4 atlas image loads (${avoidedImageBytes} source bytes), preserves all nine flight fallbacks and normal faction loading`);
