export const MAX_WANTED_STARS=5;
export function createWantedState(){return {stars:0,score:0,expiresAt:0,lastSeenAt:-Infinity,incidents:0};}
export function recordWitnessedPlayerCrime(state,{witnessCount=0,severity=1,now=0}={}){
 if(!state||witnessCount<1)return null;
 const points=Math.max(1,Math.min(5,Math.round(Number(severity)||1)));
 state.score=Math.min(MAX_WANTED_STARS*2,state.score+points);
 state.stars=Math.min(MAX_WANTED_STARS,Math.max(1,Math.ceil(state.score/2)));
 state.expiresAt=now+18000+state.stars*6500;state.incidents++;
 return {stars:state.stars,expiresAt:state.expiresAt,incidents:state.incidents};
}
export function updateWantedState(state,now,{officerSight=false}={}){
 if(!state?.stars)return {stars:0,cleared:false};
 if(officerSight){state.lastSeenAt=now;state.expiresAt=Math.max(state.expiresAt,now+9000);}
 if(now>=state.expiresAt&&now-state.lastSeenAt>=9000){state.stars=0;state.score=0;state.expiresAt=0;state.lastSeenAt=-Infinity;return {stars:0,cleared:true};}
 return {stars:state.stars,cleared:false};
}
export function wantedLabel(stars){return '★'.repeat(Math.max(0,Math.min(MAX_WANTED_STARS,stars)))+'☆'.repeat(MAX_WANTED_STARS-Math.max(0,Math.min(MAX_WANTED_STARS,stars)));}
