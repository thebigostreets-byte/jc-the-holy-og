import {requestNpcDialogue,requestNpcTranscription} from './npc-dialogue.js?v=378-detailed-prayers';
import {selectNpcVoice} from './npc-voice.js?v=224';
import {createNpcControllerKeyboard} from './npc-controller-keyboard.js';

const CONVERSATION_STORAGE_KEY='jc-npc-conversations-v1';
const portraits = Object.fromEntries(['civilian','authority','angel','demon'].map(f => [f, `./character-art/${f}-npc-reference-v1.webp`]));

export function createNpcConversation({panel, log, onOpen = () => {}, onClose = () => {}, onActionIntent = () => {}, canDiscernTruth = () => false, notice = () => {}}) {
  const form = panel.querySelector('form'), input = form.querySelector('input');
  const send = form.querySelector('[type=submit]'), mic = form.querySelector('[data-voice]');
  mic.setAttribute('aria-label','Use voice input');mic.title='Voice input: browser speech recognition, or recorded Whisper fallback';
  const portrait = panel.querySelector('img'), name = panel.querySelector('strong'), status = panel.querySelector('small');
  const closeButton = panel.querySelector('.close');
  panel.setAttribute('role','dialog'); panel.setAttribute('aria-modal','true'); panel.classList.add('npc-conversation');
  input.maxLength = 600; input.autocomplete = 'off'; input.enterKeyHint = 'send';
  const errorBox = document.createElement('div'); errorBox.className = 'npc-chat-error'; errorBox.hidden = true; errorBox.setAttribute('role','status');
  const errorText = document.createElement('p'), retry = document.createElement('button'); retry.type = 'button'; retry.textContent = 'Retry';
  errorBox.append(errorText,retry); form.before(errorBox);
  const padKeyboard=createNpcControllerKeyboard({panel,input,form,retry,close:()=>close()});
  const style = document.createElement('style');
  style.textContent = `
    #jcTalk.npc-conversation,#npcTalk.npc-conversation{position:fixed;z-index:60;bottom:max(14px,env(safe-area-inset-bottom));max-height:calc(var(--npc-visible-height,100dvh) - 28px);overflow-y:auto;width:min(460px,calc(100vw - 24px));box-sizing:border-box;overscroll-behavior:contain}
    .npc-conversation .npc-chat-error[hidden]{display:none}
    .npc-conversation .npc-chat-error{font-size:12px;line-height:1.45;padding:8px 10px;margin:8px 0;border:1px solid #bca378;border-radius:6px;background:#282318}
    .npc-conversation .npc-chat-error p{margin:0 0 8px}
    .npc-conversation small[data-local-story="true"]{color:#f0c878}
    .npc-conversation button:disabled{opacity:.55;cursor:wait}
    #jcTalk.npc-conversation input,#npcTalk.npc-conversation input{font-size:16px;min-height:44px}
    #jcTalk.npc-conversation button,#npcTalk.npc-conversation button{min-height:44px}
    #jcTalk.npc-conversation img,#npcTalk.npc-conversation img{width:64px;height:80px;object-fit:contain;background:#454545}
    body.jc-chat-open .jc-touch,body.jc-chat-open #touch{visibility:hidden;pointer-events:none}
    body.jc-chat-open #scene,body.jc-chat-open #world{pointer-events:none}
    body.jc-chat-open #jcNpcTalkButton,body.jc-chat-open #npcTalkPrompt{display:none!important}
    @media(max-height:480px){#jcTalk.npc-conversation img,#npcTalk.npc-conversation img{width:36px;height:44px}.npc-conversation [role=log]{max-height:65px!important}}
  `;
  document.head.append(style);
  const conversations = new Map(), drafts = new Map();
  try {
    const saved=JSON.parse(globalThis.localStorage?.getItem(CONVERSATION_STORAGE_KEY)||'null');
    if(saved?.version===1&&saved.histories&&typeof saved.histories==='object'){
      for(const [key,items] of Object.entries(saved.histories).slice(-32)){
        if(Array.isArray(items))conversations.set(key,items.filter(item=>item&&['user','assistant'].includes(item.role)&&typeof item.content==='string').slice(-8));
      }
    }
  } catch {}
  function persistConversations(){
    try{globalThis.localStorage?.setItem(CONVERSATION_STORAGE_KEY,JSON.stringify({version:1,histories:Object.fromEntries([...conversations].slice(-32))}));}catch{}
  }
  let active = null, pending = false, requestId = 0, controller = null, recognition = null, recorder=null, stream=null, captureEpoch=0,micStarting=false,transcribing=false;
  let ttsButton=form.querySelector('[data-tts]');if(!ttsButton){ttsButton=document.createElement('button');ttsButton.type='button';ttsButton.dataset.tts='';ttsButton.textContent='🔊';ttsButton.setAttribute('aria-label','Repeat NPC reply aloud');mic.after(ttsButton);}
  let lastAttempt = null, returnFocus = null, serviceIssue = null, listening = false;
  const localStoryModes = new Set();
  status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const keyFor = npc => String(npc.id ?? npc.name);
  const line = (label,text) => {const p = document.createElement('p'); p.textContent = `${label}: ${text}`; log.append(p); log.scrollTop = log.scrollHeight;};
  const setStatus = text => {status.textContent = `${active?.faction?.toUpperCase() || 'NPC'} · ${text}`;};
  function renderHistory() {log.replaceChildren(); for (const item of conversations.get(keyFor(active)) || []) line(item.role === 'user' ? 'YOU' : active.name,item.content);}
  function showError(error) {errorText.textContent = error.message || 'NPC dialogue is unavailable. Your message is saved.'; errorBox.hidden = false; setStatus(error.code === 'api_credit_exhausted' ? 'API CREDIT NEEDED' : 'CONNECTION UNAVAILABLE');}
  function resetMic() {listening = false; mic.textContent = '🎙'; mic.setAttribute('aria-label','Speak your message'); mic.setAttribute('aria-pressed','false');}
  function stopMic() {captureEpoch++;micStarting=false;transcribing=false;const current = recognition; recognition = null; try {current?.abort();} catch {}if(recorder&&recorder.state!=='inactive'){try{recorder.stop();}catch{}}stream?.getTracks().forEach(t=>t.stop());stream=null;resetMic();}
  let speechToken=0;
  function stopSpeech(){speechToken++;try{window.speechSynthesis?.cancel();}catch{}}
  async function speakReply(text,npc=active){if(!text||!npc||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;const synthesis=window.speechSynthesis,token=++speechToken;synthesis.cancel();let voices=synthesis.getVoices();if(!voices.length){await new Promise(resolve=>{let done=false,timer;const finish=()=>{if(done)return;done=true;synthesis.removeEventListener?.('voiceschanged',finish);clearTimeout(timer);resolve();};timer=setTimeout(finish,500);synthesis.addEventListener?.('voiceschanged',finish,{once:true});});voices=synthesis.getVoices();}if(token!==speechToken)return;const utterance=new SpeechSynthesisUtterance(text);utterance.voice=selectNpcVoice(voices,npc.gender,npc.id)||null;utterance.pitch=npc.gender==='female'?1.08:.94;utterance.rate=.98;try{synthesis.speak(utterance);}catch{}}
  function callout(text,npc,distance=0){if(!text||!npc||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return false;const synthesis=window.speechSynthesis;try{speechToken++;synthesis.cancel();synthesis.resume?.();const utterance=new SpeechSynthesisUtterance(text);utterance.voice=selectNpcVoice(synthesis.getVoices(),npc.gender,npc.id)||null;utterance.pitch=npc.gender==='female'?1.18:1.04;utterance.rate=1.08;utterance.volume=Math.max(.28,Math.min(1,1-distance/145));utterance.onerror=()=>{};synthesis.speak(utterance);synthesis.resume?.();return true;}catch{return false;}}
  function placePanel() {
    if (!active) return;
    const viewport = window.visualViewport, height = viewport?.height || window.innerHeight;
    panel.style.setProperty('--npc-visible-height',`${height}px`);
    panel.style.bottom = `${Math.max(14,window.innerHeight - height - (viewport?.offsetTop || 0) + 12)}px`;
  }
  window.visualViewport?.addEventListener('resize',placePanel); window.visualViewport?.addEventListener('scroll',placePanel); window.addEventListener('resize',placePanel);
  function close({restoreFocus = true} = {}) {
    padKeyboard.hide();
    if (active) drafts.set(keyFor(active),input.value);
    requestId++; controller?.abort(); controller = null; pending = false; send.disabled = false; retry.disabled = false; input.readOnly = false;
    stopMic();stopSpeech(); active = null; panel.classList.remove('open'); document.body.classList.remove('jc-chat-open'); onClose();
    if (restoreFocus && returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
  }
  async function submit(message = '',greeting = false) {
    if (!active || pending || (!greeting && !message.trim())) return;
    const npc = active, key = keyFor(npc), id = ++requestId, history = conversations.get(key) || [];
    message = message.trim().slice(0,600); lastAttempt = {message,greeting}; pending = true; controller = new AbortController();
    send.disabled = true; retry.disabled = true; input.readOnly = !greeting; errorBox.hidden = true;
    setStatus(greeting ? 'CONNECTING…' : 'THINKING…'); renderHistory();
    if (message) {line('YOU',message); drafts.set(key,message);}
    try {
      if (message) npc.recordSimulationClaim?.(message);
      const result = await requestNpcDialogue(npc,history,{message,greeting,signal:controller.signal});let reply=result.reply;
      if (id !== requestId || active !== npc) return;
      if(result.actionIntent==='get_in_car'&&!onActionIntent(npc,result.actionIntent))reply='I can’t get to a drivable car right now, so I’m staying here.';
      if (message) history.push({role:'user',content:message});
      history.push({role:'assistant',content:reply}); conversations.set(key,history.slice(-8));persistConversations();
      serviceIssue = null;if(result.offline===true)localStoryModes.add(key);else localStoryModes.delete(key);const localStoryMode=localStoryModes.has(key);status.dataset.localStory=String(localStoryMode);renderHistory();if(result.truthStatus==='lie'&&canDiscernTruth(npc))line('JESUS DISCERNS A LIE',`${npc.name} is not telling the truth.`);setStatus(localStoryMode?'LOCAL STORY MODE · AI UNAVAILABLE':'READY TO TALK');speakReply(reply,npc);
      if (message && input.value.trim() === message) input.value = '';
      drafts.set(key,input.value);
    } catch (error) {
      if (id !== requestId || active !== npc) return;
      if (error.code === 'api_credit_exhausted') serviceIssue = error;
      showError(error);
    } finally {if (id === requestId) {pending = false; controller = null; send.disabled = false; retry.disabled = false; input.readOnly = false;}}
  }
  function open(npc) {
    if (!npc || active === npc) return;
    if (active) close({restoreFocus:false});
    returnFocus = document.activeElement; active = npc; input.value = drafts.get(keyFor(npc)) || ''; input.placeholder = 'Say something…';
    name.textContent = npc.name; portrait.alt = `${npc.name}, ${npc.faction}`;
    const avatar=npc.avatar||npc.file||npc.faction+'-01',avatarFile=/\.(?:png|webp)$/.test(avatar)?avatar:`${avatar}.${/-(?:05|06|07|08)$/.test(avatar)?'png':'webp'}`;
    const oldPortrait = `./npc-avatars/${avatarFile}`;
    portrait.onerror = () => {portrait.onerror = null; portrait.src = portraits[npc.faction] || oldPortrait;}; portrait.src = oldPortrait;
    errorBox.hidden = true; panel.classList.add('open'); document.body.classList.add('jc-chat-open'); renderHistory(); placePanel(); onOpen();
    if (!matchMedia('(pointer:coarse)').matches) input.focus({preventScroll:true}); else closeButton.focus({preventScroll:true});
    lastAttempt = {message:'',greeting:true};
    const localStoryMode=localStoryModes.has(keyFor(npc));status.dataset.localStory=String(localStoryMode);if (serviceIssue) showError(serviceIssue); else if ((conversations.get(keyFor(npc)) || []).length) setStatus(localStoryMode?'LOCAL STORY MODE · AI UNAVAILABLE':'READY TO TALK'); else void submit('',true);
  }
  form.addEventListener('submit',event => {event.preventDefault();void submit(input.value,false);});
  retry.addEventListener('click',() => {const message = input.value.trim();void submit(message || lastAttempt?.message || '',message ? false : (lastAttempt?.greeting ?? true));});
  closeButton.addEventListener('click',() => close()); panel.addEventListener('pointerdown',event => event.stopPropagation());
  panel.addEventListener('keydown',event => {
    event.stopPropagation();
    if (event.key === 'Escape') {event.preventDefault();close();return;}
    if (event.key !== 'Tab') return;
    const elements = [...panel.querySelectorAll('button:not(:disabled),input:not(:disabled)')].filter(element => !element.closest('[hidden]'));
    const first = elements[0], last = elements.at(-1);
    if (event.shiftKey && document.activeElement === first) {event.preventDefault();last.focus();}
    else if (!event.shiftKey && document.activeElement === last) {event.preventDefault();first.focus();}
  });
  mic.addEventListener('click',async() => {
    if(micStarting){stopMic();return;}
    if(transcribing||!active)return;
    if (listening) {if(recorder&&recorder.state!=='inactive'){recorder.stop();mic.textContent='...';setStatus('TRANSCRIBING WITH WHISPER...');}else{try {recognition?.stop();} catch {}} return;}
    if (pending) return;
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if(!Speech&&navigator.mediaDevices?.getUserMedia&&window.MediaRecorder){
      const npc=active,epoch=++captureEpoch;let microphone=null;
      micStarting=true;mic.textContent='…';mic.setAttribute('aria-label','Cancel microphone permission request');
      try{
        microphone=await navigator.mediaDevices.getUserMedia({audio:true});
        if(epoch!==captureEpoch||active!==npc){microphone.getTracks().forEach(t=>t.stop());return;}
        micStarting=false;stream=microphone;
        const audioChunks=[],types=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'];
        const mime=types.find(t=>MediaRecorder.isTypeSupported?.(t)),current=new MediaRecorder(microphone,mime?{mimeType:mime}:undefined);
        recorder=current;listening=true;mic.textContent='■';mic.setAttribute('aria-label','Stop and transcribe recording');mic.setAttribute('aria-pressed','true');setStatus('LISTENING · TAP STOP WHEN FINISHED');
        current.ondataavailable=e=>{if(e.data?.size)audioChunks.push(e.data);};
        current.onerror=()=>{
          microphone.getTracks().forEach(t=>t.stop());
          if(epoch===captureEpoch){stopMic();notice('Microphone recording failed. Check microphone permission and retry.');}
        };
        current.onstop=async()=>{
          microphone.getTracks().forEach(t=>t.stop());
          if(stream===microphone)stream=null;if(recorder===current)recorder=null;
          if(epoch!==captureEpoch||active!==npc)return;
          resetMic();transcribing=true;mic.textContent='…';setStatus('TRANSCRIBING WITH WHISPER…');
          try{
            const heard=await requestNpcTranscription(new Blob(audioChunks,{type:current.mimeType||'audio/webm'}));
            if(epoch!==captureEpoch||active!==npc)return;
            input.value=[input.value.trim(),heard].filter(Boolean).join(' ').slice(0,600);drafts.set(keyFor(npc),input.value);input.focus();setStatus('WHISPER READY · REVIEW THEN SEND');
          }catch(error){if(epoch===captureEpoch&&active===npc)notice(error.message||'Whisper transcription failed. Retry or type your message.');}
          finally{if(epoch===captureEpoch){transcribing=false;resetMic();}}
        };
        current.start();return;
      }catch(error){
        microphone?.getTracks().forEach(t=>t.stop());
        if(epoch!==captureEpoch||active!==npc)return;
        micStarting=false;stream=null;recorder=null;resetMic();notice(error.name==='NotAllowedError'?'Allow microphone access to record a message.':'Could not start microphone recording. Try keyboard dictation.');return;
      }
    }
    if (!Speech) {input.placeholder = 'Use the microphone on your keyboard';input.focus();notice('Use your keyboard microphone to dictate a message.');return;}
    if (pending && input.readOnly) return;
    stopMic();const current = new Speech();recognition = current;listening = true;
    current.lang = navigator.language || 'en-US';current.interimResults = false;current.maxAlternatives = 1;
    mic.textContent = '■';mic.setAttribute('aria-label','Stop listening');mic.setAttribute('aria-pressed','true');
    current.onresult = event => {
      if (recognition !== current || !active) return;
      const heard = event.results?.[0]?.[0]?.transcript?.trim();
      if (heard) {input.value = [input.value.trim(),heard].filter(Boolean).join(' ').slice(0,600);drafts.set(keyFor(active),input.value);input.focus();}
    };
    current.onerror = event => {
      if (recognition !== current || event.error === 'aborted') return;
      const message = event.error === 'not-allowed' ? 'Microphone permission is off. Allow it in your browser, or type your message.' : event.error === 'no-speech' ? 'No speech was heard. Tap the microphone and try again.' : 'Voice input is unavailable here. Use your keyboard microphone or type your message.';
      notice(message);input.placeholder = 'Type, or use your keyboard microphone';input.focus();
    };
    current.onend = () => {if (recognition === current) {recognition = null;resetMic();}};
    try {current.start();} catch {recognition = null;resetMic();notice('Microphone could not start. Type or use keyboard dictation.');}
  });
  ttsButton.addEventListener('click',()=>{const history=active&&conversations.get(keyFor(active))||[];const last=[...history].reverse().find(x=>x.role==='assistant');if(last)speakReply(last.content,active);else notice('There is no NPC reply to play yet.');});
  document.addEventListener('visibilitychange',() => {if (document.hidden){stopMic();stopSpeech();}});
  return {open,close,callout,updateController(state,now){if(active&&state.connected)padKeyboard.update(state,now);else padKeyboard.hide();},get isOpen(){return !!active;}};
}
