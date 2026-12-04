import assert from 'node:assert/strict';
import {loadFacadeImage,loadPhotoFacades,loadMobileFacades,loadProjectedFacade,facadeLoadingStats} from '../photo-facades.js';
import {Texture} from '../three.module.js';

const timers=new Map(),images=[];let serial=0,failDraw=false,disposed=0;
globalThis.matchMedia=()=>({matches:true});
globalThis.setTimeout=callback=>{const id=++serial;timers.set(id,callback);return id;};
globalThis.clearTimeout=id=>timers.delete(id);
globalThis.Image=class{
 width=1536;height=1024;
 set src(value){this.url=value;images.push(this);}
 removeAttribute(name){assert.equal(name,'src');this.cancelled=true;}
};
globalThis.document={createElement(){const canvas={width:0,height:0};canvas.getContext=()=>({drawImage(){if(failDraw)throw Error('Canvas allocation failed');},getImageData(){return {data:new Uint8ClampedArray(canvas.width*canvas.height*4)};},putImageData(){}});return canvas;}};
const flush=async()=>{for(let i=0;i<6;i++)await Promise.resolve();};

// The queue is bounded across ALL photographic loader types, with an end-to-end
// timeout that also bounds waiting in the queue.
const requests=[loadFacadeImage('queue-a'),loadPhotoFacades('queue-b'),loadProjectedFacade('queue-c'),loadMobileFacades()];
assert.equal(images.length,2);assert.equal(timers.size,4);assert.equal(facadeLoadingStats().queued,2);
assert.equal(loadFacadeImage('queue-a'),requests[0],'in-flight requests share one download and promise');
images[0].onload();assert.equal(images.length,3);images[1].onload();assert.equal(images.length,4);
images[2].onload();images[3].onload();await Promise.all(requests);
assert.equal(facadeLoadingStats().peak,2);assert.equal(facadeLoadingStats().active,0);assert.equal(timers.size,0);

// A transient failure retries once, without losing the shared caller.
let start=images.length;const transient=loadFacadeImage('transient');images[start].onerror();
assert.equal(images.length,start+2);assert(images[start].cancelled);images[start+1].onload();await transient;

// Both attempts fail: reject and evict, then allow a later caller to recover.
for(const [name,loader] of [['surface',loadFacadeImage],['atlas',loadPhotoFacades],['projected',loadProjectedFacade]]){
 start=images.length;const failed=loader('recover-'+name);const rejected=assert.rejects(failed,/unavailable/);
 images[start].onerror();images[start+1].onerror();await rejected;
 const recovered=loader('recover-'+name);assert.notEqual(recovered,failed);images.at(-1).onload();await recovered;
}

// A timeout must detach callbacks; even a saved late callback cannot allocate
// a texture or restart work after the end-to-end deadline.
start=images.length;const timed=loadPhotoFacades('timeout');const timedRejected=assert.rejects(timed,/timed out/);
const late=images[start].onload;[...timers.values()][0]();assert.equal(images[start].onload,null);assert(images[start].cancelled);
late();await timedRejected;
assert.equal(facadeLoadingStats().active,0);assert.equal(timers.size,0);

// Canvas failures reject and release the slot; no unhandled onload exception.
const previous=Texture.prototype.dispose;Texture.prototype.dispose=function(){disposed++;previous.call(this);};
try{
 // First texture was allocated before the glow canvas draw fails.
 let draws=0;const create=globalThis.document.createElement;
 globalThis.document.createElement=()=>{const canvas=create();const context=canvas.getContext();const draw=context.drawImage;context.drawImage=(...args)=>{if(++draws===2)throw Error('Canvas allocation failed');draw(...args);};canvas.getContext=()=>context;return canvas;};
 const broken=loadPhotoFacades('broken-canvas'),rejected=assert.rejects(broken,/Canvas allocation/);images.at(-1).onload();await rejected;
 assert.equal(disposed,1,'partial GPU texture allocation is disposed on processing failure');
 globalThis.document.createElement=create;
}finally{Texture.prototype.dispose=previous;}
await flush();assert.equal(facadeLoadingStats().active,0);assert.equal(facadeLoadingStats().queued,0);assert.equal(timers.size,0);
globalThis.matchMedia=()=>({matches:false});
start=images.length;
const desktop=Array.from({length:6},(_,i)=>loadFacadeImage('desktop-'+i));
assert.equal(images.length-start,4,'desktop requests are capped at four');
for(let i=start;i<images.length;i++)images[i].onload();
await Promise.all(desktop);assert.equal(facadeLoadingStats().peak,4);

// Offline failure is bounded by one overall deadline per caller, including
// queued requests, rather than eight seconds multiplied by the queue length.
const offline=Promise.allSettled(Array.from({length:12},(_,i)=>loadFacadeImage('offline-'+i)));
const deadlines=[...timers.values()];assert.equal(deadlines.length,12);
for(const expire of deadlines)expire();
assert((await offline).every(result=>result.status==='rejected'));
assert.equal(timers.size,0);assert.equal(facadeLoadingStats().queued,0);assert.equal(facadeLoadingStats().active,0);
console.log('PASS façade load recovery: shared promises, two-image mobile cap, bounded retries, retry after rejection, timeout cleanup, ignored late callbacks and partial texture disposal.');
