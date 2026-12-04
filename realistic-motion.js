// Limit changes in velocity by acceleration, while keeping response independent of FPS.
export function groundAcceleration(velocity,desired,speed,sprinting=false){
 // Releasing super-run must brake with super-run strength, not walking acceleration.
 const horizontalSpeed=Math.hypot(velocity.x,velocity.z);
 const stopping=desired.x*desired.x+desired.z*desired.z<.01;
 const reversing=velocity.x*desired.x+velocity.z*desired.z<0;
 return stopping||reversing||horizontalSpeed>speed+1?240:sprinting?180:18;
}
export function accelerateVelocity(velocity,desired,speed,rate,acceleration,dt){
 const step=Math.max(0,Math.min(.1,dt)),blend=1-Math.exp(-rate*step);
 let dx=(desired.x*speed-velocity.x)*blend,dy=(desired.y*speed-velocity.y)*blend,dz=(desired.z*speed-velocity.z)*blend;
 const length=Math.hypot(dx,dy,dz),limit=Math.max(0,acceleration)*step,scale=length>limit&&length>0?limit/length:1;
 velocity.x+=dx*scale;velocity.y+=dy*scale;velocity.z+=dz*scale;
 return velocity;
}
