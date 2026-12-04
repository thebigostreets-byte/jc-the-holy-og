import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../three.module.js';
import {vehicleViewIndex,JC_CAR_ATLAS,createPersonalCarSprite} from '../vehicle-sprites.js';
import {installLuxorVariant,alignLuxorToStreet,requestedLuxorVariant} from '../luxor-variants.js';
assert.equal(requestedLuxorVariant(),'heaven');
for(let i=0;i<8;i++)for(const yaw of [0,.5,Math.PI]){
 const angle=i*Math.PI/4-yaw;assert.equal(vehicleViewIndex(Math.cos(angle),Math.sin(angle),yaw),i,'each direction resolves after vehicle rotation');
}
for(const [x0,y0,x1,y1] of JC_CAR_ATLAS.frames){assert.ok(x0>=0&&y0>=0&&x1<=JC_CAR_ATLAS.width&&y1<=JC_CAR_ATLAS.height&&x1>x0&&y1>y0);}
const file=fs.readFileSync('vehicle-art/jc-white-gold-muscle-v1.png');assert.equal(file.readUInt32BE(16),JC_CAR_ATLAS.width);assert.equal(file.readUInt32BE(20),JC_CAR_ATLAS.height);assert.equal(file[25],6,'sprite source preserves RGBA transparency');
const car=new THREE.Group(),fallback=new THREE.Group(),divine=new THREE.Group();car.add(fallback,divine);car.userData.faction='jesus';
const controller=createPersonalCarSprite(car,fallback,divine),camera=new THREE.PerspectiveCamera();camera.position.set(8,2,0);controller.update(camera);assert.equal(fallback.visible,true,'near camera retains the drivable 3D model');controller.dispose();
const originalLoad=THREE.TextureLoader.prototype.load,originalDocument=globalThis.document;let loads=0;
globalThis.document={};THREE.TextureLoader.prototype.load=function(url,done){loads++;assert.equal(url,JC_CAR_ATLAS.url);const map=new THREE.Texture();done(map);return map;};
try{
 const halo=new THREE.Object3D();halo.name='floating gold roof halo';divine.add(halo);
 const visual=createPersonalCarSprite(car,fallback,divine);
 for(let i=0;i<8;i++){camera.position.set(Math.cos(i*Math.PI/4)*10,2,Math.sin(i*Math.PI/4)*10);visual.update(camera);assert.equal(fallback.visible,true,'solid coupe remains at every on-foot view angle');assert.equal(halo.visible,true,'divine halo retained');}
 assert.equal(car.children.some(o=>o.isSprite),false,'no cardboard car billboard is created');
 camera.position.set(0,20,2);visual.update(camera);assert.equal(fallback.visible,true,'sky camera retains 3D geometry');
 car.userData.driving=true;camera.position.set(0,3,-8);visual.update(camera);assert.equal(fallback.visible,true,'driving uses same authored vehicle geometry');assert.equal(halo.visible,true);
 car.userData.faction='satan';camera.position.set(10,2,0);visual.update(camera);assert.equal(fallback.visible,true,'Satan keeps solid vehicle geometry');assert.equal(halo.visible,false,'Satan does not inherit holy halo');assert.equal(loads,0,'vehicle never downloads the unused billboard atlas');visual.dispose();
}finally{THREE.TextureLoader.prototype.load=originalLoad;if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;}
const tile=new THREE.Group(),building=new THREE.Group();tile.position.set(1000,0,2000);building.position.set(269,60,-515);tile.add(building);
building.userData={buildingId:'NGA14-369223',collider:{min:[-19,0,-19],max:[19,96,19]}};
await installLuxorVariant(THREE,building,async name=>new Uint8Array(fs.readFileSync(name)),'heaven');
const sample=(x,z)=>{assert.ok(x>1000&&z>1000,'street sampling uses world coordinates');return 150+(x>1300?1:0);};
assert.equal(alignLuxorToStreet(THREE,building,sample),true);
const pyramid=building.children.find(m=>m.material?.name==='glass'),bounds=new THREE.Box3().setFromObject(pyramid);
assert.ok(Math.abs(bounds.min.y-151.08)<.001,'previously buried foundation reaches highest sampled street level');
assert.equal(pyramid.material.color.getHex(),0xffffff);assert.equal(pyramid.material.vertexColors,false);assert.equal(pyramid.material.map,null);
const before=building.userData.authoredColliders[0].min[1];assert.equal(alignLuxorToStreet(THREE,building,sample),false,'repeated alignment does not accumulate height');assert.equal(building.userData.authoredColliders[0].min[1],before);
console.log('PASS: eight vehicle directions/rotations, RGBA atlas bounds, solid near/driving car with faction halo and no billboard loads, white holy Luxor, world-coordinate street height, collision alignment and idempotence.');
