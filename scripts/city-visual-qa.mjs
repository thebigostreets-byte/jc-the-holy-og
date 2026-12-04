import {chromium} from 'file:///C:/Users/aaron/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
const out=path.resolve('qa-release');await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],failed=[];
page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon'))failed.push({url:r.url(),status:r.status()});});
try{
 await page.goto('http://127.0.0.1:8793/map.html?realism=1&quality=balanced',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.studio?.authenticDistrict,null,{timeout:150000});
 console.log('DISTRICT_READY',await page.evaluate(()=>JSON.stringify(studio.authenticDistrict.stats())));
 await page.waitForTimeout(2500);
 for(const [name,pos,target] of [
  ['vegas-central',[-1250,510,3650],[-2220,170,2940]],
  ['bellagio-detail',[-1910,218,3160],[-2350,217,3000]],
  ['paris-detail',[-2060,195,3350],[-1830,200,3090]],
  ['vegas-north',[-780,500,2550],[-1580,200,1740]],
  ['strip-street',[-1990,147,3210],[-2010,148,2850]],
  ['vegas-south',[-1250,520,5300],[-2200,210,4700]]
 ]){
  await page.evaluate(({pos,target})=>{studio.controls.enabled=false;studio.camera.position.set(...pos);studio.camera.lookAt(...target);studio.camera.updateMatrixWorld(true);studio.authenticDistrict.update(performance.now()+1000);},{pos,target});
  await page.waitForTimeout(800);await page.screenshot({path:path.join(out,name+'.png')});console.log('CAPTURE',name);
 }
 const report=await page.evaluate(()=>({stats:studio.authenticDistrict.stats(),renderer:JC_RENDERER_API,health:JC_RENDER_HEALTH,ready:JC_PLAYER_READY||false,body:document.body.innerText.slice(-1800),metrics:JC_RELEASE_METRICS.snapshot()}));
 await fs.writeFile(path.join(out,'city-visual-report.json'),JSON.stringify({...report,errors,failed},null,2));console.log('RESULT',JSON.stringify({...report,metrics:undefined,errors,failed}));
}catch(error){await page.screenshot({path:path.join(out,'city-failure.png')});console.log('FAILURE',error.message,await page.evaluate(()=>({body:document.body.innerText.slice(-3000),ready:window.JC_PLAYER_READY,boot:window.JC_BOOT_FAILED,renderer:window.JC_RENDERER_API,health:window.JC_RENDER_HEALTH,tile:window.JC_TILE_LOAD_ERROR})));process.exitCode=1;}
finally{await browser.close();}
