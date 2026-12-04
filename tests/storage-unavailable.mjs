import assert from 'node:assert/strict';
import {createNpcMemoryStore} from '../npc-memory.js';
import {createPopulation} from '../npc-population.js';
import {createAfterlifeLedger} from '../afterlife-ledger.js';
import {createSinCityBalance} from '../sin-city-balance.js';

function exercise(storage){
 const memory=createNpcMemoryStore(storage),npc={id:'denied-store',name:'Visitor',faction:'civilian'};
 memory.remember(npc,{text:'I saw JC restore the street.'});
 assert.equal(memory.size,1);
 assert.equal(memory.summary(npc.id)[0],'I saw JC restore the street.');
 const population=createPopulation(storage),resident=population.forSlot(0,0,0);
 population.remember(resident,'rescue');population.flush();
 assert.equal(resident.lifeMemory.trust,1);
 assert.equal(resident.lifeMemory.memories.at(-1).type,'rescue');
 const ledger=createAfterlifeLedger(storage);
 ledger.recordDeath({victim:{name:'Visitor',faction:'civilian'}});
 assert.equal(ledger.read().waitingHeaven,1);
 assert.equal(ledger.openGate().admitted,1);
 const balance=createSinCityBalance(storage);balance.record('good',3);
 assert.equal(balance.read().value,53);
}
const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
try{
 Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new DOMException('Browser storage is disabled.','SecurityError');}});
 exercise();
 exercise(null);
 exercise({getItem(){throw new DOMException('Read denied','SecurityError');},setItem(){throw new DOMException('Write denied','QuotaExceededError');}});
}finally{
 if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor);else delete globalThis.localStorage;
}
console.log('PASS disabled localStorage, denied reads/writes and explicit no-storage preserve NPC memories, population, afterlife and city balance in memory.');
