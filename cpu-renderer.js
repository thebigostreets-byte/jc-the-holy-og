// Software projection of the SAME Three scene. Canvas2D needs no WebGL context.
// Deliberate limits: painter ordering (no depth buffer), diffuse shading, affine
// texture mapping, no GLSL/PBR/postprocessing, bounded nearby scene detail.
export function createCPURenderer(THREE,canvas,options={}){
 const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:false});
 if(!ctx)throw Error('Canvas2D unavailable for CPU rendering');
 const limits={maxTriangles:6000,maxObjects:700,maxInstances:1200,maxInstanceTests:12000,maxMeshTriangles:256,priorityDistance:1500,maxNodes:20000,maxTexturedTriangles:800,maxDistance:45000,...options};
 const debugStats=new URLSearchParams(globalThis.location?.search||'').get('cpuStats')==='1';
 const terrainGrids=new WeakMap(),instanceWindows=new WeakMap(),texturePatterns=new WeakMap();
 let width=1,height=1,dpr=.6,disposed=false,fastFrames=0;
 const canvasPixelLimit=2_500_000,triangleBudgetFloor=900;
 const info={render:{calls:0,triangles:0,points:0,lines:0,frame:0},memory:{geometries:0,textures:0},cpu:{}};
 const vp=new THREE.Matrix4(),matrix=new THREE.Matrix4(),instance=new THREE.Matrix4(),frustum=new THREE.Frustum(),sphere=new THREE.Sphere(),center=new THREE.Vector3(),cam=new THREE.Vector3();
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3(),ab=new THREE.Vector3(),ac=new THREE.Vector3(),light=new THREE.Vector3(.4,.85,.3).normalize();
 const v=new THREE.Vector4(),scale=new THREE.Vector3(),rotation=new THREE.Quaternion(),worldPos=new THREE.Vector3();
 const white=new THREE.Color(0xffffff),colour=new THREE.Color(),instanceColour=new THREE.Color();
 const contextFacade={isContextLost:()=>disposed,getContextAttributes:()=>({alpha:false,software:true})};
 function size(){
  let scale=dpr;
  const pixels=width*height*scale*scale;
  if(pixels>canvasPixelLimit)scale*=Math.sqrt(canvasPixelLimit/pixels);
  canvas.width=Math.max(1,Math.round(width*scale));
  canvas.height=Math.max(1,Math.round(height*scale));
 }
 function project(p){v.set(p.x,p.y,p.z,1).applyMatrix4(vp);return {x:(v.x/v.w*.5+.5)*canvas.width,y:(.5-v.y/v.w*.5)*canvas.height,z:v.z/v.w,w:v.w};}
 function textureTriangle(face){
  const {image,uv,p}=face;if(!image||!uv)return false;
  const iw=image.width||image.videoWidth,ih=image.height||image.videoHeight;if(!iw||!ih)return false;
  const u=uv.map(t=>({x:t.x*iw,y:(face.flipY?1-t.y:t.y)*ih}));
  const det=(u[1].x-u[0].x)*(u[2].y-u[0].y)-(u[2].x-u[0].x)*(u[1].y-u[0].y);if(Math.abs(det)<.00001)return false;
  const dx1=p[1].x-p[0].x,dx2=p[2].x-p[0].x,dy1=p[1].y-p[0].y,dy2=p[2].y-p[0].y;
  const aa=(dx1*(u[2].y-u[0].y)-dx2*(u[1].y-u[0].y))/det,cc=(dx2*(u[1].x-u[0].x)-dx1*(u[2].x-u[0].x))/det;
  const bb=(dy1*(u[2].y-u[0].y)-dy2*(u[1].y-u[0].y))/det,dd=(dy2*(u[1].x-u[0].x)-dy1*(u[2].x-u[0].x))/det;
  ctx.save();ctx.clip();ctx.transform(aa,bb,cc,dd,p[0].x-aa*u[0].x-cc*u[0].y,p[0].y-bb*u[0].x-dd*u[0].y);
  try{
   if(face.repeat){
    let pattern=texturePatterns.get(image);if(!pattern){pattern=ctx.createPattern(image,'repeat');if(pattern)texturePatterns.set(image,pattern);}
    if(!pattern)return false;
    const xs=u.map(p=>p.x),ys=u.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys);
    ctx.fillStyle=pattern;ctx.fillRect(x,y,Math.max(...xs)-x,Math.max(...ys)-y);
   }else ctx.drawImage(image,0,0);
   return true;
  }catch{return false;}finally{ctx.restore();}
 }
 function render(scene,camera){
  if(disposed)return;const started=performance.now();
  info.render.calls=info.render.triangles=info.render.points=info.render.lines=0;info.render.frame++;
  const stats={nodes:0,objects:0,instances:0,instanceTests:0,trianglesVisited:0,texturedTriangles:0,culled:0,budgetLimited:false,milliseconds:0};
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.fillStyle=scene.background?.isColor?scene.background.getStyle():'#111724';ctx.fillRect(0,0,canvas.width,canvas.height);
  // Update only visited transforms below: scene.updateMatrixWorld would defeat the node cap.
  scene.updateWorldMatrix(false,false);camera.updateWorldMatrix(true,false);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(vp);cam.setFromMatrixPosition(camera.matrixWorld);
  const drawDistance=scene.userData.jcSkyViewActive?Math.max(limits.maxDistance,camera.far):limits.maxDistance;
  const candidates=[],branches=scene.visible?scene.children.slice().reverse().map(root=>({root,stack:[root]})):[],faces=[],geometries=new Set(),textures=new Set(),rootUsage=new Map();
  const rootBudget=Math.max(12,Math.floor(limits.maxTriangles*.4));let triangleDeadline=limits.maxTriangles,drawing=null;
  let branchCursor=0,pendingNodes=branches.length;stats.nodes=1;
  while(pendingNodes&&stats.nodes<limits.maxNodes){
   const branch=branches[branchCursor];branchCursor=(branchCursor+1)%branches.length;if(!branch.stack.length)continue;
   const object=branch.stack.pop(),root=branch.root;pendingNodes--;stats.nodes++;if(!object.visible)continue;object.updateWorldMatrix(false,false);
   // Persistent road tiles expose a hierarchy bound so offscreen districts
   // are rejected before visiting their many small, complete surface cells.
   const roadBounds=object.userData?.cpuRoadBounds;
   if(roadBounds){
    const lo=roadBounds.min,hi=roadBounds.max;
    sphere.center.set((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2);
    sphere.radius=Math.hypot(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])/2;sphere.applyMatrix4(object.matrixWorld);
    if(!frustum.intersectsSphere(sphere)||sphere.center.distanceTo(cam)-sphere.radius>Math.max(2000,cam.y*3)){stats.culled++;continue;}
   }
   if((object.isMesh||object.isSprite)&&object.layers.test(camera.layers)){
    const bound=object.geometry?.boundingSphere;
    if(bound)center.copy(bound.center).applyMatrix4(object.matrixWorld);else center.setFromMatrixPosition(object.matrixWorld);
    const distance=center.distanceTo(cam);
    // Invisible close meshes must not consume the object budget before a
    // farther building that is actually on screen.
    if(!object.isInstancedMesh&&bound&&!frustum.intersectsSphere(sphere.copy(bound).applyMatrix4(object.matrixWorld)))stats.culled++;
    else if(object.isInstancedMesh||distance<drawDistance||bound?.radius>distance*.5)candidates.push({object,distance,root});
    else stats.culled++;
   }
   // Gameplay actors are added after the static world; visit them first.
   for(let i=0;i<object.children.length;i++){branch.stack.push(object.children[i]);pendingNodes++;}
  }
  stats.budgetLimited=pendingNodes>0;// Nearby individual actor/car meshes must precede city instance batches.
  candidates.sort((x,y)=>(x.distance+(x.object.isInstancedMesh?250:0))-(y.distance+(y.object.isInstancedMesh?250:0)));
  // Expand instance batches into cheap draw references before scheduling. A
  // complete roof batch must not consume a district's budget before its walls.
  // Test bounds first, so offscreen source-order instances cost no triangles.
  const queues=new Map(),fairCandidates=[];
  function enqueue(row){if(!queues.has(row.root))queues.set(row.root,{items:[],next:0});queues.get(row.root).items.push(row);}
  let instanceBatches=candidates.filter(row=>row.object.isInstancedMesh).length;
  for(const row of candidates){
   const object=row.object;
   if(!object.isInstancedMesh){enqueue(row);continue;}
   const geometry=object.geometry;
   if(!geometry.boundingSphere&&geometry.attributes?.position?.count<=65536)geometry.computeBoundingSphere();
   let window=instanceWindows.get(object);
   if(!window||window.count!==object.count){window={count:object.count,cursor:0,nearest:[]};instanceWindows.set(object,window);}
   // Share the inspection ceiling across batches, retaining nearby hits while
   // the cursor walks large source-order lists over successive frames.
   const allowance=Math.min(object.count,Math.floor((limits.maxInstanceTests-stats.instanceTests)/Math.max(1,instanceBatches--)));
   const checked=new Set(),visible=[];
   function inspect(i){
    checked.add(i);stats.instanceTests++;object.getMatrixAt(i,instance);matrix.multiplyMatrices(object.matrixWorld,instance);
    if(matrix.elements[0]===0&&matrix.elements[1]===0&&matrix.elements[2]===0)return;
    if(geometry.boundingSphere){
     sphere.copy(geometry.boundingSphere).applyMatrix4(matrix);
     if(!frustum.intersectsSphere(sphere)){stats.culled++;return;}
     center.copy(sphere.center);
    }else center.setFromMatrixPosition(matrix);
    const distance=center.distanceTo(cam);
    if(distance>drawDistance){stats.culled++;return;}
    visible.push({...row,distance,instanceIndex:i});
   }
   // Leave at least half of a partial batch's allowance for discovery.
   for(const i of window.nearest.slice(0,Math.floor(allowance/2)))inspect(i);
   for(let walked=0;checked.size<allowance&&walked<object.count;walked++){
    const i=window.cursor;window.cursor=(window.cursor+1)%object.count;
    if(!checked.has(i))inspect(i);
   }
   visible.sort((x,y)=>x.distance-y.distance);
   window.nearest=visible.slice(0,64).map(row=>row.instanceIndex);
   for(const item of visible)enqueue(item);
   if(allowance<object.count)stats.budgetLimited=true;
  }
  for(const turn of queues.values())turn.items.sort((x,y)=>x.distance-y.distance);
  let turns=[...queues.values()];
  while(turns.length){const remaining=[];for(const turn of turns){fairCandidates.push(turn.items[turn.next++]);if(turn.next<turn.items.length)remaining.push(turn);}turns=remaining;}
  // Preserve fair turns among nearby actors and districts, before spending
  // the frame on distant road roots. Pure distance ordering lets a multi-part
  // car/pickup group consume the frame ahead of the surrounding city.
  const isGround=row=>row.object.userData?.persistentRoadSurface||row.object.userData?.roadCoverageCell||row.object.userData?.walkable||row.object.material?.name==='NAIP_ground'||/^(Mapped roads |Persistent photographed |Persistent full-city street|Connected 35 km terrain|Identity-matched distant Las Vegas|Procedural Las Vegas ground)/.test(row.root.name)||/^Aerial terrain /.test(row.object.name);
  // Canvas has no depth buffer. Separate terrain from its pavement so a
  // nearer terrain triangle cannot paint over the middle of a long road.
  const surfaceLayer=row=>{
   if(!isGround(row))return 3;
   if(row.object.userData?.persistentRoadSurface)return 1;
   return row.object.userData?.roadCoverageCell||row.object.userData?.walkable||row.object.userData?.driveable||/^Mapped roads /.test(row.root.name)?2:0;
  };
  const surfacePriority=row=>row.root.userData?.cpuPlayer||row.object.isSprite?-1:isGround(row)?0:1;
  // Reserve drawing time for volumes: road roots otherwise use the entire
  // budget before the first building, even when those buildings are resident.
  const categoryUsage=new Map(),surfaceBudget=Math.max(2,Math.floor(limits.maxTriangles*.35));
  const overviewFirst=row=>scene.userData.jcSkyViewActive&&row.object.name==='Elevation matched city overview'?1:0;
  fairCandidates.sort((x,y)=>overviewFirst(y)-overviewFirst(x)||Number(surfacePriority(y)===-1)-Number(surfacePriority(x)===-1)||Number(x.distance>limits.priorityDistance)-Number(y.distance>limits.priorityDistance)||surfacePriority(x)-surfacePriority(y));
  const visitedObjects=new Set();
  function mesh(object,transform,tint){
   let g=object.geometry,pos=g?.attributes?.position;if(!pos)return;
   // Bound computation of giant geometry bounding spheres: use existing cached
   // spheres only; triangle sampling below stays bounded even without one.
   if(g.boundingSphere){sphere.copy(g.boundingSphere).applyMatrix4(transform);if(!frustum.intersectsSphere(sphere)){stats.culled++;return;}}
   geometries.add(g);let index=g.index,uv=g.attributes.uv,total=index?index.count:pos.count;
   let first=Math.max(0,g.drawRange?.start||0),end=Math.min(total,first+(g.drawRange?.count??Infinity));
   // Streamed GLBs cache spheres but not boxes. Without this one-time bounded
   // scan, a dense terrain mesh spends the entire triangle budget every frame
   // and no buildings behind it can be drawn in CPU fallback.
   if((end-first)/3>700&&!g.boundingBox&&pos.count<=65536)g.computeBoundingBox();
   const side=Math.sqrt(pos.count),bounds=g.boundingBox;
   const terrainGrid=g.type==='PlaneGeometry'||object.material?.name==='NAIP_ground'||/^(Aerial terrain |Elevation matched city overview)/.test(object.name);
   if(terrainGrid&&(end-first)/3>700&&Number.isInteger(side)&&bounds&&bounds.max.y-bounds.min.y<Math.max(bounds.max.x-bounds.min.x,bounds.max.z-bounds.min.z)*.3){
    // A terrain bounding box encloses the player on sloped tiles. Decimate the
    // source grid instead: keep its real heights/UVs and continuous ground.
    if(!terrainGrids.has(g)){
     const axis=[];for(let i=0;i<side-1;i+=Math.ceil((side-1)/8))axis.push(i);axis.push(side-1);
     const points=[],coords=[],indices=[],count=axis.length;
     for(const row of axis)for(const col of axis){const i=row*side+col;points.push(pos.getX(i),pos.getY(i),pos.getZ(i));if(uv)coords.push(uv.getX(i),uv.getY(i));}
     for(let row=0;row<count-1;row++)for(let col=0;col<count-1;col++){const i=row*count+col;indices.push(i,i+count,i+1,i+1,i+count,i+count+1);}
     const coarse=new THREE.BufferGeometry();coarse.setAttribute('position',new THREE.Float32BufferAttribute(points,3));if(uv)coarse.setAttribute('uv',new THREE.Float32BufferAttribute(coords,2));coarse.setIndex(indices);coarse.boundingSphere=g.boundingSphere?.clone();terrainGrids.set(g,coarse);
    }
    g=terrainGrids.get(g);pos=g.attributes.position;index=g.index;uv=g.attributes.uv;first=0;end=index.count;
   }
   // Dense objects use a solid bounding box, avoiding missing speckled faces.
   const flatSurface=bounds&&bounds.max.y-bounds.min.y<Math.max(bounds.max.x-bounds.min.x,bounds.max.z-bounds.min.z)*.15;
   if((end-first)/3>700&&g.boundingBox&&!terrainGrid&&!flatSurface){
    const box=g.boundingBox,verts=[[box.min.x,box.min.y,box.min.z],[box.max.x,box.min.y,box.min.z],[box.max.x,box.max.y,box.min.z],[box.min.x,box.max.y,box.min.z],[box.min.x,box.min.y,box.max.z],[box.max.x,box.min.y,box.max.z],[box.max.x,box.max.y,box.max.z],[box.min.x,box.max.y,box.max.z]],ids=[0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,3,7,6,3,6,2,0,4,7,0,7,3,1,2,6,1,6,5];
    const material=Array.isArray(object.material)?object.material[0]:object.material;
    const facade=material?.userData?.blenderSurface==='wall',surfaceScale=material?.userData?.surfaceScale;
    // Keep the source image on the bounded shell. Blender facade UVs use
    // four-metre units; other physical skins publish their own metric scale.
    const shellUv=(vertex,face)=>{
     const u=face<4?0:2,v=face===2||face===3?2:1;
     const unitU=facade?4:surfaceScale?.[0]||Math.max(.01,box.max.getComponent(u)-box.min.getComponent(u));
     const unitV=facade?4:surfaceScale?.[1]||Math.max(.01,box.max.getComponent(v)-box.min.getComponent(v));
     return new THREE.Vector2((vertex[u]-box.min.getComponent(u))/unitU,(vertex[v]-box.min.getComponent(v))/unitV);
    };
    for(let i=0;i<36&&stats.trianglesVisited<triangleDeadline;i+=3){
     const vertices=[verts[ids[i]],verts[ids[i+1]],verts[ids[i+2]]];
     a.fromArray(vertices[0]).applyMatrix4(transform);b.fromArray(vertices[1]).applyMatrix4(transform);c.fromArray(vertices[2]).applyMatrix4(transform);
     const coords=material?.map&&!material.userData?.bakedSurface?vertices.map(vertex=>shellUv(vertex,Math.floor(i/6))):null;
     triangle(a,b,c,material,coords,tint);
    }return;
   }
   for(let i=first;i+2<end&&stats.trianglesVisited<triangleDeadline;i+=3){
    const ia=index?index.getX(i):i,ib=index?index.getX(i+1):i+1,ic=index?index.getX(i+2):i+2;
    a.fromBufferAttribute(pos,ia).applyMatrix4(transform);b.fromBufferAttribute(pos,ib).applyMatrix4(transform);c.fromBufferAttribute(pos,ic).applyMatrix4(transform);
    let material=object.material;if(Array.isArray(material)){const group=g.groups.find(t=>i>=t.start&&i<t.start+t.count);material=material[group?.materialIndex||0];}
    const coords=uv&&material?.map&&!material.userData?.bakedSurface?[ia,ib,ic].map(j=>new THREE.Vector2(uv.getX(j),uv.getY(j))):null;
    triangle(a,b,c,material,coords,tint);
   }
  }
  function triangle(va,vb,vc,material,uv,tint){
   stats.trianglesVisited++;if(!material||material.visible===false||material.opacity===0)return;
   
   // Clip against the camera near/far planes rather than dropping a complete
   // ground/building face when its first vertex crosses the camera.
   let polygon=[va,vb,vc].map((point,i)=>({
    uv:uv?.[i],
    clip:new THREE.Vector4(point.x,point.y,point.z,1).applyMatrix4(vp)
   }));
   for(const sign of [1,-1]){
    const distance=vertex=>vertex.clip.w+sign*vertex.clip.z;
    if(polygon.every(vertex=>distance(vertex)>=0))continue;
    if(polygon.every(vertex=>distance(vertex)<0))return;
    const input=polygon;
    polygon=[];
    for(let i=0;i<input.length;i++){
     const prev=input[(i+input.length-1)%input.length],cur=input[i];
     const pd=distance(prev),cd=distance(cur);
     if((pd>=0)!==(cd>=0)){
      const t=pd/(pd-cd);
      polygon.push({uv:prev.uv?.clone().lerp(cur.uv,t),clip:prev.clip.clone().lerp(cur.clip,t)});
     }
     if(cd>=0)polygon.push(cur);
    }
   }
   n.crossVectors(ab.subVectors(vb,va),ac.subVectors(vc,va)).normalize();
   const shade=material.isMeshBasicMaterial?1:.48+.52*Math.abs(n.dot(light));colour.copy(material.color||white);if(tint)colour.multiply(tint);colour.multiplyScalar(shade);
   for(let j=1;j+1<polygon.length&&faces.length<limits.maxTriangles;j++){
    const tri=[polygon[0],polygon[j],polygon[j+1]],screen=tri.map(t=>({x:(t.clip.x/t.clip.w*.5+.5)*canvas.width,y:(.5-t.clip.y/t.clip.w*.5)*canvas.height,z:t.clip.z/t.clip.w}));
    if(screen.some(t=>!Number.isFinite(t.x+t.y+t.z))||screen.every(t=>t.x<0)||screen.every(t=>t.x>canvas.width)||screen.every(t=>t.y<0)||screen.every(t=>t.y>canvas.height))continue;
    const area=(screen[1].x-screen[0].x)*(screen[2].y-screen[0].y)-(screen[1].y-screen[0].y)*(screen[2].x-screen[0].x);if(Math.abs(area)<.2)continue;
    const map=material.userData?.bakedSurface?null:material.map;let coords=tri.map(t=>t.uv);if(map&&coords.every(Boolean)){map.updateMatrix?.();coords=coords.map(t=>t.clone().applyMatrix3(map.matrix));
    // Canvas has no vertex shaders: reproduce the per-instance atlas UV step.
    const atlas=material.userData?.imageCutoutAtlas,cells=atlas&&drawing?.object.geometry?.getAttribute(atlas.attribute),cell=drawing?.instanceIndex;
    if(cells&&Number.isInteger(cell)&&cell>=0&&cell<cells.count){const x=cells.getX(cell),y=cells.getY(cell);for(const point of coords){point.x=(point.x+x)/atlas.columns;point.y=(point.y+y)/atlas.rows;}}
    if(coords.some(t=>t.x<0||t.x>1||t.y<0||t.y>1)&&!(map.wrapS===THREE.RepeatWrapping&&map.wrapT===THREE.RepeatWrapping))coords=null;}else coords=null;
    faces.push({p:screen,z:tri.reduce((sum,t)=>sum+t.clip.w,0)/3,layer:drawing?surfaceLayer(drawing):3,order:drawing?.object.renderOrder||0,color:colour.getStyle(),opacity:material.opacity??1,transparent:!!material.transparent||material.alphaTest>0,image:coords?map?.image:null,uv:coords,flipY:map?.flipY,repeat:map?.wrapS===THREE.RepeatWrapping&&map?.wrapT===THREE.RepeatWrapping,shade,...(debugStats?{owner:drawing?.object.name,root:drawing?.root.name,material:material.name}:null)});
   }
  }
  for(const {object,root,instanceIndex} of fairCandidates){
   drawing={object,root,instanceIndex};
   const category=surfacePriority({object,root}),categoryUsed=categoryUsage.get(category)||0;
   if(category===0&&categoryUsed>=surfaceBudget){stats.budgetLimited=true;continue;}
   const used=rootUsage.get(root)||0;
   if(used>=rootBudget){stats.budgetLimited=true;continue;}
   triangleDeadline=Math.min(limits.maxTriangles,stats.trianglesVisited+rootBudget-used,stats.trianglesVisited+limits.maxMeshTriangles,category===0?stats.trianglesVisited+surfaceBudget-categoryUsed:Infinity);
   const before=stats.trianglesVisited;
   if(stats.trianglesVisited>=limits.maxTriangles&&!object.isSprite){stats.budgetLimited=true;continue;}
   if(!visitedObjects.has(object)){
    if(stats.objects>=limits.maxObjects){stats.budgetLimited=true;continue;}
    visitedObjects.add(object);stats.objects++;
   }
   if(object.isSprite){
    object.matrixWorld.decompose(worldPos,rotation,scale);const p=project(worldPos);if(p.w<=0||p.z< -1||p.z>1)continue;
    const h=Math.abs(scale.y*camera.projectionMatrix.elements[5]/p.w*canvas.height*.5),w=h*Math.abs(scale.x/(scale.y||1)),mat=object.material;
    if(w>0&&h>0&&mat?.map?.image){faces.push({sprite:true,layer:3,p:[{x:p.x-w/2,y:p.y-h/2}],z:p.w,order:object.renderOrder||0,w,h,image:mat.map.image,opacity:mat.opacity??1,map:mat.map});textures.add(mat.map);}continue;
   }
   if(object.isInstancedMesh){
    if(stats.instances>=limits.maxInstances){stats.budgetLimited=true;continue;}
    stats.instances++;object.getMatrixAt(instanceIndex,instance);matrix.multiplyMatrices(object.matrixWorld,instance);
    let tint=null;if(object.instanceColor){object.getColorAt(instanceIndex,instanceColour);tint=instanceColour;}
    mesh(object,matrix,tint);
   }else mesh(object,object.matrixWorld,null);
   rootUsage.set(root,used+stats.trianglesVisited-before);categoryUsage.set(category,categoryUsed+stats.trianglesVisited-before);
  }
  // Sort in linear camera depth. Averaging NDC depth makes a large ground
  // triangle clipped at the near plane paint over a nearby character.
  // Spend the bounded texture budget near the player before painter ordering.
  // Drawing far-to-near must not let distant terrain consume all detail slots.
  const textured=faces.filter(face=>!face.sprite&&face.image).sort((x,y)=>x.z-y.z);
  for(let i=0;i<Math.min(textured.length,limits.maxTexturedTriangles);i++)textured[i].textureAllowed=true;
  // GPU roads use renderOrder with a depth buffer. Canvas has no depth
  // buffer: paint terrain, fallback streets, detailed pavement, then actors/buildings. Distance
  // sorting within each layer cannot make terrain cut holes in the road.
  faces.sort((x,y)=>x.layer-y.layer||x.order-y.order||y.z-x.z);
  for(const face of faces){ctx.globalAlpha=face.opacity;
   if(face.sprite){const image=face.image,iw=image.width||image.videoWidth,ih=image.height||image.videoHeight,map=face.map;if(!iw||!ih)continue;const rx=map.repeat?.x??1,ry=map.repeat?.y??1,ox=map.offset?.x??0,oy=map.offset?.y??0;try{ctx.drawImage(image,ox*iw,(1-oy-ry)*ih,rx*iw,ry*ih,face.p[0].x,face.p[0].y,face.w,face.h);info.render.calls++;}catch{}continue;}
   ctx.beginPath();ctx.moveTo(face.p[0].x,face.p[0].y);ctx.lineTo(face.p[1].x,face.p[1].y);ctx.lineTo(face.p[2].x,face.p[2].y);ctx.closePath();ctx.fillStyle=face.color;if(!face.transparent||!face.image)ctx.fill();
   if(face.textureAllowed&&stats.texturedTriangles<limits.maxTexturedTriangles&&textureTriangle(face)){stats.texturedTriangles++;textures.add(face.image);if(face.shade<1&&!face.transparent){ctx.globalAlpha=(1-face.shade)*face.opacity;ctx.fillStyle='#000';ctx.fill();}}
   info.render.triangles++;info.render.calls++;
  }
  ctx.globalAlpha=1;if(stats.trianglesVisited>=limits.maxTriangles)stats.budgetLimited=true;stats.milliseconds=Math.round((performance.now()-started)*100)/100;
  if(stats.milliseconds>90){
   limits.maxTriangles=Math.max(triangleBudgetFloor,Math.floor(limits.maxTriangles*.78));
   limits.maxInstances=Math.max(160,Math.floor(limits.maxInstances*.85));
   fastFrames=0;
  }else if(stats.milliseconds<34&&++fastFrames>=120){
   limits.maxTriangles=Math.min(options.maxTriangles||6000,limits.maxTriangles+200);
   limits.maxInstances=Math.min(options.maxInstances||1200,limits.maxInstances+40);
   fastFrames=0;
  }else if(stats.milliseconds>=34)fastFrames=0;
  stats.renderBudget=limits.maxTriangles;stats.instanceBudget=limits.maxInstances;
  info.cpu=stats;info.memory.geometries=geometries.size;info.memory.textures=textures.size;
  if(canvas.dataset&&debugStats&&info.render.frame%10===0)canvas.dataset.jcCpuStats=JSON.stringify({stats,camera:cam.toArray(),triangles:info.render.triangles,covering:faces.filter(f=>!f.sprite&&Math.min(...f.p.map(p=>p.x))<canvas.width*.5&&Math.max(...f.p.map(p=>p.x))>canvas.width*.5&&Math.min(...f.p.map(p=>p.y))<canvas.height*.6&&Math.max(...f.p.map(p=>p.y))>canvas.height*.6).slice(-12).map(f=>({owner:f.owner,root:f.root,material:f.material,z:f.z,color:f.color})),roots:[...rootUsage].map(([root,triangles])=>({name:root.name,type:root.type,triangles}))});
 }
 const renderer={domElement:canvas,isCPURenderer:true,isWebGLRenderer:false,info,capabilities:{isWebGL2:false,maxAttributes:0,maxTextureSize:512,getMaxAnisotropy:()=>1},extensions:{has:()=>false,get:()=>null},shadowMap:{enabled:false},xr:{enabled:false},render,
 setSize(w,h,updateStyle=true){width=Math.max(1,w);height=Math.max(1,h);size();if(updateStyle&&canvas.style){canvas.style.width=`${width}px`;canvas.style.height=`${height}px`;}},getSize(target){return target.set(width,height);},getDrawingBufferSize(target){return target.set(canvas.width,canvas.height);},setPixelRatio(r){dpr=Math.min(1,Math.max(.25,r||.6));size();},getPixelRatio:()=>dpr,getContext:()=>contextFacade,getRenderTarget:()=>null,setRenderTarget(target){if(target)throw Error('CPU rendering does not support WebGL render targets');},setClearColor(){},clear(){ctx.clearRect(0,0,canvas.width,canvas.height);},resetState(){},dispose(){disposed=true;},compile(){},compileAsync:async()=>{},limits,outputColorSpace:THREE.SRGBColorSpace,toneMapping:THREE.NoToneMapping,toneMappingExposure:1};
 return renderer;
}
