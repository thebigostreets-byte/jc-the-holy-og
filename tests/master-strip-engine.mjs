import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../three.module.js';
import {STRIP_SEGMENTS} from '../strip-corridor-v290.js';
import {stripWallEdges,stripDetailPlan,createStripMasterDetail} from '../strip-master-detail.js';
const geometry=new THREE.BoxGeometry(30,40,20);geometry.translate(0,20,0);
const edges=stripWallEdges(geometry);assert.equal(edges.length,4);
const plan=stripDetailPlan(edges,{limit:72});assert.ok(plan.length>8&&plan.length<=72);assert.ok(plan.every(p=>Object.values(p).every(Number.isFinite)&&p.h>0&&p.w>0&&p.d>0));
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),buildings=new Map(),origin=[664000,3996000];
for(let i=0;i<STRIP_SEGMENTS.length;i++){const s=STRIP_SEGMENTS[i],ob=new THREE.Group();ob.position.set(s.e-origin[0],0,origin[1]-s.n);ob.userData.heightMetres=40;const mesh=new THREE.Mesh(geometry.clone(),new THREE.MeshStandardMaterial({name:'test_walls'}));ob.add(mesh);scene.add(ob);buildings.set('property-'+i,ob);}
const engine=createStripMasterDetail({scene,camera,buildings,origin},{mobile:true});
let clock=0;for(const s of STRIP_SEGMENTS){camera.position.set(s.e-origin[0],15,origin[1]-s.n+40);scene.updateMatrixWorld(true);engine.update(clock+=501);assert.ok(engine.stats().activeBuildings>=1,s.name);assert.ok(engine.stats().activeBuildings<=6);assert.ok(engine.stats().instances<=432);}
assert.equal([...buildings.values()].reduce((n,ob)=>n+ob.children.filter(x=>x.isInstancedMesh).length,0),engine.stats().activeBuildings);
engine.dispose();assert.ok([...buildings.values()].every(ob=>ob.children.length===1));
const manifest=JSON.parse(fs.readFileSync('assets/master-v9/manifest.json'));for(const [name,row]of Object.entries(manifest.materials)){assert.ok(row.edges.horizontal_mean_abs<3&&row.edges.vertical_mean_abs<3);for(const map of ['basecolor','normal','orm'])assert.ok(fs.statSync(`assets/master-v9/${name}_${map}.webp`).size>0);}
console.log('PASS all 11 Strip anchors, actual wall alignment, instancing budget, streaming disposal, engine maps and seam checks');
