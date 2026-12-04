import {npcMindSnapshot} from './npc-mind.js';

const text = value => String(value || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();

export function replyOfflineNpcDialogue(npc, message = '', {greeting = false, mind = npcMindSnapshot(npc)} = {}) {
  const name = text(npc?.name) || 'Friend';
  const request = text(message).toLowerCase();
  const help = npc?.helpRequest;
  const entries = npc?.witnessMemory?.entries || [];
  const memories = entries.map(item => text(item?.text)).filter(Boolean).slice(-3);
  const visualMemory = entries.slice().reverse().find(item => item.witnessType !== 'hearsay' &&
    item.kind !== 'rumor' && !(Number(item.hearsayDepth) > 0) &&
    (item.sense === 'sight' || (!item.sense && /^I (?:saw|watched|witnessed)\b/i.test(text(item.text)))));
  const {sight, hearing, scent} = mind.senses;
  let reply;
  if (greeting || /^(hi|hello|hey|howdy|greetings)\b/.test(request)) {
    reply = help?.text ? `${name} here. ${text(help.text)}` : `${name} here. I can talk about what I’ve seen nearby, what I’m doing, or where I’m headed.`;
  } else if (/\b(what did you hear|do you hear|did you hear)\b/.test(request)) {
    reply = hearing || 'I haven’t heard anything clear enough to identify.';
  } else if (/\b(what do you smell|what did you smell|can you smell|do you smell)\b/.test(request)) {
    reply = scent ? `I smell ${scent}.` : 'I haven’t picked up a distinct smell.';
  } else if (/\b(what do you see|what did you see|did you see|what did you witness)\b/.test(request)) {
    reply = sight || text(visualMemory?.text) || 'I didn’t see enough to say what happened.';
  } else if (/\b(how do you feel|how are you feeling|how are you|are you scared)\b/.test(request) && mind.feeling) {
    reply = `I’m feeling ${mind.feeling}.`;
  } else if ((/^why[.? ]*$/.test(request) || /\b(why did you|why are you|what made you)\b/.test(request)) && mind.reason) {
    reply = mind.reason;
  } else if (/\b(what do you want|what is your goal|what are you trying to do)\b/.test(request) && mind.goal) {
    const goal = /^(?:to |[a-z]+ing\b)/i.test(mind.goal) ? mind.goal : `to ${mind.goal}`;
    reply = `My current goal is ${goal}.`;
  } else if (/\b(what happened|remember)\b/.test(request)) {
    reply = memories.length ? `What I remember: ${memories.join(' ')}` : 'I don’t have a clear memory of that. I won’t guess about what happened.';
  } else if (/\b(what are you doing|what are you up to|your activity|doing right now)\b/.test(request)) {
    reply = text(npc?.task?.label || npc?.currentActivity) ? `Right now, I’m ${text(npc.task?.label || npc.currentActivity)}.` : 'I’m taking a moment here. I don’t have a more specific task to report.';
  } else if (/\b(where are you|where do you live|what neighborhood)\b/.test(request)) {
    reply = text(npc?.neighborhood) ? `I’m around ${text(npc.neighborhood)}.` : 'I can’t place my neighborhood right now.';
  } else if (/\b(get in|ride|car|drive)\b/.test(request)) {
    const canRide = npc?.vehicle?.type && npc.vehicle.type !== 'walk' && !npc.inVehicle && !npc.collapse && !npc.missionHeld && !npc.gatherTask && !npc.prayerPending;
    reply = canRide ? 'I can ride with you. Let’s head to the car.' : 'I can’t get to a drivable car right now, so I’m staying here.';
    return {reply, actionIntent: canRide ? 'get_in_car' : 'none', truthStatus:'unknown', offline:true};
  } else if (/\b(pray|prayer|praying)\b/.test(request) && text(help?.prayerText)) reply = text(help.prayerText);
  else if (/\b(thank|thanks|appreciate)\b/.test(request)) reply = 'You’re welcome. Stay safe out there.';
  else if (/\b(bye|goodbye|see you)\b/.test(request)) reply = 'Take care. I’ll be around.';
  else reply = help?.text ? `${text(help.text)} I can only answer from what I know about this moment.` : 'I’m here, but I can only answer from what I know about this moment. Ask what I’ve seen, what I’m doing, or where I am.';
  return {reply, actionIntent:'none', truthStatus:'unknown', offline:true};
}
