// Startup gate for nearby streaming, compact full-city view, or all detailed geometry.
import {renderPremiumLoadingScreen} from './release-loading-screen.js';
export function createStartupPreload({download,prepareScene,onState=()=>{},skipDownload=false,expectedTiles=1225}){
 let pending=null,ready=false;
 const modes=new Set(['streamed','whole','all']);
 return {get ready(){return ready;},start(mode='all'){
  if(!modes.has(mode))return Promise.reject(Error('Choose a supported city loading option.'));
  if(pending)return pending;
  pending=(async()=>{
   if(!Number.isSafeInteger(expectedTiles)||expectedTiles<1)throw Error('The city tile manifest is invalid.');
   if(mode==='all'&&!skipDownload)onState({phase:'download',ready:false,mode});
   const saved=mode==='all'&&!skipDownload?await download():null;
   if(mode==='all'&&!skipDownload&&(!saved||!Number.isSafeInteger(saved.total)||saved.total<1||saved.completed!==saved.total))throw Error('The complete city download has not finished.');
   onState({phase:'scene',ready:false,saved,mode});
   const scene=await prepareScene(mode);
   const valid=mode==='all'
    ?scene?.mode==='all'&&scene.total===expectedTiles&&scene.completed===expectedTiles&&!scene.fallbackReason&&!scene.failed&&!scene.missing
    :mode==='whole'
     ?scene?.mode==='whole'&&scene.total===expectedTiles&&scene.completed===expectedTiles
     :scene?.mode==='streamed'&&Number.isSafeInteger(scene.completed)&&scene.completed>0&&scene.total===scene.completed;
   if(!scene||!valid||!Number.isSafeInteger(scene.total)||!Number.isSafeInteger(scene.completed))throw Error('The selected city loading mode did not finish. Choose another mode or retry.');
   ready=true;const result={saved,scene,mode};onState({phase:'ready',ready:true,...result});return result;
  })().catch(error=>{ready=false;pending=null;onState({phase:'error',ready:false,error,mode});throw error;});
  return pending;
 }};
}
export function installStartupPreload(download,prepareScene,{expectedTiles=1225}={}){
  const panel=document.createElement('section');panel.id='jcStartupPreload';panel.className='jc-launch-screen';
 panel.style.cssText='position:fixed;inset:0;z-index:100;background:#080c12;color:#fff;overflow:auto;font:16px/1.5 Arial,sans-serif';
 panel.innerHTML='<h2>JC / THE HOLY OG · LAS VEGAS</h2><p data-stage role="status" aria-live="polite">The first release connects the Strip, Downtown, the airport, Palms, Rio and the neighborhoods between them. Nearby details load as you move.</p><div data-options style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,85vw),1fr));gap:10px;width:min(860px,92vw)"><button type="button" data-mode="streamed"><b>ENTER LAS VEGAS · FAST START</b><br><small>Load the connected release corridor first. Nearby streets stream in as you travel.</small></button></div><progress aria-label="City loading progress" max="1" value="0" style="width:min(440px,85vw)"></progress><p data-timing style="font-variant-numeric:tabular-nums"></p><button type="button" data-retry hidden>Retry this option</button><button type="button" data-reload hidden>Reload 3D world</button>';
 const style=document.createElement('style');style.textContent='#jcStartupPreload [data-options] button{min-height:112px;padding:15px;background:#111d29;border:1px solid #8ca29c;border-radius:10px;color:#fff;font:700 15px/1.4 Arial;cursor:pointer}#jcStartupPreload [data-options] button:hover,#jcStartupPreload [data-options] button:focus-visible{border-color:#ffe08b;outline:2px solid #ffe08b}#jcStartupPreload [data-options] small{display:inline-block;margin-top:7px;color:#d0d9d6;font-weight:400}#jcStartupPreload [data-retry],#jcStartupPreload [data-reload]{justify-self:center;padding:10px 16px}';
  style.disabled=true;renderPremiumLoadingScreen(panel);
  document.body.append(panel);
 const releaseStyle=document.createElement('style');releaseStyle.textContent='#jcStartupPreload{background:radial-gradient(ellipse at 50% 28%,#263231aa,transparent 65%),#080c12f7!important;font-family:Arial,sans-serif!important}#jcStartupPreload h2{font-size:clamp(26px,4vw,48px);letter-spacing:-.035em;margin:0;color:#f5eddc}#jcStartupPreload h2:before{content:"JC / THE HOLY OG";display:block;font-size:12px;letter-spacing:.3em;color:#d9bd7a;margin-bottom:24px}#jcStartupPreload [data-stage]{max-width:700px;color:#c0c9c9;min-height:48px;margin:8px auto}#jcStartupPreload [data-options][hidden]{display:none!important}#jcStartupPreload [data-options] button{border-color:#394744;border-radius:4px;background:#15201e;text-align:left}#jcStartupPreload [data-mode=all]{border-color:#c3a76a;background:#302b1c}#jcStartupPreload progress{accent-color:#d9bd7a;height:5px;border:0;margin:12px auto}#jcStartupPreload [data-timing]{font:12px/1.5 monospace;letter-spacing:.04em;color:#d9bd7a}#jcStartupPreload button{color:#f5eddc;background:#192421;border:1px solid #81724f;border-radius:3px;cursor:pointer}';document.head?.append(releaseStyle);
 releaseStyle.disabled=true;
 const stage=panel.querySelector('[data-stage]'),options=panel.querySelector('[data-options]'),modeButtons=panel.querySelectorAll?.('[data-mode]')||[],retry=panel.querySelector('[data-retry]'),reload=panel.querySelector('[data-reload]'),timing=panel.querySelector('[data-timing]'),bar=panel.querySelector('progress'),progressLabel=panel.querySelector('[data-progress-label]'),tip=panel.querySelector('[data-tip]'),progressVisual=panel.querySelector('.jc-launch-progress'),progressFill=panel.querySelector('[data-progress-fill]');
 bar.max=expectedTiles;
 if(!window.JC_BOOT_FAILED)document.getElementById?.('jcRecovery')?.remove();
 const startedAt=performance.now();let latest={completed:0,total:expectedTiles},overview=null,lastActivity=startedAt,currentPhase='idle',currentError=null,selectedMode='all';
 const describe=()=>{
  const now=performance.now(),seconds=Math.max(0,Math.floor((now-startedAt)/1000)),elapsed=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
  const percent=currentPhase==='ready'?100:Math.min(99,Math.round(latest.completed/latest.total*100));
  const viewPercent=overview?Math.min(99,Math.round(overview.completed/overview.total*100)):null;
  if(timing)timing.textContent=currentPhase==='idle'?'Choose a route to begin.':currentPhase==='error'?`Loading interrupted · ${elapsed} elapsed`:selectedMode==='all'?`${percent}% · ${latest.completed.toLocaleString()} / ${latest.total.toLocaleString()} tiles · ${elapsed} elapsed${latest.decoderMode?` · ${latest.decoderMode}`:''}`:overview?(overview.completed===overview.total?`Finalizing · ${elapsed} elapsed`:`${viewPercent}% city view · ${elapsed} elapsed`):`${elapsed} elapsed · ${selectedMode==='whole'?'compact full-city view':'nearby area'}`;
  if(tip){const tips=['The release connects the Strip, Downtown, the airport, Palms and Rio.','New detail streams in as you cross into nearby neighborhoods.','Nearby city detail streams in as you move.','This release links major Las Vegas destinations and the areas between them.'];tip.textContent=tips[Math.floor(seconds/8)%tips.length];}
  if(currentPhase!=='scene')return;
  if(reload)reload.hidden=now-lastActivity<120000;
  if(selectedMode!=='all'){stage.textContent=(overview?(overview.completed===overview.total?'City view ready · preparing gameplay and graphics…':`Building city view · ${viewPercent}%`):(selectedMode==='whole'?'Loading the compact citywide view and nearby detailed area…':'Opening the nearby area. Detail will stream in as you travel…'))+(now-lastActivity>30000?' · Preparation is taking longer; loading continues.':'');return;}
  const phase=latest.completed===latest.total?'Finalizing city readiness':latest.phase==='download'?'Downloading world files':latest.phase==='decode'?'Decoding detailed geometry':latest.phase==='attach'?'Adding geometry to the world':'Loading detailed world geometry';
  const work=latest.phase==='decode'&&Number.isFinite(latest.workCompleted)&&Number.isFinite(latest.workTotal)&&latest.workTotal>0?` · current section ${Math.min(100,Math.round(latest.workCompleted/latest.workTotal*100))}%`:'';
  stage.textContent=`${phase}${latest.tile?` · ${latest.tile}`:''}${work}: ${latest.completed.toLocaleString()} / ${latest.total.toLocaleString()} tiles in the scene${now-lastActivity>30000?' · The current section is taking longer; loading continues.':''}`;
 };
 let resolveReady;
 const whenReady=new Promise(resolve=>{resolveReady=resolve;});
 window.JC_PRELOAD_READY=false;window.JC_STARTUP_SCENE=null;
 const progress=event=>{
  if(selectedMode!=='all')return;
  const v=event.detail;if(!Number.isSafeInteger(v?.completed)||!Number.isSafeInteger(v?.total)||v.total!==expectedTiles||v.completed<0||v.completed>v.total)return;
   // Attached-section progress can finish before prepareScene validates the
   // completed scene. Reserve 100% for the gate's accepted readiness result.
   latest=v;lastActivity=Number.isFinite(v.lastProgressAt)?v.lastProgressAt:performance.now();bar.max=v.total;bar.value=Math.min(v.completed,v.total*.99);if(progressFill?.style)progressFill.style.width=`${Math.min(99,Math.round(v.completed/v.total*100))}%`;
  if(currentPhase==='scene')describe();
 };
 window.addEventListener('jc:all-tiles-progress',progress);
 const overviewProgress=event=>{
  if(selectedMode==='all'||currentPhase!=='scene')return;
  const v=event.detail;if(!Number.isSafeInteger(v?.completed)||!Number.isSafeInteger(v?.total)||v.total<1||v.completed<0||v.completed>v.total||v.sections!==expectedTiles)return;
  overview=v;lastActivity=performance.now();const percent=Math.min(99,Math.round(v.completed/v.total*100));bar.max=100;bar.value=percent;
  if(panel.dataset)panel.dataset.progressState='determinate';if(progressFill?.style)progressFill.style.width=`${percent}%`;
  if(progressLabel)progressLabel.textContent=v.completed===v.total?'FINALIZING':'CITYWIDE VIEW';describe();
 };
 window.addEventListener('jc:whole-city-progress',overviewProgress);
 const gate=createStartupPreload({download:()=>download.start(true),skipDownload:true,expectedTiles,prepareScene,onState:state=>{
  currentPhase=state.phase;currentError=state.error||null;if(state.mode)selectedMode=state.mode;
  window.JC_STARTUP_PRELOAD_STATE={phase:state.phase,mode:state.mode||null,error:currentError?.message||null};
   window.JC_PRELOAD_READY=state.ready;if(state.scene)window.JC_STARTUP_SCENE=state.scene;retry.hidden=state.phase!=='error';
   if(panel.dataset)panel.dataset.loadingMode=state.mode||'';
  if(options)options.hidden=state.phase==='scene'||state.phase==='download'||state.ready;
  if(bar){bar.hidden=false;if(state.mode==='all'){bar.max=expectedTiles;bar.value=latest.completed;}else if(state.phase==='scene')bar.removeAttribute?.('value');else if(state.ready)bar.value=bar.max;}
  panel.setAttribute('aria-busy',String(state.phase==='scene'||state.phase==='download'));
   if(bar)bar.hidden=state.phase==='idle'||state.phase==='ready'||state.phase==='error';
   if(progressVisual)progressVisual.hidden=state.phase!=='scene'&&state.phase!=='download';
  if(progressLabel)progressLabel.textContent=state.phase==='download'?'CITY FILES':state.phase==='scene'?state.mode==='all'?'CITY SECTION GEOMETRY':state.mode==='whole'?'CITYWIDE VIEW':'CONNECTED CORRIDOR':state.phase==='ready'?'READY':'WORLD STATUS';
  stage.textContent=state.phase==='download'?'Saving and verifying city files on this device...':state.phase==='scene'?state.mode==='all'?'Loading every detailed city tile into the world...':state.mode==='whole'?'Loading the compact citywide view and nearby detailed area...':'Preparing solid ground and buildings from Fremont Street to the airport, Rio and Palms...':state.phase==='error'?`${state.error.message} Your loaded tiles are kept. Choose an option to retry or switch modes.`:state.phase==='ready'?`${state.mode==='all'?'Entire detailed world':state.mode==='whole'?'Compact full-city view':'Connected corridor'} ready`:'Choose a city loading option.';
  if(reload)reload.hidden=state.phase!=='error'||!/context|graphics device|WebGL/i.test(currentError?.message||'');
  if(state.phase==='scene'){lastActivity=performance.now();if(state.mode!=='all'&&window.JC_WHOLE_CITY_PROGRESS)overviewProgress({detail:window.JC_WHOLE_CITY_PROGRESS});else describe();}
  else if(state.phase==='error')describe();
  if(state.ready){bar.value=bar.max;if(progressFill?.style)progressFill.style.width='100%';clearInterval(timer);window.removeEventListener('jc:all-tiles-progress',progress);window.removeEventListener('jc:whole-city-progress',overviewProgress);panel.remove();resolveReady({saved:state.saved,scene:state.scene,mode:state.mode});window.dispatchEvent(new Event('jc:startup-preload-ready'));}
 }});
 const timer=setInterval(describe,1000);window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
 gate.whenReady=whenReady;
 const begin=_mode=>{const mode='streamed';selectedMode=mode;latest={completed:0,total:expectedTiles};overview=null;if(panel.dataset){panel.dataset.loadingMode=mode;panel.dataset.progressState='indeterminate';}if(progressVisual)progressVisual.hidden=false;if(progressFill?.style)progressFill.style.width='0%';if(options)options.hidden=true;retry.hidden=true;if(bar){bar.hidden=false;bar.max=mode==='all'?expectedTiles:1;bar.value=0;}if(progressLabel)progressLabel.textContent=mode==='all'?'CITY SECTION GEOMETRY':mode==='whole'?'CITYWIDE VIEW':'CONNECTED CORRIDOR';gate.start(mode).catch(()=>{});};
 for(const button of modeButtons)button.addEventListener('click',()=>begin(button.dataset.mode));
 retry.onclick=()=>begin(selectedMode);
 if(reload)reload.onclick=()=>location.reload();
 // Phones enter the nearby district first. A saved desktop full-world setting
 // must not silently allocate the entire detailed city on a phone.
 const launchQuery=new URLSearchParams(globalThis.location?.search||'');
 const mobile=launchQuery.get('quality')==='mobile'||!!globalThis.matchMedia?.('(pointer:coarse), (max-width:800px)').matches||Number(globalThis.navigator?.maxTouchPoints)>1;
 // Direct Play links take the fastest route on every device. A remembered
 // full-city preference should not turn the launch into a long render gate.
 const cityMode='streamed';
 if(launchQuery.get('play')==='1'||launchQuery.get('fullWorld')==='1'){
  selectedMode=cityMode;
  stage.textContent='Opening Las Vegas with nearby detail.';
  begin(selectedMode);
 }
 return gate;
}
