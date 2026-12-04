import {checkpointCandidates,readCheckpoint,writeCheckpoint,releasePauseState} from './release-state.js';

export function installReleaseExperience({game,capture,restore,pauseInput,setTime,isPlaying,openSettings}){
 const body=document.body,previousFocus={value:null};
 body.classList.add('jc-release');
 const style=document.createElement('link');style.rel='stylesheet';style.href='./release-game.css';document.head.append(style);
 const menu=document.createElement('dialog');menu.id='jcReleasePause';menu.setAttribute('aria-labelledby','jcPauseTitle');
 menu.innerHTML='<div class="release-pause-brand">JC <span>THE HOLY OG</span></div><p class="release-eyebrow">SIN CITY REDEMPTION</p><h2 id="jcPauseTitle">TAKE A BREATH.</h2><p class="release-pause-copy">The city can wait.</p><div class="release-menu-actions"><button data-resume>RESUME <span>↗</span></button><button data-save>SAVE CHECKPOINT <span>F5</span></button><button data-photo>PHOTO MODE <span>F6</span></button><button data-settings>GAME SETTINGS <span>+</span></button><a href="./">TITLE SCREEN <span>↗</span></a></div><p class="release-save-note">Checkpoints save your position, form, lights, Grace, time of day and selected miracle. City mission totals save separately.</p><output id="jcReleaseSaveStatus" aria-live="polite"></output>';
 body.append(menu);
 const bar=document.createElement('div');bar.id='jcReleaseBar';bar.innerHTML='<span>JC <b>THE HOLY OG</b></span><div><button data-help aria-label="Show controls">CONTROLS</button><button data-pause aria-label="Pause game">PAUSE <kbd>ESC</kbd></button></div>';body.append(bar);
 const help=document.createElement('dialog');help.id='jcReleaseHelp';help.setAttribute('aria-label','Game controls');help.innerHTML='<p class="release-eyebrow">KNOW YOUR POWERS</p><h2>MAKE YOUR MOVE.</h2><dl><dt>W A S D</dt><dd>Move · Shift to super-run</dd><dt>DRAG MOUSE</dt><dd>Look and aim</dd><dt>F / G / B</dt><dd>Fly / boost / brake</dd><dt>SPACE / CTRL</dt><dd>Rise / descend in flight</dd><dt>Q / TAB</dt><dd>Cast / miracle wheel</dd><dt>LEFT / RIGHT CLICK</dt><dd>Fire / target</dd><dt>H / E</dt><dd>Call car / enter or exit</dd><dt>F5 / F6</dt><dd>Save / photo mode</dd></dl><button data-close>GOT IT</button>';body.append(help);
 const toast=document.createElement('output');toast.id='jcReleaseToast';toast.setAttribute('aria-live','polite');body.append(toast);
 const photo=document.createElement('div');photo.id='jcReleasePhoto';photo.hidden=true;photo.innerHTML='<span>JC / PHOTO MODE</span><div><label>FIELD OF VIEW <input data-fov aria-label="Photo field of view" type="range" min="25" max="95"></label><button data-light>DAY / NIGHT</button><button data-capture>CAPTURE PNG</button><button data-photo-exit>BACK · F6</button></div>';body.append(photo);
 const state={menu:false,help:false,photo:false,hidden:document.hidden,blurred:false};let destroyed=false,saving=false,restoring=false,hasStarted=false,toastTimer,photoCamera=null;
 const abort=new AbortController(),on=(target,event,fn,extra={})=>target.addEventListener(event,fn,{...extra,signal:abort.signal});
 function notify(text){toast.textContent=text;toast.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('visible'),3500);}
 function sync(){window.JC_RELEASE_PAUSED=releasePauseState(state);window.JC_RELEASE_PHOTO=state.photo;if(window.JC_RELEASE_PAUSED)pauseInput();window.JC_WORLD_SCALE=window.JC_RELEASE_PAUSED||game.skyViewActive||document.querySelector('#jcSettingsPanel.open,#jcWheel.open,#jcWeaponWheel.open,#jcTalk.open')?0:1;body.classList.toggle('jc-release-photo',state.photo);}
 function save(quiet=false){
  if(!isPlaying()||restoring||saving)return {ok:false};
  saving=true;let result;try{result=writeCheckpoint(capture());}catch{result={ok:false,reason:'Could not capture this checkpoint. Return to the game and try again.'};}finally{saving=false;}
  const message=result.ok?'CHECKPOINT SAVED':result.reason;
  menu.querySelector('output').textContent=message;if(!quiet||!result.ok)notify(message);return result;
 }
 function closeHelp(){if(help.open)help.close();state.help=false;sync();}
 function openHelp(){if(!isPlaying()||state.photo||help.open)return;closeMenu();state.help=true;sync();help.showModal();}
 function openMenu(){if(!isPlaying()||state.photo||menu.open)return;closeHelp();previousFocus.value=document.activeElement;state.menu=true;sync();menu.showModal();}
 function closeMenu(){if(menu.open)menu.close();state.menu=false;sync();previousFocus.value?.focus?.();}
 function enterPhoto(){
  if(!isPlaying()||state.photo)return;closeHelp();closeMenu();state.photo=true;photo.hidden=false;
  photoCamera={position:game.camera.position.clone(),quaternion:game.camera.quaternion.clone(),fov:game.camera.fov,target:game.controls.target?.clone(),enabled:game.controls.enabled};
  game.controls.target?.copy(game.player.position);game.controls.enabled=true;photo.querySelector('input').value=game.camera.fov;sync();
 }
 function exitPhoto(){
  if(!state.photo)return;state.photo=false;photo.hidden=true;
  game.camera.position.copy(photoCamera.position);game.camera.quaternion.copy(photoCamera.quaternion);game.camera.fov=photoCamera.fov;game.camera.updateProjectionMatrix();
  if(photoCamera.target)game.controls.target.copy(photoCamera.target);game.controls.enabled=photoCamera.enabled;photoCamera=null;sync();pauseInput();
 }
 async function screenshot(){
  const button=photo.querySelector('[data-capture]');button.disabled=true;
  try{
   const {renderer,camera,scene}=game;
   if(game.renderFrame)game.renderFrame();else renderer.render(scene,camera);
   const blob=await new Promise(resolve=>renderer.domElement.toBlob(resolve,'image/png'));
   if(!blob)throw Error('Screenshot was unavailable');const url=URL.createObjectURL(blob),link=document.createElement('a');link.download=`JC-Sin-City-${new Date().toISOString().replace(/[:.]/g,'-')}.png`;link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);notify('PHOTO SAVED');
  }catch{notify('Photo could not be saved. Try a browser screenshot.');}finally{button.disabled=false;}
 }
 menu.querySelector('[data-resume]').onclick=closeMenu;menu.querySelector('[data-save]').onclick=()=>save();menu.querySelector('[data-photo]').onclick=enterPhoto;
 menu.querySelector('[data-settings]').onclick=()=>{closeMenu();if(openSettings)openSettings();else{document.querySelector('#jcSettingsPanel').classList.add('open');pauseInput();}};
 const originalSettings=document.querySelector('#jcSettings');if(originalSettings)originalSettings.onclick=openMenu;
 bar.querySelector('[data-pause]').onclick=openMenu;bar.querySelector('[data-help]').onclick=openHelp;
 help.querySelector('[data-close]').onclick=closeHelp;on(help,'close',()=>{state.help=help.open;sync();});on(help,'cancel',e=>{e.preventDefault();closeHelp();});
 on(menu,'cancel',e=>{e.preventDefault();closeMenu();});on(menu,'close',()=>{state.menu=menu.open;sync();});
 photo.querySelector('[data-photo-exit]').onclick=exitPhoto;photo.querySelector('[data-light]').onclick=()=>setTime(!capture().day);photo.querySelector('[data-capture]').onclick=screenshot;
 photo.querySelector('input').oninput=e=>{game.camera.fov=Number(e.target.value);game.camera.updateProjectionMatrix();};
 on(window,'keydown',e=>{
  if(!isPlaying())return;
  if(e.code==='F5'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)save();return;}
  if(e.code==='F6'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)state.photo?exitPhoto():enterPhoto();return;}
  if(e.code==='Escape'&&state.photo){e.preventDefault();e.stopImmediatePropagation();exitPhoto();return;}
  if(e.target.closest?.('input,select,textarea'))return;
  if(e.code==='Escape'&&!e.repeat&&!help.open&&!document.querySelector('#jcSettingsPanel.open,#jcWheel.open,#jcWeaponWheel.open,#jcTalk.open')){e.preventDefault();e.stopImmediatePropagation();menu.open?closeMenu():openMenu();}
 },{capture:true});
 on(window,'blur',()=>{if(!isPlaying())return;save(true);state.blurred=true;sync();});
 on(window,'focus',()=>{state.blurred=false;sync();});
 on(document,'visibilitychange',()=>{state.hidden=document.hidden;if(state.hidden)save(true);sync();});
 on(window,'pagehide',()=>save(true));
 on(window,'jc:play-started',()=>{
  // A process kill may happen before the periodic or pagehide save.
  if(!restoring&&!save(true).ok)return;
  try{
   const url=new URL(location.href);
   if(url.searchParams.get('play')==='1'&&url.searchParams.get('continue')!=='1'){
    url.searchParams.set('continue','1');
    history.replaceState(history.state,'',url.href);
   }
  }catch{}
 });
 sync();
 const timer=setInterval(()=>{
  if(destroyed)return;const playing=isPlaying();if(playing&&!hasStarted){hasStarted=true;notify('F5 SAVES · ESC PAUSES · F6 PHOTO MODE');}
  if(playing&&!releasePauseState(state))save(true);
 },game.mobileMap?10000:30000);
 async function continueGame(){
  if(restoring)return false;
  restoring=true;
  let attempted=false;
  try{
   for(const saved of checkpointCandidates()){
    attempted=true;
    try{
     await restore(saved.data);
     notify(saved.recovered?'BACKUP CHECKPOINT RECOVERED':'CHECKPOINT RESTORED');
     return true;
    }catch(error){console.warn('Checkpoint restore failed',error);}
   }
   if(attempted)notify('Could not restore this checkpoint. Choose a character to continue.');
   return false;
  }finally{restoring=false;}
 }
 const api={save,openMenu,enterPhoto,exitPhoto,continue:continueGame,snapshot:()=>({...state,hasCheckpoint:!!readCheckpoint()}),dispose(){destroyed=true;abort.abort();clearInterval(timer);clearTimeout(toastTimer);if(state.photo)exitPhoto();menu.remove();help.remove();bar.remove();toast.remove();photo.remove();style.remove();window.JC_RELEASE_PAUSED=false;window.JC_RELEASE_PHOTO=false;}};
 window.JC_RELEASE=api;return api;
}
