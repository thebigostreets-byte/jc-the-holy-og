function onSegment(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],cross=(x-a[0])*dz-(z-a[1])*dx;return Math.abs(cross)<=1e-7*Math.max(1,Math.hypot(dx,dz))&&x>=Math.min(a[0],b[0])-1e-7&&x<=Math.max(a[0],b[0])+1e-7&&z>=Math.min(a[1],b[1])-1e-7&&z<=Math.max(a[1],b[1])+1e-7;}
export function pointInRing(x,z,ring){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[j],b=ring[i];if(onSegment(x,z,a,b))return true;if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
export function createDistrictLookup(data){
 if(data.schema!==1||!Array.isArray(data.districts))throw Error('Invalid district boundaries');
 const districts=data.districts;
 return {districts,source:data.source,origin:data.origin,projection:data.projection,at(x,z){if(!Number.isFinite(x)||!Number.isFinite(z))return null;for(const district of districts)for(const part of district.parts){const b=part.bounds;if(x<b[0]||z<b[1]||x>b[2]||z>b[3])continue;if(pointInRing(x,z,part.outer)&&!part.holes.some(r=>pointInRing(x,z,r)))return district;}return null;}};
}
