import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync('map-engine-mobile.js','utf8');
const entry=source.slice(source.indexOf('function animate(t){'),source.indexOf('window.studio={'));
const queue=[],resolutionSamples=[];let frames=0,traffic=0,ticks=0,recovery=0,fail=false;
const context={previousPaint:null,updateRenderResolution:(time,active)=>resolutionSamples.push({time,active}),imageBackdrop:{update(){}},contextLost:false,releaseMonitor:{frame(){}},renderer:{},loaded:new Map(),buildings:new Map(),particles:[],requestAnimationFrame:fn=>queue.push(fn),document:{hidden:false,body:{classList:{contains:()=>true}}},last:0,renderPacer:{ready:()=>true,reset(){}},mobileMap:true,startInPlay:true,controls:{update(){}},tick:()=>ticks++,streamingTick(){},updateFlightVisibility(){},console:{error(){}},window:{JC_PLAYER_READY:true,JC_MAP_PLAYING:true,JC_WORLD_SCALE:1,jcLoadingRecovery:()=>recovery++,studio:{traffic:{update:()=>traffic++},renderFrame(){if(fail)throw Error('test render failure');frames++;}}}};
vm.runInNewContext(entry,context);
assert.equal(queue.length,1,'startup schedules first frame');
function step(t){assert.equal(queue.length,1,'exactly one pending frame');queue.shift()(t);assert.equal(queue.length,1,'one successor scheduled');}
step(1);
assert.equal(frames,0,'play waits for the loading gate before the first GPU render');
assert.equal(ticks,0,'play does not simulate the city behind the opaque loading screen');
context.startInPlay=false;step(2);
assert.equal(frames,1,'editor preview can render without a gameplay preload gate');
context.startInPlay=true;context.window.JC_FULL_WORLD_LOADING=true;step(3);
assert.equal(frames,1,'world preparation leaves existing GPU resources idle');
context.window.JC_PRELOAD_READY=true;context.window.JC_FULL_WORLD_LOADING=false;frames=0;
for(let i=1;i<=600;i++)step(i*16);
assert.equal(frames,600,'renders continue for 600 ticks without multiplying callbacks');
context.startInPlay=false;context.window.JC_PRELOAD_READY=false;
context.window.studio.liveReflections={preparing:true,update(){}};
const beforePreparation={frames,traffic,ticks};step(9610);
assert.equal(frames,beforePreparation.frames,'editor URL without play=1 cannot render over pending reflection shader compilation');
assert.equal(traffic,beforePreparation.traffic,'editor preparation holds traffic updates');assert.equal(ticks,beforePreparation.ticks,'editor preparation holds city simulation');assert.equal(context.last,9610,'preparation does not accumulate a large resume delta');
context.window.studio.liveReflections.preparing=false;step(9630);
assert.equal(frames,beforePreparation.frames+1,'editor rendering resumes when asynchronous shader readiness settles');assert.equal(traffic,beforePreparation.traffic+1);assert.equal(ticks,beforePreparation.ticks+1);
context.startInPlay=true;context.window.JC_PRELOAD_READY=true;
context.window.JC_WORLD_SCALE=0;const before={traffic,ticks,frames};step(10000);
assert.equal(traffic,before.traffic,'traffic pauses');assert.equal(ticks,before.ticks,'world pauses');assert.equal(frames,before.frames+1,'paused scene remains rendered');
context.document.hidden=true;step(10100);assert.equal(frames,before.frames+1,'hidden tab does no render');
context.document.hidden=false;context.window.JC_WORLD_SCALE=1;fail=true;step(10200);assert.equal(recovery,1,'render failure gives recovery UI');
context.contextLost=true;step(10208);assert.equal(frames,before.frames+1,'lost graphics context pauses rendering');context.contextLost=false;
fail=false;step(10216);assert.equal(context.window.JC_RENDER_HEALTH.error,null,'next good frame recovers');assert.equal(traffic,before.traffic+2,'simulation resumes');
console.log('PASS actual frame entry: kickoff, 600 steady frames, pause, hidden tab, error recovery and resume');

// At 30 Hz the simulation must receive the time spent on skipped display ticks.
// Otherwise traffic/debris move at half speed on a 60 Hz display.
const pacedDeltas=[];let pacedCalls=0;
context.last=20000;
context.tick=dt=>pacedDeltas.push(dt);
context.renderPacer.ready=()=>++pacedCalls%2===0;
step(20016);step(20032);
assert.deepEqual(pacedDeltas,[.032],'paced simulation includes both display intervals');
assert.deepEqual(resolutionSamples.slice(-2),[{time:10216,active:true},{time:20032,active:true}],'resolution samples follow actual paint cadence');
context.window.JC_RELEASE_PAUSED=true;step(20048);step(20064);
assert.deepEqual(resolutionSamples.at(-1),{time:20064,active:false},'paused paint does not count toward adaptation');
console.log('PASS paced city simulation retains elapsed time across skipped display ticks');

const game=readFileSync('jc-map-game.js','utf8');
const settings=game.slice(game.indexOf('function setSettingsOpen(open){'),game.indexOf("hud.querySelector('#jcSettings').onclick"));
let opened=false,resets=0,stops=0,suspensions=0;
const pauseContext={standardController:{suspend:()=>suspensions++},settingsPanel:{classList:{toggle:(_name,value)=>opened=value}},resetInput:()=>resets++,velocity:{set:()=>stops++},window:{},last:0,performance:{now:()=>123},hud:{querySelector:()=>({focus(){}})}};
vm.runInNewContext(settings+';setSettingsOpen(true)',pauseContext);
assert.equal(suspensions,1,'opening settings rearms held gamepad controls');assert.equal(opened,true);assert.equal(pauseContext.window.JC_WORLD_SCALE,0);assert.equal(resets,1);assert.equal(stops,1);
vm.runInNewContext('setSettingsOpen(false)',pauseContext);
assert.equal(opened,false);assert.equal(pauseContext.window.JC_WORLD_SCALE,1);assert.equal(resets,2);assert.equal(pauseContext.last,123);
console.log('PASS settings pause/resume clears held input and velocity, resets clock and restores simulation');
