// Bounded local simulation: powers require a target, range, line of sight and cooldown.
export const NPC_POWERS=Object.freeze({heal:{name:'Healing',cooldown:9000,range:24},shield:{name:'Protection',cooldown:12000,range:18},speed:{name:'Super Speed',cooldown:8000,range:0},lightning:{name:'Lightning',cooldown:6500,range:32},fire:{name:'Hellfire',cooldown:7500,range:28},repel:{name:'Force Push',cooldown:7000,range:12}});
const identities=[
 ['protector','checking the street for neighbors who need protection','guarding a frightened neighbor'],
 ['medic','searching for injured residents','kneeling to give first aid'],
 ['performer','finding an audience for a street performance','performing a dance for passersby'],
 ['tourist','finding a clear view for a photograph','taking a photograph of the skyline'],
 ['courier','hurrying to the next delivery','checking a delivery address'],
 ['skeptic','keeping distance while watching the unusual activity','recording evidence on a phone'],
 ['devout','visiting a quiet place to pray','kneeling in prayer'],
 ['opportunist','looking for unattended supplies','checking their collected supplies']
];
export function npcIndividual(npc){const seed=String(npc.contactId??npc.id??npc.slot??0).split('').reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,17),row=identities[seed%identities.length];return {kind:row[0],travel:row[1],action:row[2],duration:5000+seed%7000,pace:.78+(seed%55)/100};}
export function grantNpcPower(npc,id,enabled=true){if(!npc||npc.collapse||!NPC_POWERS[id])return false;npc.powers??=[];if(enabled){if(!npc.powers.includes(id))npc.powers.push(id);}else npc.powers=npc.powers.filter(value=>value!==id);npc.powerCooldowns??={};return true;}
export function chooseNpcPower(npc,others,now,canSee=()=>true){
 if(npc.collapse||npc.inVehicle||npc.missionHeld||now<(npc.stunnedUntil||0))return null;
 for(const id of npc.powers||[]){const spec=NPC_POWERS[id];if(!spec||now<(npc.powerCooldowns?.[id]||0))continue;
 const friendly=other=>other===npc||other.faction===npc.faction||['civilian','authority','angel'].includes(npc.faction)&&['civilian','authority','angel'].includes(other.faction);
 const candidates=others.filter(other=>!other.collapse&&!other.inVehicle&&npc.position.distanceToSquared(other.position)<=spec.range**2&&canSee(npc,other));
 let target;
 if(id==='heal')target=candidates.filter(other=>friendly(other)&&other.health<80).sort((a,b)=>a.health-b.health)[0];
 else if(id==='shield')target=candidates.find(other=>friendly(other)&&['fear','injured','retreat'].includes(other.state)&&now>(other.shieldUntil||0));
 else if(id==='speed'){if(npc.moving&&npc.position.distanceToSquared(npc.target)>225)target=npc;}
 else target=candidates.find(other=>other!==npc&&!friendly(other)&&(other.faction==='demon'||npc.faction==='demon'||other.criminalIntent));
 if(target)return {id,target};
 }return null;
}
export function applyNpcPower(npc,choice,now,{damage=()=>{},push=()=>{},effect=()=>{}}={}){
 const {id,target}=choice,spec=NPC_POWERS[id];npc.powerCooldowns??={};npc.powerCooldowns[id]=now+spec.cooldown;npc.powerPoseUntil=now+850;npc.lastPower=id;
 if(id==='heal'){target.health=Math.min(100,(target.health??100)+32);target.state='awe';target.currentActivity=`recovering after ${npc.name} healed them`;target.emotionUntil=now+2500;}
 else if(id==='shield')target.shieldUntil=now+6000;
 else if(id==='speed')npc.speedUntil=now+4500;
 else if(id==='repel')push(target,npc.position,8);
 else damage(target,{damage:id==='fire'?18:26,origin:npc.position,actorIdentity:npc.name,cause:id,eventType:'npc-power-hit'});
 npc.currentActivity=`using ${spec.name.toLowerCase()} to ${id==='heal'?'heal':id==='shield'?'protect':id==='speed'?'reach their destination': 'fight'}${target===npc?'':` ${target.name}`}`;effect({id,source:npc,target});return true;
}
