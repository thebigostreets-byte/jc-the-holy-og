export function findCarArrival(position,{groundAt,isSafe,isRoadway}){
 let fallback=null;
 for(let radius=8;radius<=80;radius+=8)for(let i=0;i<24;i++){
  const angle=i*Math.PI/12,x=position.x+Math.sin(angle)*radius,z=position.z+Math.cos(angle)*radius;
  const y=groundAt(x,z);if(!Number.isFinite(y)||!isSafe(x,z,3))continue;
  const point={x,y,z};if(isRoadway(x,z))return point;fallback??=point;
 }
 return fallback;
}
