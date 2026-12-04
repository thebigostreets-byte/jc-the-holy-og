export function wantedHudModel({stars=0,officerSight=false}={}){
 const level=Math.max(0,Math.min(5,Math.floor(Number(stars)||0)));
 const active=Array.from({length:5},(_,index)=>index<level);
 const status=officerSight?'UNITS HAVE EYES ON YOU · BREAK LINE OF SIGHT':'SEARCHING LAST KNOWN POSITION · STAY HIDDEN';
 return {visible:level>0,level,active,status,ariaLabel:level?`${level} of 5 wanted stars. ${status.toLowerCase()}`:'No police response'};
}
