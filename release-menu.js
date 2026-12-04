import {readCheckpoint} from './release-state.js';
const save=readCheckpoint();
const options=document.querySelector('#options'),quality=document.querySelector('#quality');
const phone=matchMedia('(pointer:coarse), (max-width:800px)').matches||navigator.maxTouchPoints>1;
const graphicsKey=phone?'jc-phone-graphics-quality':'jc-graphics-quality';
function restoreChoice(control,key,fallback){
 let choice;
 try{choice=localStorage.getItem(key);}catch{}
 control.value=[...control.options].some(option=>option.value===choice)?choice:fallback;
}
restoreChoice(quality,graphicsKey,'performance');
if(save){
 const newGame=document.querySelector('#newGame');
 document.querySelector('#continueGame').hidden=false;
 newGame.classList.remove('menu-primary');
 newGame.firstChild.textContent='CHOOSE A NEW SESSION ';
 const progress=save.data.faction==='jc'?`JC · ${save.data.lights.length}/8 lights`:'Satan';
 document.querySelector('#saveCaption').textContent=`${save.recovered?'Recovered backup · ':''}${progress} · ${new Date(save.data.savedAt).toLocaleString()}`;
}
document.querySelector('#openOptions').onclick=()=>options.showModal();
document.querySelector('#closeOptions').onclick=()=>options.close();
document.querySelector('#saveOptions').onclick=()=>{try{localStorage.setItem(graphicsKey,quality.value);}catch{}options.close();};

// A completed title-screen download is reusable after navigation, including on Safari.
async function warmStripStart() {
 const connection = navigator.connection;
 if (connection?.saveData || ['2g', 'slow-2g'].includes(connection?.effectiveType) || !window.caches) return;
 const cache = await caches.open('jc-vegas-world-tiles-v1');
 const request = new Request(new URL('./tiles/C15_R14-blender.glb.br', location.href));
 if (await cache.match(request)) return;
 const response = await fetch(request, {priority:'low'});
 if (!response.ok) return;
 const {readCityAssetBytes} = await import('./city-startup.js');
 const data = await readCityAssetBytes(response.clone(), request.url);
 if (data.length) await cache.put(request, response);
}
function scheduleSpawnDownload() {
 const warm = () => { void warmStripStart().catch(() => {}); };
 if ('requestIdleCallback' in window) window.requestIdleCallback(warm, {timeout:1200});
 else setTimeout(warm, 0);
}
if (document.readyState === 'complete') scheduleSpawnDownload();
else window.addEventListener('load', scheduleSpawnDownload, {once:true});
