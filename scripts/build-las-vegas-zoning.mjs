import {gzipSync} from 'node:zlib';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';

const endpoint='https://maps.clarkcountynv.gov/arcgis/rest/services/OpenData/PlanningandZoning/MapServer/7/query';
const districtData=JSON.parse(await readFile('data/district-boundaries.json','utf8'));
const lasVegas=districtData.districts.find(district=>district.name==='City of Las Vegas');
if(!lasVegas?.parts?.length)throw Error('City of Las Vegas district boundary is missing.');
const origin=districtData.origin.slice(0,2),projection='JC EPSG:32611 approximate affine';
const bounds=lasVegas.parts.reduce((out,part)=>[Math.min(out[0],part.bounds[0]),Math.min(out[1],part.bounds[1]),Math.max(out[2],part.bounds[2]),Math.max(out[3],part.bounds[3])],[Infinity,Infinity,-Infinity,-Infinity]);
const geometry={xmin:origin[0]+bounds[0],ymin:origin[1]-bounds[3],xmax:origin[0]+bounds[2],ymax:origin[1]-bounds[1],spatialReference:{wkid:32611}};
const A=6378137,F=1/298.257223563,E2=F*(2-F),EP2=E2/(1-E2),K=.9996;
function project(lon,lat){
 const p=lat*Math.PI/180,l=lon*Math.PI/180,l0=-117*Math.PI/180,s=Math.sin(p),c=Math.cos(p),t=Math.tan(p),n=A/Math.sqrt(1-E2*s*s),T=t*t,C=EP2*c*c,d=c*(l-l0);
 const m=A*((1-E2/4-3*E2**2/64-5*E2**3/256)*p-(3*E2/8+3*E2**2/32+45*E2**3/1024)*Math.sin(2*p)+(15*E2**2/256+45*E2**3/1024)*Math.sin(4*p)-(35*E2**3/3072)*Math.sin(6*p));
 return [500000+K*n*(d+(1-T+C)*d**3/6+(5-18*T+T*T+72*C-58*EP2)*d**5/120),K*(m+n*t*(d*d/2+(5-T+9*C+4*C*C)*d**4/24+(61-58*T+T*T+600*C-330*EP2)*d**6/720))];
}
const round=value=>Math.round(value*100)/100;
function partFromPolygon(rings){
 const projected=rings.map(ring=>simplifyClosedRing(ring.map(([lon,lat])=>{const [e,n]=project(lon,lat);return [round(e-origin[0]),round(origin[1]-n)];}),2));
 const outer=projected[0];if(!Array.isArray(outer)||outer.length<4)return null;
 const all=projected.flat(),xs=all.map(point=>point[0]),zs=all.map(point=>point[1]);
 return {outer,holes:projected.slice(1).filter(ring=>ring.length>=4),bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
}
function simplifyClosedRing(ring,tolerance){
 const points=ring.slice(0,-1),count=points.length;if(count<5)return ring;
 let far=0,farthest=-1;
 for(let i=1;i<count;i++){const dx=points[i][0]-points[0][0],dz=points[i][1]-points[0][1],distance=dx*dx+dz*dz;if(distance>farthest){farthest=distance;far=i;}}
 if(far<2||count-far<2)return ring;
 const simplify=line=>{
  const keep=new Uint8Array(line.length);keep[0]=keep[line.length-1]=1;const stack=[[0,line.length-1]],limit=tolerance*tolerance;
  while(stack.length){const [start,end]=stack.pop(),a=line[start],b=line[end],dx=b[0]-a[0],dz=b[1]-a[1],length2=dx*dx+dz*dz;let best=-1,index=-1;
   for(let i=start+1;i<end;i++){const point=line[i],t=length2?Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dz)/length2)):0,ex=point[0]-(a[0]+t*dx),ez=point[1]-(a[1]+t*dz),distance=ex*ex+ez*ez;if(distance>best){best=distance;index=i;}}
   if(best>limit){keep[index]=1;stack.push([start,index],[index,end]);}
  }
  return line.filter((_,index)=>keep[index]);
 };
 const first=simplify(points.slice(0,far+1)),second=simplify([...points.slice(far),points[0]]);
 const output=[...first,...second.slice(1,-1)];output.push(output[0]);return output.length>=4?output:ring;
}
function esriPolygons(rings){
 const area=ring=>ring.reduce((sum,p,i)=>{const q=ring[(i+1)%ring.length];return sum+p[0]*q[1]-q[0]*p[1];},0);
 const inside=(point,ring)=>{let value=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])value=!value;}return value;};
 const polygons=rings.filter(ring=>ring.length>=4&&area(ring)<0).map(outer=>[outer]);
 for(const hole of rings.filter(ring=>ring.length>=4&&area(ring)>0)){const owner=polygons.find(polygon=>inside(hole[0],polygon[0]));if(owner)owner.push(hole);}
 return polygons;
}
async function query(params){
 const url=new URL(endpoint);for(const [key,value] of Object.entries(params))url.searchParams.set(key,typeof value==='string'?value:JSON.stringify(value));
 const response=await fetch(url);if(!response.ok)throw Error(`Clark County zoning API HTTP ${response.status}: ${await response.text()}`);
 const data=await response.json();if(data.error)throw Error(`City of Las Vegas zoning API: ${data.error.message||JSON.stringify(data.error)}`);return data;
}

const spatial={geometry,geometryType:'esriGeometryEnvelope',inSR:'32611',spatialRel:'esriSpatialRelIntersects'};
const ids=await query({...spatial,where:'1=1',returnIdsOnly:'true',f:'json'}),objectIds=ids.objectIds;
if(!Array.isArray(objectIds)||!objectIds.length)throw Error('City of Las Vegas zoning API returned no features inside the district boundary.');
const ordered=[...objectIds].sort((a,b)=>a-b),features=[];
console.log(`Las Vegas envelope returned ${ordered.length} zoning feature IDs, first=${ordered[0]}.`);
for(let offset=0;offset<ordered.length;offset+=1){
 const page=await query({objectIds:String(ordered[offset]),outFields:'OBJECTID,ZONE',returnGeometry:'true',outSR:'4326',f:'json'});
 if(!Array.isArray(page.features)||!page.features.length)throw Error(`City of Las Vegas zoning API returned an empty page at offset ${offset}.`);
 for(const feature of page.features){
  const geometry=feature.geometry;if(!geometry)continue;
  const polygons=geometry.type==='Polygon'?[geometry.coordinates]:geometry.type==='MultiPolygon'?geometry.coordinates:Array.isArray(geometry.rings)?esriPolygons(geometry.rings):[];
  const parts=polygons.map(partFromPolygon).filter(Boolean);if(!parts.length)continue;
  const attributes=feature.properties||feature.attributes||{},zone=String(attributes.ZONE||'').trim().toUpperCase();
  features.push({zoneNo:String(attributes.OBJECTID),zoneCode:zone,zoning:zone,parts});
 }
}
if(features.length<ordered.length*.98)throw Error(`Converted only ${features.length} of ${ordered.length} City of Las Vegas zoning features.`);
const output={schema:'jc-las-vegas-zoning-polygons-v1',source:endpoint.replace('/query',''),sourceField:'ZONE',generatedAt:new Date().toISOString(),projection,origin,totalFeatures:ordered.length,features};
const json=JSON.stringify(output),target=path.resolve('data/las-vegas-zoning-v1.json.gz');
await writeFile(target,gzipSync(Buffer.from(json),{level:9,mtime:0}));
console.log(`Saved ${features.length}/${ordered.length} City of Las Vegas zoning polygons in the official district extent (${Buffer.byteLength(json)} bytes JSON) to ${target}.`);



