const text=value=>String(value||'').replace(/[<>]/g,'').replace(/\s+/g,' ').trim();
const injured=npc=>!!npc&&(!!npc.collapse||(Number(npc.health??100)<=65)||['injured','falling'].includes(npc.state));
const eventLabel=event=>({
 'dark-attack':"Satan's attack nearby",
 'npc-gunfire':'the gunfire nearby',
 'gunfire':'the gunfire nearby',
 'traffic-impact':'the traffic accident',
 'building-collapse':'the building collapse',
 'trapped-fire':'the fire nearby',
 'building-fire':'the nearby fire'
}[event]||'the incident nearby');
let requestSequence=0;

function prayerText(type,target,incident){
 const name=text(target?.name)||'my neighbor';
 if(type==='household-medical')return `Jesus, please help ${name}, my ${text(target?.householdRole)||'family member'}. They are hurt and need healing after ${incident}. Keep them safe while I seek help, give our family courage, and guide JC to them with first aid. Amen.`;
 if(type==='comfort')return `God, this is ${name}. I am frightened by ${incident}. Please calm my breathing, protect the people around me, and give me courage to stay here and ask for help. Guide JC to me so I can tell someone what happened. Amen.`;
 return `Jesus, it is ${name}. I am hurt and need healing after ${incident}. Please ease my pain, keep me safe while I wait, and give me strength not to lose hope. Guide JC to me, or help someone bring first aid. Amen.`;
}

export function createHelpRequest(npc,household=[],at=Date.now()){
 if(!npc||npc.faction!=='civilian'||npc.prayerPending)return null;
 const id=`${String(npc.id)}:${Math.floor(at)}:${++requestSequence}`;
 const incident=npc.event?.type&&npc.event.type!=='prayer-request'?eventLabel(npc.event.type):'the incident';
 if(injured(npc)){const type='medical';return {id,type,requesterId:String(npc.id),targetId:String(npc.id),action:'heal',urgency:3,createdAt:at,objective:`Heal ${text(npc.name)||'resident'}`,text:'I am hurt and need healing. Please use Heal on me or bring first aid.',prayerText:prayerText(type,npc,incident)};}
 const relative=(household||[]).find(person=>person!==npc&&person.faction==='civilian'&&injured(person));
 if(relative){const type='household-medical';return {id,type,requesterId:String(npc.id),targetId:String(relative.id),action:'heal',urgency:3,createdAt:at,objective:`Help ${text(relative.name)||'my family member'}`,text:`${text(relative.name)||'My family member'}, my ${text(relative.householdRole)||'family member'}, is hurt. Please reach them and use Heal.`,prayerText:prayerText(type,relative,incident)};}
 if(npc.state==='fear'){const type='comfort';return {id,type,requesterId:String(npc.id),targetId:String(npc.id),action:'talk',urgency:2,createdAt:at,objective:`Talk with ${text(npc.name)||'resident'}`,text:`I am frightened by ${incident}. Please come talk with me.`,prayerText:prayerText(type,npc,incident)};}
 return null;
}

export function canResolveHelpRequest(request,action){
 if(!request||request.status==='resolved')return false;
 if(request.action==='heal')return action==='heal'||action==='intercede';
 return request.action===action;
}

export {injured as isNpcInjured};
