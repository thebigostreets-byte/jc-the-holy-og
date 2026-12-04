import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {brotliDecompressSync} from 'node:zlib';
import * as THREE from '../three.module.js';
import {terrainSampler} from '../city-roads.js';
import {foundationLevel} from '../building-anchors.js';

const manifest=JSON.parse(readFileSync(new URL('../city-manifest.json',import.meta.url),'utf8')).manifest;
const [west,south,east,north]=manifest.boundsEPSG32611,origin=[(west+east)/2,(south+north)/2];
assert.equal(manifest.crs,'EPSG:32611');assert.equal(manifest.verticalCRS,'EGM96 EPSG:5773');
assert.equal(east-west,35000);assert.equal(north-south,35000);
const summary={tiles:0,features:0,duplicateFeatureIds:0,projectionSamples:0,maxProjectionErrorMetres:0,maxMetadataPositionErrorMetres:0,maxQuantizationHalfStepMetres:[0,0,0],maxGroundSeamMetres:0,maxGroundSeamExcessMetres:0,seamSamples:0,maxSceneFloat32ErrorMetres:0,anchorSamples:0,anchorsShiftedOver10cm:0,maxInteractiveAnchorShiftMetres:0};
const sourceIds=new Set(),groundTiles=new Map(),anchorTiles=new Set(['C15_R12','C15_R13','C15_R14','C15_R15','C15_R16','C16_R16','C16_R17']);
// Independent WGS84 / UTM zone 11N forward projection (Snyder series).
function project(lon,lat){
 const rad=Math.PI/180,a=6378137,f=1/298.257223563,e2=f*(2-f),ep=e2/(1-e2),phi=lat*rad,lambda=(lon+117)*rad;
 const sin=Math.sin(phi),cos=Math.cos(phi),tan=Math.tan(phi),N=a/Math.sqrt(1-e2*sin*sin),T=tan*tan,C=ep*cos*cos,A=cos*lambda;
 const M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*phi-(3*e2/8+3*e2**2/32+45*e2**3/1024)*Math.sin(2*phi)+(15*e2**2/256+45*e2**3/1024)*Math.sin(4*phi)-35*e2**3/3072*Math.sin(6*phi));
 return [500000+.9996*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep)*A**5/120),.9996*(M+N*tan*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep)*A**6/720))];
}
function checkProjection(lonlat,xy){
 const actual=project(...lonlat),error=Math.hypot(actual[0]-xy[0],actual[1]-xy[1]);
 summary.maxProjectionErrorMetres=Math.max(summary.maxProjectionErrorMetres,error);summary.projectionSamples++;
}
function parseTile(section){
 const bytes=brotliDecompressSync(readFileSync(new URL('../'+section.uri+'.br',import.meta.url))),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const length=view.getUint32(12,true),g=JSON.parse(bytes.toString('utf8',20,20+length)),bin=28+length;
 function positions(index){
  const accessor=g.accessors[index],buffer=g.bufferViews[accessor.bufferView],start=bin+(buffer.byteOffset||0)+(accessor.byteOffset||0),values=new Float32Array(accessor.count*3);
  assert.equal(accessor.extras.jcEncoding,'position16');
  for(let row=0;row<accessor.count;row++)for(let axis=0;axis<3;axis++)values[row*3+axis]=accessor.extras.sourceMin[axis]+view.getUint16(start+row*(buffer.byteStride||6)+axis*2,true)/65535*(accessor.extras.sourceMax[axis]-accessor.extras.sourceMin[axis]);
  return {values,halfStep:accessor.extras.sourceMin.map((v,axis)=>(accessor.extras.sourceMax[axis]-v)/131070)};
 }
 return {g,positions};
}
for(const section of manifest.sections){
 const expected=[west+1000*section.column,south+1000*section.row,west+1000*(section.column+1),south+1000*(section.row+1)];
 section.bounds.forEach((value,i)=>assert.ok(Math.abs(value-expected[i])<1e-7,section.id+' tiles the geographic bounds without gaps'));
 const corners=[[expected[0],expected[1]],[expected[2],expected[1]],[expected[2],expected[3]],[expected[0],expected[3]]];
 section.cornersLonLat.forEach((value,i)=>checkProjection(value,corners[i]));
 const {g,positions}=parseTile(section),metadata=g.asset.extras;
 assert.equal(metadata.tile,section.id);assert.equal(metadata.horizontalCRS,'EPSG:32611');assert.equal(metadata.verticalCRS,'EGM96 EPSG:5773');
 assert.equal(metadata.originEasting,section.bounds[0]);assert.equal(metadata.originNorthing,section.bounds[1]);assert.equal(metadata.originElevation,manifest.originElevation);
 let featureCount=0;
 for(const accessor of g.accessors)if(accessor.extras?.jcEncoding==='position16')for(let axis=0;axis<3;axis++)summary.maxQuantizationHalfStepMetres[axis]=Math.max(summary.maxQuantizationHalfStepMetres[axis],(accessor.extras.sourceMax[axis]-accessor.extras.sourceMin[axis])/131070);
 for(const node of g.nodes){
  const data=node.extras;if(!data?.buildingId)continue;
  if(sourceIds.has(data.buildingId))summary.duplicateFeatureIds++;sourceIds.add(data.buildingId);featureCount++;summary.features++;
  const translation=node.translation||[0,0,0],reconstructed=[metadata.originEasting+translation[0],manifest.originElevation+translation[1],metadata.originNorthing-translation[2]],declared=[data.easting,data.baseElevationEGM96,data.northing];
  const error=Math.max(...declared.map((value,i)=>Math.abs(value-reconstructed[i])));summary.maxMetadataPositionErrorMetres=Math.max(summary.maxMetadataPositionErrorMetres,error);
  if(summary.features%101===0)checkProjection([data.longitude,data.latitude],[data.easting,data.northing]);
 }
 assert.equal(featureCount,section.buildings,section.id+' source feature count matches its real manifest section');
 const ground=g.nodes.find(node=>node.name==='ground_inferred');assert.ok(ground,section.id+' retains source terrain');
 assert.match(ground.extras.provenance,/not a measured terrain DEM/);assert.equal(ground.extras.displaySpacingMetres,50);
 const attribute=positions(g.meshes[ground.mesh].primitives[0].attributes.POSITION),p=attribute.values,n=Math.sqrt(p.length/3);assert.equal(n,21);
 const boundaries={west:[],east:[],south:[],north:[]};
 for(let row=0;row<n;row++)for(let column=0;column<n;column++){
  const i=(row*n+column)*3,x=p[i],y=p[i+1],z=p[i+2];
  assert.ok(Math.abs(x-column*50)<=attribute.halfStep[0]+.0001);
  assert.ok(Math.abs(z+row*50)<=attribute.halfStep[2]+.0001);
  if(column===0)boundaries.west.push(y);if(column===n-1)boundaries.east.push(y);if(row===0)boundaries.south.push(y);if(row===n-1)boundaries.north.push(y);
  const world=[metadata.originEasting-origin[0]+x,y,origin[1]-metadata.originNorthing+z];
  for(const value of world)summary.maxSceneFloat32ErrorMetres=Math.max(summary.maxSceneFloat32ErrorMetres,Math.abs(Math.fround(value)-value));
 }
 groundTiles.set(section.id,{...boundaries,halfStep:attribute.halfStep[1],column:section.column,row:section.row});
 if(anchorTiles.has(section.id)){
  const group=new THREE.Group(),groundObject=new THREE.Group(),geometry=new THREE.BufferGeometry();groundObject.name='ground_inferred';geometry.setAttribute('position',new THREE.BufferAttribute(p,3));groundObject.add(new THREE.Mesh(geometry,new THREE.MeshBasicMaterial()));group.add(groundObject);
  group.position.set(metadata.originEasting-origin[0],0,origin[1]-metadata.originNorthing);
  const sample=terrainSampler(group);
  for(const node of g.nodes){
   const c=node.extras?.collider;if(!node.extras?.buildingId||!c?.min||!c?.max)continue;
   const center=[(c.min[0]+c.max[0])/2,(c.min[2]+c.max[2])/2],translation=node.translation;
   const points=[center,[c.min[0],c.min[2]],[c.max[0],c.min[2]],[c.max[0],c.max[2]],[c.min[0],c.max[2]]].map(([x,z])=>sample(group.position.x+translation[0]+x,group.position.z+translation[2]+z));
   const sourceBase=translation[1]+c.min[1],target=foundationLevel(points,sourceBase),delta=Math.abs(target-sourceBase);summary.anchorSamples++;
   if(delta>.1)summary.anchorsShiftedOver10cm++;
   if(delta>summary.maxInteractiveAnchorShiftMetres){summary.maxInteractiveAnchorShiftMetres=delta;summary.worstInteractiveAnchor={tile:section.id,id:node.extras.buildingId,sourceBaseY:sourceBase,interactiveBaseY:target};}
  }
  geometry.dispose();groundObject.children[0].material.dispose();
 }
 summary.tiles++;
}
for(const [id,tile] of groundTiles)for(const [column,row,edge,opposite] of [[tile.column+1,tile.row,'east','west'],[tile.column,tile.row+1,'north','south']]){
 const neighbor=groundTiles.get('C'+String(column).padStart(2,'0')+'_R'+String(row).padStart(2,'0'));if(!neighbor)continue;
 tile[edge].forEach((height,i)=>{
  const delta=Math.abs(height-neighbor[opposite][i]),excess=delta-tile.halfStep-neighbor.halfStep-.0002;
  if(delta>summary.maxGroundSeamMetres){summary.maxGroundSeamMetres=delta;summary.worstGroundSeam={tile:id,neighborColumn:column,neighborRow:row,sample:i};}
  summary.maxGroundSeamExcessMetres=Math.max(summary.maxGroundSeamExcessMetres,excess);summary.seamSamples++;
 });
}
console.log(JSON.stringify({sourceYear:manifest.sourceYear,imageryYear:manifest.imageryYear,...summary},null,2));
assert.equal(summary.tiles,1225);assert.equal(summary.features,manifest.buildingCount);assert.equal(sourceIds.size,manifest.buildingCount);assert.equal(summary.duplicateFeatureIds,0);
assert.ok(summary.maxProjectionErrorMetres<.02,'source lon/lat and independent UTM11 projection agree within 2 cm');
assert.ok(summary.maxMetadataPositionErrorMetres<=.0011,'source translations preserve source easting, northing and EGM96 elevation metadata within rounding');
assert.ok(summary.maxSceneFloat32ErrorMetres<=.002,'world origin keeps GPU Float32 coordinate rounding below 2 mm');
assert.ok(summary.maxGroundSeamExcessMetres<=0,'adjacent inferred terrain boundaries differ only within declared quantization rounding');
console.log('PASS source geospatial consistency: geographic bounds, independent UTM projection, every unique feature, world axes, source elevation datum, quantization bounds and neighboring terrain seams.');
