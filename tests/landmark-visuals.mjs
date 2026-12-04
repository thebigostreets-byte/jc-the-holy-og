import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../three.module.js';
import {addVegasLandmark,getVegasLandmarkProfile} from '../landmark-models.js';
import {buildingSurface} from '../physical-building-materials.js';
import {generatedBuildingKind} from '../generated-materials.js';
import {identityPalette} from '../building-identities.js';

function baseBlock(width,height,depth){
 const material=new THREE.MeshStandardMaterial();
 material.userData.original={color:material.color.clone(),map:null,bumpMap:null,roughness:material.roughness};
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),material);mesh.position.y=height/2;return mesh;
}
const paris=new THREE.Group();paris.userData.buildingId='NGA14-524433';
const parisBlock=baseBlock(160,90,60);paris.add(parisBlock);
assert.equal(addVegasLandmark(THREE,paris),true);
assert.equal(paris.userData.jcLandmarkDetail,'Paris Eiffel Tower');
const parisBeams=paris.children.filter(mesh=>mesh.userData.jcLandmarkDetail==='structural-beam');
assert.ok(parisBeams.reduce((sum,mesh)=>sum+mesh.count,0)>40,'Paris gets an instanced lattice tower silhouette');
assert.ok(parisBeams.length<=5,'tower beams share a few mobile-friendly draw calls');
assert.equal(addVegasLandmark(THREE,paris),false,'streaming cannot add duplicate landmark details');

const luxor=new THREE.Group();luxor.userData.buildingId='NGA14-369223';
const luxorBlock=baseBlock(100,110,100),luxorFacade=new THREE.Texture();luxorBlock.material.map=luxorFacade;luxor.add(luxorBlock);
assert.equal(addVegasLandmark(THREE,luxor),true);
assert.equal(luxor.userData.jcLandmarkDetail,'Luxor Pyramid');
assert.equal(luxorBlock.visible,false,'the generic box is hidden behind the pyramid silhouette');
assert.ok(luxor.children.some(mesh=>mesh.userData.jcLandmarkDetail==='pyramid-glass'));
const luxorGlass=luxor.children.find(mesh=>mesh.userData.jcLandmarkDetail==='pyramid-glass');
assert.equal(luxorGlass.material.map,null,'holy pyramid fallback does not retain a dark source facade');
assert.equal(luxorGlass.material.color.getHex(),0xffffff,'the facade photograph keeps its original tint');
const glassUV=luxorGlass.geometry.getAttribute('uv');
assert.ok([...glassUV.array].every(Number.isFinite),'projected pyramid UV coordinates stay finite');
const glassV=Array.from({length:glassUV.count},(_,i)=>glassUV.getY(i));
assert.ok(Math.max(...glassV)-Math.min(...glassV)>8,'pyramid panel repeats follow meter scale instead of stretching one image over its height');
for(const [width,height,depth,baseY] of [[100,110,100,0],[160,95,80,7]]){
 const building=new THREE.Group();building.userData.buildingId='NGA14-369223';
 const source=baseBlock(width,height,depth);source.position.y+=baseY;building.add(source);
 addVegasLandmark(THREE,building);
 const body=building.children.find(mesh=>mesh.userData.jcLandmarkDetail==='pyramid-glass');
 const bounds=new THREE.Box3().setFromObject(body),actual=bounds.getSize(new THREE.Vector3());
 const expectedHeight=Math.min(110,Math.max(100,height*1.1));
 for(const [axis,expected] of [['x',width],['y',expectedHeight],['z',depth]]){
  assert.ok(Math.abs(actual[axis]-expected)<.001,`Luxor ${axis} dimension follows its footprint without multiplying height twice`);
 }
 assert.ok(Math.abs(bounds.min.y-baseY)<.001,'Luxor glass starts at the source footprint ground');
 assert.ok(Math.abs(bounds.max.y-(baseY+expectedHeight))<.001,'Luxor apex stays at the authored height');
}

const caesars=new THREE.Group();caesars.userData.buildingId='NGA14-339105';caesars.add(baseBlock(150,70,80));
assert.equal(addVegasLandmark(THREE,caesars),true,'Caesars gets original colonnade detail');
assert.ok(caesars.children.some(mesh=>mesh.userData.jcLandmarkDetail==='limestone-colonnade'));
const mgm=new THREE.Group();mgm.userData.buildingId='NGA14-536631';mgm.add(baseBlock(180,95,130));
assert.equal(addVegasLandmark(THREE,mgm),true,'MGM gets its authored demon entrance monument');
assert.equal(mgm.userData.jcLandmarkDetail,'666 infernal demon monument');
assert.ok(mgm.getObjectByName('MGM demon monument')?.children.some(mesh=>mesh.userData.jcLandmarkDetail==='mgm-demon-wing'),'the MGM entrance demon has visible wings');
assert.ok(!mgm.children.some(mesh=>mesh.userData.jcLandmarkDetail==='procedural-panel-bands'),'MGM no longer gets synthetic green panel bands');

const expected=[
 ['NGA14-259847','bellagio','Bellagio Las Vegas'],
 ['NGA14-524433','paris','Paris Las Vegas'],
 ['NGA14-339105','caesars','Caesars Palace'],
 ['NGA14-369223','luxor','Luxor Hotel & Casino'],
 ['NGA14-536631','mgm','MGM Grand Hotel & Casino'],
 ['NGA14-533640','new-york','New York New York Hotel & Casino']
];
for(const [id,key,name] of expected){
 assert.equal(getVegasLandmarkProfile(id)?.key,key,'profile stays tied to the stable source footprint');
 assert.ok(identityPalette(name)?.profile,'each hero footprint has an assigned material identity');
}
for(const [id,key] of expected.filter(([,key])=>key!=='luxor')){
 if(key==='mgm')continue;
 const building=new THREE.Group();building.userData.buildingId=id;building.add(baseBlock(100,30,60));
 assert.equal(addVegasLandmark(THREE,building),true,`${key} adds authored relief on its matched footprint`);
 const relief=building.children.find(mesh=>mesh.userData.proceduralArt);
 assert.ok(relief?.isInstancedMesh&&relief.count>=4,`${key} has real facade depth in a single batched mesh`);
 assert.equal(relief.userData.owner,building,'relief remains selectable through the source building');
 assert.ok(building.children.reduce((total,mesh)=>total+(mesh.isInstancedMesh?mesh.count:0),0)<=128,'all landmark instances share a strict budget');
 const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),rotation=new THREE.Quaternion(),scale=new THREE.Vector3();
 if(key==='bellagio'||key==='paris'){
  const piers=building.children.find(mesh=>mesh.userData.jcLandmarkDetail==='benchmark-facade-piers');
  assert.ok(piers?.isInstancedMesh&&piers.count>0,'Bellagio and Paris add a batched depth layer on measured source wall edges');
  for(let i=0;i<piers.count;i++){
   piers.getMatrixAt(i,matrix);matrix.decompose(position,rotation,scale);
   assert.ok(position.y-scale.y/2>=0&&position.y+scale.y/2<=30.001,'facade piers stay within the source wall height');
   assert.ok(Math.abs(Math.abs(position.x)-50)<.001||Math.abs(Math.abs(position.z)-30)<.001,'facade piers follow the source wall perimeter');
  }
 }
 for(let i=0;i<relief.count;i++){
  relief.getMatrixAt(i,matrix);matrix.decompose(position,rotation,scale);
  assert.ok(position.y-scale.y/2>=0&&position.y+scale.y/2<=30.001,'relief respects source wall height');
  assert.ok(Math.abs(Math.abs(position.x)-50)<.001||Math.abs(Math.abs(position.z)-30)<.001,'relief follows an actual source wall');
 }
}
const concave=new THREE.Group();concave.userData.buildingId='NGA14-259847';
const outline=[[0,0],[80,0],[80,20],[30,20],[30,60],[0,60]],wallVertices=[];
for(let i=0;i<outline.length;i++){
 const [x,z]=outline[i],[xx,zz]=outline[(i+1)%outline.length];
 wallVertices.push(x,0,z,xx,0,zz,xx,25,zz,x,0,z,xx,25,zz,x,25,z);
}
const wallGeometry=new THREE.BufferGeometry();wallGeometry.setAttribute('position',new THREE.Float32BufferAttribute(wallVertices,3));
concave.add(new THREE.Mesh(wallGeometry,new THREE.MeshStandardMaterial()));
addVegasLandmark(THREE,concave);
const concaveRelief=concave.children.find(mesh=>mesh.userData.proceduralArt),instanceMatrix=new THREE.Matrix4();
assert.ok(concaveRelief,'a concave source footprint receives relief');
const reliefCenters=[];for(let i=0;i<concaveRelief.count;i++){concaveRelief.getMatrixAt(i,instanceMatrix);reliefCenters.push(new THREE.Vector3().setFromMatrixPosition(instanceMatrix));}
assert.ok(reliefCenters.some(v=>Math.abs(v.x-30)<.001&&Math.abs(v.z-40)<.001),'relief follows the recessed inner edge instead of the footprint bounding box');
assert.ok(!luxor.children.some(mesh=>mesh.userData.proceduralArt),'Luxor keeps its bespoke pyramid without facade ledges');

const photos=[{}, {}, {}, {}, {}, {}],seen=new Set();
for(let i=0;i<32;i++)seen.add(buildingSurface(`test-${i}`,40,photos,[],null,{}).map);
assert.ok(seen.size>=2,'tall buildings use varied photographic glass facade panels');
const identities=expected.map(([id,,name])=>buildingSurface(id,40,photos,[],{name},{}));
assert.equal(new Set(identities.map(surface=>surface.map)).size,6,'the six hero footprints keep distinct photographic facade slots');
const mgmSurface=buildingSurface('NGA14-536631',40,photos,[],{name:'MGM Grand Hotel & Casino',displayName:'666'},{});
assert.equal(mgmSurface.map,photos[0],'MGM retains its dedicated glass facade photo');
assert.match(mgmSurface.color,/^#b[0-9a-f]{5}$/i,'MGM facade tint is red');
assert.equal(identityPalette('MGM Grand Hotel & Casino').profile,'infernal-red-glass');
assert.equal(identityPalette('666').profile,'infernal-red-glass','666 alias retains the red demon skin');
assert.equal(identityPalette('Psalms Place').profile,'psalms-glass','Psalms keeps its distinct glass profile');

const engine=readFileSync(new URL('../map-engine-mobile.js',import.meta.url),'utf8');
const editor=vm.createContext({});
vm.runInContext(engine.slice(engine.indexOf('function setAppearance'),engine.indexOf('function updateEdit')),editor);
for(const building of [paris,luxor,caesars])assert.doesNotThrow(()=>editor.setAppearance(building,{}),'authored details do not enter the GIS material editor');
const rebuildSource=engine.slice(engine.indexOf('function rebuild('),engine.indexOf('function roofFaces'));
const rebuildContext=vm.createContext({clearChunks(){},chunks:new Map(),selected:null,select(){},status(){}});
vm.runInContext(rebuildSource,rebuildContext);rebuildContext.rebuild(luxor,false);
assert.equal(luxorBlock.visible,false,'rebuilding Luxor preserves the authored hidden GIS extrusion');
assert.ok(luxor.children.filter(mesh=>mesh.userData.jcLandmarkDetail).every(mesh=>mesh.visible),'rebuild restores the authored pyramid details');

assert.equal(identityPalette('Paris Las Vegas').profile,'paris-limestone');
assert.equal(identityPalette('Luxor Hotel & Casino').profile,'black-glass-pyramid');
assert.equal(identityPalette('Luxor Hotel & Casino').profile,'black-glass-pyramid');
assert.equal(identityPalette('Mandalay Bay Resort & Casino').profile,'source-bay-glass');
for(const [name,asset] of [['Blood Bay','bloodbay'],['Obsidian Pyramid','obsidian'],['Scarlet Spire','scarletspire'],['Ashen Keep','ashenkeep']])assert.equal(identityPalette(name).asset,asset);
assert.equal(generatedBuildingKind({name:'Paris Las Vegas'},100),null,'real landmarks retain their own facade maps');
assert.equal(generatedBuildingKind({name:'Holy Crown'},100),'casino','the generated casino texture stays available for fictional buildings');
console.log('PASS: landmark profiles, instanced Paris tower, Luxor rebuild, Caesars portico, and facade identities');
