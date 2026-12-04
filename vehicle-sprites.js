import * as THREE from './three.module.js';
export const JC_CAR_ATLAS={url:'./vehicle-art/jc-white-gold-muscle-v1.webp',width:1774,height:887,
 frames:[[34,167,338,392],[361,159,796,392],[804,177,1337,355],[1353,163,1748,382],[31,579,333,816],[355,583,790,809],[790,602,1333,784],[1354,578,1751,809]]};
export function vehicleViewIndex(dx,dz,yaw=0){
 const angle=Math.atan2(dx*Math.sin(yaw)+dz*Math.cos(yaw),dx*Math.cos(yaw)-dz*Math.sin(yaw));
 return (Math.round(angle/(Math.PI/4))+8)%8;
}
// The drivable coupe is close-range gameplay geometry. Billboard photographs
// erase wheel steering, body depth and lighting, so retain the authored mesh at
// every camera angle instead of switching the car into a floating picture.
export function createPersonalCarSprite(car,model3D,divine){
 let disposed=false;
 function update(){
  if(disposed)return;
  model3D.visible=true;
  const halo=divine?.getObjectByName('floating gold roof halo');
  if(halo)halo.visible=car.userData.faction==='jesus';
 }
 update();
 return {update,dispose(){disposed=true;}};
}
