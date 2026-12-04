import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tileLoadCost,cityLoadLimits,admitCityTile} from '../city-load-budget.js';
import {createStartupPreload} from '../startup-preload.js';
const cost=tileLoadCost({accessors:[{count:10,type:'VEC3',componentType:5123,extras:{jcEncoding:'position16'}},{count:10,type:'SCALAR',componentType:5123}],materials:[{},{}],nodes:[{},{}],meshes:[{primitives:[{},{}]}]});
assert.deepEqual(cost,{bytes:140,materials:2,objects:4});
assert.ok(cityLoadLimits(true,8).bytes<cityLoadLimits(false,8).bytes);assert.deepEqual(cityLoadLimits(false,2),cityLoadLimits(true,8));
admitCityTile({bytes:0,materials:0,objects:0},cost,cityLoadLimits(true,2));
for(const key of ['bytes','materials','objects']){const used={bytes:0,materials:0,objects:0},limits=cityLoadLimits(true,2);used[key]=limits[key];assert.throws(()=>admitCityTile(used,cost,limits),e=>e.code==='CITY_MEMORY_BUDGET');}
const engine=readFileSync('map-engine-mobile.js','utf8');assert.ok(engine.indexOf('admitCityTile(allDetailUsage')<engine.indexOf('const textures=await Promise.all'),'rejects excess before texture and material allocation');
const listed=JSON.parse(readFileSync('scripts/public-assets.json','utf8'));for(const file of ['vehicles/traffic-car-36view-v1.webp','vehicles/metallic-clearcoat-v1.webp']){assert.ok(listed.includes(file),'runtime vehicle texture shipped');assert.ok(readFileSync(file).length>0);}
const startup=readFileSync('startup-preload.js','utf8');assert.match(startup,/skipDownload:true/,'offline download does not block play');
const modes=[];const preload=createStartupPreload({skipDownload:true,download:()=>{throw Error('Unexpected blocking offline download');},prepareScene:async mode=>{modes.push(mode);return {mode,completed:1225,total:1225};}});
await preload.start();assert.deepEqual(modes,['all'],'the startup API defaults to all details while preserving explicit mode selection');
assert.match(engine,/if\(\/\^assets\\\/imagery[\s\S]*?return overviewFallback\.get\(\)/,'missing packaged aerial imagery uses the shared local overview');
console.log('PASS geometry accounting, device limits, pre-allocation rejection, packaged vehicle textures, full-world startup default, local imagery default');
