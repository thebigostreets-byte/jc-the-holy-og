import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {MASKED_POSE_SHEETS,loadMaskedPoseSheets,maskedPoseFrame,isolateMaskedPose} from '../jc-masked-poses.js';
import {flightPoseForMotion,selectGroundPose} from '../jc-character-pose.js';
const require=createRequire(import.meta.url);
const {Image,createCanvas}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/@napi-rs/canvas');
globalThis.Image=Image;globalThis.document={createElement:()=>createCanvas(1,1)};
const frames={front:Array(55).fill(null),rear:Array(55).fill(null)},textures=new Set(),errors=[];
await loadMaskedPoseSheets((spec,items)=>{textures.add(items[0].texture);for(const frame of items)frames[spec.view][frame.index]=frame;},{cell:192,includeAuthored:false,onError:error=>errors.push(error)});
assert.deepEqual(errors,[]);assert.equal(textures.size,8);
for(const view of ['front','rear'])for(let index=0;index<55;index++){
 const frame=maskedPoseFrame(frames,index,view);assert.ok(frame,`${view} ${index}`);
 const atlasImage=frame.texture.image,canvas=createCanvas(atlasImage.width,atlasImage.height);canvas.getContext('2d').drawImage(atlasImage,0,0);const x=Math.round(frame.offset[0]*canvas.width),y=Math.round((1-frame.offset[1]-frame.repeat[1])*canvas.height);
 const pixels=canvas.getContext('2d').getImageData(x,y,192,192).data;
 let count=0,edge=0;for(let p=0;p<192*192;p++)if(pixels[p*4+3]>96){count++;const px=p%192,py=Math.floor(p/192);if(px<4||px>187||py<4||py>187)edge++;}
 assert.ok(count>1800,`visible full silhouette ${view} ${index}`);assert.equal(edge,0,`safe atlas padding ${view} ${index}`);
}
// Exercise every control-produced gameplay frame through each direction atlas.
const mapped=new Set([0,5,14,15,16,17,18,19,20,21,22,...Array.from({length:16},(_,i)=>23+i),...Array.from({length:8},(_,i)=>31+i),...Array.from({length:16},(_,i)=>39+i)]);
for(const controls of [{flying:true},{flying:true,rising:true},{flying:true,descending:true},{flying:true,diving:true},{flying:true,braking:true},{flying:true,gliding:true},{flying:true,lateral:-1},{flying:true,lateral:1},{flying:true,boosting:true}])mapped.add(flightPoseForMotion(controls));
for(const view of ['front','rear'])for(const index of mapped)assert.ok(maskedPoseFrame(frames,index,view),`${view} gameplay frame ${index} is wired`);
assert.equal(selectGroundPose(0,0),0);assert.equal(selectGroundPose(3,0,false),23);assert.equal(selectGroundPose(3,0,true),31);
const assets=JSON.parse(readFileSync('scripts/public-assets.json'));for(const spec of MASKED_POSE_SHEETS)assert.ok(assets.includes(`character-art/jc-ready-${spec.view}-${spec.kind}-192-v3.webp`));
assert.equal(maskedPoseFrame(frames,99,'front'),null,'unknown index has a safe rig fallback');
const data=new Uint8ClampedArray(20*30*4);for(let y=10;y<29;y++)for(let x=5;x<15;x++)data[(y*20+x)*4+3]=255;for(let y=4;y<6;y++)for(let x=5;x<15;x++)data[(y*20+x)*4+3]=255;data[3]=255;
const bounds=isolateMaskedPose(data,20,30);assert.equal(data[3],0);assert.equal(bounds.y,4,'detached halo remains');
console.log('PASS actual artwork: 55 complete pose slots in both views, eight shared atlases, authored weapon actions, padded silhouettes, packaged images and detached halo preservation.');
