import {writeFile,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
const server=createServer(async(req,res)=>{try{const path=decodeURIComponent(new URL(req.url,'http://local').pathname);if(path.includes('..'))throw Error('invalid');const file=new URL('.'+path,root);const data=await readFile(file);res.setHeader('Content-Type',path.endsWith('.js')?'application/javascript':path.endsWith('.webp')?'image/webp':'application/json');res.end(data);}catch{res.statusCode=404;res.end('missing');}});
await new Promise(resolve=>server.listen(4174,'127.0.0.1',resolve));
const root=new URL('../',import.meta.url),debug='http://127.0.0.1:9339';
function connect(url){const ws=new WebSocket(url),pending=new Map();let id=0;const ready=new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});ws.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};return {ws,call:async(method,params={})=>{await ready;return new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});}};}
const version=await(await fetch(`${debug}/json/version`)).json(),browser=connect(version.webSocketDebuggerUrl);
const created=await browser.call('Target.createTarget',{url:'http://127.0.0.1:4174/character-art/manifest.json'});
try{
 const targets=await(await fetch(`${debug}/json/list`)).json(),target=targets.find(t=>t.id===created.targetId),tab=connect(target.webSocketDebuggerUrl);
 await new Promise(r=>setTimeout(r,1000));
 try{for(const faction of ['satan','jc'])for(const view of ['front','rear','left','right']){
  const response=await tab.call('Runtime.evaluate',{expression:`import('/jc-rig-sprite-baker.js?v=1').then(m=>m.bakeRigSpriteAtlas(${JSON.stringify({faction,view})}))`,awaitPromise:true,returnByValue:true});
  if(response.exceptionDetails)throw Error(JSON.stringify(response.exceptionDetails));
  const {dataUrl,metadata}=response.result.value,base=`character-art/${faction}-rig-${view}-v1`;
  await writeFile(new URL(`${base}.webp`,root),Buffer.from(dataUrl.split(',')[1],'base64'));
  await writeFile(new URL(`${base}.json`,root),JSON.stringify(metadata,null,2)+'\n');console.log(`${faction} ${view}: ${metadata.frames.length} poses`);
 }}finally{tab.ws.close();}
}finally{await browser.call('Target.closeTarget',{targetId:created.targetId});browser.ws.close();server.close();}
