export function createFramePacer(){
 let nextFrameAt=-Infinity,lastInterval=-1;
 return {
  ready(now,interval=0){
   const target=Number.isFinite(interval)?Math.max(0,interval):0;
   if(target!==lastInterval){lastInterval=target;nextFrameAt=now;}
   if(now<nextFrameAt)return false;
   nextFrameAt=target===0||now-nextFrameAt>target?now+target:nextFrameAt+target;
   return true;
  },
  reset(){nextFrameAt=-Infinity;lastInterval=-1;}
 };
}
