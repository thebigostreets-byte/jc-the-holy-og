window.JC_BOOT_FAILED=false;

function protectMobileLaunch(){
 const url=new URL(location.href);
 const mobile=matchMedia('(pointer:coarse), (max-width:800px)').matches||navigator.maxTouchPoints>1;
 if(!mobile||url.searchParams.get('play')!=='1')return;
 const key='jc-mobile-launch-in-progress';
 let storage;
 try{
  storage=sessionStorage;
  const age=Date.now()-Number(storage.getItem(key));
  // A browser process restart may skip pagehide. Change graphics before
  // either game module reads the launch URL.
  if(age>=0&&age<120000){
   const quality=url.searchParams.get('quality');
   if(quality!=='cpu'){
    url.searchParams.set('quality',quality==='performance'?'integrated':quality==='integrated'?'cpu':'performance');
    url.searchParams.delete('fullWorld');
    url.searchParams.delete('gpu');
    url.searchParams.delete('retry3d');
    history.replaceState(history.state,'',url.href);
   }
  }
  storage.setItem(key,String(Date.now()));
 }catch{return;}
 const clear=()=>{try{storage.removeItem(key);}catch{}};
 addEventListener('pagehide',clear,{once:true});
 addEventListener('jc:player-ready',()=>setTimeout(clear,25000),{once:true});
}
protectMobileLaunch();
window.jcReleaseGraphics=function(){
 try{
  window.studio?.renderer?.forceContextLoss?.();
  window.studio?.renderer?.dispose?.();
 }catch(error){console.warn('Graphics cleanup skipped',error);}
 for(const canvas of document.querySelectorAll('canvas')){
  try{canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();}catch{}
  try{canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();}catch{}
 }
};
window.jcCanOpenGraphics=function(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=1;
 try{
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:false})||canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:false});
  if(!gl)return false;
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return true;
 }catch{return false;}
};

function retryWithGraphics(quality){
 window.jcReleaseGraphics();
 const url=new URL(location.href);
 url.searchParams.set('quality',quality);
 url.searchParams.delete('fullWorld');
 url.searchParams.delete('gpu');
 url.searchParams.set('retry3d',Date.now().toString());
 location.replace(url.href);
}

window.jcLoadingRecovery=function(message,{fatal=true}={}){
 window.JC_BOOT_FAILED=fatal;
 let recovery=document.getElementById('jcRecovery');if(recovery){recovery.querySelector('p').textContent=message;return;}
 recovery=document.createElement('div');recovery.id='jcRecovery';recovery.style.cssText='position:fixed;inset:0;z-index:999;background:#091018ed;color:white;display:grid;place-content:center;padding:24px;text-align:center;font:16px Arial;gap:16px';
 const text=document.createElement('p');text.textContent=message;recovery.append(text);
 const quality=window.JC_GRAPHICS_QUALITY||new URL(location.href).searchParams.get('quality');
 if(quality!=='cpu'){
  const nextQuality=quality==='performance'?'integrated':quality==='integrated'?'cpu':'performance';
  const retry=document.createElement('button');
  retry.textContent=nextQuality==='cpu'?'Start with compatibility graphics':'Retry with lighter graphics';
  retry.onclick=()=>retryWithGraphics(nextQuality);
  recovery.append(retry);
 }
 if(quality!=='cpu'&&quality!=='integrated'&&/graphics|shader|WebGL|context/i.test(message)){
  const compatible=document.createElement('button');compatible.textContent='Start with compatibility graphics';
  compatible.onclick=()=>retryWithGraphics('cpu');
  recovery.append(compatible);
 }
 if(quality==='cpu'||/WebGL/i.test(message)){const lite=document.createElement('a');lite.href='./play-lite.html';lite.textContent='Open lightweight 2D mode';lite.style.cssText='color:#f5d88c;text-decoration:underline;padding:8px';recovery.append(lite);}
 document.body.append(recovery);
 if(!fatal){
  const dismissWhenReady=()=>{
   if(window.JC_BOOT_FAILED)return;
   if(cityBootIsReady()){recovery.remove();return;}
   setTimeout(dismissWhenReady,1000);
  };
  dismissWhenReady();
 }
};
// Rendering and context loss report through jcLoadingRecovery directly.
// Unrelated errors during gameplay should retain normal browser reporting.
addEventListener('error',event=>{
 if(window.JC_BOOT_FAILED||cityBootIsReady()||(!event.error&&event.target?.tagName!=='SCRIPT'))return;
 if(event.message?.includes('WebGL')){
  window.jcLoadingRecovery(`JC could not create a WebGL graphics connection (${event.message}). Close other 3D tabs and retry.`);
  return;
 }
 const source=event.target?.src||event.filename||'unknown script';
 const detail=event.message&&event.message!=='Script error.'?event.message:`Could not load ${source}`;
 window.jcLoadingRecovery(`The 3D game could not start: ${detail}${event.lineno?` (${source}:${event.lineno})`:''}`);
},true);
addEventListener('unhandledrejection',event=>{
 if(window.JC_BOOT_FAILED||cityBootIsReady())return;
 const detail=event.reason?.message||String(event.reason||'unknown error');
 window.jcLoadingRecovery(`The city could not finish loading: ${detail}`);
});
const cityBootDeadline=performance.now()+90000;
function checkCityBoot(){
 if(window.JC_BOOT_FAILED)return;
 const now=performance.now(),progress=window.JC_FULL_WORLD_PROGRESS;
 // The live full-world gate owns progress, stalled-work guidance and retry.
 // A competing overlay would cover those controls while loading is unfinished.
 // Fatal errors and unrecovered graphics contexts still open recovery directly.
 if(typeof document!=='undefined'&&document.getElementById?.('jcStartupPreload')&&!window.JC_PRELOAD_READY){setTimeout(checkCityBoot,5000);return;}
 const loading=window.JC_FULL_WORLD_LOADING||window.JC_ALL_TILES_LOADING;
 const recentAttachment=Number.isFinite(progress?.lastProgressAt)&&now-progress.lastProgressAt<120000;
 if((typeof document!=='undefined'&&document.hidden)||window.JC_WORLD_PRELOAD_ACTIVE&&now<cityBootDeadline||loading&&recentAttachment){setTimeout(checkCityBoot,5000);return;}
 if(!cityBootIsReady())window.jcLoadingRecovery('The city is still loading. You can keep waiting or try the available recovery option.',{fatal:false});
}
function cityBootIsReady(){
 const query=new URLSearchParams(location.search);
 const needsPlayer=query.get('play')==='1'||query.get('fullWorld')==='1';
 return window.JC_CITY_READY&&(!needsPlayer||window.JC_PLAYER_READY);
}
setTimeout(checkCityBoot,45000);
