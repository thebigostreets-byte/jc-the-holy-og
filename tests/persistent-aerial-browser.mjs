import assert from 'node:assert/strict';
import {chromium} from 'file:///C:/Users/aaron/node_modules/playwright/index.mjs';

const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-dev-shm-usage']});
try{
 const page=await browser.newPage();
 await page.goto('http://127.0.0.1:5188/',{waitUntil:'domcontentloaded'});
 const result=await page.evaluate(async()=>{
  const THREE=await import('/three.module.js');
  const {createPersistentAerialGround}=await import('/persistent-aerial-ground.js');
  const data=await (await fetch('/data/aerial-terrain-v343.json')).json();
  const tile=data.tiles.find(tile=>tile.id==='C15_R12');
  const run=async lowGpu=>{
   const scene=new THREE.Scene();
   const layer=createPersistentAerialGround({scene,origin:[666449.782,4001061.814],lowGpu,mobileMap:false},{tiles:[tile]});
   await layer.ready;
   const entry=layer.entries.get(tile.id),ground=new THREE.MeshStandardMaterial();
   layer.attachGround(tile.id,[ground]);
   const near=entry.nearTexture,far=entry.farTexture;
   const ctx=far.image.getContext('2d');
   const alpha=(x,y)=>ctx.getImageData(x,y,1,1).data[3];
   layer.update(321);
   const flight=ground.map===far&&entry.mesh.material.map===far&&ground.transparent&&!ground.depthWrite;
   layer.update(0);
   const landing=ground.map===near&&entry.mesh.material.map===near&&!ground.transparent&&ground.depthWrite;
   const result={stats:layer.stats(),nearWidth:near.image.width,farWidth:far.image.width,edgeAlpha:alpha(0,0),centerAlpha:alpha(far.image.width>>1,far.image.height>>1),flight,landing};
   layer.dispose();ground.dispose();return result;
  };
  return {desktop:await run(false),constrained:await run(true)};
 });
 for(const [name,expected] of [['desktop',512],['constrained',256]]){
  const row=result[name];
  assert.equal(row.stats.failures,0);assert.equal(row.stats.images,1);
  assert.equal(row.stats.farTextureLimit,expected);assert.equal(row.farWidth,expected);
  assert.equal(row.edgeAlpha,0);assert.equal(row.centerAlpha,255);
  assert(row.flight&&row.landing,`${name} ground texture handoff`);
 }
 console.log(JSON.stringify(result));
}finally{await browser.close();}
