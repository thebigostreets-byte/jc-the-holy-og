// A virtual census; identities are generated on demand rather than a million meshes.
import {householdHomeStyle,stableHomeHash} from './neighborhood-homes.js?v=224';
import {npcCrowdSusceptibility} from './npc-mind.js';
export const POPULATION_SIZE=1_000_000;
const female=['Mara','Nia','Imani','Rae','Zuri','Noor','Sofia','Jade','Ari','Lena'];
const male=['Darius','Ezra','Theo','Jonah','Micah','Cal','Eli','Mateo','Kai','Andre'];
const last=['Reyes','Brooks','Chen','Patel','Morgan','Rivera','Grant','Kim','Ortiz','Ward','Singh','Cole','Nguyen','Hayes','Bell','Cruz'];
const jobs=['nurse','casino dealer','chef','musician','driver','student','security officer','engineer','shopkeeper','gardener'];
const traits=['reserved','outgoing','skeptical','optimistic','patient','impulsive','practical','artistic'];
function hash(n){n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return (n^(n>>>16))>>>0;}
export function allegiance(score){return score>=3?'religious':score<=-3?'satanic':'neutral';}
export function identity(id,{gender:requestedGender}={}){id=((Math.trunc(id)%POPULATION_SIZE)+POPULATION_SIZE)%POPULATION_SIZE;const h=hash(id+17),r=hash(h),gender=requestedGender==='male'||requestedGender==='female'?requestedGender:(h%2?'male':'female'),givenName=gender==='male'?male[(h>>>1)%male.length]:female[(h>>>1)%female.length],familyName=last[r%last.length],alignmentScore=h%10<2?-3:h%10<4?3:0,occupation=jobs[r%jobs.length],workStart=occupation==='casino dealer'?15:occupation==='driver'?6:7+(r%3);return {id,gender,givenName,familyName,alignmentScore,allegiance:allegiance(alignmentScore),name:`${givenName} ${familyName} ${String(id+1).padStart(6,'0')}`,personality:traits[h%traits.length],occupation,schedule:{wakeHour:5+h%3,workStart,workEnd:(workStart+7+(h%3))%24,daysOff:[r%7,(r+1)%7]},vehicle:{type:['sedan','pickup','compact','walk','rideshare'][hash(r+5)%5],color:['silver','white','black','red','blue'][hash(r+8)%5]},finances:['low','working','comfortable'][hash(h+9)%3],favoriteLocation:({nurse:'community clinic', 'casino dealer':'casino floor',chef:'neighborhood restaurant',musician:'live music venue',driver:'airport and taxi stands',student:'local library', 'security officer':'civic center',engineer:'convention district',shopkeeper:'home neighborhood',gardener:'public park'})[occupation],courage:(h%101)/100,curiosity:(r%101)/100,kindness:(hash(r)%101)/100,openness:hash(id+311)%101,skepticism:hash(id+719)%101,curiosityScore:hash(id+1291)%101,conformity:(hash(id+1733)%101)/100,gameBelief:0,pace:.8+(h%60)/100,home:{x:(hash(id+500)%34000)-17000,z:(hash(id+900)%34000)-17000}};}
export function chooseDecision(profile,{hour=12,day=null,danger=false,miracle=false,cityBalance=50,safetyPressure=0}={}){
 if(danger)return profile.courage>.75&&profile.kindness>.55?'help':'flee';
 if(miracle)return profile.curiosity>.55?'investigate':'observe';
 if(hour<6||hour>=23)return 'rest';
 if(safetyPressure>=.6&&(profile.courage??.5)<.55)return 'rest';
 const daysOff=profile.schedule?.daysOff||[],dayOff=Number.isInteger(day)&&daysOff.includes(day);
 const start=profile.schedule?.workStart??8,end=profile.schedule?.workEnd??17,inShift=start<end?hour>=start&&hour<end:hour>=start||hour<end;
 if(inShift&&!dayOff)return 'work';
 const cityHope=Math.max(0,Math.min(100,(Number(cityBalance)||0)-safetyPressure*36));
 if(cityHope>=70&&(profile.kindness??0)>.55)return 'socialize';
 if(cityHope<=30&&(profile.courage??1)<.35)return 'rest';
 if(dayOff)return profile.curiosity>.5?'explore':'socialize';
 return profile.curiosity>.5?'explore':'socialize';
}
export function householdForSlot(slot,x,z){
 const unit=Math.floor(slot/3),member=slot%3,styles=['couple','adult-roommates','family','extended-family'],type=styles[stableHomeHash(`household:${unit}`)%styles.length];
 const roles=type==='couple'?['partner','partner','adult neighbor']:type==='adult-roommates'?['housemate','housemate','housemate']:type==='family'?['parent','parent','adult child']:['sibling','sibling','relative'];
 const ownHome=type!=='couple'||member<2,householdId=ownHome?`home-${unit}`:`home-${unit}-neighbor`,householdType=ownHome?type:'single adult';
 const home=householdHomeStyle(x,z,householdId),surnames=['Reyes','Brooks','Chen','Patel','Morgan','Rivera','Grant','Kim','Ortiz','Ward','Singh','Cole','Nguyen','Hayes','Bell','Cruz'];
 return {householdId,householdType,householdSurname:surnames[stableHomeHash(`surname:${householdId}`)%surnames.length],householdRole:ownHome?roles[member]:'neighbor',householdSize:ownHome?(type==='couple'?2:3):1,age:ownHome&&type==='family'&&member===2?24+stableHomeHash(`age:${unit}`)%12:25+stableHomeHash(`age:${unit}:${member}`)%46,...home};
}
export function peerInfluence(source,target,situation='calm'){
 const stance=source.alignmentScore||0;
 const conviction=Math.abs(stance)/10;
 if(conviction<.2||source.id===target.id)return 0;
 const leadership=source.personality==='outgoing'?1.4:source.occupation==='security officer'||source.occupation==='nurse'?1.2:.8;
 const urgency=/fear|respond|awe/.test(situation)?1.4:1;
 const memories=target.lifeMemory?.memories||[];
 const familiar=memories.some(memory=>memory.type==='conversation'&&memory.with===source.name);
 const sameHousehold=source.householdId!=null&&source.householdId===target.householdId;
 const establishedOpponent=Math.abs(target.alignmentScore||0)>=3&&Math.sign(target.alignmentScore)!==Math.sign(stance);
 const relationship=sameHousehold?1.25:familiar?1.1:1;
 const resistance=establishedOpponent?.64:1;
 return Math.sign(stance)*.26*conviction*leadership*urgency*npcCrowdSusceptibility(target)*relationship*resistance;
}
export function createPopulation(storage){
 if(storage===undefined)try{storage=globalThis.localStorage;}catch{storage=null;}
let records={};try{records=JSON.parse(storage?.getItem('jc-census-v1')||'{}');}catch{}const visited=new Map(Object.entries(records).slice(-512).map(([id,r])=>[Number(id),r]));
 // Changed allegiance is tracked separately from short-term memories. The
 // ledger covers residents the player has influenced, not simulated crowds.
 const maxInfluencedResidents=50000;
 let savedScores={};
 try{savedScores=JSON.parse(storage?.getItem('jc-allegiance-v1')||'{}');}catch{}
 if(!savedScores||typeof savedScores!=='object'||Array.isArray(savedScores))savedScores={};
 const scores=new Map();
 for(const [key,value] of Object.entries(savedScores)){
  const id=Number(key),score=Number(value);
  if(Number.isInteger(id)&&id>=0&&id<POPULATION_SIZE&&Number.isFinite(score)){
   scores.set(id,Math.max(-10,Math.min(10,score)));
   if(scores.size>=maxInfluencedResidents)break;
  }
 }
 // Preserve influence recorded by earlier versions when no ledger entry exists.
 let scoreDirty=false;
 for(const [id,row] of visited){
  if(scores.size>=maxInfluencedResidents)break;
  if(!scores.has(id)&&Number.isInteger(id)&&id>=0&&id<POPULATION_SIZE&&Number.isFinite(row?.alignmentScore)){scores.set(id,row.alignmentScore);scoreDirty=true;}
 }
 const totals={good:0,evil:0,neutral:0};
 function category(score){
  const side=allegiance(score);
  return side==='religious'?'good':side==='satanic'?'evil':'neutral';
 }
 for(const score of scores.values())totals[category(score)]++;
 function trackScore(id,score){
  if(!Number.isInteger(id)||id<0||id>=POPULATION_SIZE||!Number.isFinite(score))return;
  if(!scores.has(id)&&scores.size>=maxInfluencedResidents)return;
  if(scores.has(id))totals[category(scores.get(id))]--;
  score=Math.max(-10,Math.min(10,score));
  scores.set(id,score);totals[category(score)]++;scoreDirty=true;
 }
 function influenceSummary(){
  return {...totals,tracked:scores.size,capacity:maxInfluencedResidents};
 }
 function cityBalance(base=50){
  const value=Number(base),summary=influenceSummary();
  const shift=25*(summary.good-summary.evil)/(100+summary.good+summary.evil);
  return Math.max(0,Math.min(100,(Number.isFinite(value)?value:50)+shift));
 }
 function remember(npc,type){const row=visited.get(npc.id)||{memories:[],trust:0};row.memories=[...row.memories,{type,time:Date.now()}].slice(-6);row.trust=Math.max(-10,Math.min(10,row.trust+(/heal|rescue|bless|restore/.test(type)?1:/destroy|collapse|lightning/.test(type)?-1:0)));visited.delete(npc.id);visited.set(npc.id,row);while(visited.size>512)visited.delete(visited.keys().next().value);npc.lifeMemory=row;}
 function flush(){
  try{storage?.setItem('jc-census-v1',JSON.stringify(Object.fromEntries(visited)));}catch{}
  if(scoreDirty)try{storage?.setItem('jc-allegiance-v1',JSON.stringify(Object.fromEntries(scores)));scoreDirty=false;}catch{}
 }
 function forSlot(x,z,slot,{gender}={}){const cellX=Math.max(0,Math.min(39,Math.floor((x+17500)/875))),cellZ=Math.max(0,Math.min(39,Math.floor((z+17500)/875)));const id=((cellZ*40+cellX)*625+slot)%POPULATION_SIZE;const profile=identity(id,{gender}),lifeMemory=visited.get(id)||{memories:[],trust:0};profile.alignmentScore=scores.get(id)??lifeMemory.alignmentScore??profile.alignmentScore;profile.allegiance=allegiance(profile.alignmentScore);profile.gameBelief=lifeMemory.gameBelief??profile.gameBelief;profile.simulationBeliefStage=lifeMemory.simulationBeliefStage??'skeptic';return {...profile,lifeMemory};}
 function influence(npc,actor,beneficial,strength=1){const row=visited.get(npc.id)||{memories:[],trust:0};const delta=(actor==='satan'?-1:1)*(beneficial?1.2:-.8)*(1.25-npc.courage*.5)*Math.max(.1,Math.min(4,Number(strength)||1));npc.alignmentScore=Math.max(-10,Math.min(10,(row.alignmentScore??npc.alignmentScore??0)+delta));npc.allegiance=allegiance(npc.alignmentScore);row.alignmentScore=npc.alignmentScore;trackScore(npc.id,npc.alignmentScore);visited.set(npc.id,row);npc.lifeMemory=row;}
 function converse(source,target){const delta=peerInfluence(source,target,source.state);if(!delta)return false;const row=visited.get(target.id)||{memories:[],trust:0};target.alignmentScore=Math.max(-10,Math.min(10,(row.alignmentScore??target.alignmentScore??0)+delta));const prior=target.allegiance;target.allegiance=allegiance(target.alignmentScore);row.alignmentScore=target.alignmentScore;trackScore(target.id,target.alignmentScore);row.memories=[...row.memories,{type:'conversation',with:source.name,belief:source.allegiance,time:Date.now()}].slice(-6);visited.delete(target.id);visited.set(target.id,row);while(visited.size>512)visited.delete(visited.keys().next().value);target.lifeMemory=row;return prior!==target.allegiance;}
 function updateSimulationBelief(npc,message){
  if(!npc||typeof message!=='string'||!/(\b(?:game|video game|simulation|simulated|npc|non[- ]player character|character in a game|we(?:'re| are) in a game)\b)/i.test(message))return false;
  const row=visited.get(npc.id)||{memories:[],trust:0},belief=Number(row.gameBelief??npc.gameBelief)||0;
  const witnessed=[...(npc.witnessMemory?.entries||[]).map(item=>item.text||''),...(npc.lifeMemory?.memories||[]).map(item=>item.type||'')].join(' ');
  const evidence=/\b(fly|flying|hover|teleport|miracle|lightning|healed|blessed|supernatural|vanished|reappear)\b/i.test(witnessed)?100:0;
  const relationship=Math.max(-100,Math.min(100,(Number(row.trust??npc.lifeMemory?.trust)||0)*10));
  const impact=evidence*.45+relationship*.12+(npc.openness||0)*.1+(npc.curiosityScore||0)*.1-(npc.skepticism||0)*.16;
  npc.gameBelief=Math.max(0,Math.min(100,belief+impact*.25));
  npc.simulationBeliefStage=npc.gameBelief>=70?'believer':npc.gameBelief>=35?'curious':'skeptic';
  row.gameBelief=npc.gameBelief;row.simulationBeliefStage=npc.simulationBeliefStage;row.conversations=(row.conversations||0)+1;row.memories=[...(row.memories||[]),{type:'simulation-claim',stage:row.simulationBeliefStage,time:Date.now()}].slice(-6);
  visited.delete(npc.id);visited.set(npc.id,row);while(visited.size>512)visited.delete(visited.keys().next().value);npc.lifeMemory=row;return true;
 }
 return {size:POPULATION_SIZE,forSlot,remember,influence,converse,updateSimulationBelief,influenceSummary,cityBalance,flush};
}
