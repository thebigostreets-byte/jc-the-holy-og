import * as THREE from './three.module.js';

export const MASKED_POSE_SHEETS=Object.freeze([
 {view:'rear',kind:'locomotion',columns:4,rows:4,indices:Array.from({length:16},(_,i)=>23+i)},
 {view:'rear',kind:'flight',columns:3,rows:3,indices:Array.from({length:9},(_,i)=>14+i)},
 {view:'rear',kind:'actions',columns:4,rows:4,indices:Array.from({length:14},(_,i)=>i)},
 {view:'front',kind:'locomotion',columns:4,rows:4,indices:Array.from({length:16},(_,i)=>23+i)},
 {view:'front',kind:'flight',columns:3,rows:3,indices:Array.from({length:9},(_,i)=>14+i)},
 {view:'front',kind:'actions',columns:4,rows:4,indices:Array.from({length:14},(_,i)=>i)},
 {view:'rear',kind:'weapon',columns:4,rows:4,indices:Array.from({length:16},(_,i)=>39+i),sourceUrl:'./source-imagery/weapons/jc-weapon-rear.png'},
 {view:'front',kind:'weapon',columns:4,rows:4,indices:Array.from({length:16},(_,i)=>39+i),sourceUrl:'./source-imagery/weapons/jc-weapon-front.png'}
].map(spec=>Object.freeze({...spec,url:spec.sourceUrl?`./character-art/jc-ready-${spec.view}-${spec.kind}-192-v3.webp`:`./character-art/jc-masked-${spec.view}-${spec.kind}-v2.webp`})));

export const AUTHORED_POSE_SHEETS=Object.freeze([
 {faction:'satan',view:'rear',kind:'locomotion',columns:4,rows:4,indices:Array.from({length:16},(_,i)=>23+i)},
 {faction:'satan',view:'rear',kind:'combat',columns:4,rows:3,indices:Array.from({length:12},(_,i)=>55+i)},
 {faction:'jc',view:'rear',kind:'combat',columns:4,rows:3,indices:Array.from({length:12},(_,i)=>55+i)}
].map(spec=>Object.freeze({...spec,cell:256,url:`./character-art/${spec.faction}-ready-${spec.view}-${spec.kind}-256-v4.webp`})));
export function maskedPoseSheets(faction='jc'){
 if(!['jc','satan'].includes(faction))throw Error('Unknown pose faction');
 return [...(faction==='jc'?MASKED_POSE_SHEETS:[]),...AUTHORED_POSE_SHEETS.filter(spec=>spec.faction===faction)];
}

// Remove stray atlas pixels while retaining the detached halo above the head.
export function isolateMaskedPose(data,width,height){
 const count=width*height,labels=new Int32Array(count),queue=new Int32Array(count),parts=[];
 for(let start=0;start<count;start++){
  if(labels[start]||data[start*4+3]<96)continue;
  const label=parts.length+1;let head=0,tail=1;queue[0]=start;labels[start]=label;
  const part={label,size:0,x0:width,x1:0,y0:height,y1:0};
  while(head<tail){const p=queue[head++],x=p%width,y=Math.floor(p/width);part.x0=Math.min(part.x0,x);part.x1=Math.max(part.x1,x);part.y0=Math.min(part.y0,y);part.y1=Math.max(part.y1,y);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy;if(nx<0||nx>=width||ny<0||ny>=height)continue;const q=ny*width+nx;if(!labels[q]&&data[q*4+3]>=96){labels[q]=label;queue[tail++]=q;}}
  }
  part.size=tail;parts.push(part);
 }
 const body=parts.reduce((best,p)=>!best||p.size>best.size?p:best,null);if(!body)return null;
 const kept=new Set([body.label]);
 const halos=parts.filter(p=>p.size>=12&&p.size<body.size*.12&&p.y0>1&&(p.x1-p.x0+1)/(p.y1-p.y0+1)>1.6&&p.y1<body.y0+(body.y1-body.y0)*.2&&p.x1>=body.x0&&p.x0<=body.x1);
 const halo=halos.sort((a,b)=>Math.abs(a.y1-body.y0)-Math.abs(b.y1-body.y0))[0];if(halo)kept.add(halo.label);
 let x0=width,x1=0,y0=height,y1=0;
 for(let p=0;p<count;p++){if(!kept.has(labels[p]))data[p*4+3]=0;else{const x=p%width,y=Math.floor(p/width);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}}
 return {x:x0,y:y0,width:x1-x0+1,height:y1-y0+1};
}
const yieldWork=()=>new Promise(resolve=>setTimeout(resolve,0));
export async function compileMaskedPoseSheets(onSheet,{cell=192,highDetail=false,onError=console.warn}={}){
 // Sequential downloads and one-cell tasks avoid a burst of decoding at startup.
 const sources=highDetail?[...MASKED_POSE_SHEETS,...AUTHORED_POSE_SHEETS.filter(spec=>spec.faction==='jc').map(spec=>({...spec,sourceUrl:'./source-imagery/characters/jc-combat-v4.png'}))]:MASKED_POSE_SHEETS;
 for(const spec of sources){
  try{
   const image=await new Promise((resolve,reject)=>{const img=new Image();const timer=setTimeout(()=>reject(Error('Pose sheet timed out')),15000);img.onload=()=>{clearTimeout(timer);resolve(img);};img.onerror=()=>{clearTimeout(timer);reject(Error('Pose sheet unavailable'));};img.src=spec.sourceUrl||(highDetail?spec.url.replace(/\.webp$/,'.png'):spec.url);});
   const atlas=document.createElement('canvas');atlas.width=cell*spec.columns;atlas.height=cell*spec.rows;
   const ctx=atlas.getContext('2d'),frames=[];ctx.imageSmoothingQuality='high';
   for(let i=0;i<spec.indices.length;i++){
    const cw=image.width/spec.columns,ch=image.height/spec.rows,col=i%spec.columns,row=Math.floor(i/spec.columns);
    // Expanded cells recover full shoes/raised hands in the authored sheets;
    // component isolation removes fragments belonging to adjacent cells.
    const horizontalMargin=cw*(spec.kind==='flight'?.25:.04);
    const x=Math.max(0,col*cw-horizontalMargin),right=Math.min(image.width,(col+1)*cw+horizontalMargin);
    const margin=spec.kind==='flight'?ch*.2:highDetail?ch*.12:spec.kind==='actions'&&i===8?ch*.04:0;
    const y=Math.max(0,row*ch-margin),bottom=Math.min(image.height,(row+1)*ch+(spec.kind==='flight'||highDetail?margin:0));
    const tile=document.createElement('canvas');tile.width=Math.ceil(right-x);tile.height=Math.ceil(bottom-y);
    const tc=tile.getContext('2d',{willReadFrequently:true});tc.drawImage(image,x,y,right-x,bottom-y,0,0,tile.width,tile.height);
    const pixels=tc.getImageData(0,0,tile.width,tile.height),bounds=isolateMaskedPose(pixels.data,tile.width,tile.height);
    if(!bounds)throw Error(`Empty pose ${spec.indices[i]}`);tc.putImageData(pixels,0,0);
    const scale=Math.min((cell-12)/bounds.width,(cell-12)/bounds.height),w=bounds.width*scale,h=bounds.height*scale;
    ctx.drawImage(tile,bounds.x,bounds.y,bounds.width,bounds.height,col*cell+(cell-w)/2,(row+1)*cell-6-h,w,h);
    frames.push({index:spec.indices[i],offset:[col/spec.columns,1-(row+1)/spec.rows],repeat:[1/spec.columns,1/spec.rows],aspect:1,height:3.4});
    await yieldWork();
   }
   const texture=new THREE.CanvasTexture(atlas);texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=texture.magFilter=THREE.LinearFilter;
   await onSheet(spec,frames.map(frame=>({...frame,texture})));await yieldWork();
  }catch(error){onError(`${spec.faction||'jc'} ${spec.view} ${spec.kind} poses: ${error.message}`);}
 }
}

export function maskedPoseFrame(frames,index,view){return frames[view]?.[index]||null;}

// Masks are compiled once during authoring, never flood-filled on a phone.
// Each tier is a fixed padded atlas; six sequential decodes and six GPU maps.
export async function loadMaskedPoseSheets(onSheet,{cell=192,faction='jc',includeAuthored=true,kinds=null,onError=console.warn}={}){
 cell=cell>256?384:cell>192?256:192;
 for(const spec of (includeAuthored?maskedPoseSheets(faction):faction==='jc'?MASKED_POSE_SHEETS:[]).filter(spec=>!kinds||kinds.includes(spec.kind)).sort((a,b)=>(a.kind==='flight'?0:1)-(b.kind==='flight'?0:1))){
  try{
   const detail=faction==='jc'&&cell===384;
   const sheetCell=detail?384:spec.cell||cell;
   const image=await new Promise((resolve,reject)=>{
    const img=new Image(),timer=setTimeout(()=>{img.onload=img.onerror=null;reject(Error('Pose sheet timed out'));},15000);
    img.onload=()=>{clearTimeout(timer);resolve(img);};img.onerror=()=>{clearTimeout(timer);reject(Error('Pose sheet unavailable'));};
    img.decoding='async';
    img.src=detail?`./character-art/jc-ready-${spec.view}-${spec.kind}-384-v6.webp`:spec.cell?spec.url:`./character-art/jc-ready-${spec.view}-${spec.kind}-${cell}-v3.webp`;
   });
   if(image.width!==sheetCell*spec.columns||image.height!==sheetCell*spec.rows)throw Error('Invalid pose atlas dimensions');
   const texture=new THREE.Texture(image);texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;
   texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;
   await onSheet(spec,spec.indices.map((index,i)=>({index,texture,offset:[i%spec.columns/spec.columns,1-(Math.floor(i/spec.columns)+1)/spec.rows],repeat:[1/spec.columns,1/spec.rows],aspect:1,height:3.4,footInset:6/sheetCell})));
   await yieldWork();
  }catch(error){onError(`${spec.faction||'jc'} ${spec.view} ${spec.kind} poses: ${error.message}`);}
 }
}
