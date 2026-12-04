import * as THREE from './three.module.js';
const coverage=new Set(["C00_R04", "C00_R05", "C00_R12", "C00_R13", "C00_R14", "C00_R15", "C00_R17", "C00_R18", "C00_R19", "C00_R20", "C00_R21", "C00_R22", "C00_R23", "C00_R24", "C00_R25", "C00_R26", "C00_R27", "C00_R28", "C00_R29", "C00_R32", "C00_R33", "C00_R34", "C01_R04", "C01_R14", "C01_R15", "C01_R16", "C01_R17", "C01_R18", "C01_R19", "C01_R20", "C01_R21", "C01_R22", "C01_R23", "C01_R24", "C01_R25", "C01_R26", "C01_R27", "C01_R28", "C01_R29", "C01_R30", "C01_R31", "C01_R32", "C01_R33", "C01_R34", "C02_R10", "C02_R11", "C02_R14", "C02_R15", "C02_R16", "C02_R17", "C02_R18", "C02_R19", "C02_R20", "C02_R21", "C02_R22", "C02_R23", "C02_R24", "C02_R25", "C02_R26", "C02_R27", "C02_R28", "C02_R29", "C02_R30", "C02_R31", "C02_R32", "C02_R33", "C02_R34", "C03_R05", "C03_R08", "C03_R09", "C03_R12", "C03_R13", "C03_R14", "C03_R16", "C03_R17", "C03_R18", "C03_R19", "C03_R20", "C03_R21", "C03_R22", "C03_R23", "C03_R24", "C03_R25", "C03_R26", "C03_R27", "C03_R28", "C03_R29", "C03_R30", "C03_R31", "C03_R32", "C03_R33", "C03_R34", "C04_R00", "C04_R01", "C04_R02", "C04_R03", "C04_R08", "C04_R09", "C04_R10", "C04_R11", "C04_R12", "C04_R13", "C04_R15", "C04_R16", "C04_R17", "C04_R18", "C04_R19", "C04_R20", "C04_R21", "C04_R22", "C04_R23", "C04_R24", "C04_R25", "C04_R26", "C04_R27", "C04_R28", "C04_R29", "C04_R30", "C04_R31", "C04_R32", "C04_R33", "C04_R34", "C05_R02", "C05_R03", "C05_R04", "C05_R07", "C05_R08", "C05_R09", "C05_R10", "C05_R11", "C05_R12", "C05_R13", "C05_R14", "C05_R15", "C05_R16", "C05_R17", "C05_R18", "C05_R19", "C05_R20", "C05_R21", "C05_R22", "C05_R23", "C05_R24", "C05_R25", "C05_R26", "C05_R27", "C05_R28", "C05_R29", "C05_R30", "C05_R31", "C05_R32", "C05_R33", "C05_R34", "C06_R01", "C06_R03", "C06_R04", "C06_R05", "C06_R07", "C06_R08", "C06_R14", "C06_R15", "C06_R16", "C06_R17", "C06_R18", "C06_R19", "C06_R20", "C06_R21", "C06_R22", "C06_R23", "C06_R24", "C06_R25", "C06_R26", "C06_R27", "C06_R28", "C06_R29", "C06_R30", "C06_R31", "C06_R32", "C06_R33", "C06_R34", "C07_R02", "C07_R03", "C07_R04", "C07_R05", "C07_R06", "C07_R07", "C07_R08", "C07_R11", "C07_R12", "C07_R14", "C07_R15", "C07_R16", "C07_R17", "C07_R18", "C07_R19", "C07_R20", "C07_R21", "C07_R22", "C07_R23", "C07_R24", "C07_R25", "C07_R26", "C07_R27", "C07_R28", "C07_R29", "C07_R30", "C07_R31", "C07_R32", "C07_R33", "C07_R34", "C08_R00", "C08_R01", "C08_R02", "C08_R03", "C08_R04", "C08_R05", "C08_R06", "C08_R07", "C08_R08", "C08_R09", "C08_R10", "C08_R13", "C08_R14", "C08_R15", "C08_R16", "C08_R17", "C08_R18", "C08_R19", "C08_R20", "C08_R21", "C08_R22", "C08_R23", "C08_R24", "C08_R25", "C08_R26", "C08_R27", "C08_R28", "C08_R29", "C08_R30", "C08_R31", "C08_R32", "C08_R33", "C08_R34", "C09_R01", "C09_R02", "C09_R03", "C09_R04", "C09_R05", "C09_R06", "C09_R07", "C09_R08", "C09_R09", "C09_R10", "C09_R11", "C09_R12", "C09_R14", "C09_R16", "C09_R17", "C09_R18", "C09_R19", "C09_R20", "C09_R21", "C09_R22", "C09_R23", "C09_R24", "C09_R25", "C09_R26", "C09_R27", "C09_R28", "C09_R29", "C09_R30", "C09_R31", "C09_R32", "C09_R33", "C09_R34", "C10_R01", "C10_R04", "C10_R05", "C10_R06", "C10_R07", "C10_R08", "C10_R09", "C10_R10", "C10_R11", "C10_R12", "C10_R13", "C10_R14", "C10_R15", "C10_R16", "C10_R17", "C10_R18", "C10_R19", "C10_R20", "C10_R21", "C10_R22", "C10_R23", "C10_R24", "C10_R25", "C10_R26", "C10_R27", "C10_R28", "C10_R29", "C10_R30", "C10_R31", "C10_R32", "C10_R33", "C10_R34", "C11_R00", "C11_R01", "C11_R02", "C11_R03", "C11_R04", "C11_R05", "C11_R06", "C11_R07", "C11_R08", "C11_R09", "C11_R10", "C11_R11", "C11_R12", "C11_R13", "C11_R14", "C11_R15", "C11_R16", "C11_R17", "C11_R18", "C11_R19", "C11_R20", "C11_R21", "C11_R22", "C11_R23", "C11_R24", "C11_R25", "C11_R26", "C11_R27", "C11_R28", "C11_R29", "C11_R30", "C11_R31", "C11_R32", "C11_R33", "C11_R34", "C12_R00", "C12_R01", "C12_R02", "C12_R03", "C12_R04", "C12_R05", "C12_R06", "C12_R07", "C12_R08", "C12_R09", "C12_R11", "C12_R12", "C12_R13", "C12_R14", "C12_R15", "C12_R16", "C12_R17", "C12_R18", "C12_R19", "C12_R20", "C12_R21", "C12_R22", "C12_R23", "C12_R24", "C12_R25", "C12_R26", "C12_R27", "C12_R28", "C12_R29", "C12_R30", "C12_R31", "C12_R32", "C12_R33", "C12_R34", "C13_R01", "C13_R03", "C13_R04", "C13_R05", "C13_R06", "C13_R07", "C13_R08", "C13_R09", "C13_R12", "C13_R13", "C13_R14", "C13_R15", "C13_R16", "C13_R17", "C13_R18", "C13_R19", "C13_R20", "C13_R21", "C13_R22", "C13_R23", "C13_R24", "C13_R26", "C13_R27", "C13_R28", "C13_R29", "C13_R30", "C13_R34", "C14_R00", "C14_R01", "C14_R02", "C14_R03", "C14_R04", "C14_R05", "C14_R06", "C14_R07", "C14_R08", "C14_R09", "C14_R10", "C14_R11", "C14_R12", "C14_R13", "C14_R14", "C14_R15", "C14_R16", "C14_R17", "C14_R18", "C14_R19", "C14_R20", "C14_R21", "C14_R22", "C14_R23", "C14_R26", "C14_R28", "C14_R29", "C14_R30", "C14_R31", "C14_R33", "C14_R34", "C15_R02", "C15_R03", "C15_R04", "C15_R05", "C15_R06", "C15_R07", "C15_R08", "C15_R09", "C15_R10", "C15_R11", "C15_R12", "C15_R13", "C15_R14", "C15_R15", "C15_R16", "C15_R17", "C15_R18", "C15_R19", "C15_R20", "C15_R21", "C15_R22", "C15_R23", "C15_R26", "C15_R28", "C15_R29", "C15_R31", "C15_R34", "C16_R00", "C16_R01", "C16_R02", "C16_R03", "C16_R04", "C16_R05", "C16_R06", "C16_R07", "C16_R08", "C16_R09", "C16_R12", "C16_R13", "C16_R14", "C16_R15", "C16_R16", "C16_R17", "C16_R18", "C16_R19", "C16_R20", "C16_R21", "C16_R22", "C16_R23", "C16_R24", "C16_R26", "C16_R29", "C16_R30", "C16_R34", "C17_R00", "C17_R01", "C17_R02", "C17_R03", "C17_R04", "C17_R05", "C17_R06", "C17_R07", "C17_R08", "C17_R09", "C17_R11", "C17_R12", "C17_R13", "C17_R14", "C17_R15", "C17_R16", "C17_R17", "C17_R18", "C17_R19", "C17_R20", "C17_R21", "C17_R22", "C17_R23", "C17_R24", "C17_R27", "C17_R28", "C17_R29", "C17_R32", "C17_R33", "C17_R34", "C18_R00", "C18_R01", "C18_R02", "C18_R04", "C18_R05", "C18_R08", "C18_R09", "C18_R10", "C18_R11", "C18_R12", "C18_R13", "C18_R14", "C18_R15", "C18_R16", "C18_R17", "C18_R18", "C18_R19", "C18_R20", "C18_R21", "C18_R22", "C18_R23", "C18_R24", "C18_R27", "C18_R28", "C18_R29", "C18_R32", "C18_R33", "C18_R34", "C19_R00", "C19_R01", "C19_R02", "C19_R04", "C19_R05", "C19_R07", "C19_R11", "C19_R12", "C19_R13", "C19_R14", "C19_R16", "C19_R17", "C19_R18", "C19_R19", "C19_R20", "C19_R21", "C19_R22", "C19_R23", "C19_R24", "C19_R26", "C19_R28", "C19_R33", "C20_R00", "C20_R01", "C20_R02", "C20_R03", "C20_R04", "C20_R05", "C20_R06", "C20_R07", "C20_R08", "C20_R09", "C20_R10", "C20_R11", "C20_R12", "C20_R13", "C20_R14", "C20_R15", "C20_R16", "C20_R18", "C20_R19", "C20_R20", "C20_R21", "C20_R22", "C20_R27", "C20_R28", "C20_R29", "C20_R31", "C20_R32", "C20_R33", "C21_R00", "C21_R01", "C21_R02", "C21_R03", "C21_R04", "C21_R05", "C21_R07", "C21_R08", "C21_R09", "C21_R11", "C21_R12", "C21_R13", "C21_R14", "C21_R15", "C21_R16", "C21_R17", "C21_R18", "C21_R19", "C21_R20", "C21_R21", "C21_R22", "C21_R23", "C21_R26", "C21_R27", "C21_R28", "C21_R32", "C22_R00", "C22_R01", "C22_R02", "C22_R03", "C22_R04", "C22_R05", "C22_R06", "C22_R07", "C22_R08", "C22_R09", "C22_R10", "C22_R11", "C22_R12", "C22_R13", "C22_R14", "C22_R15", "C22_R16", "C22_R17", "C22_R18", "C22_R19", "C22_R20", "C22_R21", "C22_R22", "C22_R23", "C22_R24", "C22_R28", "C23_R00", "C23_R01", "C23_R02", "C23_R03", "C23_R04", "C23_R05", "C23_R07", "C23_R09", "C23_R10", "C23_R11", "C23_R12", "C23_R13", "C23_R14", "C23_R15", "C23_R17", "C23_R18", "C23_R19", "C23_R20", "C23_R21", "C23_R22", "C23_R23", "C23_R24", "C23_R28", "C23_R32", "C23_R34", "C24_R02", "C24_R03", "C24_R04", "C24_R05", "C24_R06", "C24_R09", "C24_R10", "C24_R11", "C24_R12", "C24_R14", "C24_R15", "C24_R16", "C24_R17", "C24_R19", "C24_R20", "C24_R21", "C24_R22", "C24_R23", "C24_R32", "C25_R01", "C25_R02", "C25_R03", "C25_R04", "C25_R05", "C25_R08", "C25_R09", "C25_R10", "C25_R12", "C25_R14", "C25_R15", "C25_R16", "C25_R17", "C25_R18", "C25_R19", "C25_R20", "C25_R21", "C25_R22", "C25_R23", "C25_R24", "C25_R27", "C25_R29", "C25_R31", "C25_R32", "C26_R00", "C26_R02", "C26_R03", "C26_R04", "C26_R05", "C26_R06", "C26_R07", "C26_R08", "C26_R09", "C26_R10", "C26_R11", "C26_R12", "C26_R13", "C26_R14", "C26_R15", "C26_R16", "C26_R18", "C26_R19", "C26_R20", "C26_R22", "C26_R23", "C26_R24", "C26_R28", "C26_R31", "C26_R32", "C26_R33", "C27_R00", "C27_R02", "C27_R03", "C27_R04", "C27_R05", "C27_R06", "C27_R08", "C27_R09", "C27_R10", "C27_R11", "C27_R12", "C27_R13", "C27_R14", "C27_R15", "C27_R18", "C27_R19", "C27_R20", "C27_R21", "C27_R33", "C28_R02", "C28_R04", "C28_R05", "C28_R09", "C28_R10", "C28_R11", "C28_R12", "C28_R13", "C28_R18", "C28_R20", "C28_R21", "C28_R22", "C28_R23", "C28_R24", "C28_R33", "C28_R34", "C29_R04", "C29_R05", "C29_R06", "C29_R10", "C29_R11", "C29_R12", "C29_R19", "C29_R20", "C29_R21", "C29_R23", "C29_R24", "C29_R25", "C29_R32", "C30_R04", "C30_R05", "C30_R08", "C30_R09", "C30_R24", "C31_R03", "C31_R04", "C31_R06", "C31_R09", "C31_R10", "C32_R01", "C32_R02", "C32_R03", "C32_R05", "C32_R06", "C32_R10", "C32_R11", "C33_R00", "C33_R01", "C33_R02", "C33_R03", "C33_R04", "C33_R05", "C33_R06", "C33_R07", "C33_R08", "C33_R09", "C33_R10", "C33_R11", "C34_R00", "C34_R01", "C34_R02", "C34_R03", "C34_R04", "C34_R05", "C34_R07", "C34_R08", "C34_R09", "C34_R10", "C34_R11"]);
let transitStopsPromise;
function loadTransitStops(){
 if(!transitStopsPromise){
  transitStopsPromise=fetch('./data/transit-stops-v1.json',{signal:AbortSignal.timeout(12000)})
   .then(response=>{if(!response.ok)throw Error('Mapped transit stops unavailable');return response.json();})
   .then(data=>data.version===1?data.tiles:null)
   .catch(()=>{transitStopsPromise=null;return null;});
 }
 return transitStopsPromise;
}
export async function loadStreetDetail(tile){
 if(typeof tile!=='string')return null;
 const detail=coverage.has(tile)?loadMappedFixtures(tile):null;
 const column=Number(tile.slice(1,3)),row=Number(tile.slice(5,7));
 const transit=column>=12&&column<=19&&row>=9&&row<=20?loadTransitStops():null;
 const [data,stops]=await Promise.all([detail,transit]);
 const transitStops=stops?.[tile];
 return transitStops?.length?{...data,transitStops}:data;
}
async function loadMappedFixtures(tile){
 const response=await fetch('./data/street-detail/'+tile+'.json',{signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('Street detail unavailable for '+tile);
 return response.json();
}

export function addStreetDetail(root,group,data,sample,roads){
 if(!data)return;
 const dummy=new THREE.Object3D(),batches=new Map(),surfaces=new Map();
 function box(kind,x,y,z,w,h,d,yaw=0){
  if(!batches.has(kind))batches.set(kind,[]);
  dummy.position.set(x,y,z);dummy.rotation.y=yaw;dummy.scale.set(w,h,d);dummy.updateMatrix();
  batches.get(kind).push(dummy.matrix.clone());
 }
 for(const [x,z] of data.lights||[]){
  const y=sample(x,z);if(!Number.isFinite(y))continue;
  box('pole',x,y+3.5,z,.16,7,.16);box('lamp',x,y+7,z,.62,.18,.36);
 }
 for(const [x,z] of data.signals||[]){
  // The inventory locates the intersection, not the mounting point.
  const road=roads?.nearestRoad?.(x,z);if(!road)continue;
  const {point,tangent,normal,width}=road;
  let anchor=null;
  for(const sign of [1,-1]){
   for(let offset=0;offset<=30;offset+=2){
    const px=point.x+normal.x*(width/2+2)+sign*offset*tangent.x,pz=point.z+normal.z*(width/2+2)+sign*offset*tangent.z;
    if(!roads.isRoadway(px,pz)&&Number.isFinite(sample(px,pz))){anchor=[px,pz];break;}
   }
   if(anchor)break;
  }
  if(!anchor)continue;
  const [px,pz]=anchor,y=sample(px,pz),angle=Math.atan2(normal.x,normal.z);
  // Dimensional mast, backplates, two signal heads and a pedestrian box,
  // modeled from the prepared traffic-signal turnaround reference. The mapped
  // intersection and existing road-side anchor remain unchanged.
  box('base',px,y+.12,pz,.55,.24,.55,angle);
  box('pole',px,y+3.05,pz,.2,6.1,.2);box('pole',px-normal.x*2.5,y+6.1,pz-normal.z*2.5,.16,.16,5,angle);
  box('housing',px+normal.x*.14,y+2.3,pz+normal.z*.14,.48,.65,.32,angle);
  box('pedestrian',px+normal.x*.31,y+2.3,pz+normal.z*.31,.3,.39,.05,angle);
  for(const distance of [2.7,4.5]){
   const hx=px-normal.x*distance,hz=pz-normal.z*distance;
   box('backplate',hx,y+5.34,hz,.74,1.28,.08,angle);
   box('housing',hx+normal.x*.16,y+5.34,hz+normal.z*.16,.45,1.1,.36,angle);
   for(const [kind,dy] of [['red',.33],['amber',0],['green',-.33]]){
    box(kind,hx+normal.x*.36,y+5.34+dy,hz+normal.z*.36,.23,.23,.07,angle);
    box('visor',hx+normal.x*.42,y+5.49+dy,hz+normal.z*.42,.28,.055,.22,angle);
   }
  }
 }
 // OpenStreetMap maps the boarding point. Generic fixtures mark that spot,
 // with a shelter or a bench only where the source explicitly supplies its tag.
 for(const [x,z,,shelter,bench] of data.transitStops||[]){
  const y=sample(x,z);
  if(!Number.isFinite(y))continue;
  const near=roads?.nearestRoad?.(x,z);
  const towardRoad=near?Math.atan2(near.point.x-x,near.point.z-z):0;
  box('transit-pole',x,y+1.34,z,.09,2.68,.09);
  box('transit-sign',x,y+2.42,z,.37,.50,.075,towardRoad);
  box('transit-marker',x,y+2.47,z,.20,.20,.085,towardRoad);
  if(!shelter&&!bench)continue;
  const offset=(side,back)=>[
   x+side*Math.cos(towardRoad)-back*Math.sin(towardRoad),
   z-side*Math.sin(towardRoad)-back*Math.cos(towardRoad),
  ];
  const [bx,bz]=offset(0,.46);
  if(shelter){
   for(const side of [-1.15,1.15]){
    const [sx,sz]=offset(side,.55);
    box('transit-pole',sx,y+1.17,sz,.09,2.34,.09);
   }
   box('transit-shelter',bx,y+2.36,bz,2.65,.13,1.28,towardRoad);
   const [rx,rz]=offset(0,.98);
   box('transit-shelter-panel',rx,y+1.21,rz,2.34,1.68,.055,towardRoad);
  }
  if(bench){
   box('transit-bench',bx,y+.47,bz,1.67,.12,.43,towardRoad);
   for(const side of [-.62,.62]){
    const [lx,lz]=offset(side,.46);
    box('transit-pole',lx,y+.22,lz,.08,.44,.10);
   }
  }
 }
 const colors={pole:0x898d8b,base:0x99978d,lamp:0xffe4aa,housing:0x343331,backplate:0x242522,visor:0x242522,pedestrian:0x181a19,red:0xb53328,amber:0xba8431,green:0x36935d,
  'transit-pole':0x60686a,'transit-sign':0x20405b,'transit-marker':0xeaf1e9,
  'transit-shelter':0x305667,'transit-shelter-panel':0x456971,'transit-bench':0x665345};
 for(const [kind,matrices] of batches){
  const material=new THREE.MeshStandardMaterial({color:colors[kind],emissive:kind==='lamp'?0xffcf89:0,emissiveIntensity:.85});
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,matrices.length);
  matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.computeBoundingSphere();mesh.name='Mapped street fixtures · '+kind;root.add(mesh);
 }
 function triangle(kind,a,b,c,lift){
  const points=[a,b,c],heights=points.map(([x,z])=>sample(x,z));if(!heights.every(Number.isFinite))return;
  if(!surfaces.has(kind))surfaces.set(kind,[]);
  points.forEach(([x,z],i)=>surfaces.get(kind).push(x,heights[i]+lift,z));
 }
 for(const rings of data.pools||[]){
  const paths=rings.map(r=>r.slice(0,-1).map(([x,z])=>new THREE.Vector2(x,z))),points=paths.flat();
  for(const tri of THREE.ShapeUtils.triangulateShape(paths[0],paths.slice(1)))triangle('pool',...tri.map(i=>points[i].toArray()),.05);
 }
 for(const line of data.drives||[])for(let i=1;i<line.length;i++){
  const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);if(len<.2)continue;
  const nx=-dz/len*1.35,nz=dx/len*1.35,steps=Math.ceil(len/4);
  for(let j=0;j<steps;j++){const x=ax+dx*j/steps,z=az+dz*j/steps,ex=x+dx/steps,ez=z+dz/steps;
   if(roads?.isRoadway?.((x+ex)/2,(z+ez)/2))continue;
   const a=[x+nx,z+nz],b=[x-nx,z-nz],c=[ex+nx,ez+nz],d=[ex-nx,ez-nz];
   triangle('driveway',a,b,c,.025);triangle('driveway',b,d,c,.025);
  }
 }
 for(const [kind,vertices] of surfaces){
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:kind==='pool'?0x38acbc:0xb1a89a,roughness:kind==='pool'?.24:.94,side:THREE.DoubleSide}));
  mesh.name='Mapped '+kind;root.add(mesh);
 }
 if(data.buildings?.length){
  group.updateWorldMatrix(true,true);
  const boxes=group.children.filter(o=>o.userData.buildingId&&o.userData.collider?.min).map(o=>{
   const {min,max}=o.userData.collider;return [o,new THREE.Box3(new THREE.Vector3(...min),new THREE.Vector3(...max)).applyMatrix4(o.matrixWorld)];
  });
  for(const [x,z,name] of data.buildings){
   const matches=boxes.filter(([,b])=>x>=b.min.x&&x<=b.max.x&&z>=b.min.z&&z<=b.max.z);
   if(matches.length===1)matches[0][0].userData.mappedUse=name;
  }
 }
}
