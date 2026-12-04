import {readdir, readFile, writeFile, unlink} from 'node:fs/promises';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import {transform} from 'esbuild';
import {minify} from 'html-minifier-terser';

export async function minifyFile(file) {
 const ext=path.extname(file).toLowerCase();
 if(!['.js','.mjs','.css','.html','.json','.geojson','.gltf'].includes(ext))return null;
 const original=await readFile(file,'utf8');
 let code;
 if(ext==='.js'||ext==='.mjs'||ext==='.css'){
  ({code}=await transform(original,{loader:ext==='.css'?'css':'js',minify:true,keepNames:ext!=='.css',legalComments:'inline',target:'esnext',sourcefile:file}));
 }else if(ext==='.html'){
  code=await minify(original,{collapseWhitespace:true,conservativeCollapse:true,removeComments:true,minifyJS:true,minifyCSS:true,removeRedundantAttributes:true,removeEmptyAttributes:false});
 }else code=JSON.stringify(JSON.parse(original));
 // Do not enlarge already compact assets. Unlink first to protect source files
 // on installations that hard-link source and output to save disk space.
 if(Buffer.byteLength(code)<Buffer.byteLength(original)){
  await unlink(file);await writeFile(file,code);
  return {before:Buffer.byteLength(original),after:Buffer.byteLength(code)};
 }
 return {before:Buffer.byteLength(original),after:Buffer.byteLength(original)};
}
export async function minifyProduction(directory='dist'){
 let before=0,after=0,count=0;
 async function walk(dir){for(const entry of await readdir(dir,{withFileTypes:true})){
  const file=path.join(dir,entry.name);
  if(entry.isDirectory())await walk(file);
  else {const result=await minifyFile(file);if(result){before+=result.before;after+=result.after;count++;}}
 }}
 await walk(directory);
 const map=path.join(directory,'client/map.html');
 const zipped=map+'.gz';await unlink(zipped).catch(e=>{if(e.code!=='ENOENT')throw e;});
 await writeFile(zipped,gzipSync(await readFile(map),{level:9,mtime:0}));
 console.log(`Production minification: ${count} text assets, ${before} → ${after} bytes (${((1-after/before)*100).toFixed(1)}% smaller).`);
 return {count,before,after};
}
