import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {replyOfflineNpcDialogue} from '../npc-local-dialogue.js';
import {requestNpcDialogue} from '../npc-dialogue.js';

const npc={name:'Mara',neighborhood:'Old Harbor',task:{label:'checking the market'},witnessMemory:{entries:[{text:'I saw a red truck leave the market.'}]}};
const prayerNpc={...npc,helpRequest:{objective:'Heal Mara',text:'I am hurt and need healing.',prayerText:'Jesus, it is Mara. I am hurt and need healing after the traffic accident. Please protect me and guide JC to bring first aid. Amen.'}};
assert.equal(replyOfflineNpcDialogue(prayerNpc,'What are you praying?').reply,prayerNpc.helpRequest.prayerText,'offline NPC dialogue can deliver the detailed personal prayer');
assert.match(replyOfflineNpcDialogue(npc,'',{greeting:true}).reply,/Mara here/);
assert.match(replyOfflineNpcDialogue(npc,'What did you see?').reply,/red truck/);
assert.match(replyOfflineNpcDialogue(npc,'What are you doing?').reply,/checking the market/);
assert.match(replyOfflineNpcDialogue(npc,'Where are you?').reply,/Old Harbor/);
assert.match(replyOfflineNpcDialogue({name:'Mara'},'What happened?').reply,/won’t guess/);
assert.equal(replyOfflineNpcDialogue(npc,'Can I get in your car?').actionIntent,'none');
assert.equal(replyOfflineNpcDialogue({...npc,vehicle:{type:'car'}},'Can I get a ride?').actionIntent,'get_in_car');
assert.equal(replyOfflineNpcDialogue({...npc,vehicle:{type:'car'},inVehicle:true},'Can I get a ride?').actionIntent,'none');

const sensoryNpc = {
  ...npc,
  currentScent: 'smoke nearby',
  witnessMemory: {entries: [
    {sense: 'hearing', text: 'I heard a crash around the corner.', at: Date.now()},
    {kind: 'rumor', witnessType: 'hearsay', text: 'I saw Satan cause the crash.', at: Date.now()},
  ]},
};
assert.match(replyOfflineNpcDialogue(sensoryNpc, 'What did you hear?').reply, /^I heard a crash/);
assert.match(replyOfflineNpcDialogue(sensoryNpc, 'What do you smell?').reply, /^I smell smoke nearby/);
assert.match(replyOfflineNpcDialogue(sensoryNpc, 'What did you see?').reply, /^I didn’t see enough/);
assert.match(replyOfflineNpcDialogue(sensoryNpc, 'How do you feel?').reply, /^I’m feeling /);
assert.match(replyOfflineNpcDialogue(sensoryNpc, 'Why are you doing that?').reply, /^I smell smoke/);

const originalFetch=globalThis.fetch;
try {
  globalThis.fetch=async()=>{throw new TypeError('network down');};
  assert.equal((await requestNpcDialogue(npc,[],{message:'Where are you?'})).offline,true);
  globalThis.fetch=async()=>new Response(JSON.stringify({error:'provider unavailable'}),{status:503,headers:{'content-type':'application/json'}});
  assert.equal((await requestNpcDialogue(npc,[],{message:'What are you doing?'})).offline,true);
  globalThis.fetch=async(_url, options)=>{
    const payload = JSON.parse(options.body);
    assert.equal(payload.npc.mind.senses.hearing, 'I heard a crash around the corner.');
    assert.equal(payload.npc.mind.senses.sight, null);
    assert.equal(payload.npc.mind.senses.scent, 'smoke nearby');
    assert.equal(payload.npc.witnessMemories.at(-1).secondhand, true);
    return new Response(JSON.stringify({reply:'I am doing well.',actionIntent:'none',truthStatus:'truth'}),{status:200,headers:{'content-type':'application/json'}});
  };
  assert.equal((await requestNpcDialogue(sensoryNpc,[],{message:'Hi'})).offline,undefined);
  const controller=new AbortController();controller.abort();
  await assert.rejects(requestNpcDialogue(npc,[],{message:'Hi',signal:controller.signal}));
} finally {globalThis.fetch=originalFetch;}

const conversation=await readFile(new URL('../npc-conversation.js',import.meta.url),'utf8');
assert.match(conversation,/LOCAL STORY MODE/);
assert.match(conversation,/aria-live/);
console.log('NPC local dialogue fallback checks passed');
