import * as THREE from './three.module.js';
export function selectCityRepresentatives(data,limit=6000){
 if(data.count<=limit)return Array.from({length:data.count},(_,i)=>i);
 const byTile=new Map();
 for(let i=0;i<data.count;i++){
  const p=24+i*32,key=`${data.view.getFloat32(p+24,true)}:${data.view.getFloat32(p+28,true)}`,height=data.view.getFloat32(p+16,true),old=byTile.get(key);
  if(!old||height>old.height)byTile.set(key,{i,height});
 }
 const selected=new Set([...byTile.values()].map(v=>v.i));
 if(selected.size>limit)throw Error('City coverage exceeds the representative budget.');
 for(let n=0;selected.size<limit&&n<data.count;n++)selected.add(Math.floor(n*data.count/limit)%data.count);
 for(let i=0;selected.size<limit&&i<data.count;i++)selected.add(i);
 return [...selected].sort((a,b)=>a-b);
}
export function createLowGpuLod(game,{limit=48,distance=180,landmarkLimit=6}={}){
 const rows=[],near=[],landmarks=[],hidden=new Set(),point=new THREE.Vector3();let revision=-1,next=0,active=0;
 return {update(now){
  if(now<next)return;next=now+250;
  const current=game.tileRevision?.()??game.buildings.size;
  if(current!==revision){revision=current;rows.length=0;
   for(const [id,object] of game.buildings){const c=object.userData.collider;if(!c?.min||!c?.max)continue;object.updateWorldMatrix(true,false);const box=new THREE.Box3(new THREE.Vector3(...c.min),new THREE.Vector3(...c.max)).applyMatrix4(object.matrixWorld);rows.push({id,object,box,distance:0,landmark:!!object.userData.authoredLandmark});}
  }
  const center=game.controls.target;near.length=landmarks.length=0;hidden.clear();active=0;
  // Resident world batches yield entire sections to the interactive detail layer.
  // Every live detail object in those sections must stay visible to cover them.
  if(game.fullWorldMode===true){
   for(const row of rows){
    row.object.visible=!row.object.userData.vegasReplacedFootprint&&!game.chunks?.has(row.id)&&!game.edits?.get(row.id)?.state;
    if(row.object.visible){hidden.add(row.id);active++;}
   }
   game.setProxyDetailBuildings?.(hidden);return;
  }
  for(const row of rows){row.object.visible=false;if(row.object.userData.vegasReplacedFootprint||game.chunks?.has(row.id)||game.edits?.get(row.id)?.state)continue;row.box.clampPoint(center,point);row.distance=point.distanceToSquared(center);if(row.landmark)landmarks.push(row);else if(row.distance<=distance*distance)near.push(row);}
  near.sort((a,b)=>a.distance-b.distance);landmarks.sort((a,b)=>a.distance-b.distance);
  const selected=game.getSelected?.();
  for(let i=0;i<Math.min(limit,near.length);i++){near[i].object.visible=true;hidden.add(near[i].id);active++;}
  for(let i=0;i<Math.min(landmarkLimit,landmarks.length);i++){landmarks[i].object.visible=true;hidden.add(landmarks[i].id);active++;}
  if(selected&&!selected.visible&&!selected.userData.vegasReplacedFootprint&&!game.chunks?.has(selected.userData.buildingId)&&!game.edits?.get(selected.userData.buildingId)?.state){selected.visible=true;hidden.add(selected.userData.buildingId);active++;}
  game.setProxyDetailBuildings?.(hidden);
 },stats:()=>({visibleDetailBuildings:active,detailLimit:game.fullWorldMode===true?null:limit,landmarkLimit:game.fullWorldMode===true?null:landmarkLimit,rangeMeters:game.fullWorldMode===true?null:distance,fullWorld:game.fullWorldMode===true}),dispose(){for(const row of rows)if(!row.object.userData.vegasReplacedFootprint&&!game.chunks?.has(row.id)&&!game.edits?.get(row.id)?.state)row.object.visible=true;game.setProxyDetailBuildings?.([]);}};
}
