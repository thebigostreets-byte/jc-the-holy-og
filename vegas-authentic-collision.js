// Solid landmark volumes follow the authored part rotation and shape.
const CELL=96,EPS=1e-6;
const rotate=(x,z,a)=>[x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)];
function nearRectangle(x,z,hx,hz,r){return Math.max(0,Math.abs(x)-hx)**2+Math.max(0,Math.abs(z)-hz)**2<r*r+EPS;}
function segmentDistance(x,z,ax,az,bx,bz){
 const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
 return Math.hypot(x-ax-t*dx,z-az-t*dz);
}
function nearDiamond(x,z,rx,rz,r){
 if(rx<=EPS||rz<=EPS)return Math.hypot(x,z)<r;
 if(Math.abs(x)/rx+Math.abs(z)/rz<=1)return true;
 const v=[[rx,0],[0,rz],[-rx,0],[0,-rz]];
 return v.some((a,i)=>segmentDistance(x,z,...a,...v[(i+1)%4])<=r);
}
export function createVegasCollisionIndex(plan){
 const colliders=[],cells=new Map();
 for(const property of plan.properties)for(const part of property.parts){
  const s=part.s,d=part.d;
  const solid=s==='box'?d.every(n=>n>=3):s==='pyramid'?d.every(n=>n>=3):s==='sphere'?d.every(n=>n>=6):['cylinder','cone','taper'].includes(s)&&d[0]>=3&&d[1]>=3;
  if(!solid||['water','leaf','light'].includes(part.m))continue;
  const [px,pz]=rotate(part.p[0],part.p[2],property.rotation),x=property.position[0]+px,z=property.position[2]+pz,y=property.position[1]+part.p[1],angle=property.rotation+(part.r[1]||0);
  const hx=s==='sphere'?d[0]:s==='box'?d[0]/2:s==='pyramid'?d[0]*Math.SQRT1_2:d[0];
  const hz=s==='sphere'?d[2]:s==='box'?d[2]/2:s==='pyramid'?d[2]*Math.SQRT1_2:d[0];
  const hy=s==='sphere'?d[1]:d[1]/2,c=Math.abs(Math.cos(angle)),n=Math.abs(Math.sin(angle));
  const row={shape:s,x,y,z,angle,d,hx,hz,hy,min:{x:x-c*hx-n*hz,y:y-hy,z:z-n*hx-c*hz},max:{x:x+c*hx+n*hz,y:y+hy,z:z+n*hx+c*hz},property:property.key};
  colliders.push(row);
  for(let gx=Math.floor(row.min.x/CELL);gx<=Math.floor(row.max.x/CELL);gx++)for(let gz=Math.floor(row.min.z/CELL);gz<=Math.floor(row.max.z/CELL);gz++){
   const key=gx+':'+gz;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(row);
  }
 }
 function blockedAt(x,y,z,radius=1.2,height=3.6){
  if(![x,y,z,radius,height].every(Number.isFinite)||radius<0||height<=0)return false;
  const seen=new Set();
  for(let gx=Math.floor((x-radius)/CELL);gx<=Math.floor((x+radius)/CELL);gx++)for(let gz=Math.floor((z-radius)/CELL);gz<=Math.floor((z+radius)/CELL);gz++)for(const row of cells.get(gx+':'+gz)||[]){
   if(seen.has(row)||y+height<=row.min.y||y>=row.max.y)continue;seen.add(row);
   const [lx,lz]=rotate(x-row.x,z-row.z,-row.angle),localY=y-row.y;
   if(row.shape==='box'){if(nearRectangle(lx,lz,row.hx,row.hz,radius))return true;}
   else if(row.shape==='sphere'){
    const nearest=Math.max(localY,Math.min(localY+height,0)),section=Math.sqrt(Math.max(0,1-(nearest/row.hy)**2));
    if((lx/(row.hx*section+radius))**2+(lz/(row.hz*section+radius))**2<=1)return true;
   }else if(row.shape==='pyramid'){
    const section=Math.max(0,Math.min(1,(row.hy-Math.max(-row.hy,localY))/(row.hy*2)));
    if(nearDiamond(lx,lz,row.hx*section,row.hz*section,radius))return true;
   }else{
    const t=Math.max(0,Math.min(1,(Math.max(-row.hy,localY)+row.hy)/(2*row.hy))),top=row.shape==='cone'?0:row.shape==='taper'?row.d[2]:row.d[0];
    if(Math.hypot(lx,lz)<=row.d[0]+(top-row.d[0])*t+radius)return true;
   }
  }
  return false;
 }
 return {colliders,blockedAt,stats:()=>({volumes:colliders.length,cells:cells.size})};
}
