export const NPC_TALK_RANGE_METERS=65;

function relativeDirection(dx,dz){
 if(Math.abs(dx)>Math.abs(dz))return dx>=0?'to my east':'to my west';
 return dz>=0?'to my south':'to my north';
}

export function directConversationObservation(npc,player,{identity='JC the Holy OG',state='grounded',appearance='',canSee=true}={}){
 if(!npc?.position||!player||!canSee)return null;
 const dx=player.x-npc.position.x,dy=player.y-npc.position.y,dz=player.z-npc.position.z;
 const distance=Math.hypot(dx,dy,dz);
 if(distance>NPC_TALK_RANGE_METERS||Math.abs(dy)>48)return null;
 const rounded=Math.max(1,Math.round(distance));
 return {
  identity:String(identity||'JC the Holy OG').slice(0,40),
  state:String(state||'grounded').slice(0,24),
  appearance:String(appearance||'').slice(0,120),
  speakerVisible:true,
  proximity:distance<4?'right beside me':distance<14?'a few steps away':'nearby',
  direction:relativeDirection(dx,dz),
  distanceMeters:rounded,
 };
}
