// Build higher-detail runtime atlases from the existing approved source artwork.
// Existing source detail is retained; pose scale/padding stay consistent across frames.
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.JC_PLAYWRIGHT_PATH||'E:/Codex/.jc-release-tools/node_modules/playwright');
const root=process.cwd();
const server=createServer(async(req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(root,'.'+pathname);if(!file.startsWith(root+path.sep))throw Error('Invalid path');res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.png')?'image/png':file.endsWith('.webp')?'image/webp':'text/html');res.end(await readFile(file));}catch{res.statusCode=404;res.end('Missing');}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
 await page.exposeFunction('saveAtlas',async(file,data)=>writeFile(path.join(root,file),Buffer.from(data.split(',')[1],'base64')));
 const result=await page.evaluate(async()=>{
  const {compileMaskedPoseSheets}=await import('/jc-masked-poses.js');const results=[],errors=[];
  await compileMaskedPoseSheets(async(spec,frames)=>{const canvas=frames[0].texture.image,file=`character-art/jc-ready-${spec.view}-${spec.kind}-384-v6.webp`;await window.saveAtlas(file,canvas.toDataURL('image/webp',.98));results.push({file,frames:frames.length,width:canvas.width,height:canvas.height});},{cell:384,highDetail:true,onError:error=>errors.push(error)});
  if(errors.length)throw Error(errors.join('\n'));
  const {loadMaskedPoseSheets}=await import('/jc-masked-poses.js');let checked=0;
  await loadMaskedPoseSheets((spec,frames)=>{const canvas=document.createElement('canvas');canvas.width=frames[0].texture.image.width;canvas.height=frames[0].texture.image.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(frames[0].texture.image,0,0);for(const frame of frames){const x=Math.round(frame.offset[0]*canvas.width),y=Math.round((1-frame.offset[1]-frame.repeat[1])*canvas.height),pixels=ctx.getImageData(x,y,384,384).data;let visible=0,edge=0;for(let i=0;i<384*384;i++){if(pixels[i*4+3]<96)continue;visible++;const px=i%384,py=Math.floor(i/384);if(px<4||px>379||py<4||py>379)edge++;}if(visible<1800||edge)throw Error(`Invalid padded silhouette ${spec.view} ${frame.index}: ${visible}/${edge}`);checked++;}frames[0].texture.dispose();},{cell:384,onError:error=>errors.push(error)});
  if(errors.length)throw Error(errors.join('\n'));if(checked!==122)throw Error(`Expected 122 verified frames; got ${checked}`);
  return {assets:results,verifiedFrames:checked};
 });
 await writeFile(path.join(root,'qa/jc-detail-atlases.json'),JSON.stringify({source:'Existing approved photographic PNG pose sheets; compiled once, no runtime masking',cell:384,...result},null,2)+'\n');
 console.log(JSON.stringify(result));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
