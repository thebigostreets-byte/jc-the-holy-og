import * as THREE from './three.module.js';

// These are flat building-material photographs, never pictures of complete
// buildings. Geometry, silhouettes, entrance glazing and reflections stay 3D.
export const GENERATED_RESORT_DETAIL_SOURCE='./assets/resort-surface-atlas-v350.webp';
export const RESORT_DETAIL_FAMILIES=Object.freeze([
 {name:'blue bronze curtain wall',roughness:.22,metalness:.24},
 {name:'ruby copper glazing',roughness:.26,metalness:.20},
 {name:'limestone recessed hotel windows',roughness:.72,metalness:.02},
 {name:'ivory terracotta window relief',roughness:.66,metalness:.03},
 {name:'volcanic stone gold window grid',roughness:.65,metalness:.06},
 {name:'champagne diamond glazing',roughness:.30,metalness:.35},
]);
const families={pyramid:0,'gold-fan':5,castle:3,'skyline-cluster':4,'curved-blue':0,'lake-palace':2,'chateau-tower':2,'roman-palace':2,'terrace-towers':4,'pink-resort':1,'canal-palace':3,'italian-tower':2,'curved-gold':5,'ruby-tower':1,'observation-tower':0};
const pending=new Map();

export function resortDetailFamily(profile){
 const explicit=Number(profile?.materialFamily);
 return Number.isInteger(explicit)&&explicit>=0&&explicit<6?explicit:families[profile?.kind]??0;
}

// A conservative material segmentation, not AI depth reconstruction. Connected
// dark rectangular panes get lower roughness and a shallow construction recess.
// Large dark cladding regions and thin mortar joints never emit window light.
export function deriveResortMaterialPixels(rgba,width,height,{family=0,windowGrid=false}={}){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||rgba.length!==width*height*4)throw Error('Invalid resort material pixels');
 const count=width*height,config=RESORT_DETAIL_FAMILIES[family]||RESORT_DETAIL_FAMILIES[0],candidate=new Uint8Array(count),panes=new Uint16Array(count),visited=new Uint8Array(count),queue=new Int32Array(count),components=[];
 for(let p=0;p<count;p++){const i=p*4,r=rgba[i],g=rgba[i+1],b=rgba[i+2],l=r*.2126+g*.7152+b*.0722,x=(p%width)/width*3%1,y=Math.floor(p/width)/height*4%1;
  // The authored source contract is exactly 3 bays ×4 floors. Restrict the
  // search to those window interiors so dark stone or curtain-wall spandrels
  // cannot join all panes into one giant dark region.
  const inset=family===4?[.32,.76,.27,.90]:[.25,.92,.25,.95],inWindow=!windowGrid||(x>inset[0]&&x<inset[1]&&y>inset[2]&&y<inset[3]);candidate[p]=inWindow&&rgba[i+3]>240&&l>9&&l<118&&Math.max(r,g,b)<190?1:0;
 }
 for(let p=0;p<count;p++){
  if(!candidate[p]||visited[p])continue;
  let head=0,tail=1,minX=width,minY=height,maxX=0,maxY=0;queue[0]=p;visited[p]=1;
  while(head<tail){const q=queue[head++],x=q%width,y=Math.floor(q/width);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
   for(const n of [x>0?q-1:-1,x<width-1?q+1:-1,y>0?q-width:-1,y<height-1?q+width:-1])if(n>=0&&candidate[n]&&!visited[n]){visited[n]=1;queue[tail++]=n;}
  }
  const w=maxX-minX+1,h=maxY-minY+1,area=w*h,edge=minX===0||minY===0||maxX===width-1||maxY===height-1;
  if(edge||w<Math.max(3,width*.025)||h<Math.max(3,height*.025)||w/h<.18||w/h>5||tail<count*.001||tail>count*.20||tail/area<.48)continue;
  const id=components.length+1;components.push({x:minX,y:minY,width:w,height:h,pixels:tail});
  for(let i=0;i<tail;i++)panes[queue[i]]=id;
 }
 if(windowGrid){
  const cells=new Map();for(const region of components){const column=Math.min(2,Math.floor((region.x+region.width/2)/width*3)),floor=Math.min(3,Math.floor((region.y+region.height/2)/height*4)),key=floor*3+column;if(!cells.has(key)||cells.get(key).pixels<region.pixels)cells.set(key,region);}
  components.splice(0,components.length,...[...cells].sort((a,b)=>a[0]-b[0]).map(([,region])=>region));panes.fill(0);
  // A lamp or curtain painted in a photographed pane is not a physical recess.
  // Fill each recognized rectangular pane once before deriving its edge normal.
  components.forEach((region,index)=>{for(let y=region.y;y<region.y+region.height;y++)for(let x=region.x;x<region.x+region.width;x++)panes[y*width+x]=index+1;});
 }
 const roughness=new Uint8ClampedArray(count*4),normal=new Uint8ClampedArray(count*4),emissive=new Uint8ClampedArray(count*4),relief=new Float32Array(count);
 // Erode two texels so frames keep their material response and no glowing seams
 // appear in the photographic window mullions.
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const p=y*width+x,id=panes[p];if(!id)continue;
  let distance=3;for(let d=1;d<=3;d++)if(x<d||x+d>=width||y<d||y+d>=height||panes[p-d]!==id||panes[p+d]!==id||panes[p-width*d]!==id||panes[p+width*d]!==id){distance=d-1;break;}
  relief[p]=-.028*Math.min(1,distance/3);
  const occupied=(id*7+family*3)%5!==0;
  if(occupied&&distance>=2){const i=p*4,light=rgba[i]*.2126+rgba[i+1]*.7152+rgba[i+2]*.0722,strength=Math.min(1,.08+light/170);// Stable room lamp temperatures and interior falloff preserve photographic panes.
   const room=components[id-1],warm=(id*13+family*7)%4!==0;
   const localY=room?(y-room.y)/Math.max(1,room.height-1):.5;
   const curtain=.72+.28*Math.sin(Math.PI*localY),level=strength*curtain;
   emissive[i]=Math.round(255*level);emissive[i+1]=Math.round((warm?204:232)*level);emissive[i+2]=Math.round((warm?146:207)*level);}
 }
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const p=y*width+x,i=p*4,l=rgba[i]*.2126+rgba[i+1]*.7152+rgba[i+2]*.0722;
  const rough=panes[p]?.16:Math.max(.3,Math.min(.92,config.roughness+(l/255-.5)*.075));roughness[i]=roughness[i+1]=roughness[i+2]=Math.round(rough*255);roughness[i+3]=255;
  // Units are metres: three four-metre bays and four four-metre floors per tile.
  const dx=(relief[y*width+Math.min(width-1,x+1)]-relief[y*width+Math.max(0,x-1)])/(12/width),dy=(relief[Math.min(height-1,y+1)*width+x]-relief[Math.max(0,y-1)*width+x])/(16/height),length=Math.hypot(dx,dy,1);
  normal[i]=Math.round((-.5*dx/length+.5)*255);normal[i+1]=Math.round((.5*dy/length+.5)*255);normal[i+2]=Math.round((.5/length+.5)*255);normal[i+3]=255;emissive[i+3]=255;
 }
 return {roughness,normal,emissive,panes,components,coverage:panes.reduce((n,id)=>n+(id?1:0),0)/count};
}

function textureFromPixels(pixels,size,name,color=false){
 const map=new THREE.DataTexture(new Uint8Array(pixels.buffer,pixels.byteOffset,pixels.byteLength),size,size,THREE.RGBAFormat);map.name=name;map.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.generateMipmaps=true;map.flipY=true;map.anisotropy=size<384?1:4;map.needsUpdate=true;return map;
}
export function loadGeneratedResortDetails({src=GENERATED_RESORT_DETAIL_SOURCE,size}={}){
 const low=globalThis.JC_LOW_GPU||globalThis.matchMedia?.('(pointer:coarse)').matches||globalThis.navigator?.deviceMemory<=4;size=size||(low?256:512);size=Math.max(128,Math.min(512,Math.round(size)));const key=src+':'+size;
 if(pending.has(key))return pending.get(key);
 const promise=new Promise((resolve,reject)=>{
  const image=new Image(),timer=setTimeout(()=>reject(Error('Generated resort surface atlas timed out')),12000);
  image.onerror=()=>{clearTimeout(timer);reject(Error('Generated resort surface atlas unavailable'));};
  image.onload=async()=>{clearTimeout(timer);try{
   const results=[];
   for(let family=0;family<6;family++){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,(family%3)*image.width/3,Math.floor(family/3)*image.height/2,image.width/3,image.height/2,0,0,size,size);
    const maskSize=Math.max(128,Math.floor(size/2)),maskCanvas=document.createElement('canvas');maskCanvas.width=maskCanvas.height=maskSize;const maskContext=maskCanvas.getContext('2d',{willReadFrequently:true});maskContext.drawImage(canvas,0,0,maskSize,maskSize);
    const pixels=maskContext.getImageData(0,0,maskSize,maskSize).data,derived=deriveResortMaterialPixels(pixels,maskSize,maskSize,{family,windowGrid:true}),name=RESORT_DETAIL_FAMILIES[family].name,map=new THREE.CanvasTexture(canvas);
    map.name='AI photographed '+name;map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=low?1:4;map.userData={generatedResortAtlas:src,family,role:'albedo',metricScale:[12,16]};
    results.push({map,roughnessMap:textureFromPixels(derived.roughness,maskSize,name+' roughness'),normalMap:textureFromPixels(derived.normal,maskSize,name+' construction relief'),emissiveMap:textureFromPixels(derived.emissive,maskSize,name+' occupied panes',true),family,...RESORT_DETAIL_FAMILIES[family],metricScale:[12,16],paneCoverage:derived.coverage,paneCount:derived.components.length});
    // Six canvas reads and masks must not monopolize the play/loading frame.
    await new Promise(done=>setTimeout(done,0));
   }
   resolve(results);
  }catch(error){reject(error);}};image.src=src;
 });pending.set(key,promise);return promise;
}

export function applyGeneratedResortDetail(material,detail){
 if(!material||!detail?.map||material.userData?.architecturalGlass)return false;
 material.map=detail.map;material.normalMap=detail.normalMap;material.normalScale.set(.65,.65);material.roughnessMap=detail.roughnessMap;material.roughness=1;material.metalness=detail.metalness;
 material.emissiveMap=detail.emissiveMap;material.userData={...material.userData,generatedResortDetail:true,generatedSurfaceFamily:detail.family,generatedSurfaceName:detail.name,generatedPaneCoverage:detail.paneCoverage};
 // The caller already emitted UVs in metres. A shader transform would introduce
 // another coordinate convention; install the family before merging geometry,
 // or retain the current 24×32-metre repeat when upgrading an existing model.
 material.needsUpdate=true;return true;
}

// Optional post-ready upgrade. Construction stays synchronous and existing
// fallback facades remain visible during fetch/decode. One shared atlas load.
export function requestGeneratedResortDetail(material,profile,{delay=1200,...options}={}){
 if(!material||material.userData?.architecturalGlass)return Promise.resolve(false);
 let disposed=false;const onDispose=()=>{disposed=true;};material.addEventListener('dispose',onDispose);
 return new Promise(resolve=>setTimeout(resolve,delay)).then(()=>disposed?null:loadGeneratedResortDetails(options)).then(details=>details&&!disposed?applyGeneratedResortDetail(material,details[resortDetailFamily(profile)]):false).catch(error=>{if(!disposed)material.userData.generatedDetailError=error.message;return false;}).finally(()=>material.removeEventListener('dispose',onDispose));
}
