// Share one additional scene-render slot between mirrors and environment probes.
// The main view always renders; expensive captures back off after a slow capture.
export function createVisualCaptureBudget({interval=16,startAfter=0,now=()=>performance.now()}={}){
 let frame=-Infinity,next=startAfter,captures=0,deferred=0,lastCost=0,owner=null;
 return {
  claim(time,name){if(time===frame||time<next){deferred++;return null;}frame=time;owner=name;const start=now();let finished=false;
   return ()=>{if(finished)return;finished=true;lastCost=Math.max(0,now()-start);captures++;
    // RAF time precedes the capture; cooldown starts after its measured work.
    next=time+lastCost+Math.min(10000,Math.max(interval,lastCost*3));};
  },
  stats:()=>({captures,deferred,lastCostMs:lastCost,owner,maximumSceneCapturesPerFrame:1})
 };
}
