import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createCPURenderer} from '../cpu-renderer.js';
const draws=[],requests=[];
const ctx={setTransform(){},fillRect(){},clearRect(){},beginPath(){},moveTo(x,y){assert(Number.isFinite(x+y));},lineTo(x,y){assert(Number.isFinite(x+y));},closePath(){},fill(){draws.push('triangle');},save(){},restore(){},clip(){},transform(...values){assert(values.every(Number.isFinite));},drawImage(){draws.push('texture');}};
const canvas={style:{},width:1,height:1,getContext(type){requests.push(type);assert.equal(type,'2d');return ctx;}};
const renderer=createCPURenderer(THREE,canvas,{maxTriangles:36,maxObjects:8,maxInstances:4,maxTexturedTriangles:4});renderer.setSize(800,600);renderer.setPixelRatio(.5);assert.equal(canvas.width,400);assert.equal(canvas.height,300);
assert.deepEqual(renderer.getDrawingBufferSize(new THREE.Vector2()).toArray(),[400,300]);assert(renderer.isCPURenderer);assert.equal(renderer.getContext().isContextLost(),false);assert.equal(renderer.capabilities.getMaxAnisotropy(),1);assert.throws(()=>renderer.setRenderTarget({}));await renderer.compileAsync();
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,4/3,.1,1000);camera.position.set(0,0,10);camera.lookAt(0,0,0);
const box=new THREE.Mesh(new THREE.BoxGeometry(2,2,2),new THREE.MeshStandardMaterial({color:0x998866}));scene.add(box);renderer.render(scene,camera);assert.equal(renderer.info.render.triangles,12);assert.equal(renderer.info.memory.geometries,1);assert(renderer.info.cpu.milliseconds>=0);assert(draws.length);
box.visible=false;renderer.render(scene,camera);assert.equal(renderer.info.render.triangles,0);box.visible=true;
box.position.set(100,0,0);renderer.render(scene,camera);assert.equal(renderer.info.render.triangles,0);box.position.set(0,0,0);
const texture=new THREE.Texture({width:64,height:64});box.material.map=texture;renderer.render(scene,camera);assert.equal(renderer.info.cpu.texturedTriangles,4);assert(draws.includes('texture'));
box.material.userData.bakedSurface=true;renderer.render(scene,camera);assert.equal(renderer.info.cpu.texturedTriangles,0);box.material.userData.bakedSurface=false;
scene.remove(box);const instances=new THREE.InstancedMesh(box.geometry,box.material,20);for(let i=0;i<20;i++)instances.setMatrixAt(i,new THREE.Matrix4().makeTranslation((i%3)-1,0,-Math.floor(i/3)*3));scene.add(instances);renderer.render(scene,camera);assert(renderer.info.cpu.instances<=4);assert(renderer.info.cpu.trianglesVisited<=36);assert(renderer.info.render.triangles<=36);assert(renderer.info.cpu.budgetLimited);
// A triangle intersecting the camera near plane must still produce a clipped face.
scene.remove(instances);camera.position.set(0,0,0);camera.lookAt(0,0,-1);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.3,-.3,-1,.3,-.3,-1,0,.3,.02],3));scene.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial()));renderer.render(scene,camera);assert(renderer.info.render.triangles>0);
const other=createCPURenderer(THREE,canvas,{maxNodes:2,maxTriangles:1});const crowded=new THREE.Scene();for(let i=0;i<100;i++)crowded.add(new THREE.Group());other.render(crowded,camera);assert.equal(other.info.cpu.nodes,2);assert(other.info.cpu.budgetLimited);
// A late-added gameplay actor survives even when a large static world hits node cap.
const actor=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial());actor.position.z=-3;crowded.add(actor);other.render(crowded,camera);assert(other.info.render.triangles>0);
// Close offscreen geometry cannot starve an on-screen building at object cap.
const budgeted=createCPURenderer(THREE,canvas,{maxObjects:1,maxTriangles:48});budgeted.setSize(800,600);
const visibleScene=new THREE.Scene();
const nearHidden=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial());nearHidden.position.set(4,0,-1);
const farVisible=new THREE.Mesh(new THREE.BoxGeometry(5,5,5),new THREE.MeshBasicMaterial());farVisible.position.z=-30;
nearHidden.geometry.computeBoundingSphere();farVisible.geometry.computeBoundingSphere();
visibleScene.add(nearHidden,farVisible);budgeted.render(visibleScene,camera);
assert(budgeted.info.render.triangles>0,'visible buildings survive offscreen near objects');
assert.equal(budgeted.info.cpu.objects,1);

// The actual streamed terrain shape is dense and initially has no cached box.
// Retain enough triangle budget for the buildings sharing its district.
const terrainRenderer=createCPURenderer(THREE,canvas,{maxObjects:2,maxTriangles:48});terrainRenderer.setSize(800,600);
const terrainScene=new THREE.Scene(),groundGeometry=new THREE.PlaneGeometry(2000,2000,64,64);groundGeometry.rotateX(-Math.PI/2);groundGeometry.computeBoundingSphere();
const originalGround=new Float32Array(groundGeometry.attributes.position.array);
const groundMesh=new THREE.Mesh(groundGeometry,new THREE.MeshBasicMaterial());groundMesh.position.y=-2;
terrainScene.add(groundMesh,farVisible.clone());assert.equal(groundGeometry.boundingBox,null);
terrainRenderer.render(terrainScene,camera);
assert(groundGeometry.boundingBox,'dense terrain caches its coarse bounds once');
assert.equal(terrainRenderer.info.memory.geometries,2,'terrain leaves budget for visible buildings');
assert(terrainRenderer.info.cpu.trianglesVisited<=48,'coarse terrain and buildings share the fixed triangle ceiling');
assert.deepEqual(groundGeometry.attributes.position.array,originalGround,'rendering leaves source terrain and collision heights intact');
const fair=createCPURenderer(THREE,canvas,{maxTriangles:48,maxObjects:20});fair.setSize(800,600);
const fairScene=new THREE.Scene(),actorParts=new THREE.Group(),partGeometry=new THREE.BoxGeometry(1,1,1);
for(let i=0;i<10;i++){const part=new THREE.Mesh(partGeometry,new THREE.MeshBasicMaterial());part.position.set(i*.05,0,-5);actorParts.add(part);}
fairScene.add(actorParts,farVisible.clone());fair.render(fairScene,camera);
assert.equal(fair.info.memory.geometries,2,'a detailed nearby vehicle cannot spend the whole world triangle budget');
assert(fair.info.cpu.trianglesVisited<=48,'fairness does not increase the global triangle budget');fair.dispose();
budgeted.dispose();terrainRenderer.dispose();
renderer.dispose();assert(renderer.getContext().isContextLost());assert(requests.every(t=>t==='2d'));
console.log('CPU renderer: shared Three scene projection, volume triangles, visibility/frustum, textures, instancing, near clipping, budgets, adapter API, Canvas2D-only checks passed.');

// Alpha texture edges must reveal the world, without an opaque white undercoat.
const alphaScene=new THREE.Scene(),alphaMap=new THREE.Texture({width:64,height:64});
alphaScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:alphaMap,transparent:true})));
camera.position.set(0,0,10);camera.lookAt(0,0,0);draws.length=0;const alphaRenderer=createCPURenderer(THREE,canvas);alphaRenderer.setSize(800,600);alphaRenderer.render(alphaScene,camera);
assert(draws.includes('texture'));assert(!draws.includes('triangle'),'transparent mapped faces have no solid base fill');
console.log('PASS transparent texture compositing preserves the world behind contact shadows');

// Metric facade UVs repeat outside 0..1; retain detail using one cached pattern.
let patterns=0,patternFills=0;ctx.createPattern=()=>{patterns++;return {pattern:true};};
ctx.fillRect=function(){if(this.fillStyle?.pattern)patternFills++;};
alphaMap.wrapS=alphaMap.wrapT=THREE.RepeatWrapping;alphaMap.repeat.set(6,4);
alphaRenderer.render(alphaScene,camera);alphaRenderer.render(alphaScene,camera);
assert.equal(patterns,1,'reuse the pattern for the same image');assert(patternFills>=4,'repeated surfaces retain their facade texture');
assert(alphaRenderer.info.cpu.texturedTriangles<=800,'the existing texture budget remains active');
console.log('PASS repeated metric UVs retain textures with cached Canvas patterns');

// Dense building shells keep the original material while retaining 12 triangles.
const shellScene=new THREE.Scene(),shellGeometry=new THREE.BoxGeometry(2,4,2,16,16,16),shellMaterial=new THREE.MeshBasicMaterial({map:new THREE.Texture({width:64,height:64})});
const sourceCount=shellGeometry.attributes.position.count;
shellScene.add(new THREE.Mesh(shellGeometry,shellMaterial));draws.length=0;alphaRenderer.render(shellScene,camera);
assert(alphaRenderer.info.cpu.texturedTriangles>0,'dense building shells retain facade images');
assert.equal(alphaRenderer.info.render.triangles,12,'shell stays inside the existing twelve-triangle cost');
assert.equal(shellGeometry.attributes.position.count,sourceCount,'source geometry remains intact');
console.log('PASS textured dense shells: source facade retained, twelve triangles, source geometry preserved');

// Painter order stays far-to-near while scarce texture slots go to nearby surfaces.
const priorityScene=new THREE.Scene(),images=[];
ctx.drawImage=image=>images.push(image.id);
for(const [id,z] of [['near',0],['far',-40]]){const material=new THREE.MeshBasicMaterial({map:new THREE.Texture({width:64,height:64,id})});const plane=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);plane.position.z=z;priorityScene.add(plane);}
const priorityRenderer=createCPURenderer(THREE,canvas,{maxTexturedTriangles:2});priorityRenderer.setSize(800,600);priorityRenderer.render(priorityScene,camera);
assert(images.includes('near'));assert(!images.includes('far'),'distant triangles cannot consume nearby facade texture slots');assert.equal(priorityRenderer.info.cpu.texturedTriangles,2);
console.log('PASS nearest surfaces win the texture budget without changing depth painter order');
// Reject an offscreen road district before its cell children spend the node cap.
const roadScene=new THREE.Scene(),roadGroup=new THREE.Group();roadGroup.userData.cpuRoadBounds={min:[10000,0,-10],max:[11000,10,10]};
for(let i=0;i<100;i++)roadGroup.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial()));roadScene.add(roadGroup);
const roadRenderer=createCPURenderer(THREE,canvas,{maxNodes:8});roadRenderer.setSize(800,600);roadRenderer.render(roadScene,camera);
assert.equal(roadRenderer.info.cpu.nodes,2);assert.equal(roadRenderer.info.cpu.budgetLimited,false);console.log('PASS offscreen street districts cull before visiting their road cells');
// Road priority must never hide the actual articulated player at triangle cap.
const actorScene=new THREE.Scene(),actorRoot=new THREE.Group();actorRoot.userData.cpuPlayer=true;
actorRoot.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial({color:0xff0000})));actorScene.add(actorRoot);
for(let i=0;i<5;i++){const road=new THREE.Mesh(new THREE.PlaneGeometry(4,4),new THREE.MeshBasicMaterial({color:0x0000ff}));road.userData.persistentRoadSurface=true;road.position.z=i*.01;actorScene.add(road);}
const paints=[];ctx.fill=function(){paints.push(this.fillStyle);};const actorRenderer=createCPURenderer(THREE,canvas,{maxTriangles:12});actorRenderer.setSize(800,600);actorRenderer.render(actorScene,camera);
assert(paints.includes('rgb(255,0,0)'),'the articulated player is submitted before street surfaces');console.log('PASS player body survives pavement pressure at the triangle ceiling');

// A road's GPU renderOrder relies on depth testing. In Canvas it must never
// paint over a nearby volume, and many road roots must leave volume budget.
const streetScene=new THREE.Scene(),volumeMaterial=new THREE.MeshBasicMaterial({color:0x12a43c});
const volume=new THREE.Mesh(new THREE.BoxGeometry(2,4,2),volumeMaterial);volume.position.z=-20;streetScene.add(volume);
for(let i=0;i<20;i++){const road=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshBasicMaterial({color:0x444a50}));road.userData.persistentRoadSurface=true;road.renderOrder=3;road.position.z=-2-i;streetScene.add(road);}
const streetPaints=[];ctx.fill=function(){streetPaints.push(this.fillStyle);};camera.position.set(0,0,0);camera.lookAt(0,0,-1);
const streetRenderer=createCPURenderer(THREE,canvas,{maxTriangles:48});streetRenderer.setSize(800,600);streetRenderer.render(streetScene,camera);
assert(streetPaints.includes(volumeMaterial.color.getStyle()),'road pressure reserves enough budget for a building');
assert.equal(streetPaints.at(-1),volumeMaterial.color.getStyle(),'pavement renderOrder does not cover a volume');
assert(streetRenderer.info.cpu.trianglesVisited<=48);
// Portrait city fit raises the camera beyond 45 km. Sky-view distance follows
// the camera far plane, while normal play retains its bounded horizon.
const skyScene=new THREE.Scene();skyScene.userData.jcSkyViewActive=true;skyScene.add(new THREE.Mesh(new THREE.BoxGeometry(1000,1000,1000),volumeMaterial));
const skyCamera=new THREE.PerspectiveCamera(42,390/844,1,150000);skyCamera.position.set(0,80000,0);skyCamera.lookAt(0,0,0);
const skyRenderer=createCPURenderer(THREE,canvas);skyRenderer.setSize(390,844);skyRenderer.render(skyScene,skyCamera);
assert(skyRenderer.info.render.triangles>0,'the actual source city is drawable from a full-map camera');
console.log('PASS road/volume depth layers, reserved building budget and 80 km sky-view camera');
