function voiceGender(voice) {
  const name=String(voice?.name||'').toLowerCase();
  if(/\b(female|woman|girl|samantha|victoria|karen|zira|aria|jenny|susan|ava|allison|moira|tessa|serena|siri female)\b/.test(name))return 'female';
  if(/\b(male|man|guy|matthew|daniel|alex|david|tom|aaron|fred|jorge|lee|rishi|siri male)\b/.test(name))return 'male';
  return null;
}
function hash(value){let h=2166136261;for(const char of String(value??''))h=Math.imul(h^char.charCodeAt(0),16777619);return h>>>0;}
export function selectNpcVoice(voices,gender,id='') {
  const wanted=gender==='female'?'female':'male';
  const matches=(voices||[]).filter(voice=>/^en([_-]|$)/i.test(voice.lang||'')&&voiceGender(voice)===wanted);
  return matches.length?matches[hash(id)%matches.length]:null;
}
