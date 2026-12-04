// Corridor wayfinding follows Clark County road centerlines, not an invented road.
// Sign locations and artwork are gameplay aids, not surveyed physical signs.
export const BOULDER_SOURCE = 'https://maps.clarkcountynv.gov/arcgis/rest/services/GISMO/scl_halo/MapServer/3';
export const isBoulderRoad = row => /\bBOULDER\s+(?:HWY|HIGHWAY)\b/i.test(String(row?.name || '')) && !/RAIL/i.test(String(row?.kind || ''));

function closest(point, a, b) {
  const dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz);
  const t=length ? Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dz)/(length*length))) : 0;
  const x=a[0]+t*dx,z=a[1]+t*dz;
  return {x,z,distance:Math.hypot(point[0]-x,point[1]-z),dx:dx/(length||1),dz:dz/(length||1)};
}

export function planBoulderSigns(records, origin, {spacing=240,maxSigns=6}={}) {
  if(!Array.isArray(records)||!Array.isArray(origin)||!origin.every(Number.isFinite))return [];
  const valid=row=>Array.isArray(row?.points)&&row.points.length>1&&row.points.every(p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite));
  const roads=records.filter(row=>isBoulderRoad(row)&&valid(row)),segments=[];
  for(const road of roads)for(let i=1;i<road.points.length;i++){
    const a=road.points[i-1],b=road.points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(length>1)segments.push({a,b,length,road});
  }
  const candidates=[];
  for(const road of records.filter(row=>!isBoulderRoad(row)&&valid(row)&&String(row.name||'').trim())){
    // A shared/near endpoint establishes the junction. Parallel frontage roads
    // are rejected by angle; labels never imply that merely nearby roads cross.
    for(const endpoint of [0,road.points.length-1]){
      const p=road.points[endpoint],q=road.points[endpoint===0?1:road.points.length-2],lx=q[0]-p[0],lz=q[1]-p[1],length=Math.hypot(lx,lz);
      if(length<.1)continue;
      let best=null;
      for(const segment of segments){const hit=closest(p,segment.a,segment.b);if(hit.distance<=12&&Math.abs(hit.dx*lz/length-hit.dz*lx/length)>.3&&(!best||hit.distance<best.distance))best={...hit,road:segment.road};}
      if(best)candidates.push({...best,label:String(road.name).trim(),junction:true});
    }
  }
  for(const segment of [...segments].sort((a,b)=>b.length-a.length)){
    const hit=closest([(segment.a[0]+segment.b[0])/2,(segment.a[1]+segment.b[1])/2],segment.a,segment.b);
    candidates.push({...hit,road:segment.road,label:'LAS VEGAS / HENDERSON',junction:false});
  }
  const result=[];
  for(const p of candidates){
    if(result.length>=maxSigns)break;
    const x=p.x-origin[0],z=origin[1]-p.z;
    if(result.some(other=>Math.hypot(other.x-x,other.z-z)<spacing))continue;
    result.push({x,z,tx:p.dx,tz:-p.dz,label:p.label,junction:p.junction,sourceRoadId:p.road.id});
  }
  return result;
}

export function installBoulderHighway(THREE,game,{eventTarget=globalThis.window,landmarks=[]}={}) {
  const tiles=new Map();let disposed=false;
  const stats={tiles:0,signs:0,source:BOULDER_SOURCE,placement:'Mapped centerlines; illustrative wayfinding signs'};
  function remove(tile){const entry=tiles.get(tile);if(!entry)return;entry.root.removeFromParent();entry.root.traverse(mesh=>{mesh.geometry?.dispose();mesh.material?.map?.dispose();mesh.material?.dispose();});tiles.delete(tile);stats.tiles=tiles.size;stats.signs=[...tiles.values()].reduce((n,e)=>n+e.count,0);}
  function prune(){for(const [tile,entry]of tiles)if(game.loaded.get(tile)!==entry.source)remove(tile);}
  function loaded(event){
    if(disposed)return;
    prune();
    const {tile,records}=event.detail||{},source=game.loaded.get(tile);
    if(!source||!Array.isArray(records))return;
    remove(tile);
    const plans=planBoulderSigns(records,game.origin),places=landmarks.filter(place=>place.tile===tile&&Number.isFinite(place.x)&&Number.isFinite(place.z)&&typeof place.name==='string').slice(0,6);if(!plans.length&&!places.length)return;
    const root=new THREE.Group();root.name='Boulder Highway mapped corridor wayfinding';root.userData={source:BOULDER_SOURCE,illustrativeSigns:true,tile};let count=0;
    for(const plan of plans){
      const nearest=game.roads?.nearestRoad?.(plan.x,plan.z,20),halfWidth=nearest&&isBoulderRoad(nearest)?nearest.width/2:17;
      const offset=halfWidth+5,x=plan.x-plan.tz*offset,z=plan.z+plan.tx*offset,y=game.roads?.sample?.(x,z);
      if(!Number.isFinite(y))continue;
      const sign=new THREE.Group();sign.position.set(x,y,z);sign.rotation.y=Math.atan2(plan.tx,plan.tz);sign.userData={sourceRoadId:plan.sourceRoadId,crossStreet:plan.junction?plan.label:null};
      const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;const context=canvas.getContext('2d');if(!context)continue;
      context.fillStyle='#075c45';context.fillRect(0,0,768,256);context.strokeStyle='#eef6e9';context.lineWidth=9;context.strokeRect(8,8,752,240);context.fillStyle='#ffffff';context.textAlign='center';context.textBaseline='middle';context.font='700 53px Arial';context.fillText('BOULDER HIGHWAY',384,82,710);context.font='600 36px Arial';context.fillText(plan.label,384,174,710);
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
      const panel=new THREE.Mesh(new THREE.PlaneGeometry(9,3),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));panel.position.y=5.8;sign.add(panel);
      for(const dx of [-3.4,3.4]){const post=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,5.7,5),new THREE.MeshStandardMaterial({color:0x8c9694,roughness:.75}));post.position.set(dx,2.85,0);sign.add(post);}
      root.add(sign);count++;
    }
    // Camera-facing place labels mark verified source footprints. They do not
    // replace buildings or claim to reproduce the property's physical signage.
    for(const place of places){
      const y=game.roads?.sample?.(place.x,place.z);if(!Number.isFinite(y))continue;
      const canvas=document.createElement('canvas');canvas.width=768;canvas.height=128;const context=canvas.getContext('2d');if(!context)continue;
      context.fillStyle='#101e2be8';context.fillRect(0,0,768,128);context.strokeStyle='#f2d08b';context.lineWidth=5;context.strokeRect(3,3,762,122);context.fillStyle='#fff3d9';context.font='700 44px Arial';context.textAlign='center';context.textBaseline='middle';context.fillText(place.name,384,64,720);
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
      const marker=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:true,depthWrite:false}));marker.position.set(place.x,y+48,place.z);marker.scale.set(30,5,1);marker.name=place.name;marker.userData={boulderLandmark:true,source:place.source||'',osmId:place.osmId||'',placement:'Overhead place label at mapped footprint'};root.add(marker);count++;
    }
    if(!count)return;
    game.scene.add(root);tiles.set(tile,{root,source,count});stats.tiles=tiles.size;stats.signs=[...tiles.values()].reduce((n,e)=>n+e.count,0);
  }
  eventTarget?.addEventListener('jc-roads-loaded',loaded);eventTarget?.addEventListener('jc-tiles-loaded',prune);
  return {stats:()=>({...stats}),dispose(){disposed=true;eventTarget?.removeEventListener('jc-roads-loaded',loaded);eventTarget?.removeEventListener('jc-tiles-loaded',prune);for(const tile of [...tiles.keys()])remove(tile);}};
}
