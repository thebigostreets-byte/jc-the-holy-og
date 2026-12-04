export function sectionAtWorldPosition(x,z,origin,bounds){
 const e=origin[0]+x,n=origin[1]-z;
 const c=Math.max(0,Math.min(34,Math.floor((e-bounds[0])/1000)));
 const r=Math.max(0,Math.min(34,Math.floor((n-bounds[1])/1000)));
 return `C${String(c).padStart(2,'0')}_R${String(r).padStart(2,'0')}`;
}

export function shouldRequestStreamTile(center,lastWanted,loading,now,retryAt){
 return !loading&&now>=retryAt&&center!==lastWanted;
}

// A live load can keep finishing while the player is inside its planned area.
// Leaving that area replaces its request immediately; loadArea still serializes
// attachment and cancels obsolete transport through the shared prefetch plan.
export function shouldRetargetStreamTile(center,lastWanted,loading,now,retryAt,covered){
 return loading&&now>=retryAt&&center!==lastWanted&&!covered;
}

export function streamFailureState(now){
 return {retryAt:now+5000,lastWanted:''};
}
