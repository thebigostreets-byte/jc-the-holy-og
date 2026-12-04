const DEFAULT_MODELS = Object.freeze({
  // Groq retired llama-3.1-8b-instant; GPT-OSS 20B is the documented replacement.
  cheap: 'openai/gpt-oss-20b',
  mid: 'openai/gpt-oss-20b',
  strong: 'openai/gpt-oss-120b',
});

const replyCache = new Map();
const CACHE_LIMIT = 256;
const CACHE_TTL_MS = 60_000;
const requestBuckets = new Map();
const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 60_000;

export function allowNpcChat(request, now = Date.now()) {
  const address = String(request.headers.get('cf-connecting-ip') || 'unknown').slice(0, 64);
  let bucket = requestBuckets.get(address);
  if (!bucket || bucket.resetAt <= now) bucket = {count: 0, resetAt: now + RATE_WINDOW_MS};
  if (bucket.count >= RATE_LIMIT) return {allowed:false, retryAfter:Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))};
  bucket.count++;
  requestBuckets.delete(address);
  requestBuckets.set(address, bucket);
  while (requestBuckets.size > 2048) requestBuckets.delete(requestBuckets.keys().next().value);
  return {allowed:true, retryAfter:0};
}
export function clearNpcRateLimits() { requestBuckets.clear(); }

export function estimateTokens(value) {
  const text=String(value||'');
  const pieces=text.match(/[\p{L}\p{N}]+|[^\p{L}\p{N}\s]+/gu)||[];
  let total=0;
  for(const piece of pieces){
    if(/[^\x00-\x7f]/.test(piece)){
      total+=new TextEncoder().encode(piece).byteLength;
    }else total+=Math.ceil(piece.length/3);
  }
  return total;
}

function trimToTokenBudget(value, budget){
  const chars=Array.from(String(value||''));
  if(estimateTokens(value)<=budget)return String(value||'');
  let low=0,high=chars.length;
  while(low<high){
    const take=Math.ceil((low+high)/2),head=Math.ceil(take*.72),tail=Math.max(0,take-head);
    const candidate=chars.slice(0,head).join('')+' … '+(tail?chars.slice(-tail).join(''):'');
    if(estimateTokens(candidate)<=budget)low=take;else high=take-1;
  }
  const head=Math.ceil(low*.72),tail=Math.max(0,low-head);
  return chars.slice(0,head).join('')+' … '+(tail?chars.slice(-tail).join(''):'');
}

export function scoreNpcComplexity({message = '', history = [], npc = {}} = {}) {
  const text = String(message).trim();
  const lower = text.toLowerCase();
  if (isSimpleMessage(text)) return 0;
  let score = text.length < 80 ? 8 : text.length < 220 ? 18 : text.length < 500 ? 28 : 38;
  const clauses = (text.match(/[,;:]|\b(and|but|because|although|while|then)\b/gi) || []).length;
  score += Math.min(18, clauses * 4);
  if (/\b(quest|mission|plan|strategy|what should|how do we|investigate|remember when|relationship|forgive|trust|family|promise|brain|think|thought|decision|intend|intention|promise)\b/i.test(lower)) score += 18;
  if (/\b(both|everyone|each other|group|crowd|family|couple|multiple|two people|three people)\b/i.test(lower)) score += 16;
  if (/\b(unusual|unexpected|never seen|weird|strange|changed the city|broke|destroyed|saved|attacked|betrayed|choice|consequence)\b/i.test(lower)) score += 16;
  if (history.length >= 5) score += 8;
  if (npc?.witnessMemories?.length > 3 || npc?.memories?.length > 4) score += 5;
  return Math.max(0, Math.min(100, score));
}

export function isSimpleMessage(message = '') {
  const text = String(message).trim();
  return text.length <= 64 && /^(hi|hello|hey|yo|sup|good morning|good afternoon|good evening|how are you|how's it going|thanks|thank you|bye|goodbye|see you|yes|yeah|yep|no|nope|okay|ok|got it|sorry|my bad)[.!?,\s]*$/i.test(text);
}

function contextText(value, limit) {
  return typeof value === 'string'
    ? value.replace(/[<>\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, limit)
    : '';
}

export function normalizeNpcMind(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    senses: {
      sight: contextText(raw.senses?.sight, 160) || null,
      hearing: contextText(raw.senses?.hearing, 160) || null,
      scent: contextText(raw.senses?.scent, 160) || null,
    },
    feeling: contextText(raw.feeling, 48),
    instinct: contextText(raw.instinct, 64),
    goal: contextText(raw.goal, 100),
    reason: contextText(raw.reason, 160),
  };
}

export function normalizeWitnessMemories(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-6).map(item => {
    const text = contextText(typeof item === 'string' ? item : item?.text, 220);
    if (!text) return null;
    const secondhand = item?.sense === 'report' || item?.secondhand === true || item?.witnessType === 'hearsay' ||
      Number(item?.hearsayDepth) > 0 || /\b(?:told me|rumou?r|heard from)\b/i.test(text);
    const sense = secondhand ? 'report' : ['sight','hearing','scent'].includes(item?.sense)
      ? item.sense : /^I (?:saw|watched|witnessed)\b/i.test(text) ? 'sight' : /^I heard\b/i.test(text) ? 'hearing' : 'memory';
    return {text, sense};
  }).filter(Boolean);
}

export function deterministicNpcReply(message, npc = {}) {
  const text = String(message).trim().toLowerCase().replace(/[.!?,\s]+$/g, '');
  const state = String(npc.state || 'calm').toLowerCase();
  const observation=npc.observedPlayer;
  const style=String(npc.personality||'').toLowerCase(),job=String(npc.occupation||'').toLowerCase();
  let voiceSeed=0;for(const char of String(npc.id??npc.name??''))voiceSeed=(Math.imul(voiceSeed,31)+char.charCodeAt(0))>>>0;
  const choose=options=>options[voiceSeed%options.length];
  const request=npc.helpRequest&&typeof npc.helpRequest==='object'?npc.helpRequest:null;
  const requestText=String(request?.text||'').replace(/\s+/g,' ').trim().slice(0,160);
  const prayer=String(request?.prayerText||'').replace(/\s+/g,' ').trim().slice(0,600);
  const evidence = normalizeWitnessMemories(npc.witnessMemories);
  const memories = evidence.filter(item => item.sense !== 'report').map(item => item.text);
  const mind = normalizeNpcMind(npc.mind);
  const latestFact=[...memories].reverse().find(value=>/\b(saw|witnessed|answered request|helped me|rescued me|healed me|frightened|attacked|collision|fire|stole|found|delivered)\b/i.test(value));
  const factLine=latestFact?.replace(/[.!?]+$/,'').slice(0,130);
  const activity=String(npc.currentActivity||'').replace(/\s+/g,' ').trim().slice(0,100);
  if (/\b(get in|hop in|board|enter|take)\b.*\b(my|your|our|his|her|their|a|the)\s+(car|vehicle)\b|\b(my|your|our|his|her|their|the)\s+(car|vehicle)\b.*\b(waiting|parked|ready)\b/i.test(text)) {
    return npc.vehicleActionAvailable === false
      ? 'I can’t reach a drivable car from here, so I’m staying put until one is available.'
      : 'I’m heading for a car now. I’ll get in when I reach one.';
  }
  if(prayer&&/\b(pray|prayer|praying)\b/.test(text))return prayer;
  if(requestText&&/\b(need|help|prayer|happened|asked for|can i do|how can i)\b/.test(text))return `${request.objective?`I need ${String(request.objective).slice(0,90)}. `:''}${requestText}`.slice(0,260);
  if(activity&&/\b(what are you doing|what do you do|where are you going|working|up to)\b/.test(text))return `Right now, I’m ${activity}.`;
  if (mind && /^(what (?:did|do) you hear|did you hear anything)$/.test(text)) {
    return mind.senses.hearing || 'I haven’t heard anything clear enough to identify.';
  }
  if (mind && /^(what (?:did|do) you smell|do you smell anything)$/.test(text)) {
    return mind.senses.scent ? `I smell ${mind.senses.scent}.` : 'I haven’t picked up a distinct smell.';
  }
  if (mind && /^(what (?:did|do) you see|did you see anything)$/.test(text)) {
    return mind.senses.sight || evidence.slice().reverse().find(item => item.sense === 'sight')?.text ||
      'I didn’t see enough to say what happened.';
  }
  if (mind?.feeling && /^(how (?:do you feel|are you feeling)|how are you)$/.test(text)) {
    return `I’m feeling ${mind.feeling}.`;
  }
  if (mind?.reason && /^(why|why are you doing that|what made you do that)$/.test(text)) return mind.reason;
  if (mind?.goal && /^(what do you want|what is your goal|what are you trying to do)$/.test(text)) {
    const goal = /^(?:to |[a-z]+ing\b)/i.test(mind.goal) ? mind.goal : `to ${mind.goal}`;
    return `My current goal is ${goal}.`;
  }
  if(factLine&&/\b(what happened|what did you see|do you remember|remember when)\b/.test(text))return `I remember this: ${factLine}.`;
  if (/^(hi|hello|hey|yo|sup|good morning|good afternoon|good evening)$/.test(text)) {
    if(requestText)return choose([`I’m glad you stopped. ${requestText}`,`Hey. I could use a hand: ${requestText}`,`Thanks for coming over. ${requestText}`]);
    if(/scared|afraid|panic|fear/.test(state))return choose(['Hey. I’m trying to catch my breath.','Sorry, I’m a little shaken. What’s going on?','Hey. Keep your voice down for a second.']);
    if(style.includes('skeptical'))return choose(['You need something?','Hey. What’s on your mind?','Go ahead, I’m listening.']);
    if(style.includes('outgoing'))return choose(['Hey! How’s your night going?','Oh, hey. Tell me what’s happening.','Good to see you. What’s new?']);
    if(job.includes('dealer'))return choose(['Hey. Just between shifts.','Evening. The tables have been busy.','What’s up? I’ve got a minute.']);
    if(activity)return choose([`Hey. I’m ${activity}. What’s up?`,`Hi. I’m in the middle of ${activity}, but go ahead.`]);
    if(factLine&&voiceSeed%3===0)return `Hey. I’m still thinking about this: ${factLine}.`;
    if(observation?.speakerVisible&&/fly|hover|air/i.test(observation.state||'')&&voiceSeed%3===1)return 'Hey. That was quite an entrance.';
    return choose(['Hey. What’s going on?','Hi. How can I help?','Evening. Need something?','Oh, hey. What’s up?','Hello. I’ve got a moment.']);
  }
  if (/^(how are you|how's it going)$/.test(text)) {
    if(requestText)return `Honestly, I still need help: ${requestText}`;
    if(factLine)return `I’m alright. That stayed with me: ${factLine}.`;
    if (/scared|afraid|panic|fear/.test(state)) return 'A little on edge, honestly. I am taking it one moment at a time.';
    if (/angry|mad|hostile/.test(state)) return 'Could be better. I am trying to cool off.';
    return choose(['Doing okay. It’s been a long shift.','Pretty good, actually. What’s up?','Can’t complain. How about you?','Taking it as it comes.']);
  }
  if (/^(thanks|thank you)$/.test(text)) {
    if(request?.objective)return `Thank you for helping with ${String(request.objective).slice(0,90)}. I won’t forget it.`;
    if(factLine&&/answered request|helped me|rescued me|healed me/i.test(factLine))return `Thank you for being there. I remember that ${factLine}.`;
    return choose(['Of course.','Anytime.','You’re welcome.','Glad I could help.']);
  }
  if (/^(bye|goodbye|see you)$/.test(text)) return choose(['Take care.','See you later.','Stay safe out there.','Catch you around.']);
  if (/^(yes|yeah|yep|okay|ok|got it)$/.test(text)) return 'Got it.';
  if (/^(no|nope)$/.test(text)) return 'Alright. I hear you.';
  if (/^(sorry|my bad)$/.test(text)) return 'It is alright. Thanks for saying that.';
  return '';
}

export function selectNpcRoute(score, env = {}) {
  const tier = score <= 20 ? 'deterministic' : score <= 45 ? 'cheap' : score <= 75 ? 'mid' : 'strong';
  const setting = tier === 'cheap' ? env.NPC_MODEL_CHEAP : tier === 'mid' ? env.NPC_MODEL_MID : tier === 'strong' ? env.NPC_MODEL_STRONG : '';
  const defaultProvider = env.OPENAI_API_KEY ? 'openai' : 'groq';
  const providerSetting = tier === 'deterministic' ? 'groq' : String(env[`NPC_PROVIDER_${tier.toUpperCase()}`] || defaultProvider).toLowerCase();
  const provider = providerSetting === 'openai' ? 'openai' : 'groq';
  const legacyModel = tier === 'mid' && provider === 'groq' ? env.GROQ_MODEL : '';
  const defaultModel = provider === 'groq' ? (tier === 'cheap' ? DEFAULT_MODELS.cheap : tier === 'mid' ? DEFAULT_MODELS.mid : DEFAULT_MODELS.strong) : 'gpt-5-mini';
  const model = tier === 'deterministic' ? '' : String(setting || legacyModel || defaultModel);
  const maxTokens = tier === 'strong' ? 300 : tier === 'mid' ? 220 : 140;
  const inputTokenBudget = tier === 'strong' ? 1800 : tier === 'mid' ? 1300 : 900;
  return {tier, provider, model, endpoint: provider === 'openai' ? 'https://api.openai.com/v1/chat/completions' : 'https://api.groq.com/openai/v1/chat/completions', maxTokens, inputTokenBudget};
}

export function selectRelevantMemories(message, memories = [], limit = 3) {
  const words = new Set(String(message).toLowerCase().match(/[a-z0-9']{3,}/g) || []);
  return memories.map((item, index) => {
    const type=String(item?.type||'').replace(/[-_]+/g,' ');
    const eventText={heal:'JC healed me.',rescued:'JC rescued me.',rescue:'JC rescued me.',blessed:'JC blessed me.',restore:'JC restored something nearby.',destroy:'JC destroyed something nearby.',collapse:'I witnessed a nearby collapse.',lightning:'I saw lightning used nearby.', 'prayer answered':'My prayer was answered.'}[type.toLowerCase()];
    const value = typeof item === 'string' ? item : String(item?.text || item?.event || eventText || (type?`I remember a ${type} event near me.`:''));
    const overlap = (value.toLowerCase().match(/[a-z0-9']{3,}/g) || []).reduce((n, word) => n + (words.has(word) ? 1 : 0), 0);
    return {value: value.replace(/\s+/g, ' ').trim().slice(0, 220), index, rank: overlap * 10 + index / Math.max(1, memories.length)};
  }).filter(item => item.value).sort((a, b) => b.rank - a.rank).slice(0, Math.max(1, Math.min(10, limit))).sort((a,b) => a.index-b.index).map(item => item.value);
}

export function governHistory(history = [], inputBudget = 900) {
  const result = [];
  let remaining = Math.max(0, inputBudget - 32);
  for (const item of [...history].reverse()) {
    let content = trimToTokenBudget(String(item?.content || '').slice(-2400), Math.max(0,remaining-4));
    if (!content) continue;
    const tokens = estimateTokens(content) + 4;
    if (tokens > remaining) break;
    result.unshift({role: item.role === 'assistant' ? 'assistant' : 'user', content});
    remaining -= tokens;
  }
  return result.slice(-8);
}

export function governPrompt(system, history = [], inputBudget = 900) {
  const maxSystemTokens = Math.max(120, inputBudget - 200);
  const boundedSystem=trimToTokenBudget(system,maxSystemTokens);
  let messages = [{role:'system', content:boundedSystem}, ...governHistory(history, inputBudget - estimateTokens(boundedSystem))];
  while (messages.length > 2 && estimateTokens(JSON.stringify(messages)) > inputBudget) messages.splice(1, 1);
  if (estimateTokens(JSON.stringify(messages)) > inputBudget && messages.length === 2) {
    const available = Math.max(0, inputBudget - estimateTokens(messages[0].content) - 12);
    messages[1].content = trimToTokenBudget(messages[1].content,available);
  }
  if (estimateTokens(JSON.stringify(messages)) > inputBudget) messages=messages.slice(0,1);
  return messages;
}

function stableKey(payload) {
  return JSON.stringify(payload);
}

export function getCachedNpcReply(key, now = Date.now()) {
  const entry = replyCache.get(key);
  if (!entry) return '';
  if (entry.expires <= now) { replyCache.delete(key); return ''; }
  replyCache.delete(key);
  replyCache.set(key, entry);
  return entry.response??entry.reply;
}

export function cacheNpcReply(key, response, now = Date.now()) {
  if (!key || !response) return;
  replyCache.delete(key);
  const value=typeof response==='string'?response:{...response,reply:String(response.reply||'').slice(0,1200)};
  if(!value.reply)return;
  replyCache.set(key, {response:value, expires: now + CACHE_TTL_MS});
  while (replyCache.size > CACHE_LIMIT) replyCache.delete(replyCache.keys().next().value);
}

export function npcCacheKey({npc = {}, message = '', history = [], memories = [], route = {}} = {}) {
  return stableKey({
    npc: {
      id:npc.id,name:npc.name,state:npc.state,recentEvent:npc.recentEvent,personality:npc.personality,occupation:npc.occupation,
      mind:normalizeNpcMind(npc.mind),decision:npc.decision,faction:npc.faction,allegiance:npc.allegiance,gender:npc.gender,trust:npc.trust,
      observedPlayer:npc.observedPlayer,household:npc.household,schedule:npc.schedule,vehicle:npc.vehicle,
      finances:npc.finances,favoriteLocation:npc.favoriteLocation,witnessMemories:npc.witnessMemories,
      currentActivity:npc.currentActivity,helpRequest:npc.helpRequest,possessed:npc.possessed,lieTendency:npc.lieTendency,
    },
    message: String(message).trim().toLowerCase().replace(/\s+/g, ' '),
    history: history.slice(-8).map(item => [item.role, String(item.content).slice(-300)]),
    memories: memories.slice(0, 3),
    route: {tier:route.tier,provider:route.provider,model:route.model},
  });
}

export function clearNpcReplyCache() { replyCache.clear(); }
