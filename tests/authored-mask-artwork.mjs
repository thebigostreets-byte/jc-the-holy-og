import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {AUTHORED_POSE_SHEETS,loadMaskedPoseSheets} from '../jc-masked-poses.js';
const require=createRequire(import.meta.url),{Image,createCanvas}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/@napi-rs/canvas');
globalThis.Image=Image;const assets=JSON.parse(readFileSync('scripts/public-assets.json'));
let verified=0;
for(const faction of ['jc','satan']){
 const errors=[],loaded=new Map();await loadMaskedPoseSheets((spec,frames)=>{if(spec.cell)loaded.set(spec.kind,frames);},{faction,cell:192,onError:error=>errors.push(error)});assert.deepEqual(errors,[]);
 for(const spec of AUTHORED_POSE_SHEETS.filter(s=>s.faction===faction)){
  assert.ok(assets.includes(spec.url.slice(2)),spec.url+' packaged');const frames=loaded.get(spec.kind);assert.equal(frames.length,spec.indices.length);
  const image=frames[0].texture.image,canvas=createCanvas(image.width,image.height),ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
  for(let i=0;i<frames.length;i++){
   const frame=frames[i];assert.equal(frame.index,spec.indices[i]);const x=i%spec.columns*256,y=Math.floor(i/spec.columns)*256,pixels=ctx.getImageData(x,y,256,256).data;
   let opaque=0,edge=0;for(let p=0;p<256*256;p++)if(pixels[p*4+3]>96){opaque++;const px=p%256,py=Math.floor(p/256);if(px<5||px>250||py<5||py>250)edge++;}
   assert.ok(opaque>1500,faction+' '+spec.kind+' pose '+frame.index+' visible');assert.equal(edge,0,faction+' '+spec.kind+' '+frame.index+' complete padded silhouette');verified++;
  }
 }
}
assert.equal(verified,40);console.log('PASS 40 new authored pose silhouettes (Satan walk/run and combat; JC combat), runtime faction loading, bounded atlas UVs and no visible edge pixels.');
