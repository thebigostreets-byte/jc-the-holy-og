import * as THREE from './three.module.js';
import {projectToUTM11} from './city-environment.js';
import {AIRPORT_TERRAIN} from './airport-terrain.js';
import {AIRPORT_MOVEMENT_AREA} from './data/airport-movement-area-v1.js';

// FAA physical runway ends, with coordinates in degrees and decimal minutes.
// https://aeronav.faa.gov/afd/19MAR2026/SW_399_19MAR2026.pdf
// https://www.airnav.com/airport/klas
const RUNWAYS = [
  {names:['08L','26R'],lengthFeet:14835,ends:[[4.581940,10.276420,2459],[4.584388,7.264982,1399]]},
  {names:['08R','26L'],lengthFeet:10526,ends:[[4.417728,9.686028,0],[4.419452,7.549442,0]]},
  {names:['01L','19R'],lengthFeet:9770,ends:[[4.519617,10.221832,586],[5.979793,9.386043,783]]},
  {names:['01R','19L'],lengthFeet:9769,ends:[[4.454560,10.049202,490],[5.914535,9.213490,877]]},
];
const FEET_TO_METRES = .3048;
const WIDTH = 150 * FEET_TO_METRES;
const CHUNK_LENGTH = 250;
const PAVEMENT_CLEARANCE = .16;
const PAINT_CLEARANCE = .04;
// Centre of existing game airport tile C17_R11 in the local projected grid.
const DEFAULT_ANCHOR = [666449.782,3995061.814];

function airportPoint([latMinutes,lonMinutes,displacedFeet],anchor) {
  const [easting,northing] = projectToUTM11(-115-lonMinutes/60,36+latMinutes/60);
  return {x:easting-anchor[0],z:anchor[1]-northing,displacement:displacedFeet*FEET_TO_METRES};
}

function createAirportGrid(anchor,rootY) {
  const {west,north,width,height,step,encoded}=AIRPORT_TERRAIN;
  const bytes=Uint8Array.from(atob(encoded),char=>char.charCodeAt(0));
  const data=new DataView(bytes.buffer),ox=west-anchor[0],oz=anchor[1]-north;
  const elevation=(x,z)=>data.getInt16((z*width+x)*2,true)/100-rootY+PAVEMENT_CLEARANCE;
  function sample(x,z) {
    const gx=(x-ox)/step,gz=(z-oz)/step,ix=Math.floor(gx),iz=Math.floor(gz);
    const u=gx-ix,v=gz-iz;
    const a=elevation(ix,iz),b=elevation(ix+1,iz),c=elevation(ix,iz+1),d=elevation(ix+1,iz+1);
    return v<=u?a*(1-u)+b*(u-v)+d*v:a*(1-v)+c*(v-u)+d*u;
  }
  function triangles(points,emit) {
    const xs=points.map(point=>point[0]),zs=points.map(point=>point[1]);
    const left=Math.max(0,Math.floor((Math.min(...xs)-ox)/step));
    const right=Math.min(width-2,Math.floor((Math.max(...xs)-ox)/step));
    const top=Math.max(0,Math.floor((Math.min(...zs)-oz)/step));
    const bottom=Math.min(height-2,Math.floor((Math.max(...zs)-oz)/step));
    const point=(x,z)=>[ox+x*step,elevation(x,z),oz+z*step];
    for(let z=top;z<=bottom;z++)for(let x=left;x<=right;x++){
      const nw=point(x,z),ne=point(x+1,z),sw=point(x,z+1),se=point(x+1,z+1);
      emit([nw,sw,se]);emit([nw,se,ne]);
    }
  }
  return {sample,triangles};
}

// Clip ground triangles to pavement and paint. The signed tests describe four
// vertical planes around the requested runway rectangle.
function clipPolygon(polygon,distance) {
  const result=[];
  let before=polygon.at(-1),previous=distance(before);
  for(const point of polygon){
    const next=distance(point);
    if((next>=0)!==(previous>=0)){
      const t=previous/(previous-next);
      result.push(before.map((value,axis)=>THREE.MathUtils.lerp(value,point[axis],t)));
    }
    if(next>=0)result.push(point);
    before=point;previous=next;
  }
  return result;
}

function stripSurface(runway,grid,anchor,bounds) {
  const [start,end]=runway.ends.map(point=>airportPoint(point,anchor));
  const dx=end.x-start.x,dz=end.z-start.z;
  const length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length;
  const point=(along,across)=>[start.x+along*ux-across*uz,start.z+along*uz+across*ux];
  const alongAt=(x,z)=>(x-start.x)*ux+(z-start.z)*uz;
  const acrossAt=(x,z)=>-(x-start.x)*uz+(z-start.z)*ux;
  const boundaryPlanes=bounds?[
    ([x])=>x-bounds[0],([,,z])=>z-bounds[1],
    ([x])=>bounds[2]-x,([,,z])=>bounds[3]-z,
  ]:[];

  function sample(x,z) {
    if(bounds&&(x<bounds[0]||z<bounds[1]||x>bounds[2]||z>bounds[3]))return null;
    const along=alongAt(x,z),across=acrossAt(x,z);
    if(along<-.001||along>length+.001||Math.abs(across)>WIDTH/2+.001)return null;
    return grid.sample(x,z);
  }
  function ribbon(positions,a,b,left,right,clearance=0) {
    const planes=[
      ([x,,z])=>alongAt(x,z)-a,([x,,z])=>b-alongAt(x,z),
      ([x,,z])=>acrossAt(x,z)-left,([x,,z])=>right-acrossAt(x,z),...boundaryPlanes,
    ];
    grid.triangles([point(a,left),point(a,right),point(b,left),point(b,right)],triangle=>{
      for(const plane of planes){
        triangle=clipPolygon(triangle,plane);
        if(triangle.length<3)return;
      }
      for(let i=1;i+1<triangle.length;i++)for(const [x,y,z] of [triangle[0],triangle[i],triangle[i+1]]){
        positions.push(x,y+clearance,z);
      }
    });
  }
  return {names:runway.names,length,lengthFeet:runway.lengthFeet,start,end,width:WIDTH,point,sample,ribbon};
}

function addSurfaceMeshes(root,surface,concrete,paint,lights) {
  function addMesh(name,material,positions) {
    if(!positions.length)return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry,material);
    mesh.name = name;
    root.add(mesh);
  }

  const [first,last] = surface.names, prefix = `${first} / ${last}`;
  const nearThreshold = surface.start.displacement, farThreshold = surface.length-surface.end.displacement;

  for(let start=0;start<surface.length;start+=CHUNK_LENGTH){
    const end=Math.min(surface.length,start+CHUNK_LENGTH);
    const slab=[], marking=[], edgeLights=[];
    surface.ribbon(slab,start,end,-WIDTH/2,WIDTH/2);
    addMesh(`Concrete runway ${prefix}`,concrete,slab);
    for(const side of [-1,1]) {
      const edge = side*(WIDTH/2-1.1);
      surface.ribbon(marking,start,end,edge-.45,edge+.45,PAINT_CLEARANCE);
      for(let along=Math.ceil(start/60)*60;along<end-1;along+=60) {
        const lateral = side*(WIDTH/2-.35);
        surface.ribbon(edgeLights,along,along+.55,lateral-.24,lateral+.24,.08);
      }
    }
    const dashStart = nearThreshold+105;
    for(let along=dashStart+Math.max(0,Math.ceil((start-dashStart)/90))*90;along<end&&along<farThreshold-105;along+=90) {
      surface.ribbon(marking,along,along+36,-.55,.55,PAINT_CLEARANCE);
    }
    for(const [position,direction] of [[nearThreshold,1],[farThreshold,-1]]) {
      const a = position+5*direction, b = position+30*direction, lower = Math.min(a,b);
      if(lower<start||lower>=end)continue;
      for(let i=-4;i<=4;i++) {
        if(i===0)continue;
        const across = i*4.15;
        surface.ribbon(marking,lower,Math.max(a,b),across-1.05,across+1.05,PAINT_CLEARANCE);
      }
    }
    // Keep individual meshes small for both WebGL and the CPU renderer.
    for(let i=0;i<marking.length;i+=1080) {
      addMesh(`Runway ${prefix} markings and thresholds`,paint,marking.slice(i,i+1080));
    }
    addMesh(`Runway ${prefix} white edge lights`,lights,edgeLights);
  }
}

function movementArea(root,grid,anchor,worldBounds) {
  const pavement=[],centerlines=[],apronPositions=[];
  const halfTile=500,clearance=.20;
  const localBounds=worldBounds||[-halfTile,-halfTile,halfTile,halfTile];
  const bounds=[Math.max(-halfTile,localBounds[0]),Math.max(-halfTile,localBounds[1]),Math.min(halfTile,localBounds[2]),Math.min(halfTile,localBounds[3])];
  const tilePlanes=[
    ([x])=>x-bounds[0],([,,z])=>z-bounds[1],
    ([x])=>bounds[2]-x,([,,z])=>bounds[3]-z,
  ];
  function addRibbon(points,width,positions,extraPlanes=[]){
    for(let i=1;i<points.length;i++){
      const [east0,north0]=points[i-1],[east1,north1]=points[i];
      const ax=east0-anchor[0],az=anchor[1]-north0,bx=east1-anchor[0],bz=anchor[1]-north1;
      const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);if(length<.1)continue;
      const ux=dx/length,uz=dz/length,half=width/2;
      const corners=[[ax-uz*half,az+ux*half],[ax+uz*half,az-ux*half],[bx-uz*half,bz+ux*half],[bx+uz*half,bz-ux*half]];
      const planes=[
        ([x,,z])=>(x-ax)*ux+(z-az)*uz,
        ([x,,z])=>length-(x-ax)*ux-(z-az)*uz,
        ([x,,z])=>-(x-ax)*uz+(z-az)*ux+half,
        ([x,,z])=>(x-ax)*uz-(z-az)*ux+half,
        ...tilePlanes,...extraPlanes,
      ];
      grid.triangles(corners,triangle=>{
        for(const plane of planes){triangle=clipPolygon(triangle,plane);if(triangle.length<3)return;}
        for(let n=1;n+1<triangle.length;n++)for(const [x,y,z] of [triangle[0],triangle[n],triangle[n+1]])positions.push(x,y+clearance,z);
      });
    }
  }
  function clipRingToBounds(points){
    let ring=points;
    for(const [axis,edge,keepLow] of [[0,bounds[0],true],[0,bounds[2],false],[1,bounds[1],true],[1,bounds[3],false]]){
      const out=[];if(!ring.length)return out;
      for(let i=0;i<ring.length;i++){
        const a=ring[(i+ring.length-1)%ring.length],b=ring[i],insideA=keepLow?a[axis]>=edge:a[axis]<=edge,insideB=keepLow?b[axis]>=edge:b[axis]<=edge;
        if(insideA!==insideB){const t=(edge-a[axis])/(b[axis]-a[axis]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
        if(insideB)out.push(b);
      }
      ring=out;
    }
    return ring.length>=3?ring:[];
  }
  for(const path of AIRPORT_MOVEMENT_AREA.taxiways){
    addRibbon(path.points,path.width,pavement);
    addRibbon(path.points,.32,centerlines);
  }
  for(const apron of AIRPORT_MOVEMENT_AREA.aprons){
    const contours=apron.rings.map(ring=>clipRingToBounds(ring.map(([east,north])=>[east-anchor[0],anchor[1]-north])))
      .filter(ring=>ring.length>=3).map(ring=>ring.map(([x,z])=>new THREE.Vector2(x,z)));
    if(!contours.length)continue;
    const contour=contours[0],holes=contours.slice(1),faces=THREE.ShapeUtils.triangulateShape(contour,holes);
    const vertices=[...contour,...holes.flat()];
    for(const face of faces)for(const index of face){const point=vertices[index],y=grid.sample(point.x,point.y);apronPositions.push(point.x,y+clearance,point.y);}
  }
  const asphalt=new THREE.MeshStandardMaterial({color:0x777873,roughness:.95});
  const apronMat=new THREE.MeshStandardMaterial({color:0x85847c,roughness:.96});
  const yellow=new THREE.MeshBasicMaterial({color:0xffd24a});
  const add=(name,material,positions)=>{
    if(!positions.length)return null;
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();
    const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.userData={surface:'mapped-airport-movement-area',source:'OpenStreetMap'};root.add(mesh);return mesh;
  };
  const taxiwayMesh=add('Mapped airport taxiways · OSM centerlines',asphalt,pavement);
  const apronMesh=add('Mapped airport aprons · OSM polygons',apronMat,apronPositions);
  const centerlineMesh=add('Airport taxiway centerlines · mapped',yellow,centerlines);
  const paths=AIRPORT_MOVEMENT_AREA.taxiways.map(path=>path.points.map(([east,north])=>[east-anchor[0],anchor[1]-north]));
  const apronRings=AIRPORT_MOVEMENT_AREA.aprons.map(apron=>apron.rings.map(ring=>ring.map(([east,north])=>[east-anchor[0],anchor[1]-north])));
  const cellSize=50,segmentCells=new Map();
  for(let pathIndex=0;pathIndex<paths.length;pathIndex++){
    const points=paths[pathIndex],halfWidth=AIRPORT_MOVEMENT_AREA.taxiways[pathIndex].width/2;
    for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az,lengthSquared=dx*dx+dz*dz;
      const segment={ax,az,dx,dz,lengthSquared,halfWidth};
      for(let ix=Math.floor((Math.min(ax,bx)-halfWidth)/cellSize);ix<=Math.floor((Math.max(ax,bx)+halfWidth)/cellSize);ix++)
        for(let iz=Math.floor((Math.min(az,bz)-halfWidth)/cellSize);iz<=Math.floor((Math.max(az,bz)+halfWidth)/cellSize);iz++){
          const key=`${ix}:${iz}`;if(!segmentCells.has(key))segmentCells.set(key,[]);segmentCells.get(key).push(segment);
        }
    }
  }
  function contains(x,z){
    if(x<bounds[0]||x>bounds[2]||z<bounds[1]||z>bounds[3])return false;
    for(const segment of segmentCells.get(`${Math.floor(x/cellSize)}:${Math.floor(z/cellSize)}`)||[]){
      const {ax,az,dx,dz,lengthSquared,halfWidth}=segment;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(lengthSquared||1)));
      if(Math.hypot(x-(ax+t*dx),z-(az+t*dz))<=halfWidth)return true;
    }
    for(const rings of apronRings){
      let inside=false;
      for(const ring of rings){
        const xpoints=ring?.map(p=>p[0]),zpoints=ring?.map(p=>p[1]);if(!xpoints||!zpoints)continue;
        for(let i=0,j=xpoints.length-1;i<xpoints.length;j=i++)if(((zpoints[i]>z)!==(zpoints[j]>z))&&(x<(xpoints[j]-xpoints[i])*(z-zpoints[i])/(zpoints[j]-zpoints[i])+xpoints[i]))inside=!inside;
      }
      if(inside)return true;
    }
    return false;
  }
  return {meshes:[taxiwayMesh,apronMesh,centerlineMesh].filter(Boolean),contains,dispose(){for(const mesh of this.meshes){root.remove(mesh);mesh.geometry.dispose();}asphalt.dispose();apronMat.dispose();yellow.dispose();}};
}

export function createAirportWorld({scene,x,z,y,origin,worldBounds}) {
  const root = new THREE.Group();
  root.name = 'Sin City International · geographically placed runways';
  root.position.set(x,y,z);
  scene.add(root);
  const concrete = new THREE.MeshStandardMaterial({color:0x8f8d86,roughness:.94});
  const paint = new THREE.MeshBasicMaterial({color:0xeee9d9});
  const lights = new THREE.MeshBasicMaterial({color:0xfff6de});
  const anchor = origin ? [origin[0]+x,origin[1]-z] : DEFAULT_ANCHOR;
  const grid = createAirportGrid(anchor,y);
  const bounds=worldBounds?.map((value,index)=>value-(index%2===0?x:z));
  const movement=movementArea(root,grid,anchor,bounds);
  const surfaces = RUNWAYS.map(runway=>stripSurface(runway,grid,anchor,bounds));
  for(const surface of surfaces)addSurfaceMeshes(root,surface,concrete,paint,lights);
  return {
    root,surfaces,colliders:[],
    sample(px,pz) {
      let highest = null;
      for(const surface of surfaces) {
        const elevation = surface.sample(px-x,pz-z);
        if(elevation!==null)highest = highest===null?elevation:Math.max(highest,elevation);
      }
      if(movement.contains(px-x,pz-z))highest=highest===null?grid.sample(px-x,pz-z):Math.max(highest,grid.sample(px-x,pz-z));
      return highest===null?null:y+highest;
    },
    dispose() {
      movement.dispose();
      scene.remove(root);
      root.traverse(mesh=>mesh.geometry?.dispose());
      for(const material of [concrete,paint,lights])material.dispose();
    },
  };
}
