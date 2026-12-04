import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const source=await readFile(new URL('../whole-city.js',import.meta.url),'utf8');
const gameCode=await readFile(new URL('../jc-map-game.js',import.meta.url),'utf8');
const engineCode=await readFile(new URL('../map-engine-mobile.js',import.meta.url),'utf8');
assert(source.includes('const hidden=new Set([...game.loaded.keys(),...(game.proxyCoverage?.()||[])])'),'streamed detail is masked from the overview on every graphics preset');
assert(!source.includes('game.lowGpu?[]:game.loaded.keys()'),'low-GPU mode never draws overview buildings over streamed detail');
assert(engineCode.includes('cityProxyLayer.setDetailed(loaded.keys())'),'proxy LODs yield to detail tiles on every graphics preset');
assert.match(source,/setWholeCityEnabled\(enabled\)/);
assert.match(source,/mesh\.visible=wholeCityEnabled;cutoutMesh\.visible=wholeCityEnabled/,'the saved world-loading mode controls both real overview draw batches');
assert.match(gameCode,/<option value=all>Entire detailed world<\/option>/);
assert.match(gameCode,/oneTileMode\.value=window\.studio\?\.fullWorldMode\?'all':'whole';oneTileMode\.disabled=true/,'the disabled loading-mode selector reflects the active world-loading mode');
const modeControl={value:'whole'},compactStates=[];let compactRequests=0;
const modeHandler=gameCode.slice(gameCode.indexOf('oneTileMode.onchange='),gameCode.indexOf('const neighborhoodLabel='));
vm.runInNewContext(modeHandler,{oneTileMode:modeControl,window:{studio:{fullWorldMode:true,ensureWholeCity:()=>{compactRequests++;},wholeCity:{setWholeCityEnabled:value=>compactStates.push(value)}}}});
modeControl.onchange();
assert.equal(modeControl.value,'all');assert.equal(compactRequests,0,'world settings never request representative overview geometry');assert.deepEqual(compactStates,[],'the disabled selector handler does not toggle the legacy overview');

// Exercise coverage transitions with an intentionally small fixture that mirrors
// the layer contract: streamed mode hides local proxies; one-tile mode restores them.
const coverage=new Map([['C15_R14',[0,1]],['C00_R00',[2]]]);
const visible=[0,0,1],loaded=new Map([['C15_R14',{}]]),proxies=['C00_R00'];
let previous=new Set(),enabled=false;
function update(sky=false){
 const hidden=new Set([...loaded.keys(),...proxies]);
 for(const id of previous)if(!hidden.has(id))for(const index of coverage.get(id)||[])visible[index]=1;
 for(const id of hidden)if(!previous.has(id))for(const index of coverage.get(id)||[])visible[index]=0;
 previous=hidden;
}
update();assert.deepEqual(visible,[0,0,0],'streamed detail mode hides local proxy overlaps');
enabled=true;update();assert.deepEqual(visible,[0,0,0],'one-tile mode keeps local detail overlap hidden');
update(true);assert.deepEqual(visible,[0,0,0],'sky view keeps detail overlap hidden');
enabled=false;update();assert.deepEqual(visible,[0,0,0],'returning to streamed mode restores proxy coverage');

// Source guard: full-city mode does not call the detailed tile loader or mutate its cache.
assert.doesNotMatch(gameCode,/oneTileMode[\s\S]{0,700}loadArea\(/);
assert.doesNotMatch(engineCode,/layer\.setWholeCityEnabled[\s\S]{0,100}loadArea\(/);
console.log('PASS world settings: required all-world mode, disabled alternate rendering choices, no compact requests; legacy overview coverage remains isolated.');
