import {createWorkBudget} from './frame-work.js';
import {deviceCacheName,saveDeviceAssets,validateDeviceManifest,createDeviceAssetStore} from './device-city-cache.js';
export function installDeviceCityDownload(panel){
 const section=document.createElement('div');section.style.cssText='margin:14px 0;padding:12px;border:1px solid #718895;border-radius:8px';
 section.innerHTML='<strong>Download Entire City</strong><p data-status role="status">Checking download size and device storage…</p><progress aria-label="City download progress" max="1" value="0" style="width:100%"></progress><button type="button" data-save>Download / resume</button> <button type="button" data-pause disabled>Pause</button><p style="font-size:11px;line-height:1.4">The city contains 1,225 world sections. Nearby detail loads as you travel. This optional download saves and verifies city files for offline reuse. Browser storage can be cleared.</p>';
 panel.append(section);
 const status=section.querySelector('[data-status]'),progress=section.querySelector('progress'),save=section.querySelector('[data-save]'),pause=section.querySelector('[data-pause]');
 let pending=null,controller=null,manifestPromise=null;
 const manifest=()=>manifestPromise ||= fetch('./device-assets.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('City download list unavailable.');return r.json();}).then(validateDeviceManifest).catch(e=>{manifestPromise=null;throw e;});
 const mb=n=>(n/1048576).toFixed(1);
 // Storage estimates are advisory. Some browsers expose the API but reject it
 // while usable Cache or browser-file storage remains available.
 const storageEstimate=async()=>{try{return await navigator.storage?.estimate?.();}catch{return null;}};

 async function start(manual=false){
  if(pending)return pending;
  pending=(async()=>{
   await Promise.resolve();
   try{
    if(!('caches' in window)||!navigator.serviceWorker||!crypto.subtle)throw Error('This browser cannot save the complete city.');
    controller=new AbortController();pause.disabled=false;save.disabled=true;
    const check=()=>{if(controller.signal.aborted)throw controller.signal.reason||new DOMException('Paused','AbortError');};
    const list=await manifest(),required=list.assets.reduce((sum,a)=>sum+a.bytes,0);check();
    const estimate=await storageEstimate();
    const nativeCache=await caches.open(deviceCacheName(list.revision)),cache=await createDeviceAssetStore(list,{cache:nativeCache});check();
    section.dataset.storageMode=cache.mode;status.textContent=`Checking saved files in ${cache.mode}…`;save.disabled=true;
    // Cached bytes count against usage already. Use metadata without loading them.
    let savedBytes=0;const yieldEstimate=createWorkBudget({items:8,milliseconds:4});
    for(const asset of list.assets){check();const metadata=await cache.metadata(new URL(asset.path,location.href).href);if(metadata)savedBytes+=metadata.bytes;await yieldEstimate();}check();
    if(estimate?.quota&&estimate.quota-estimate.usage<(required-savedBytes)*1.1)throw Error(`Not enough storage. The complete download is ${mb(required)} MB. Free space, then resume.`);
    if(manual)try{await navigator.storage?.persist?.();}catch{}
    await navigator.serviceWorker.register('./device-sw.js',{scope:'./',updateViaCache:'none'});
    // Save the small path index first so a partial download is reusable offline.
    await nativeCache.put(new URL('./device-assets.json',location.href).href,new Response(JSON.stringify(list),{headers:{'content-type':'application/json'}}));
    check();
    const result=await saveDeviceAssets(list,{cache,signal:controller.signal,concurrency:matchMedia('(pointer:coarse)').matches||navigator.deviceMemory<=4?1:2,yieldWork:createWorkBudget({items:8,milliseconds:4}),onProgress:value=>{
     progress.max=value.total;progress.value=value.completed;
     status.textContent=`Saved ${value.completed.toLocaleString()} / ${value.total.toLocaleString()} files · ${mb(value.bytes)} / ${mb(value.totalBytes)} MB · ${cache.mode}`;
    }});
    // Keep the list with this release, so size/verify/resume also works offline.
    try{await nativeCache.put(new URL('./device-assets.json',location.href).href,new Response(JSON.stringify(list),{headers:{'content-type':'application/json'}}));}
    catch(error){throw Error(`City files were saved, but the offline download index could not be written. Resume once; if this repeats, free browser storage and retry. (${error.message})`);}
    delete window.JC_DEVICE_CITY_CACHE_ERROR;window.JC_DEVICE_CITY_CACHE=result;
    // Keep this release and one prior release; only prune after a complete save.
    const versions=(await caches.keys()).filter(name=>name.startsWith('jc-device-city-')&&name!==deviceCacheName(list.revision));
    while(versions.length>1)await caches.delete(versions.shift());
    status.textContent=`100% downloaded · ${result.total.toLocaleString()} files verified (${mb(result.bytes)} MB). Files are saved for offline reuse. Saved files are reused as you travel. Close game tabs and reopen before offline play.`;
    save.textContent='Verify / resume';return result;
   }catch(error){status.textContent=controller?.signal.aborted?'Paused. Saved files are kept; resume when ready.':error.message;window.JC_DEVICE_CITY_CACHE_ERROR=error.message;throw error;
   }finally{controller=null;pause.disabled=true;save.disabled=false;pending=null;}
  })();return pending;
 }
 save.onclick=()=>start(true).catch(()=>{});pause.onclick=()=>controller?.abort(new DOMException('Paused','AbortError'));
 const editor=document.getElementById('saveWorld');if(editor){editor.textContent='Save complete city on this device';editor.onclick=()=>{panel.classList.add('open');start(true).catch(()=>{});};}
 // Show the estimate first. A large background download must be player initiated.
 async function showEstimate(){try{const list=await manifest(),required=list.assets.reduce((sum,a)=>sum+a.bytes,0),estimate=await storageEstimate();status.textContent=`Complete city: ${mb(required)} MB · ${list.assets.length.toLocaleString()} files`+(estimate?.quota?` · ${mb(Math.max(0,estimate.quota-(estimate.usage||0)))} MB available`:'')+'. Download or resume when ready.';}catch(error){status.textContent=error.message;}}
 showEstimate();
 window.addEventListener('jc:device-download-ready',()=>{if(editor)editor.onclick=()=>{panel.classList.add('open');start(true).catch(()=>{});};},{once:true});
 pause.addEventListener('click',()=>{try{localStorage.setItem('jc-device-download-paused','1');}catch{}});
 save.addEventListener('click',()=>{try{localStorage.removeItem('jc-device-download-paused');}catch{}});
 return {start,section,pause:()=>controller?.abort()};
}
