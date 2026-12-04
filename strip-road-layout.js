// Source centerlines are retained. Widths and lane layouts are authored approximations.
export const STRIP_ROAD_BOUNDS=Object.freeze([664150,3994300,666350,4002300]);
export function widthForRoadKind(kind){return ({FREEWAY:13,INTERSTATE:13,'MAJOR STREET':18,COLLECTOR:12,'COUNTY HIGHWAY':12,RAMP:7,LOCAL:8,ALLEY:4,'PRIVATE STREET':7})[kind]||7;}
export function isStripBoulevard(road){
 if(!/^(?:[SN]\s+)?LAS VEGAS BLVD(?:\s+[SN])?$/i.test(String(road.name||'').trim()))return false;
 const points=road.points||[],b=STRIP_ROAD_BOUNDS;
 return points.some(p=>p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3]);
}
export function stripRoadWidth(northing){
 const anchors=[[3994300,30.4],[3995500,36.4],[3996500,40.8],[3997900,42.8],[3998500,42.8],[3999400,40.8],[4000600,38.8],[4001500,36.8],[4002300,34.8]];
 if(northing<=anchors[0][0])return anchors[0][1];
 for(let i=1;i<anchors.length;i++)if(northing<=anchors[i][0]){const a=anchors[i-1],b=anchors[i],t=(northing-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*t;}
 return anchors.at(-1)[1];
}
export function roadCrossSection(road,northing=road.points?.[0]?.[1]||0){
 if(!isStripBoulevard(road))return {width:Number.isFinite(road.pavementWidth)?road.pavementWidth:widthForRoadKind(road.kind),sidewalk:1.8,curb:0,height:.16,strip:false};
 const width=stripRoadWidth(northing),lanes=northing<3995100?3:4,lane=3.6,median=Math.max(1.2,width-2*lanes*lane-1.6);
 return {width,sidewalk:6,curb:.3,height:.28,strip:true,lanes,lane,median};
}
// Return portions of [start,end] falling inside the painted part of each cycle.
// Chainage may decrease along a source record; the returned fractions still rise.
export function dashIntervals(start,end,{period=9,paint=3.6}={}){
 if(![start,end,period,paint].every(Number.isFinite)||period<=0||paint<=0||paint>period||start===end)return [];
 const low=Math.min(start,end),high=Math.max(start,end),result=[];
 for(let k=Math.floor(low/period);k<=Math.floor(high/period);k++){
  const a=Math.max(low,k*period),b=Math.min(high,k*period+paint);if(b-a<=1e-7)continue;
  const first=(a-start)/(end-start),last=(b-start)/(end-start);result.push([Math.min(first,last),Math.max(first,last)]);
 }
 return result.sort((a,b)=>a[0]-b[0]);
}
function bracket(array,value){
 const increasing=array.at(-1)>array[0];if(increasing?(value<array[0]-.01||value>array.at(-1)+.01):(value>array[0]+.01||value<array.at(-1)-.01))return null;
 let low=0,high=array.length-1;while(high-low>1){const mid=(low+high)>>1;if(increasing?value>=array[mid]:value<=array[mid])low=mid;else high=mid;}
 return [low,Math.max(0,Math.min(1,(value-array[low])/(array[high]-array[low])))];
}
function triangleHeight(heights,n,ix,iz,fx,fz){
 const a=iz*n+ix;return fx+fz<=1?heights[a]*(1-fx-fz)+heights[a+1]*fx+heights[a+n]*fz:heights[a+n+1]*(fx+fz-1)+heights[a+1]*(1-fz)+heights[a+n]*(1-fx);
}
export function createStripTerrainSampler(bytes,aerial,{origin=[666449.782,4001061.814],bounds=[648949.782,3983561.814,683949.782,4018561.814]}={}){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.byteLength<16||view.getUint32(0,true)!==0x4754434a||view.getUint32(4,true)!==1)throw Error('Invalid Strip terrain source');
 const n=view.getUint32(8,true),scale=view.getUint32(12,true);if(n<2||!scale||bytes.byteLength!==16+n*n*2)throw Error('Incomplete Strip terrain source');
 const coarse=Array.from({length:n*n},(_,i)=>view.getInt16(16+i*2,true)/scale);
 return (x,z)=>{
  const e=origin[0]+x,north=origin[1]-z;
  for(const tile of aerial?.tiles||[]){
   const b=tile.bounds;if(e<b[0]-.001||e>b[2]+.001||north<b[1]-.001||north>b[3]+.001)continue;
   const bx=bracket(tile.xs,e-b[0]),bz=bracket(tile.zs,b[1]-north);if(bx&&bz)return triangleHeight(tile.heights,tile.samples,bx[0],bz[0],bx[1],bz[1]);
  }
  const u=(e-bounds[0])/(bounds[2]-bounds[0])*(n-1),v=(north-bounds[1])/(bounds[3]-bounds[1])*(n-1);
  if(u<0||v<0||u>n-1||v>n-1)return NaN;
  const ix=Math.min(n-2,Math.floor(u)),iz=Math.min(n-2,Math.floor(v));return triangleHeight(coarse,n,ix,iz,u-ix,v-iz);
 };
}
const nodeKey=p=>p.map(v=>(Math.round(v*10)/10).toFixed(1)).join(':');
function metricVertexMiters(road,{previous=null,next=null}={}){
 const points=road.points,unit=(a,b)=>{if(!a||!b)return null;const dx=b[0]-a[0],dz=a[1]-b[1],length=Math.hypot(dx,dz);return length>1e-7?[dx/length,dz/length]:null;};
 return points.map((point,i)=>{
  const incoming=unit(i?points[i-1]:previous,point),outgoing=unit(point,i<points.length-1?points[i+1]:next),before=incoming||outgoing||[1,0],after=outgoing||incoming||[1,0],a=[-before[1],before[0]],b=[-after[1],after[0]],denominator=1+a[0]*b[0]+a[1]*b[1];
  let m=denominator>.05?[(a[0]+b[0])/denominator,(a[1]+b[1])/denominator]:b.slice();const length=Math.hypot(...m);if(length>2)m=m.map(v=>v*2/length);return m.map(v=>Math.round(v*1e9)/1e9);
 });
}
export function deriveStripRoadData(tileRows){
 const edges=[],nodes=new Map(),tiles=[];
 for(const [id,records]of tileRows){const roads=records.filter(isStripBoulevard).map(road=>({...road,points:road.points.map(p=>p.slice())}));if(!roads.length)continue;const keys=new Set(roads.flatMap(road=>[nodeKey(road.points[0]),nodeKey(road.points.at(-1))]));const junctionRecords=records.filter(road=>!isStripBoulevard(road)&&[road.points?.[0],road.points?.at(-1)].some(p=>p&&keys.has(nodeKey(p)))).map(road=>({id:road.id,name:road.name,kind:road.kind,points:[road.points[0],road.points.at(-1)]}));tiles.push({id,roads,junctionRecords});for(const road of roads){
  let length=0;for(let i=1;i<road.points.length;i++)length+=Math.hypot(road.points[i][0]-road.points[i-1][0],road.points[i][1]-road.points[i-1][1]);
  if(length<.05)continue;const edge={road,length,a:nodeKey(road.points[0]),b:nodeKey(road.points.at(-1))};edges.push(edge);for(const key of [edge.a,edge.b]){if(!nodes.has(key))nodes.set(key,[]);nodes.get(key).push(edge);}
 }}
 const unused=new Set(edges);let chainage=0,chains=0;
 while(unused.size){
  const endpoints=[...nodes].filter(([,links])=>links.filter(e=>unused.has(e)).length===1).map(([key])=>key),start=(endpoints.length?endpoints:[...unused].flatMap(e=>[e.a,e.b])).sort((a,b)=>Number(a.split(':')[1])-Number(b.split(':')[1]))[0];
  let current=start;chains++;
  while(true){const choices=(nodes.get(current)||[]).filter(edge=>unused.has(edge));if(!choices.length)break;
   choices.sort((a,b)=>Math.max(...a.road.points.map(p=>p[1]))-Math.max(...b.road.points.map(p=>p[1])));const edge=choices[0],forward=current===edge.a;
   edge.road.chainage=forward?chainage:chainage+edge.length;edge.road.chainageDirection=forward?1:-1;edge.road.length=Number(edge.length.toFixed(3));chainage+=edge.length;unused.delete(edge);current=forward?edge.b:edge.a;
  }
 }
 for(const edge of edges){const neighbour=(key)=>{const other=(nodes.get(key)||[]).find(row=>row!==edge);return !other?null:other.a===key?other.road.points[1]:other.road.points.at(-2);};edge.road.miters=metricVertexMiters(edge.road,{previous:neighbour(edge.a),next:neighbour(edge.b)});}
 const bounds=tiles.flatMap(tile=>tile.roads).flatMap(road=>road.points).reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],[Infinity,Infinity,-Infinity,-Infinity]);
 return {version:1,crs:'EPSG:32611',source:'data/roads/* county centerlines',bounds,selectionBounds:STRIP_ROAD_BOUNDS,note:'Mapped centerlines retained; pavement widths, lane counts, curbs and sidewalks are authored approximations, not surveyed roadway boundaries.',tiles,records:edges.length,chains,lengthMetres:Number(chainage.toFixed(3))};
}
function junctionMap(records){
 const nodes=new Map();
 for(const road of records)for(const p of [road.points?.[0],road.points?.at(-1)]){if(!p)continue;const key=nodeKey(p);if(!nodes.has(key))nodes.set(key,{point:p,roads:[]});nodes.get(key).roads.push(road);}
 return [...nodes.values()].filter(node=>new Set(node.roads.map(r=>String(r.name||r.id).toUpperCase())).size>1);
}
export async function buildMetricRoadGeometry(records,sample,{origin=[0,0],yieldEvery=32,junctionRecords=records}={}){
 const layers=Array.from({length:6},()=>[]),uvs=Array.from({length:6},()=>[]),junctions=junctionMap(junctionRecords);let quads=0,stripMetres=0,roadMetres=0;
 const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];let activeFrame=null;
 function corners(a,b,half,offset){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<.05)return null;
  const normalAt=p=>{if(!activeFrame)return [-dz/length,dx/length];const f=activeFrame,fx=f.b[0]-f.a[0],fz=f.b[1]-f.a[1],t=Math.max(0,Math.min(1,((p[0]-f.a[0])*fx+(p[1]-f.a[1])*fz)/(fx*fx+fz*fz||1)));return [f.ma[0]+(f.mb[0]-f.ma[0])*t,f.ma[1]+(f.mb[1]-f.ma[1])*t];};
  const na=normalAt(a),nb=normalAt(b),hs=Array.isArray(half)?half:[half,half],os=Array.isArray(offset)?offset:[offset,offset];
  return [[a[0]+na[0]*(os[0]-hs[0]),a[1]+na[1]*(os[0]-hs[0])],[a[0]+na[0]*(os[0]+hs[0]),a[1]+na[1]*(os[0]+hs[0])],[b[0]+nb[0]*(os[1]-hs[1]),b[1]+nb[1]*(os[1]-hs[1])],[b[0]+nb[0]*(os[1]+hs[1]),b[1]+nb[1]*(os[1]+hs[1])]];
 }
 function strip(a,b,half,offset,layer,height=.1){
  const bounds=corners(a,b,half,offset);if(!bounds)return;
  // Wide pavement must follow terrain across its width as well as its length.
  // A single edge-to-edge quad can cut through a terrain ridge at the median.
  const width=Math.max(Math.hypot(bounds[1][0]-bounds[0][0],bounds[1][1]-bounds[0][1]),Math.hypot(bounds[3][0]-bounds[2][0],bounds[3][1]-bounds[2][1]));
  const slices=Math.max(1,Math.ceil(width/3));
  for(let slice=0;slice<slices;slice++){
   const u=slice/slices,v=(slice+1)/slices,points=[lerp(bounds[0],bounds[1],u),lerp(bounds[0],bounds[1],v),lerp(bounds[2],bounds[3],u),lerp(bounds[2],bounds[3],v)],ys=points.map(p=>sample(...p));
   if(ys.some(y=>!Number.isFinite(y)))continue;
   for(const i of [0,1,2,1,3,2]){const p=points[i];layers[layer].push(p[0],ys[i]+height,p[1]);uvs[layer].push(p[0]/4,p[1]/4);}quads++;
  }
 }
 function curb(a,b,offset){const points=corners(a,b,.15,offset);if(!points)return;const ys=points.map(p=>sample(...p));if(ys.some(y=>!Number.isFinite(y)))return;const vertices=[...points.map((p,i)=>[p[0],ys[i]+.1,p[1]]),...points.map((p,i)=>[p[0],ys[i]+.28,p[1]])],length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length,faces=[[4,5,6,5,7,6],[0,4,2,2,4,6],[1,3,5,3,7,5],[0,1,4,1,5,4],[2,6,3,3,6,7]];for(let face=0;face<faces.length;face++)for(const i of faces[face]){const p=vertices[i];layers[4].push(...p);uvs[4].push(face===0?p[0]/4:face>=3?(-p[0]*uz+p[2]*ux)/4:(p[0]*ux+p[2]*uz)/4,face===0?p[2]/4:p[1]/4);}quads+=5;}
 for(let r=0;r<records.length;r++){
  const road=records[r];if(!Array.isArray(road.points)||road.points.length<2)continue;const name=String(road.name||road.id).toUpperCase(),isStrip=isStripBoulevard(road),points=road.points.map(p=>[p[0]-origin[0],origin[1]-p[1]]),total=points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
  const miters=road.miters?.length===points.length?road.miters:metricVertexMiters(road);let travelled=0;roadMetres+=total;if(isStrip)stripMetres+=total;
  const clearAt=(p)=>junctions.some(node=>{if(!node.roads.some(other=>String(other.name||other.id).toUpperCase()===name))return false;const otherWidth=Math.max(...node.roads.filter(other=>String(other.name||other.id).toUpperCase()!==name).map(other=>roadCrossSection(other,node.point[1]).width));return Math.hypot(p[0]-(node.point[0]-origin[0]),p[1]-(origin[1]-node.point[1]))<otherWidth/2+(isStrip?6:2);});
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.ceil(len/(isStrip?6:10));activeFrame={a,b,ma:miters[i-1],mb:miters[i]};
   for(let j=0;j<steps;j++){
    const p=lerp(a,b,j/steps),q=lerp(a,b,(j+1)/steps),mid=lerp(p,q,.5),pa=roadCrossSection(road,origin[1]-p[1]),pb=roadCrossSection(road,origin[1]-q[1]),d=travelled+(j+.5)*len/steps,clear=isStrip?!clearAt(mid):d>10&&d<total-10;
    strip(p,q,[pa.width/2,pb.width/2],0,0);
    if(!clear)continue;
    if(!['FREEWAY','INTERSTATE','RAMP','ALLEY'].includes(road.kind)){
     for(const side of [-1,1]){strip(p,q,pa.sidewalk/2,[side*(pa.width/2+pa.curb+pa.sidewalk/2),side*(pb.width/2+pb.curb+pb.sidewalk/2)],1,pa.height);if(isStrip){curb(p,q,[side*(pa.width/2+.15),side*(pb.width/2+.15)]);strip(p,q,.35,[side*(pa.width/2-.35),side*(pb.width/2-.35)],5,.115);}}
    }
    if(['MAJOR STREET','COLLECTOR','COUNTY HIGHWAY'].includes(road.kind)){
     const ma=isStrip?pa.median/2:.2,mb=isStrip?pb.median/2:.2;for(const side of [-1,1])strip(p,q,.065,[side*ma,side*mb],2,.125);
     const offsets=isStrip?Array.from({length:pa.lanes-1},(_,n)=>(n+1)*pa.lane+pa.median/2):[Math.min(3.2,pa.width*.22)];
     const distance0=(road.chainage||0)+(road.chainageDirection||1)*(travelled+j*len/steps),distance1=(road.chainage||0)+(road.chainageDirection||1)*(travelled+(j+1)*len/steps);
     for(const [from,to]of dashIntervals(distance0,distance1))for(const side of [-1,1])for(const offset of offsets)strip(lerp(p,q,from),lerp(p,q,to),.07,side*offset,3,.14);
     if(isStrip)for(const side of [-1,1])strip(p,q,.075,[side*(pa.width/2-.8),side*(pb.width/2-.8)],3,.14);
    }
   }
   travelled+=len;
  }
  if(yieldEvery&&r%yieldEvery===yieldEvery-1)await new Promise(resolve=>setTimeout(resolve,0));
 }
 return {layers:layers.map((positions,i)=>({positions:new Float32Array(positions),uv:new Float32Array(uvs[i])})),quads,roadMetres,stripMetres};
}
