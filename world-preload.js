// Bounded whole-world tile download. Geometry is cached on disk and decoded
// only when its area is needed, so the GPU never has to hold the full city.
export function ensureWorldProgress(documentRef,total=1225){
 const overlay=documentRef?.getElementById?.('loading');
 if(!overlay)throw new Error('The city download panel is unavailable. Reload the editor and try again.');
 let label=documentRef.getElementById('loadingMessage');
 let progress=documentRef.getElementById('worldProgress');
 const host=overlay.querySelector?.('.world-load-card')||label?.parentElement||overlay;
 if(!label){label=documentRef.createElement('span');label.id='loadingMessage';label.textContent='Preparing Las Vegas…';host.append(label);}
 if(!progress){
  progress=documentRef.createElement('progress');progress.id='worldProgress';progress.hidden=true;
  progress.setAttribute('aria-label','City tile download progress');
  progress.style.cssText='width:100%;height:16px;accent-color:#bcebd6';host.append(progress);
 }
 progress.max=total;progress.value=0;
 return {overlay,label,progress};
}
export async function preloadWorldTiles(sections,{loadTile,concurrency=2,onProgress=()=>{}}={}){
 if(!Array.isArray(sections)||typeof loadTile!=='function')throw new TypeError('World tiles and a loader are required.');
 const total=sections.length;let completed=0,next=0,failure=null;
 async function worker(){
  while(next<total&&!failure){
   const section=sections[next++];
   try{await loadTile(section);}catch(error){failure=error;return;}
   completed++;onProgress({completed,total,tile:section.id});
   await new Promise(resolve=>setTimeout(resolve,0));
  }
 }
 await Promise.all(Array.from({length:Math.min(total,Math.max(1,Math.floor(concurrency)))},worker));
 if(failure)throw failure;
 return {completed,total};
}
