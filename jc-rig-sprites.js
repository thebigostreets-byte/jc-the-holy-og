import * as THREE from './three.module.js';
export const RIG_SPRITE_FACTIONS=Object.freeze(['jc','satan']);
export const RIG_SPRITE_DIRECTIONS=Object.freeze(['front','rear','left','right']);
export function validateRigSpriteSpec(spec,faction,view){
 if(!spec||spec.faction!==faction||spec.view!==view||!Number.isInteger(spec.cell)||spec.cell<16||!Number.isInteger(spec.columns)||!Number.isInteger(spec.rows)||spec.columns<1||spec.rows<1||![55,67].includes(spec.frames?.length)||spec.columns*spec.rows<spec.frames.length)throw Error('Incomplete rig atlas');
 // A valid grid does not guarantee usable artwork. Respect an authored visual
 // rejection before decoding/uploading the image or replacing working poses.
 if(spec.validation?.runtimeApproved===false)throw Error('Rig atlas withheld after visual review');
 for(let i=0;i<spec.frames.length;i++){
  const frame=spec.frames[i];if(frame.index!==i||!Array.isArray(frame.offset)||!Array.isArray(frame.repeat)||frame.offset.length!==2||frame.repeat.length!==2||![...frame.offset,...frame.repeat].every(Number.isFinite)||frame.repeat.some(v=>v<=0)||frame.offset.some((v,a)=>v<0||v+frame.repeat[a]>1.000001))throw Error('Invalid rig frame');
 }
 return spec;
}
export function rigSpriteView(facingDot,sideDot){return Math.abs(sideDot)>Math.abs(facingDot)?sideDot>0?'right':'left':facingDot>0?'front':'rear';}
export async function loadRigSpriteSheets(faction,onSheet,{onError=console.warn,maxCell=256,timeoutMs=12000}={}){
 if(!RIG_SPRITE_FACTIONS.includes(faction))throw Error('Unknown sprite faction');
 const deadline=Date.now()+Math.max(1,Number(timeoutMs)||12000);
 async function bounded(task,onLate=()=>{}){
  let expired=false,timer;
  const pending=Promise.resolve(task);
  pending.then(value=>{if(expired)onLate(value);},()=>{});
  try{return await Promise.race([pending,new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error('Sprite preparation timed out'));},Math.max(1,deadline-Date.now()));})]);}
  finally{clearTimeout(timer);}
 }
 for(const view of RIG_SPRITE_DIRECTIONS){
  if(Date.now()>=deadline)break;
  const controller=new AbortController();let texture=null,installed=false;
  try{
   const base=faction==='jc'?`./character-art/jc-reference-${view}-v5`:`./character-art/${faction}-rig-${view}-v1`;
   const spec=await bounded(fetch(`${base}.json`,{signal:controller.signal}).then(async response=>{
    if(!response.ok)throw Error(`Metadata HTTP ${response.status}`);
    return response.json();
   }));
   validateRigSpriteSpec(spec,faction,view);
   texture=await bounded(new THREE.TextureLoader().loadAsync(`${base}.webp`),late=>late.dispose());
   if(texture.image.width!==spec.cell*spec.columns||texture.image.height!==spec.cell*spec.rows)throw Error('Invalid rig atlas dimensions');
   if(spec.cell>maxCell&&globalThis.document){
    const canvas=document.createElement('canvas'),cell=Math.max(64,Math.floor(maxCell));canvas.width=cell*spec.columns;canvas.height=cell*spec.rows;
    const context=canvas.getContext('2d');if(!context)throw Error('Sprite canvas is unavailable');
    context.drawImage(texture.image,0,0,canvas.width,canvas.height);texture.image=canvas;texture.needsUpdate=true;
   }
   texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=texture.magFilter=THREE.LinearFilter;
   await onSheet(spec,spec.frames.map(frame=>({...frame,texture})));installed=true;
  }catch(error){onError(`${faction} ${view} sprites: ${error.message}`);}
  finally{controller.abort();if(texture&&!installed)texture.dispose();}
 }
}
