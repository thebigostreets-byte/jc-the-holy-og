import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';

const root=fileURLToPath(new URL('../',import.meta.url));
const sourceDir=path.join(root,'scripts/data-sources');
const outDir=path.join(root,'data/parking-lots');
const garageOutDir=path.join(root,'data/parking-garages');
const bounds={west:648949.782,south:3983561.814,east:683949.782,north:4018561.814};
const tileSize=1000;
const A=6378137,F=1/298.257223563,E2=F*(2-F),EP2=E2/(1-E2),K=.9996;
function utm(lon,lat){
 const p=lat*Math.PI/180,l=lon*Math.PI/180,l0=-117*Math.PI/180,s=Math.sin(p),c=Math.cos(p),t=Math.tan(p),n=A/Math.sqrt(1-E2*s*s),T=t*t,C=EP2*c*c,d=c*(l-l0);
 const m=A*((1-E2/4-3*E2**2/64-5*E2**3/256)*p-(3*E2/8+3*E2**2/32+45*E2**3/1024)*Math.sin(2*p)+(15*E2**2/256+45*E2**2/1024)*Math.sin(4*p)-(35*E2**3/3072)*Math.sin(6*p));
 return [500000+K*n*(d+(1-T+C)*d**3/6+(5-18*T+T*T+72*C-58*EP2)*d**5/120),K*(m+n*t*(d*d/2+(5-T+9*C+4*C*C)*d**4/24+(61-58*T+T*T+600*C-330*EP2)*d**6/720))];
}
const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.02;
function closeRing(r){return r?.length>=4&&near(r[0],r.at(-1));}
function cleanRing(r){const p=[];for(const v of r||[]){if(!Array.isArray(v)||v.length<2||!v.slice(0,2).every(Number.isFinite))continue;const q=[+v[0].toFixed(2),+v[1].toFixed(2)];if(!p.length||!near(p.at(-1),q))p.push(q);}if(p.length>2&&!near(p[0],p.at(-1)))p.push([...p[0]]);return closeRing(p)?p:[];}
function signedArea(r){let a=0;for(let i=0,j=r.length-1;i<r.length;j=i++)a+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return a/2;}
function ringCentroid(r){let a=0,x=0,y=0;for(let i=0,j=r.length-1;i<r.length;j=i++){const k=r[j][0]*r[i][1]-r[i][0]*r[j][1];a+=k;x+=(r[j][0]+r[i][0])*k;y+=(r[j][1]+r[i][1])*k;}return Math.abs(a)<1e-4?[r[0][0],r[0][1]]:[x/(3*a),y/(3*a)];}
function inside(p,r){let yes=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if(((a[1]>p[1])!==(b[1]>p[1]))&&(p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]))yes=!yes;}return yes;}
function stitch(parts){
 const remaining=parts.map(r=>cleanRing(r)).filter(r=>r.length),result=[];
 while(remaining.length){let ring=remaining.shift(),guard=remaining.length+4;
  while(!near(ring[0],ring.at(-1))&&guard--){const end=ring.at(-1),i=remaining.findIndex(r=>near(r[0],end)||near(r.at(-1),end));if(i<0)break;let next=remaining.splice(i,1)[0];if(near(next.at(-1),end))next=next.reverse();ring=ring.slice(0,-1).concat(next);}
  if(closeRing(ring))result.push(ring);
 }
 return result;
}
function bbox(rings){const pts=rings.flat();return pts.reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],[Infinity,Infinity,-Infinity,-Infinity]);}
function areaBox(b){return Math.max(0,b[2]-b[0])*Math.max(0,b[3]-b[1]);}
function ownerTile(rings){const p=ringCentroid(rings[0]);let x=p[0],y=p[1];if(x<bounds.west||x>=bounds.east||y<bounds.south||y>=bounds.north){const b=bbox([rings[0]]);x=(b[0]+b[2])/2;y=(b[1]+b[3])/2;}const c=Math.floor((x-bounds.west)/tileSize),r=Math.floor((y-bounds.south)/tileSize);return c>=0&&c<35&&r>=0&&r<35?'C'+String(c).padStart(2,'0')+'_R'+String(r).padStart(2,'0'):null;}
function normalizeRing(pts){return cleanRing(pts.map(([lon,lat])=>utm(lon,lat)));}
function makePolygons(rings){
 const clean=rings.map(cleanRing).filter(r=>r.length),outers=clean.filter(r=>signedArea(r)>0),inners=clean.filter(r=>signedArea(r)<0),outerRings=outers.length?outers:clean;
 return outerRings.map(outer=>[outer,...inners.filter(h=>inside(h[0],outer))]);
}
function boundsFor(rings){return bbox(rings);}
function duplicate(a,b){
 const dx=Math.max(0,Math.min(a.box[2],b.box[2])-Math.max(a.box[0],b.box[0])),dy=Math.max(0,Math.min(a.box[3],b.box[3])-Math.max(a.box[1],b.box[1]));
 const small=Math.min(areaBox(a.box),areaBox(b.box));if(!small)return false;
 const overlap=dx*dy/small,ca=[(a.box[0]+a.box[2])/2,(a.box[1]+a.box[3])/2],cb=[(b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2];
 return overlap>.9&&Math.hypot(ca[0]-cb[0],ca[1]-cb[1])<10;
}
function add(records,feature){if(!feature.rings[0]||Math.abs(signedArea(feature.rings[0]))<12)return;const box=boundsFor(feature.rings);if(box[2]<bounds.west||box[0]>bounds.east||box[3]<bounds.south||box[1]>bounds.north)return;feature.box=box;records.push(feature);}
const osm=JSON.parse(await readFile(path.join(sourceDir,'parking-osm-2026-10-10.json'),'utf8'));
const clv=JSON.parse(await readFile(path.join(sourceDir,'parking-clv-2026-10-10.geojson'),'utf8'));
const records=[],garages=[],skipped={structure:0,streetSide:0,invalid:0,duplicate:0},relationWayIds=new Set();
for(const e of osm.elements||[])if(e.type==='relation')for(const m of e.members||[])if(m.type==='way')relationWayIds.add(m.ref);
for(const f of clv.features||[]){
 const p=f.properties||{};if(!['Surface','Gar & Surf','Surf Dirt'].includes(p.FAC_TYP))continue;
 const parts=f.geometry?.type==='Polygon'?[f.geometry.coordinates]:f.geometry?.type==='MultiPolygon'?f.geometry.coordinates:[];
 for(let n=0;n<parts.length;n++){const rings=parts[n].map(cleanRing);for(const poly of makePolygons(rings))add(records,{id:'clv-'+p.OBJECTID+'-'+n,source:'clv',name:p.FAC_SVC||p.FAC_ADDR||'Las Vegas parking',address:p.FAC_ADDR||'',kind:p.FAC_TYP||'Surface',rings:poly});}
}
const official=records.filter(x=>x.source==='clv');
function overpassPolygons(e){
 if(e.type==='way'){const r=normalizeRing((e.geometry||[]).map(p=>[p.lon,p.lat]));return r.length?[[r]]:[];}
 const byRole=new Map();for(const m of e.members||[]){if(m.type!=='way'||!['outer','inner'].includes(m.role))continue;const pts=(m.geometry||[]).map(p=>utm(p.lon,p.lat));if(pts.length<2)continue;if(!byRole.has(m.role))byRole.set(m.role,[]);byRole.get(m.role).push(pts);}
 const outers=stitch(byRole.get('outer')||[]),inners=stitch(byRole.get('inner')||[]);return outers.map(o=>[o,...inners.filter(h=>inside(h[0],o))]);
}
for(const e of osm.elements||[]){
 const t=e.tags||{},park=t.parking||'';
 if(e.type==='way'&&relationWayIds.has(e.id))continue;
 if(['multi-storey','garage'].includes(park)&&park!=='underground'){
  for(const poly of overpassPolygons(e)){
   const rings=poly.map(cleanRing);if(rings.some(r=>!r.length)){skipped.invalid++;continue;}
   const box=boundsFor(rings);if(box[2]<bounds.west||box[0]>bounds.east||box[3]<bounds.south||box[1]>bounds.north)continue;
   const taggedHeight=parseFloat(String(t.height||'').replace(/[^0-9.]/g,''));
   const taggedLevels=parseInt(t['building:levels']||'',10);
   const levels=Math.max(2,Math.min(12,Number.isFinite(taggedLevels)?taggedLevels:Number.isFinite(taggedHeight)?Math.round(taggedHeight/3.2):4));
   garages.push({id:'garage-'+e.type+'-'+e.id,name:'',levels,rings});
  }
 }
 if(['street_side','lane'].includes(park)){skipped.streetSide++;continue;}
 if(['multi-storey','underground','garage'].includes(park)||t.building){skipped.structure++;continue;}
 for(const poly of overpassPolygons(e)){
  const rings=poly.map(cleanRing);if(rings.some(r=>!r.length)){skipped.invalid++;continue;}
  const feature={id:'osm-'+e.type+'-'+e.id,source:'osm',name:t.name||t['name:en']||'',address:'',kind:park||'surface',rings},box=boundsFor(rings);
  if(official.some(x=>duplicate(x,{...feature,box}))){skipped.duplicate++;continue;}
  add(records,feature);
 }
}
await rm(outDir,{recursive:true,force:true});await mkdir(outDir,{recursive:true});
await rm(garageOutDir,{recursive:true,force:true});await mkdir(garageOutDir,{recursive:true});
const tiles=new Map(),garageTiles=new Map();
for(const r of records){const tile=ownerTile(r.rings);if(!tile)continue;delete r.box;if(!tiles.has(tile))tiles.set(tile,[]);tiles.get(tile).push(r);}
for(const r of garages){const tile=ownerTile(r.rings);if(!tile)continue;if(!garageTiles.has(tile))garageTiles.set(tile,[]);garageTiles.get(tile).push(r);}
for(const [tile,rows] of [...tiles].sort(([a],[b])=>a.localeCompare(b))){rows.sort((a,b)=>a.id.localeCompare(b.id));await writeFile(path.join(outDir,tile+'.json.gz'),gzipSync(Buffer.from(JSON.stringify(rows)),{level:9,mtime:0}));}
for(const [tile,rows] of [...garageTiles].sort(([a],[b])=>a.localeCompare(b))){rows.sort((a,b)=>a.id.localeCompare(b.id));await writeFile(path.join(garageOutDir,tile+'.json.gz'),gzipSync(Buffer.from(JSON.stringify(rows)),{level:9,mtime:0}));}
const all=[...tiles.values()].flat();
const allGarages=[...garageTiles.values()].flat();
const manifest={version:2,crs:'EPSG:32611',bounds,tileSize,areaCount:all.length,tilesWithParking:tiles.size,sourceCounts:{osm:all.filter(x=>x.source==='osm').length,cityLasVegas:all.filter(x=>x.source==='clv').length},garageCount:allGarages.length,garageTiles:[...garageTiles.keys()].sort(),osmTimestamp:osm.osm3s?.timestamp_osm_base||null,openStreetMapQuery:'amenity=parking ways and relations within the JC world extent',openStreetMapAttribution:'© OpenStreetMap contributors, ODbL 1.0',cityLasVegasSource:'City of Las Vegas GIS, Parking Lots and Garages by Use Type, Layer 6 (surface facilities only), queried 2026-10-10',excluded:skipped,tiles:[...tiles.keys()].sort()};
await writeFile(path.join(root,'data/parking-network.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({areaCount:manifest.areaCount,tilesWithParking:manifest.tilesWithParking,sourceCounts:manifest.sourceCounts,garageCount:manifest.garageCount,garageTiles:manifest.garageTiles.length,excluded:manifest.excluded}));
