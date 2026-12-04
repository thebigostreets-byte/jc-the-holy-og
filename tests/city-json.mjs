import assert from 'node:assert/strict';
import {decodeCityJson} from '../city-json.js';
const bytes=new TextEncoder().encode(JSON.stringify({nodes:[{name:'Strip',translation:[1,130,-1]}]}));
let terminated=0,posted=0;
class WorkerMock {
 constructor(url,options){assert.ok(url.pathname.endsWith('city-json-worker.js'));assert.equal(options.type,'module');}
 postMessage(input,transfer){posted++;assert.notEqual(input.buffer,bytes.buffer,'source GLB bytes remain owned by renderer');assert.equal(transfer[0],input.buffer);queueMicrotask(()=>this.onmessage({data:{value:JSON.parse(new TextDecoder().decode(input))}}));}
 terminate(){terminated++;}
}
assert.deepEqual(await decodeCityJson(bytes,{WorkerClass:WorkerMock,limit:1}),{nodes:[{name:'Strip',translation:[1,130,-1]}]});
assert.equal(posted,1);assert.equal(terminated,1);
assert.deepEqual(await decodeCityJson(bytes,{WorkerClass:null}),{nodes:[{name:'Strip',translation:[1,130,-1]}]});
class FailedWorker extends WorkerMock {postMessage(){queueMicrotask(()=>this.onerror({message:'decode failed'}));}}
for(const WorkerClass of [
 FailedWorker,
 class extends WorkerMock {postMessage(){throw Error('transfer failed');}},
 class extends WorkerMock {postMessage(){queueMicrotask(()=>this.onmessageerror({}));}}
]){
 assert.deepEqual(await decodeCityJson(bytes,{WorkerClass,limit:1}),{nodes:[{name:'Strip',translation:[1,130,-1]}]});
}
class InvalidJson extends WorkerMock {postMessage(){queueMicrotask(()=>this.onmessage({data:{error:'invalid JSON'}}));}}
await assert.rejects(decodeCityJson(bytes,{WorkerClass:InvalidJson,limit:1}),/invalid JSON/);
assert.equal(terminated,5);
console.log('PASS: large JSON delegated to worker, GLB retained, workers terminated after success/failure, compatible small-data fallback.');
