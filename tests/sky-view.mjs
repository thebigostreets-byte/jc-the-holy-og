import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../three.module.js';
import {skyFit,createSkyView,updateFlightVisibility} from '../sky-view.js';
import {createDistantCity} from '../distant-city.js';
const {manifest}=JSON.parse(fs.readFileSync('city-manifest.json','utf8'));
const bounds=manifest.boundsEPSG32611;
let tileRevision=0;const game={scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(62,1,.5,90000),controls:{enabled:true,target:new THREE.Vector3(10,200,30)},cityBounds:bounds,tileRevision:()=>tileRevision,loaded:new Map(),persistentAerial:{entries:new Map()}};
game.player={position:new THREE.Vector3(200,340,-900)};const playerBefore=game.player.position.clone();
game.scene.fog=new THREE.Fog(0x111111,18000,76000);game.scene.background=new THREE.Color(0x223344);game.camera.position.set(20,150,30);game.camera.lookAt(10,140,10);
const before={position:game.camera.position.clone(),quaternion:game.camera.quaternion.clone(),up:game.camera.up.clone(),fog:game.scene.fog,background:game.scene.background,target:game.controls.target.clone(),far:game.camera.far};
const coarse=new THREE.Group();coarse.name='Connected 35 km terrain';game.scene.add(coarse);game.distantCity={root:new THREE.Group()};game.distantCity.root.visible=false;
const moon=new THREE.Sprite();moon.name='Sharp lunar surface';const cloud=new THREE.Group();cloud.name='Procedural moving cloud sky';game.scene.add(moon,cloud);
const sky=createSkyView(game);
game.wholeCity={wholeCityEnabled:false,setWholeCityEnabled(value){this.wholeCityEnabled=value;}};
for(const aspect of [390/844,844/390,1920/1080,1,320/932,2560/720]){
 game.camera.aspect=aspect;sky.enter();sky.fit();
 const fit=skyFit(bounds,aspect);
 const fittedFar=game.camera.far;updateFlightVisibility(game,0);assert.equal(game.camera.far,fittedFar,'frame update preserves fitted overview range');
 assert.equal(game.wholeCity.wholeCityEnabled,true,'sky view restores complete buildings even when streamed mode hid them');
 for(const x of [-fit.width/2,fit.width/2])for(const z of [-fit.depth/2,fit.depth/2])for(const y of [130.5,2200]){
  const p=new THREE.Vector3(x,y,z).project(game.camera);
  assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.z>-1&&p.z<1,'all extent corners and raised terrain fit the frustum');
 }
 assert.ok(new THREE.Vector3(0,130.5,-1000).project(game.camera).y>0,'north points up');
 assert.ok(new THREE.Vector3(1000,130.5,0).project(game.camera).x>0,'east points right');
 assert.equal(game.scene.fog,null);assert.equal(game.controls.enabled,false);assert.equal(coarse.visible,false);assert.equal(game.distantCity.root.visible,true);
 assert.equal(game.scene.background.getHex(),0x080e18,'map inspection uses a neutral background');assert.equal(moon.visible,false);assert.equal(cloud.visible,false);
 sky.enter();sky.exit();sky.exit();
 assert.equal(game.wholeCity.wholeCityEnabled,false,'returning to gameplay restores the chosen loading mode');
 assert.deepEqual(game.camera.position,before.position);assert.deepEqual(game.camera.quaternion.toArray(),before.quaternion.toArray());assert.deepEqual(game.camera.up,before.up);
 assert.deepEqual(game.player.position,playerBefore);assert.equal(coarse.visible,true);assert.equal(game.distantCity.root.visible,false);assert.equal(game.scene.fog,before.fog);assert.equal(game.camera.far,before.far);assert.deepEqual(game.controls.target,before.target);assert.equal(game.controls.enabled,true);
 assert.equal(game.scene.background,before.background);assert.equal(moon.visible,true);assert.equal(cloud.visible,true);assert.equal(game.scene.userData.jcSkyViewActive,undefined);
}
// A late city load must become visible during an active overview, and must not
// change the user's loading mode if they leave before the promise resolves.
const layer=game.wholeCity;game.wholeCity=null;let finish;
game.ensureWholeCity=()=>new Promise(resolve=>{finish=resolve;});
sky.enter();await Promise.resolve();finish(layer);await new Promise(resolve=>setImmediate(resolve));
assert.equal(layer.wholeCityEnabled,true);sky.exit();assert.equal(layer.wholeCityEnabled,false);
sky.enter();await Promise.resolve();sky.exit();finish(layer);await new Promise(resolve=>setImmediate(resolve));
assert.equal(layer.wholeCityEnabled,false,'late overview completion does not override restored gameplay');
delete game.ensureWholeCity;
// The complete resident world is already the sky view. Compact overview layers
// must stay disabled, including any enabled before entering full-world mode.
const residentRoot=new THREE.Group();residentRoot.name='Complete exact source world';game.scene.add(residentRoot);
game.fullWorldMode=true;game.fullWorldGeometry={root:residentRoot};game.wholeCity=layer;layer.setWholeCityEnabled(true);
let compactRequests=0;game.ensureWholeCity=()=>{compactRequests++;throw Error('Resident sky view must not load compact geometry');};
sky.enter();await Promise.resolve();
assert.equal(compactRequests,0);assert.equal(layer.wholeCityEnabled,false);assert.equal(game.distantCity.root.visible,false,'overview ground cannot cover exact world geometry');assert.equal(residentRoot.visible,true);
sky.exit();
assert.equal(layer.wholeCityEnabled,false,'exit cannot restore a legacy compact rendering mode');assert.equal(game.distantCity.root.visible,false);assert.equal(residentRoot.visible,true,'resident geometry remains visible through sky entry and exit');
delete game.ensureWholeCity;delete game.fullWorldMode;
const engine=fs.readFileSync('map-engine-mobile.js','utf8');
assert.match(engine,/updateFlightVisibility\(studio,window.JC_FLIGHT_HEIGHT\|\|0\)/,'frame loop applies tested altitude visibility');
assert.match(engine,/wholeCity\?\.update\(t,\(window.JC_FLIGHT_HEIGHT\|\|0\)>300\)/,'flight above rooftops retains full city buildings');
for(const height of [0,300,20000,80000,250000]){
 updateFlightVisibility(game,height);
 const groundDistance=Math.hypot(height,35000*Math.SQRT2);
 assert.ok(game.camera.far>groundDistance,'full city ground remains inside high flight camera range');
 assert.ok(game.scene.fog.far>groundDistance,'city is never completely erased by high altitude fog');
 assert.equal(game.scene.fog.near,18000+height);
}
updateFlightVisibility(game,0);assert.equal(game.scene.fog.near,18000);assert.equal(game.scene.fog.far,76000);
let requests=0;const original=THREE.TextureLoader.prototype.load;
THREE.TextureLoader.prototype.load=function(url,onLoad){requests++;assert.equal(url,'./assets/overview.jpg');const texture=new THREE.Texture();onLoad(texture);return texture;};
try{
 const distant=createDistantCity(game),mesh=distant.root.children[0];
 assert.equal(requests,1);assert.equal(mesh.geometry.parameters.width,35000);assert.equal(mesh.geometry.parameters.height,35000);
 assert.equal(mesh.rotation.x,-Math.PI/2);assert.equal(mesh.position.y,130.5);assert.equal(mesh.material.fog,true,'overview terrain participates in ordinary gameplay fog');assert.equal(mesh.material.depthWrite,true);assert.equal(mesh.material.map.colorSpace,THREE.SRGBColorSpace);
 // The top texture edge (V=1) maps to world north (-Z).
 mesh.updateMatrixWorld(true);const north=new THREE.Vector3(0,17500,0).applyMatrix4(mesh.matrixWorld);assert.ok(north.z<0);
 game.persistentAerial.entries.set('C15_R12',{});game.loaded.set('C15_R13',{});tileRevision++;distant.update();
 const coverage=mesh.userData.jcTerrainCoverage.image.data;assert.equal(coverage[12*35+15],255,'photographed ground cuts its corresponding overview tile at ground level');assert.equal(coverage[13*35+15],0,'a loaded building tile without photographed ground keeps the overview beneath it');
 distant.update(321);assert.equal(coverage[12*35+15],0,'high flight restores overview beneath feathered aerial tiles');distant.update(300);assert.equal(coverage[12*35+15],0,'flight blending has hysteresis');distant.update(280);assert.equal(coverage[12*35+15],255,'ground-level detail recuts the overview below the blend threshold');
 distant.dispose();assert.equal(distant.root.parent,null);
}finally{THREE.TextureLoader.prototype.load=original;}
console.log('PASS: 6 viewport ratios, 48 extent/height corners, north/east orientation, camera restore and single-texture 35 km coverage.');
