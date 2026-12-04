import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {compileMaskedPoseSheets} from '../jc-masked-poses.js';
const require=createRequire(import.meta.url);
const {Image,createCanvas}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/@napi-rs/canvas');
globalThis.Image=Image;globalThis.document={createElement:()=>createCanvas(1,1)};
for(const cell of [192,256]){
 const errors=[];
 await compileMaskedPoseSheets((spec,frames)=>{
  const canvas=frames[0].texture.image;
  writeFileSync(`character-art/jc-ready-${spec.view}-${spec.kind}-${cell}-v3.webp`,canvas.encodeSync('webp',90));
  frames[0].texture.dispose();
 },{cell,onError:error=>errors.push(error)});
 if(errors.length)throw Error(errors.join('\n'));
}
console.log('Compiled 110 padded front/rear poses at mobile and desktop resolutions.');
