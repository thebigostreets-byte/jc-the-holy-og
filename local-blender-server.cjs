const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'dist','client'),port=Number(process.argv[2]||8778);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.wasm':'application/wasm','.glb':'model/gltf-binary','.gz':'application/gzip','.mp3':'audio/mpeg','.mp4':'video/mp4'};
http.createServer((req,res)=>{
 let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400);return res.end();}
 if(pathname==='/__jc_local_health'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({app:'jc-blender-local',root}));}
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname==='/map'?'/map.html':pathname)),rel=path.relative(root,file);
 if(rel.startsWith('..')||path.isAbsolute(rel)){res.writeHead(403);return res.end();}
 fs.stat(file,(err,stat)=>{if(err||!stat.isFile()){res.writeHead(404);return res.end('Not found');}res.setHeader('Cache-Control','no-cache');res.setHeader('Content-Length',stat.size);res.setHeader('Content-Type',file.endsWith('.glb.br')?'model/gltf-binary':mime[path.extname(file)]||'application/octet-stream');if(file.endsWith('.glb.br'))res.setHeader('Content-Encoding','br');if(req.method==='HEAD')return res.end();const stream=fs.createReadStream(file);stream.on('error',()=>res.destroy());stream.pipe(res);});
}).listen(port,'127.0.0.1',()=>console.log('JC local game http://127.0.0.1:'+port));
