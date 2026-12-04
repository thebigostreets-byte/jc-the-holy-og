export function nearestAvailableSoul(souls,position){
 let best=null,bestDistance=Infinity;
 for(const soul of souls){
  if(soul.userData?.collected)continue;
  const distance=soul.position.distanceToSquared(position);
  if(distance<bestDistance){best=soul;bestDistance=distance;}
 }
 return best;
}
