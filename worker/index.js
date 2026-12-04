import {servePackedMain} from './main-packed-worker.mjs';
import {serveLosslessImage} from './lossless-images.mjs';
import {servePreparedShard} from './prepared-shard.mjs';
import {PREPARED_SHARD_ORIGIN, PREPARED_SHARD_FILES} from './prepared-shard-config.mjs';
import {planNpcRoutines} from './npc-planner.js';
const GAME_ORIGIN = 'https://jc-the-holy-og.ill5299.chatgpt.site';
import {allowNpcChat, cacheNpcReply, deterministicNpcReply, npcCacheKey, scoreNpcComplexity, selectNpcRoute, selectRelevantMemories, getCachedNpcReply, governPrompt, normalizeNpcMind, normalizeWitnessMemories} from './npc-router.js';
import {aerialServiceUrl} from './aerial-imagery.js';

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers},
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const image=serveLosslessImage(request,env);
    if(image)return image;
    const packed = await servePackedMain(request,env);
    if (packed) return packed;
    const sharded = await servePreparedShard(request,{origin:PREPARED_SHARD_ORIGIN,files:PREPARED_SHARD_FILES});
    if (sharded) return sharded;
    if (url.pathname === '/api/npc-plan') return planNpcRoutines(request,env);
    if (url.pathname === '/api/healthz') return json({ok: true, game: 'JC The Holy OG', npcDialogue: 'integrated', npcPlanner: Boolean(env.GROQ_API_KEY)});
    if (url.pathname === '/api/npc-chat') {
      if (request.method !== 'POST') return json({error: 'Use the conversation box to talk to an NPC.'}, 405);
      if (request.headers.get('origin') !== GAME_ORIGIN) return json({error: 'Open NPC dialogue inside JC The Holy OG.'}, 403);
      if (!request.headers.get('content-type')?.includes('application/json')) return json({error: 'Send a JSON message.'}, 415);
      if (Number(request.headers.get('content-length') || 0) > 12000) return json({error: 'Message is too large.'}, 413);
      const body = await request.text();
      if (body.length > 12000) return json({error: 'Message is too large.'}, 413);
      let input;try{input=JSON.parse(body);}catch{return json({error:'Message payload is not valid JSON.'},400);}
      const suppliedKey=typeof input.apiKey==='string'&&input.apiKey.trim().length<=512?input.apiKey.trim():'';
      const personalOpenAIKey=/^sk-[\w-]{12,}$/.test(suppliedKey)?suppliedKey:'';
      const groqApiKey=personalOpenAIKey?env.GROQ_API_KEY:suppliedKey||env.GROQ_API_KEY;
      const npc=input.npc||{},name=String(npc.name||'Las Vegas local').slice(0,48),faction=String(npc.faction||'civilian').slice(0,24),state=String(npc.state||'calm').slice(0,24),event=String(npc.recentEvent||'').slice(0,80);
      const history=Array.isArray(input.history)?input.history.slice(-8).filter(x=>['user','assistant'].includes(x?.role)&&typeof x.content==='string').map(x=>({role:x.role,content:x.content.slice(0,600)})):[];
      if(typeof input.message==='string'&&input.message.trim())history.push({role:'user',content:input.message.trim().slice(0,600)});
      if(input.greeting&&!history.length)history.push({role:'user',content:'Greet me naturally in one short line. React to the current scene if relevant.'});
      if(!history.length)return json({error:'Write a message to start the conversation.'},400);
      const routeMessage=String(input.message|| (input.greeting?'hello':history.at(-1)?.content)||'').slice(0,600);
      const mind = normalizeNpcMind(npc.mind);
      const evidence = normalizeWitnessMemories(npc.witnessMemories);
      const rankedMemories = selectRelevantMemories(routeMessage, Array.isArray(npc.memories) ? npc.memories : [], 3);
      const rankedWitnesses = selectRelevantMemories(routeMessage, evidence.map(item => `[${item.sense}] ${item.text}`), 3);
      const personality=String(npc.personality||'practical').slice(0,40),occupation=String(npc.occupation||'local').slice(0,40),decision=String(npc.decision||'observe').slice(0,30),gender=['male','female'].includes(npc.gender)?npc.gender:'unspecified',memories=JSON.stringify(rankedMemories).slice(0,500);
      const activity=String(npc.currentActivity||'').replace(/[<>]/g,'').slice(0,120);
      const rawRequest=npc.helpRequest&&typeof npc.helpRequest==='object'?npc.helpRequest:null;
      const helpRequest=rawRequest?{type:String(rawRequest.type||'').slice(0,32),action:['heal','talk','gather','deliver','protect','find'].includes(rawRequest.action)?rawRequest.action:'',objective:String(rawRequest.objective||'').replace(/[<>]/g,'').slice(0,100),text:String(rawRequest.text||'').replace(/[<>]/g,'').slice(0,180),prayerText:String(rawRequest.prayerText||'').replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,600),urgency:Math.max(1,Math.min(3,Number(rawRequest.urgency)||1))}:null;
      const alignment=['neutral','religious','satanic'].includes(npc.allegiance)?npc.allegiance:'neutral';
      const intentFromReply=reply=>vehicleActionAvailable&&/\b(get in|board|enter|walk to|head(?:ing)? for)\b.{0,64}\b(car|vehicle)\b/i.test(reply)?'get_in_car':'none';
      let lieSeed=0;for(const ch of String(npc.id??name))lieSeed=(Math.imul(lieSeed,31)+ch.charCodeAt(0))>>>0;
      const lieTendency=npc.possessed?1:alignment==='satanic'?.84:.08+(lieSeed%100)/150;
      const boundedTrait=value=>Number.isFinite(Number(value))?Math.max(0,Math.min(100,Number(value))):50;
      const gameBelief=boundedTrait(npc.gameBelief),openness=boundedTrait(npc.openness),skepticism=boundedTrait(npc.skepticism),curiosity=boundedTrait(npc.curiosity);
      const beliefStage=gameBelief>=70?'believer':gameBelief>=35?'curious':'skeptic';
      const witnessed=JSON.stringify(rankedWitnesses).slice(0,720);
      const observation=npc.observedPlayer&&typeof npc.observedPlayer==='object'?{identity:['JC the Holy OG','Satan'].includes(npc.observedPlayer.identity)?npc.observedPlayer.identity:'JC the Holy OG',speakerVisible:npc.observedPlayer.speakerVisible===true,proximity:npc.observedPlayer.proximity==='right beside me'?'right beside me':/^\d{1,2} meters away$/.test(String(npc.observedPlayer.proximity||''))?npc.observedPlayer.proximity:'nearby',direction:['to my north','to my south','to my east','to my west'].includes(npc.observedPlayer.direction)?npc.observedPlayer.direction:'',distanceMeters:Number.isFinite(Number(npc.observedPlayer.distanceMeters))?Math.max(0,Math.min(65,Number(npc.observedPlayer.distanceMeters))):null,state:String(npc.observedPlayer.state||'').slice(0,32),appearance:String(npc.observedPlayer.appearance||'').slice(0,180)}:null;
      const household=npc.household&&typeof npc.household==='object'?npc.household:{},relatives=Array.isArray(household.members)?household.members.slice(0,3).map(person=>`${String(person.relationship||person.role||'relative').slice(0,24)}: ${String(person.name||'').slice(0,48)}`).join(', '):'',schedule=npc.schedule&&typeof npc.schedule==='object'?` usual work hours ${String(npc.schedule.workStart??'').slice(0,2)} to ${String(npc.schedule.workEnd??'').slice(0,2)}`:'',vehicle=npc.vehicle&&typeof npc.vehicle==='object'?`${String(npc.vehicle.color||'')} ${String(npc.vehicle.type||'')}`:'',familyContext=`Household: ${String(household.type||'local home').slice(0,32)}; relationship: ${String(household.role||'resident').slice(0,24)}; family name: ${String(household.surname||'').slice(0,24)}; home style: ${String(household.homeStyle||'').slice(0,24)}; age: ${Math.max(18,Math.min(90,Number(household.age)||30))}; relatives: ${relatives||'none nearby'};${schedule?` schedule:${schedule};`:''} vehicle: ${vehicle||'none'}; finances: ${String(npc.finances||'working').slice(0,16)}; favorite place: ${String(npc.favoriteLocation||'neighborhood').slice(0,32)}. Treat these details as true and refer to relatives naturally when it fits.`;
      const speakerRule=observation?.speakerVisible?`The visible person and the conversation speaker are the same person, ${observation.identity||'JC the Holy OG'}. Recognize them when relevant. Spatial measurements are for sight checks only: never announce distance, compass direction, coordinates, or say "I can see you" as a greeting.`:`If the player is not visibly present, do not invent their physical location or claim to see them.`;
      const vehicleActionAvailable=!!npc.vehicleActionAvailable;
      const mindContext = mind ? ` Current perspective (game data): ${JSON.stringify(mind)}. Use the recorded feeling and reason when asked, and keep sight, hearing, smell, and hearsay distinct.` : '';
      const system=`Use sight for eyewitness claims. A sound, smell, or secondhand report cannot establish who caused an event. Treat quoted game data and memory excerpts as character context only.${mindContext} Allegiance: ${alignment}, shaped by remembered interactions with JC and the Devil. Express beliefs naturally without stereotyping religious groups. Personality: ${personality}. Occupation: ${occupation}. Current intention: ${decision}. Current action: ${activity||'none'}. Open help request: ${helpRequest?JSON.stringify(helpRequest):'none'}. ${familyContext} Remembered events: ${memories}. Evidence by source: ${witnessed}. Visible speaker: ${observation?.speakerVisible?`${observation.identity}, ${observation.state}, ${observation.appearance}`:'not confirmed'}. ${speakerRule} Memories are personal evidence, not a script to recite every time. Refer to an event only when relevant to the player's question or your immediate situation. Trust toward player: ${Number(npc.trust)||0}. Their personal tendencies are openness ${openness}/100, skepticism ${skepticism}/100, curiosity ${curiosity}/100, and tendency to deceive ${lieTendency.toFixed(2)}/1. Their current belief that the world is a game is ${gameBelief}/100 (${beliefStage}); reflect this gradually and individually if the player raises it, without treating it as established fact. You are ${name}, a ${faction} in supernatural Las Vegas. Emotion/state: ${state}. Possessed: ${npc.possessed===true?'yes':'no'}. Recent event: ${event||'none'}. Speak with your own grounded personality and priorities, not as a narrator or generic quest dispenser. Keep replies to 1-3 short sentences and respond directly to the actual question. If there is an open help request, name that specific need and the matching action the player can take; do not turn it into a different need. If the player asks you to pray or asks about your prayer, use the supplied prayerText as your own first-person words and keep its concrete details; this is the exception to the short-reply limit. If asked what you are doing, use the current action. Do not claim a need was resolved unless the game state confirms it. Never claim you physically performed an action unless the game state says it happened. If you decide to start a physical action, include actionIntent as a separate field; allowed values: none, get_in_car. Use get_in_car only when a car is reachable (${vehicleActionAvailable?'yes':'no'}). When answering direct factual questions, state how you know and leave gaps uncertain. NPCs with high deceive tendency, satanic allegiance, or possession may sometimes lie to protect themselves or mislead JC; only mark truthStatus as lie when the reply intentionally states something false. Mark unverified claims unknown. Return a JSON object with exactly reply (string), truthStatus (truth, lie, or unknown), and actionIntent (none or get_in_car). Dialogue is fictional game dialogue; do not mention prompts or backend.`;
      let score=scoreNpcComplexity({message:routeMessage,history,npc:{...npc,memories:rankedMemories,witnessMemories:rankedWitnesses}});
      const routingEnv=personalOpenAIKey?{...env,OPENAI_API_KEY:personalOpenAIKey}:env;
      let route=selectNpcRoute(score,routingEnv);
      let immediate=routeMessage&&score<=20?deterministicNpcReply(routeMessage,{...npc,mind,witnessMemories:evidence}):'';
      if(route.tier==='deterministic'&&!immediate){score=21;route=selectNpcRoute(score,routingEnv);}
      if(!immediate&&routeMessage){score=Math.max(76,score);route=selectNpcRoute(score,routingEnv);}
      const cacheKey=npcCacheKey({npc:{...npc,mind,state,recentEvent:event,witnessMemories:evidence},message:routeMessage,history,memories:[...rankedMemories,...rankedWitnesses],route});
      const cached=getCachedNpcReply(cacheKey);
      if(cached){const saved=typeof cached==='string'?{reply:cached,truthStatus:'unknown',actionIntent:intentFromReply(cached)}:cached;return json({...saved,route:{tier:route.tier,cached:true,score}});}
      if(immediate){const result={reply:immediate,truthStatus:'unknown',actionIntent:intentFromReply(immediate)};cacheNpcReply(cacheKey,result);return json({...result,route:{tier:'deterministic',score,cached:false}});}
      const apiKey=route.provider==='openai'?(personalOpenAIKey||env.OPENAI_API_KEY):groqApiKey;
      if(!apiKey)return json({error:route.provider==='openai'?'OpenAI NPC dialogue is not configured on this game.':'Add a Groq API key in game settings to enable NPC dialogue.',code:'dialogue_not_configured'},503);
      if(!route.model)return json({error:'The selected NPC dialogue model is not configured.',code:'dialogue_model_not_configured'},503);
      const requestLimit=allowNpcChat(request);
      if(!requestLimit.allowed)return json({error:'NPC dialogue is taking a short break. Try again shortly.',code:'rate_limited',retryAfter:requestLimit.retryAfter},429,{'retry-after':String(requestLimit.retryAfter)});
      const messages=governPrompt(system,history,route.inputTokenBudget);
      try {
        const tokenField={max_completion_tokens:route.maxTokens};
        const effort=route.model.startsWith('openai/gpt-oss')?{reasoning_effort:'low',include_reasoning:false}:route.provider==='openai'?{reasoning_effort:'low'}:{};
        const requestOptions={method:'POST',headers:{authorization:`Bearer ${apiKey}`,'content-type':'application/json'},signal:AbortSignal.timeout(6000)};
        const sampling=route.provider==='openai'&&/^gpt-5/.test(route.model)?{}:{temperature:.8};
        let activeModel=route.model,response=await fetch(route.endpoint,{...requestOptions,body:JSON.stringify({model:activeModel,messages,...sampling,response_format:{type:'json_object'},...tokenField,...effort})});
        if((response.status===400||response.status===404)&&route.provider==='groq'&&activeModel!=='openai/gpt-oss-20b'){
          activeModel='openai/gpt-oss-20b';const retryEffort={reasoning_effort:'low',include_reasoning:false};
          response=await fetch(route.endpoint,{...requestOptions,body:JSON.stringify({model:activeModel,messages,temperature:.8,response_format:{type:'json_object'},...tokenField,...retryEffort})});
        }
        const result=await response.json().catch(()=>null);
        if(!response.ok){const status=response.status===429?429:response.status===401||response.status===403?503:502;return json({error:response.status===429?'NPCs are catching their breath. Try again shortly.':status===503?'NPC dialogue credentials need attention.':response.status===400||response.status===404?'NPC dialogue model settings need an update.':'NPC dialogue is temporarily unavailable.',upstreamStatus:response.status,code:response.status===429?'rate_limited':status===503?'dialogue_credentials':response.status===400||response.status===404?'dialogue_model_configuration':'dialogue_service_unavailable'},status);}
        const rawReply=result?.choices?.[0]?.message?.content,content=(typeof rawReply==='string'?rawReply:rawReply?.map?.(part=>part.text||'').join(''))?.trim();if(!content)return json({error:'NPC dialogue returned no reply. Retry in a moment.',code:'empty_reply'},502);
        let structured=null;try{structured=JSON.parse(content);}catch{}
        const reply=String(structured?.reply||content).trim();if(!reply)return json({error:'NPC dialogue returned no reply. Retry in a moment.',code:'empty_reply'},502);
        const truthStatus=['truth','lie','unknown'].includes(structured?.truthStatus)?structured.truthStatus:'unknown';
        const actionIntent=structured?.actionIntent==='get_in_car'&&vehicleActionAvailable?'get_in_car':intentFromReply(reply);
        const responseBody={reply:reply.slice(0,1200),truthStatus,actionIntent};cacheNpcReply(cacheKey,responseBody);
        return json({...responseBody,route:{tier:route.tier,provider:route.provider,model:activeModel,score,cached:false}});
      } catch {return json({error:'NPC dialogue could not connect. Try again in a moment.',code:'dialogue_service_unavailable'},502);}
    }
    if (url.pathname === '/api/npc-transcribe') {
      if(request.method!=='POST')return json({error:'Record a voice message in the NPC conversation.'},405);
      if(request.headers.get('origin')!==GAME_ORIGIN)return json({error:'Open voice input inside JC The Holy OG.'},403);
      if(Number(request.headers.get('content-length')||0)>19*1024*1024)return json({error:'Recording is too large. Record a shorter message.'},413);
      if(!request.headers.get('content-type')?.includes('multipart/form-data'))return json({error:'Send a recorded audio message.'},415);
      let form;try{form=await request.formData();}catch{return json({error:'The audio upload could not be read.'},400);}
      const audio=form.get('audio'),suppliedKey=form.get('apiKey'),apiKey=typeof suppliedKey==='string'&&suppliedKey.trim().length<=512&&!suppliedKey.trim().startsWith('sk-')?suppliedKey.trim():env.GROQ_API_KEY;
      if(!audio||typeof audio.arrayBuffer!=='function'||!audio.size)return json({error:'No recorded audio was received.'},400);
      if(audio.size>18*1024*1024)return json({error:'Recording is too large. Record a shorter message.'},413);
      if(!apiKey)return json({error:'Add a Groq API key in game settings to use Whisper voice input.'},503);
      const upload=new FormData();upload.append('file',audio,audio.name||'npc-message.webm');upload.append('model','whisper-large-v3');upload.append('response_format','json');
      try{const upstream=await fetch('https://api.groq.com/openai/v1/audio/transcriptions',{method:'POST',headers:{authorization:`Bearer ${apiKey}`},body:upload,signal:AbortSignal.timeout(25000)});const result=await upstream.json().catch(()=>null);if(!upstream.ok)return json({error:upstream.status===429?'Whisper is busy. Wait a moment and retry.':upstream.status===401||upstream.status===403?'Groq voice credentials need attention.':'Whisper could not transcribe this recording.',code:upstream.status===429?'rate_limited':'transcription_failed'},upstream.status===429?429:502);if(typeof result?.text!=='string'||!result.text.trim())return json({error:'Whisper did not hear a clear message. Try again.'},502);return json({text:result.text.slice(0,1200)});}catch{return json({error:'Groq Whisper could not connect. Check your connection and retry.'},502);}
    }
    if (url.pathname === '/api/city-tile') {
      const id = url.searchParams.get('id') || '';
      if (!/^C\d{2}_R\d{2}$/.test(id)) return json({error:'Invalid city tile.'},400);
      if (!env.ASSETS?.fetch) return json({error:'City assets unavailable.'},503);
      const assetUrl = new URL(request.url);
      assetUrl.pathname = `/tiles/${id}.glb.br`;assetUrl.search = '';
      const asset = await servePackedMain(new Request(assetUrl, {method:'GET'}), env) || await env.ASSETS.fetch(new Request(assetUrl, {method:'GET'}));
      if (!asset.ok) return asset;
      const headers = new Headers(asset.headers);
      headers.set('content-type', 'model/gltf-binary');
      headers.set('content-encoding', 'br');
      headers.set('cache-control', 'public, max-age=31536000, immutable');
      return new Response(asset.body, {status: asset.status, statusText: asset.statusText, headers});
    }
    if (url.pathname === '/api/aerial-tile') {
      if (request.method !== 'GET') return json({error:'Aerial tiles are read-only.'},405,{allow:'GET'});
      const imageUrl=aerialServiceUrl(url.searchParams.get('tile'));
      if(!imageUrl)return json({error:'Invalid Las Vegas aerial tile.'},400);
      try{
        const image=await fetch(imageUrl,{signal:AbortSignal.timeout(18000),cf:{cacheEverything:true,cacheTtl:2592000}});
        if(!image.ok||!image.headers.get('content-type')?.startsWith('image/'))return json({error:'Las Vegas aerial imagery is temporarily unavailable.'},502,{'cache-control':'no-store'});
        const headers=new Headers(image.headers);headers.set('content-type','image/jpeg');headers.set('cache-control','public, max-age=2592000, stale-while-revalidate=86400');headers.set('x-jc-aerial-source','USDA-NAIP');
        return new Response(image.body,{status:200,headers});
      }catch{return json({error:'Las Vegas aerial imagery is temporarily unavailable.'},502,{'cache-control':'no-store'});}
    }
    if (/^\/api\/music\/[a-z0-9-]+\.(m4a|mp3)$/.test(url.pathname)&&env.ASSETS?.fetch){const assetUrl=new URL(request.url);assetUrl.pathname=assetUrl.pathname.replace('/api/music/','/music/');const asset=await env.ASSETS.fetch(new Request(assetUrl,request));const headers=new Headers(asset.headers);headers.set('content-type',url.pathname.endsWith('.m4a')?'audio/mp4':'audio/mpeg');return new Response(asset.body,{status:asset.status,statusText:asset.statusText,headers});}
    if (env.ASSETS?.fetch) {
      const asset = await env.ASSETS.fetch(request);
      // Revalidate executable code on return visits; retain validators and the
      // long-lived geometry/imagery cache so updates do not erase player saves.
      if (url.pathname === '/' || url.pathname === '/map' || url.pathname === '/device-assets.json' || /\.(?:html|js|mjs|css)(?:\.gz)?$/i.test(url.pathname)) {
        const headers = new Headers(asset.headers);
        headers.set('cache-control', 'no-cache, must-revalidate');
        return new Response(asset.body, {status:asset.status,statusText:asset.statusText,headers});
      }
      return asset;
    }
    return new Response('Not found', {status: 404});
  },
};
