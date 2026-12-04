export function createPrayerLocator({npcs,prayerObjective,now=()=>performance.now(),cacheMs=250,moveThreshold=2}){
 let cachedAt=-Infinity,lastX=NaN,lastZ=NaN,cached=null;
 function invalidate(){cachedAt=-Infinity;}
 function find(position){
  const time=now(),moved=!Number.isFinite(lastX)||(position.x-lastX)**2+(position.z-lastZ)**2>moveThreshold**2;
  if(!moved&&time-cachedAt<cacheMs){
   if(!cached||cached.npc.prayerPending&&!cached.npc.collapse){
    if(cached){cached.target=prayerObjective(cached.npc);cached.position.copy(cached.target.position);cached.distance=cached.target.position.distanceTo(position);}
    return cached;
   }
  }
  cachedAt=time;lastX=position.x;lastZ=position.z;cached=null;
  for(const npc of npcs){
   if(!npc.prayerPending||npc.faction!=='civilian'||npc.collapse||!npc.helpRequest)continue;
   const target=prayerObjective(npc),distance=target.position.distanceTo(position);
   if(!cached||distance<cached.distance)cached={npc,target,position:target.position.clone(),distance,request:npc.helpRequest};
  }
  return cached;
 }
 return {find,invalidate};
}
