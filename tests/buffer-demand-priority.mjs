import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPrefetchCache,cityBufferProfile} from '../predictive-streaming.js';
const started=[],releases=new Map();
const cache=createPrefetchCache(key=>{started.push(key);return new Promise(resolve=>releases.set(key,resolve));},{maxConcurrent:1,maxQueued:2,maxBytes:8});
cache.setPlan(['warm','urgent']);
const first=cache.get('blocking');await new Promise(r=>setTimeout(r,0));
const warm=cache.prefetch('warm');const urgent=cache.get('urgent');
releases.get('blocking')(new Uint8Array(1));await first;await new Promise(r=>setTimeout(r,0));
assert.deepEqual(started,['blocking','urgent'],'interactive demand outranks earlier route speculation');
releases.get('urgent')(new Uint8Array(1));await urgent;await new Promise(r=>setTimeout(r,0));
releases.get('warm')(new Uint8Array(1));await warm;
const hold=createPrefetchCache(()=>new Promise(()=>{}),{maxConcurrent:1,maxQueued:2});
void hold.prefetch('active');await new Promise(r=>setTimeout(r,0));void hold.prefetch('queued1');void hold.prefetch('queued2');
assert.equal(await hold.prefetch('overflow'),false);assert.equal(hold.stats().queued,2);
const small=cityBufferProfile({memory:2}),large=cityBufferProfile({memory:8}),mobile=cityBufferProfile({mobile:true,memory:4});
assert.equal(small.maxBytes,12*1024*1024);assert.equal(large.maxBytes,128*1024*1024);assert.equal(large.maxConcurrent,6);assert.equal(mobile.maxConcurrent,2);
assert.equal(mobile.depth,20,'mobile prefetches a longer compressed route buffer without increasing concurrent work');
assert.equal(cityBufferProfile({connection:{saveData:true}}).depth,0);
const source=readFileSync('map-engine-mobile.js','utf8');
const transport=source.slice(source.indexOf('function bufferedTransport('),source.indexOf('const prefetchedBytes=',source.indexOf('function bufferedTransport(')));
assert(transport.includes("fetchBytes(name+'.br',signal)"));assert(!transport.includes('decodeCityTile'),'speculation retains compressed bytes and never invokes decoder');
assert(source.includes('async function bytes(name)'));assert(source.includes('prefetchedBytes.get(name);return'));
console.log('PASS demand priority reproduction, bounded queue, device-aware compressed budgets and deferred tile decoding.');

// A current/landing tile may already be queued as speculative work. Promotion
// must preempt just as a brand-new demand does, without duplicate downloads.
const promotionStarts=[],promotionSignals=new Map();
const promotion=createPrefetchCache((key,signal)=>{
 promotionStarts.push(key);promotionSignals.set(key,signal);
 if(key==='unrelated')return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('preempted')),{once:true}));
 return Promise.resolve(new Uint8Array([9]));
},{maxConcurrent:1});
const unrelated=promotion.prefetch('unrelated');
await new Promise(r=>setTimeout(r,0));
const queuedLanding=promotion.prefetch('landing');
const landing=promotion.get('landing');
assert.equal(promotionSignals.get('unrelated').aborted,true,'queued-to-demand promotion aborts unrelated speculation immediately');
assert.deepEqual([...await landing],[9]);
assert.equal(await unrelated,false);assert.equal(await queuedLanding,true);
await new Promise(r=>setTimeout(r,0));
assert.deepEqual(promotionStarts,['unrelated','landing'],'promoted demand shares one transport');
assert.equal(promotion.stats().active,0);assert.equal(promotion.stats().pending,0);assert.equal(promotion.stats().queued,0);
console.log('PASS queued landing tile promotion preempts blocked speculation without duplicate transport or leaked slots');

const retained=createPrefetchCache(async()=>new Uint8Array(4),{maxEntries:3});
await retained.prefetch('next');
await retained.prefetch('farther');
await retained.prefetch('behind');
retained.setPlan(['next','farther'],key=>key==='behind');
assert.deepEqual(['next','farther','behind'].map(retained.has),[true,true,false]);
await retained.get('next');
await retained.get('farther');
assert.equal(retained.stats().hits,2,'crossing a boundary preserves the next two warmed route tiles');
