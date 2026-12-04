import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {preloadWorldTiles,ensureWorldProgress} from '../world-preload.js';

const sections=Array.from({length:31},(_,i)=>({id:`tile-${i}`}));
let active=0,peak=0;const seen=[],progress=[];
const result=await preloadWorldTiles(sections,{concurrency:3,loadTile:async section=>{
 active++;peak=Math.max(peak,active);await new Promise(resolve=>setTimeout(resolve,1));seen.push(section.id);active--;
},onProgress:value=>progress.push(value)});
assert.deepEqual(result,{completed:31,total:31});
assert.equal(new Set(seen).size,31,'the whole world is loaded exactly once');
assert.equal(peak,3,'download concurrency stays bounded');
assert.equal(progress.length,31);assert.equal(progress.at(-1).completed,31);
const engine=await readFile(new URL('../map-engine-mobile.js',import.meta.url),'utf8'),page=await readFile(new URL('../map.html',import.meta.url),'utf8');
assert.match(engine,/jc-vegas-world-tiles-v1/,'world tiles persist in the browser cache');
assert.match(engine,/await cache\.match\(request\)/,'a returning player skips already saved tile downloads');
assert.match(engine,/preloadWorldTiles\(sections\.filter\(section=>available\(section\.uri\)\)/,'startup visits all packaged city tiles');
assert.match(engine,/loadPrimary:\(\)=>loadPrimaryWithRetry\(async attempt=>\{await loadArea\('C15_R14',0\)/,'the nearby Strip tile retries transient errors before it becomes the play gate');assert.match(engine,/deferOverview:true/,'the overview stays independent from the initial playable map load');assert.match(engine,/window\.studio\.ready=cityStartup\.ready\.then\(primary=>primary\)/,'the playable loop starts on the Strip tile');assert.doesNotMatch(engine,/void cityStartup\.ensureOverview\(\)/,'ordinary play avoids full-city decode work');assert.match(engine,/window\.studio\.ensureWholeCity=\(\)=>cityStartup\.ensureOverview\(\)/,'sky view can still build the complete map when requested');assert.match(engine,/Building full-city overview/,'overview progress is visible while it loads');
assert.match(engine,/\$\('saveWorld'\)\.onclick=\(\)=>preloadWholeWorld\(\)/,'offline full-city download requires an explicit action');
assert.match(page,/id="saveWorld"/,'editor offers optional offline download');
assert.match(page,/id="worldProgress"/,'offline download has determinate progress');
console.log('PASS: full-world download reports real tile progress with bounded concurrency.');

class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.hidden=false;this.style={};this.value=0;this.textContent='';this.parentElement=null;}
 append(child){child.parentElement=this;this.children.push(child);}
 setAttribute(name,value){this[name]=value;}
 querySelector(){return null;}
}
const overlay=new Element('div'),ids=new Map([['loading',overlay]]);
const fakeDocument={getElementById:id=>ids.get(id)||null,createElement:tag=>{
 const node=new Element(tag);
 Object.defineProperty(node,'id',{set(value){this._id=value;ids.set(value,this);},get(){return this._id;}});
 return node;
}};
const recovered=ensureWorldProgress(fakeDocument,1225);
assert.equal(recovered.overlay,overlay);
assert.equal(recovered.progress.tagName,'progress','missing bar is recreated instead of throwing on null.hidden');
assert.equal(recovered.progress.max,1225);
assert.equal(recovered.progress.getAttribute?.('aria-label')||recovered.progress['aria-label'],'City tile download progress');
assert.ok(recovered.label,'missing loading label is recreated too');
assert.equal(ensureWorldProgress(fakeDocument,1225).progress,recovered.progress,'repeated setup reuses existing controls');
assert.throws(()=>ensureWorldProgress({getElementById:()=>null},1225),/download panel is unavailable/);
console.log('PASS: download UI recovers when loading markup omits the progress bar or label.');
