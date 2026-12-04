export function classifyGesture(dx,dy,durationMs,{swipeThreshold=42,holdMs=480,fingers=1,points=[]}={}){
  fingers=Math.max(1,Math.min(2,Math.round(fingers)||1));
  const distance=Math.hypot(dx,dy);
  const pathLength=points.length>1?points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-points[i].x,p.y-points[i].y),0):distance;
  let turn=0;
  for(let i=2;i<points.length;i++){const a=points[i-1],b=points[i-2],c=points[i];turn+=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);}
  if(pathLength>110&&distance<Math.max(32,pathLength*.36))return {type:'swipe',style:'circle',direction:'circle',distance,durationMs,fingers,pathLength};
  if(distance>=swipeThreshold){
    const angle=(Math.atan2(dy,dx)+Math.PI*2)%(Math.PI*2);
    const direction=['right','down-right','down','down-left','left','up-left','up','up-right'][Math.round(angle/(Math.PI/4))%8];
    const style=pathLength>distance*1.32&&Math.abs(turn)>800?'arc':durationMs<=180?'flick':'swipe';
    return {type:'swipe',style,direction,distance,durationMs,fingers,pathLength};
  }
  if(distance<=18&&points.some(p=>Math.hypot(p.x-points[0].x,p.y-points[0].y)>18))return {type:'cancel',distance,durationMs,fingers};
  if(distance<=18&&durationMs>=holdMs)return {type:'hold',distance,durationMs,fingers};
  if(distance<=18&&durationMs<holdMs)return {type:'tap',distance,durationMs,fingers};
  return {type:'cancel',distance,durationMs,fingers};
}

export const TWO_FINGER_MIRACLES=Object.freeze({
  up:'divine-beam','down':'beam-down',left:'teleport',right:'hypersonic',
  'up-left':'heal','up-right':'lightning','down-left':'rain','down-right':'telekinesis'
});
export const ARC_MIRACLES=Object.freeze({up:'heal','up-right':'shield',right:'hypersonic','down-right':'telekinesis',down:'rain','down-left':'cleanse',left:'teleport','up-left':'lightning'});
export const FLICK_MIRACLES=Object.freeze({up:'divine-beam','up-right':'lightning',right:'hypersonic','down-right':'telekinesis',down:'beam-down','down-left':'rain',left:'teleport','up-left':'heal'});

export function gestureAbility(result,selectedAbility,{faction='jc'}={}){
  const ability=gesturePower(result,selectedAbility);
  if(faction!=='satan')return ability;
  return ({'divine-beam':'heavenly-spear',heal:'soul-corruption',rain:'lightning',cleanse:'ruin-lives',shield:'stasis',teleport:'portal'})[ability]||ability;
}
function gesturePower(result,selectedAbility){
  if(result?.type!=='swipe')return selectedAbility;
  if(result.style==='circle')return result.fingers===2?'singularity':'vortex';
  if(result.fingers===2)return TWO_FINGER_MIRACLES[result.direction]||selectedAbility;
  if(result.style==='arc')return ARC_MIRACLES[result.direction]||selectedAbility;
  if(result.style==='flick')return FLICK_MIRACLES[result.direction]||selectedAbility;
  return selectedAbility;
}
