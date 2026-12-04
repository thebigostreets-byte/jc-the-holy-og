import {gzipSync} from 'node:zlib';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';

const endpoint='https://maps.clarkcountynv.gov/arcgis/rest/services/OpenData/PlanningandZoning/MapServer/11/query';
const districtData=JSON.parse(await readFile('data/district-boundaries.json','utf8'));
const sunriseManor=districtData.districts.find(district=>district.name==='Sunrise Manor');
if(!sunriseManor?.parts?.length)throw Error('Sunrise Manor district boundary is missing.');
const origin=districtData.origin.slice(0,2),projection='JC EPSG:32611 approximate affine';
const bounds=sunriseManor.parts.reduce((out,part)=>[Math.min(out[0],part.bounds[0]),Math.min(out[1],part.bounds[1]),Math.max(out[2],part.bounds[2]),Math.max(out[3],part.bounds[3])],[Infinity,Infinity,-Infinity,-Infinity]);
const geometry={xmin:origin[0]+bounds[0],ymin:origin[1]-bounds[3],xmax:origin[0]+bounds[2],ymax:origin[1]-bounds[1],spatialReference:{wkid:32611}};
const A=6378137,F=1/298.257223563,E2=F*(2-F),EP2=E2/(1-E2),K=.9996;
function project(lon,lat){
 const p=lat*Math.PI/180,l=lon*Math.PI/180,l0=-117*Math.PI/180,s=Math.sin(p),c=Math.cos(p),t=Math.tan(p),n=A/Math.sqrt(1-E2*s*s),T=t*t,C=EP2*c*c,d=c*(l-l0);
 const m=A*((1-E2/4-3*E2**2/64-5*E2**3/256)*p-(3*E2/8+3*E2**2/32+45*E2**3/1024)*Math.sin(2*p)+(15*E2**2/256+45*E2**3/1024)*Math.sin(4*p)-(35*E2**3/3072)*Math.sin(6*p));
 return [500000+K*n*(d+(1-T+C)*d**3/6+(5-18*T+T*T+72*C-58*EP2)*d**5/120),K*(m+n*t*(d*d/2+(5-T+9*C+4*C*C)*d**4/24+(61-58*T+T*T+600*C-330*EP2)*d**6/720))];
}
const round=value=>Math.round(value*100)/100;
function partFromPolygon(rings){
 const projected=rings.map(ring=>ring.map(([lon,lat])=>{const [e,n]=project(lon,lat);return [round(e-origin[0]),round(origin[1]-n)];}));
 const outer=projected[0];if(!Array.isArray(outer)||outer.length<4)return null;
 const all=projected.flat(),xs=all.map(point=>point[0]),zs=all.map(point=>point[1]);
 return {outer,holes:projected.slice(1).filter(ring=>ring.length>=4),bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
}
async function query(params){
 const url=new URL(endpoint);for(const [key,value] of Object.entries(params))url.searchParams.set(key,typeof value==='string'?value:JSON.stringify(value));
 const response=await fetch(url);if(!response.ok)throw Error(`Clark County zoning API HTTP ${response.status}`);
 const data=await response.json();if(data.error)throw Error(`Clark County zoning API: ${data.error.message||JSON.stringify(data.error)}`);return data;
}

const spatial={geometry,geometryType:'esriGeometryEnvelope',inSR:'32611',spatialRel:'esriSpatialRelIntersects'};
const ids=await query({...spatial,where:'1=1',returnIdsOnly:'true',f:'json'}),objectIds=ids.objectIds;
if(!Array.isArray(objectIds)||!objectIds.length)throw Error('Clark County zoning API returned no features inside Sunrise Manor.');
const ordered=[...objectIds].sort((a,b)=>a-b),features=[];
for(let offset=0;offset<ordered.length;offset+=1000){
 const page=await query({...spatial,where:'1=1',outFields:'OBJECTID,ZNCLASS,MLL_ZNCLASS,Description',returnGeometry:'true',outSR:'4326',f:'geojson',resultOffset:offset,resultRecordCount:1000,orderByFields:'OBJECTID'});
 if(!Array.isArray(page.features)||!page.features.length)throw Error(`Clark County zoning API returned an empty page at offset ${offset}.`);
 for(const feature of page.features){
  const geometry=feature.geometry;if(!geometry||!['Polygon','MultiPolygon'].includes(geometry.type))continue;
  const polygons=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;
  const parts=polygons.map(partFromPolygon).filter(Boolean);if(!parts.length)continue;
  const attributes=feature.properties||{},zone=String(attributes.ZNCLASS||'').trim().toUpperCase();
  features.push({zoneNo:String(attributes.OBJECTID),zoneCode:zone,zoning:zone,parts});
 }
}
if(features.length<ordered.length*.98)throw Error(`Converted only ${features.length} of ${ordered.length} Sunrise Manor zoning features.`);
const output={schema:'jc-sunrise-manor-zoning-polygons-v1',source:endpoint.replace('/query',''),sourceField:'ZNCLASS',generatedAt:new Date().toISOString(),projection,origin,totalFeatures:ordered.length,features};
const json=JSON.stringify(output),target=path.resolve('data/sunrise-manor-zoning-v1.json.gz');
await writeFile(target,gzipSync(Buffer.from(json),{level:9,mtime:0}));
console.log(`Saved ${features.length}/${ordered.length} Clark County zoning polygons in the Sunrise Manor extent (${Buffer.byteLength(json)} bytes JSON) to ${target}.`);


