import assert from 'node:assert/strict';
import {default as worker} from '../worker/index.js';
import {allowNpcChat, clearNpcRateLimits, clearNpcReplyCache, deterministicNpcReply, estimateTokens, governPrompt, isSimpleMessage, npcCacheKey, scoreNpcComplexity, selectNpcRoute, selectRelevantMemories} from '../worker/npc-router.js';

assert.equal(scoreNpcComplexity({message:'Hello'}),0);
assert.match(deterministicNpcReply('hello'),/Hey|Hi|Evening|Hello/);
assert.doesNotMatch(deterministicNpcReply('hello',{id:'greeting-1',observedPlayer:{speakerVisible:true,identity:'JC the Holy OG',proximity:'right beside me'}}),/I can see you|meters away/);
assert.match(deterministicNpcReply('hello',{helpRequest:{text:'My partner is hurt and needs first aid.'},observedPlayer:{speakerVisible:true,identity:'JC the Holy OG'}}),/My partner is hurt and needs first aid/,'greetings acknowledge the NPCs exact outstanding need');
assert.ok(new Set(Array.from({length:12},(_,id)=>deterministicNpcReply('hello',{id}))).size>=4,'residents do not share a single canned greeting');
assert.match(deterministicNpcReply('how are you',{state:'calm',witnessMemories:['I saw Satan set a car on fire nearby.']}),/set a car on fire nearby/,'simple status replies reflect witnessed incidents');
assert.match(deterministicNpcReply('hello',{currentActivity:'working as a nurse near the community clinic'}),/working as a nurse near the community clinic/,'simple replies can explain the NPCs current purposeful action');
assert.match(deterministicNpcReply('what do you need?',{helpRequest:{objective:'Find Casey',text:'My brother is missing near the Strip; please help me find him.'}}),/Find Casey.*brother is missing/,'short need questions give the exact request and objective without an LLM');
assert.match(deterministicNpcReply('what are you doing?',{currentActivity:'checking the neighborhood after a fire'}),/checking the neighborhood after a fire/,'short activity questions are answered from the live NPC task');
assert.match(deterministicNpcReply('thanks'),/Of course|Anytime|welcome|Glad/);
assert.equal(deterministicNpcReply('Where is the airport?'), '');
assert.equal(isSimpleMessage('Where is the airport?'),false);
assert.deepEqual(['deterministic','cheap','mid','strong'],[0,21,46,76].map(score=>selectNpcRoute(score).tier));
assert.equal(selectNpcRoute(25).model,'openai/gpt-oss-20b','cheap tier no longer selects the retired llama-3.1-8b-instant model');
assert.equal(selectNpcRoute(60).model,'openai/gpt-oss-20b');
assert.equal(selectNpcRoute(90).model,'openai/gpt-oss-120b');
assert.equal(selectNpcRoute(90,{OPENAI_API_KEY:'server-test'}).provider,'openai');
assert.equal(selectNpcRoute(90,{OPENAI_API_KEY:'server-test'}).model,'gpt-5-mini','configured OpenAI dialogue uses a current bounded model');
assert.equal(selectNpcRoute(90,{NPC_PROVIDER_STRONG:'openai',NPC_MODEL_STRONG:'gpt-test'}).endpoint,'https://api.openai.com/v1/chat/completions');
clearNpcRateLimits();
const rateRequest=new Request('https://game.test/api/npc-chat',{headers:{'cf-connecting-ip':'198.51.100.10'}});
for(let i=0;i<30;i++)assert.equal(allowNpcChat(rateRequest,1000).allowed,true);
assert.deepEqual(allowNpcChat(rateRequest,1000),{allowed:false,retryAfter:60});

const memories=['JC once helped my neighbor find a lost dog.','We talked about the Bellagio fountain.','I saw JC hovering over the Strip.','I work late shifts near the airport.'];
const relevant=selectRelevantMemories('Did you see JC at the Strip fountain?',memories,3);
assert.equal(relevant.length,3);
assert.ok(relevant.includes(memories[2]));
assert.ok(relevant.includes(memories[1]));
assert.deepEqual(selectRelevantMemories('Tell me what happened to me.',[{type:'rescued',time:10}],3),['JC rescued me.']);
const baseCache={npc:{id:'one',witnessMemories:['saw JC fly'],personality:'calm'},message:'What happened?',memories:['memory one','memory two','memory three']};
assert.notEqual(npcCacheKey({...baseCache,route:{provider:'groq',model:'llama-3.1-8b-instant'}}),npcCacheKey({...baseCache,route:{provider:'openai',model:'gpt-test'}}));
assert.notEqual(npcCacheKey({...baseCache,npc:{...baseCache.npc,currentActivity:'working'}}),npcCacheKey({...baseCache,npc:{...baseCache.npc,currentActivity:'resting'}}),'cached replies separate different current actions');
const governed=governPrompt('NPC context '.repeat(2000),[{role:'user',content:'🪽'.repeat(5000)}],900);
assert.ok(estimateTokens(JSON.stringify(governed))<=900,'the serialized prompt must remain inside the selected input-token estimate budget');
assert.ok(governed.some(message=>message.role==='user'),'the current user turn survives trimming');

const originalFetch=globalThis.fetch;
let calls=[],mockContent='The airport is west of here.';
globalThis.fetch=async (url,options)=>{
  calls.push({url:String(url),body:JSON.parse(options.body)});
  return new Response(JSON.stringify({choices:[{message:{content:mockContent}}]}),{status:200,headers:{'content-type':'application/json'}});
};
const send=async(payload,env={})=>worker.fetch(new Request('https://game.test/api/npc-chat',{method:'POST',headers:{origin:'https://jc-the-holy-og.ill5299.chatgpt.site','content-type':'application/json'},body:JSON.stringify(payload)}),env);
try {
  clearNpcReplyCache();
  let response=await send({npc:{id:'npc-1',state:'calm'},greeting:true});
  assert.equal(response.status,200);
  assert.equal((await response.json()).route.tier,'deterministic');
  assert.equal(calls.length,0,'greetings must not call an LLM or require an API key');

  response=await send({npc:{id:'npc-need',name:'Rae',helpRequest:{type:'comfort',action:'talk',objective:'Talk with Rae',text:'I am frightened after the attack. Please stay and talk with me.'}},message:'What do you need?'});
  assert.equal(response.status,200);assert.match((await response.json()).reply,/Talk with Rae.*frightened after the attack/);
  assert.equal(calls.length,0,'short questions about the active need get a grounded deterministic response');

  const sensoryNpc = {
    id: 'npc-sensory',
    mind: {senses: {hearing: 'I heard a crash behind the wall.', scent: 'smoke nearby'}, feeling: 'uneasy'},
    witnessMemories: [{text: 'I saw JC cause the crash.', sense: 'sight', secondhand: true}],
  };
  const checkNpc = async (message, profile = sensoryNpc) => {
    const response = await send({npc: profile, message});
    assert.equal(response.status, 200);
    return response.json();
  };
  assert.match((await checkNpc('What did you hear?')).reply, /^I heard a crash/);
  assert.match((await checkNpc('What did you see?')).reply, /^I didn’t see enough/);
  assert.match((await checkNpc('What do you smell?')).reply, /^I smell smoke nearby/);
  assert.equal((await checkNpc('What do you smell?')).route.cached, true);
  const otherScent = {...sensoryNpc, mind: {...sensoryNpc.mind, senses: {...sensoryNpc.mind.senses, scent: 'burning rubber'}}};
  const changedScent = await checkNpc('What do you smell?', otherScent);
  assert.match(changedScent.reply, /burning rubber/);
  assert.equal(changedScent.route.cached, false);
  assert.equal(calls.length, 0, 'direct sensory questions are grounded without a remote model');

  const payload={npc:{id:'npc-1',name:'Maya',state:'calm',personality:'practical',memories,witnessMemories:['I saw JC near the Strip.','I heard the fountain turn on.','I saw JC hovering over the road.','A neighbor told me about a lost dog.']},history:[],message:'Where is the airport?',apiKey:'test-key'};
  response=await send(payload);
  assert.equal(response.status,200);
  let result=await response.json();
  assert.equal(result.route.tier,'strong','all non-deterministic conversations use the advanced model');
  assert.equal(calls.length,1);
  assert.equal(calls[0].body.model,'openai/gpt-oss-120b');
  assert.equal(calls[0].body.max_completion_tokens,300);
  assert.deepEqual(calls[0].body.response_format,{type:'json_object'});
  assert.ok(estimateTokens(JSON.stringify(calls[0].body.messages))<=1800);
  const system=calls[0].body.messages[0].content;
  assert.ok((system.match(/JC once helped|Bellagio fountain|hovering|late shifts/g)||[]).length<=6,'memory and witness excerpts are limited');

  response=await send(payload);
  assert.equal((await response.json()).route.cached,true);
  assert.equal(calls.length,1,'repeated identical dialogue should be served from the bounded short-lived cache');

  const changed={...payload,npc:{...payload.npc,observedPlayer:{identity:'JC the Holy OG',speakerVisible:true,proximity:'4 meters away',direction:'to my east',distanceMeters:4,state:'flying',appearance:'white hoodie'}}};
  response=await send(changed);
  assert.equal(response.status,200);
  assert.equal(calls.length,2,'a changed observed scene must not reuse the old reply');
  const sensoryPayload = {
    ...payload, npc: {...sensoryNpc, mind: {...sensoryNpc.mind, goal: '<test> check the area'}},
    message: 'Please explain what might have happened near the wall and why you think an eyewitness would be important.',
  };
  const sensoryResponse = await send(sensoryPayload);
  assert.equal(sensoryResponse.status, 200);
  const sensoryPrompt = calls.at(-1).body.messages[0].content;
  assert.match(sensoryPrompt, /Use sight for eyewitness claims/);
  assert.match(sensoryPrompt, /"hearing":"I heard a crash behind the wall\."/);
  assert.match(sensoryPrompt, /\[report\] I saw JC cause the crash/);
  assert.doesNotMatch(sensoryPrompt, /<test>/);

  const recognizedPrompt=calls.at(-2).body.messages[0].content;
  assert.match(recognizedPrompt,/The visible person and the conversation speaker are the same person/,'NPC prompt joins the player voice to the visible character');
  assert.match(recognizedPrompt,/JC the Holy OG/,'NPC prompt provides the player character identity');
  assert.doesNotMatch(recognizedPrompt,/4 meters away|to my east|\(4 meters\)/,'dialogue does not feed measurements to the character as lines to repeat');

  response=await send({npc:{id:'npc-prayer',name:'Rae',state:'afraid',helpRequest:{type:'comfort',action:'talk',objective:'Talk with Rae',text:'I am frightened after the attack. Please stay and talk with me.',urgency:2},currentActivity:'waiting for someone to listen'},message:'Please explain in detail what happened, why you are frightened, and whether I should stay and talk with you or do something else right now. I want to understand the specific thing you are asking for, including what happened in the neighborhood and what would make you feel safe.',apiKey:'test-key'});
  assert.equal(response.status,200);
  assert.match(calls.at(-1).body.messages[0].content,/Open help request:.*frightened after the attack/,'model prompt receives the exact open help request');
  assert.match(calls.at(-1).body.messages[0].content,/matching action the player can take/,'model is instructed to explain the matching response action');

  clearNpcReplyCache();
  response=await send({npc:{id:'npc-driver',name:'Cal',vehicle:{type:'sedan',color:'silver'},vehicleActionAvailable:true},message:'Get in your car.'});
  result=await response.json();assert.equal(result.actionIntent,'get_in_car','car dialogue returns an executable validated intent');
  response=await send({npc:{id:'npc-driver-blocked',name:'Cal',vehicle:{type:'walk'},vehicleActionAvailable:false},message:'Get in your car.'});
  result=await response.json();assert.equal(result.actionIntent,'none','an NPC without a car cannot claim a vehicle action');assert.match(result.reply,/can’t reach a drivable car/);

  mockContent=JSON.stringify({reply:'No, I did not see that happen.',truthStatus:'lie',actionIntent:'none'});
  clearNpcReplyCache();
  response=await send({...payload,message:'Did you see me damage a building yesterday?' });
  result=await response.json();assert.equal(result.truthStatus,'lie','NPC response carries structured deception metadata');
  response=await send({...payload,message:'Did you see me damage a building yesterday?' });
  result=await response.json();assert.equal(result.truthStatus,'lie','cached NPC dialogue retains truth status');
  mockContent='The airport is west of here.';
  const long='Help me plan a difficult mission, remember our promise, decide whether to forgive the family, and explain what could happen if we save the neighborhood after the unexpected attack. '.repeat(4);
  response=await send({...payload,message:long},{NPC_PROVIDER_STRONG:'openai',NPC_MODEL_STRONG:'gpt-test',OPENAI_API_KEY:'server-test'});
  assert.equal(response.status,200);
  assert.equal(calls.at(-1).url,'https://api.openai.com/v1/chat/completions');
  assert.equal(calls.at(-1).body.model,'gpt-test');
  assert.ok(calls.at(-1).body.max_completion_tokens<=300);

  clearNpcReplyCache();calls=[];let fallbackAttempts=0;
  globalThis.fetch=async(url,options)=>{calls.push(JSON.parse(options.body));if(++fallbackAttempts===1)return new Response(JSON.stringify({error:{message:'model not found'}}),{status:404,headers:{'content-type':'application/json'}});return new Response(JSON.stringify({choices:[{message:{content:'I know a nearby route.'}}]}),{status:200,headers:{'content-type':'application/json'}});};
  response=await send({...payload,npc:{...payload.npc,id:'npc-fallback'},message:'Where is the airport?'},{NPC_MODEL_STRONG:'retired-groq-model',GROQ_API_KEY:'server-test'});
  assert.equal(response.status,200,'an unavailable configured Groq model retries on the supported fallback');
  assert.equal(calls.length,2);assert.equal(calls[0].model,'retired-groq-model');assert.equal(calls[1].model,'openai/gpt-oss-20b');
  assert.equal(calls[1].max_completion_tokens,300,'Groq requests use its current completion token parameter');
} finally {
  globalThis.fetch=originalFetch;
  clearNpcReplyCache();
}
console.log('PASS: deterministic greetings, four-tier routing, contextual memory selection, bounded prompts, OpenAI/Groq routing and isolated reply caching');
