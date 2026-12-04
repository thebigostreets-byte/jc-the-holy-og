import assert from 'node:assert/strict';
import {validateCheckpoint,readCheckpoint,writeCheckpoint,CHECKPOINT_KEY,CHECKPOINT_BACKUP,releasePauseState} from '../release-state.js';
const data={version:1,position:{x:12,y:23,z:34},faction:'jc',grace:95,lights:[0,2,2,99,-1],ability:'heal',runTime:14,day:true,flying:false,heading:.5};
const values=new Map(),storage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};
assert.deepEqual(validateCheckpoint(data).lights,[0,2]);
for(const position of [{x:NaN,y:0,z:0},{x:18000,y:0,z:0},{x:0,y:Infinity,z:0},{x:'0',y:0,z:0}])assert.equal(validateCheckpoint({...data,position}),null);
assert.equal(validateCheckpoint({...data,version:2}),null);assert.equal(validateCheckpoint({...data,faction:'invalid'}),null);
assert.equal(writeCheckpoint(data,storage).ok,true);assert.equal(readCheckpoint(storage).recovered,false);
assert.equal(writeCheckpoint({...data,grace:25},storage).ok,true);assert.ok(values.has(CHECKPOINT_BACKUP));
const primary=values.get(CHECKPOINT_KEY),backup=values.get(CHECKPOINT_BACKUP);
assert.equal(writeCheckpoint({...data,grace:25},storage).ok,true);
assert.equal(values.get(CHECKPOINT_KEY),primary,'duplicate save retains the timestamp');
assert.equal(values.get(CHECKPOINT_BACKUP),backup,'duplicate save preserves the earlier recovery point');
values.set(CHECKPOINT_KEY,'broken');assert.equal(readCheckpoint(storage).recovered,true);assert.equal(readCheckpoint(storage).data.grace,95);
const oldBackup=values.get(CHECKPOINT_BACKUP);assert.equal(writeCheckpoint(data,storage).ok,true);assert.equal(values.get(CHECKPOINT_BACKUP),oldBackup,'corrupt primary never replaces valid backup');
assert.equal(writeCheckpoint(data,{getItem(){throw Error('disabled')}}).ok,false);
assert.equal(writeCheckpoint(data,{getItem:()=>null,setItem(){throw Error('quota')}}).ok,false);
assert.equal(releasePauseState({}),false);for(const key of ['menu','help','photo','hidden','blurred'])assert.equal(releasePauseState({[key]:true}),true);
assert.equal(readCheckpoint({getItem:()=>'{"version":1}'}),null);
const storageDescriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
try{
 Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new DOMException('Storage disabled','SecurityError');}});
 assert.equal(readCheckpoint(),null,'an unavailable storage getter must not break title initialization');
 assert.equal(writeCheckpoint(data).ok,false,'an unavailable storage getter returns a failed save');
}finally{if(storageDescriptor)Object.defineProperty(globalThis,'localStorage',storageDescriptor);else delete globalThis.localStorage;}
console.log('PASS checkpoint round trips, finite city positions, backup recovery, storage failure, schema and pause reasons');
