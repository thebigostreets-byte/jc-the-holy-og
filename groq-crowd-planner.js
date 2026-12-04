const ACTIONS=new Set(['work','rest','explore','socialize']);
export function createGroqCrowdPlanner({request=globalThis.fetch?.bind(globalThis),isOnline=()=>globalThis.navigator?.onLine!==false}={}){
 let nextAt=0,busy=false,disposed=false,controller=null,cursor=0,failures=0,available=null,checkAt=0;
 return {update(npcs,position,now){
  if(disposed||busy||now<nextAt||!request||!isOnline()||globalThis.document?.hidden||available===false&&now<checkAt)return;
  nextAt=now+12000;
  const eligible=npcs.filter(n=>!n.collapse&&!n.event&&!n.missionHeld&&!n.prayerPending&&!n.gatherTask&&n.position.distanceToSquared(position)<120*120);if(!eligible.length)return;
  const chosen=[];for(let i=0;i<Math.min(6,eligible.length);i++)chosen.push(eligible[(cursor+i)%eligible.length]);cursor+=6;
  const snapshot=chosen.map(n=>({id:String(n.id),name:n.name,faction:n.faction,occupation:n.occupation,personality:n.personality,state:n.state,activity:n.currentActivity,allegiance:n.allegiance}));
  busy=true;controller=new AbortController();const timer=setTimeout(()=>controller.abort(),2800);
  const signal=controller.signal;
  Promise.resolve().then(async()=>{
   if(available===null||now>=checkAt){
    const health=await request('/api/healthz',{credentials:'same-origin',cache:'no-store',signal});
    if(!health.ok&&health.status!==404)throw Error('Planner discovery unavailable');
    available=health.ok&&(await health.json()).npcPlanner===true;checkAt=now+60000;
   }
   if(disposed||!available)return null;
   const response=await request('/api/npc-plan',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({npcs:snapshot}),signal});
   if(!response.ok)throw Error('planner unavailable');return response.json();
  }).then(result=>{
   if(disposed||!result)return;failures=0;const time=globalThis.performance?.now?.()||now;
   for(const row of result.decisions||[]){const npc=chosen.find(n=>String(n.id)===row.id);if(!npc||!ACTIONS.has(row.action)||npc.collapse||npc.event||npc.missionHeld||npc.prayerPending||npc.gatherTask)continue;npc.aiPlan={action:row.action,expires:time+30000};npc.aiProvider='groq';}
  }).catch(()=>{if(!disposed){failures++;nextAt=(globalThis.performance?.now?.()||now)+Math.min(60000,12000*failures);}}).finally(()=>{clearTimeout(timer);busy=false;controller=null;});
 },dispose(){disposed=true;controller?.abort();},stats:()=>({busy,failures,nextAt,available})};
}
