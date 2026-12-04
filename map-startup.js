window.JC_BOOT_FAILED=false;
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
window.jcLoadingRecovery=function(message){
 window.JC_BOOT_FAILED=true;
 let recovery=document.getElementById('jcRecovery');if(recovery){recovery.querySelector('p').textContent=message;return;}
 recovery=document.createElement('div');recovery.id='jcRecovery';recovery.style.cssText='position:fixed;inset:0;z-index:999;background:#091018ed;color:white;display:grid;place-content:center;padding:24px;text-align:center;font:16px Arial;gap:16px';
 const text=document.createElement('p');text.textContent=message;recovery.append(text);
 const retry=document.createElement('button');retry.textContent='Retry 3D graphics';retry.onclick=()=>{window.jcReleaseGraphics();const url=new URL(location.href);url.searchParams.set('retry3d',Date.now().toString());location.replace(url.href);};recovery.append(retry);
 if(/WebGL/i.test(message)){const lite=document.createElement('a');lite.href='./play-lite.html';lite.textContent='Open lightweight 2D mode';lite.style.cssText='color:#f5d88c;text-decoration:underline;padding:8px';recovery.append(lite);}
 document.body.append(recovery);
};
addEventListener('error',event=>{if(window.JC_BOOT_FAILED)return;if(event.error||event.target?.tagName==='SCRIPT'){if(event.message?.includes('WebGL'))window.jcLoadingRecovery(`JC could not create a WebGL graphics connection (${event.message}). Close other 3D tabs and retry.`);else{const source=event.target?.src||event.filename||'unknown script';const detail=event.message&&event.message!=='Script error.'?event.message:`Could not load ${source}`;window.jcLoadingRecovery(`The 3D game could not start: ${detail}${event.lineno?` (${source}:${event.lineno})`:''}`);}}},true);
addEventListener('unhandledrejection',event=>{if(!window.JC_BOOT_FAILED){const reason=event.reason,detail=reason?.message||String(reason||'unknown error');window.jcLoadingRecovery(`The city could not finish loading: ${detail}`);}});
setTimeout(()=>{if(window.JC_BOOT_FAILED)return;const play=new URLSearchParams(location.search).get('play')==='1';if(!window.JC_CITY_READY||(play&&!window.JC_PLAYER_READY))window.jcLoadingRecovery('The city is still loading. Check your connection and retry full 3D.');},45000);
