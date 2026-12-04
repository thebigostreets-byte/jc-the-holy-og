import {copyBuildAsset} from './copy-build-asset.mjs';
import {minifyFile} from './minify-production.mjs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
for(const name of ['city-contact-shadows.js','visual-capture-budget.js','vegas-authentic-district.js']){
 await copyBuildAsset(path.resolve(name),path.resolve('dist/client',name));
 await minifyFile(path.resolve('dist/client',name));
}
const run=args=>execFileSync(process.execPath,args,{stdio:'inherit'});
run(['scripts/generate-device-assets.mjs',path.resolve('dist/client')]);
await minifyFile(path.resolve('dist/client/device-sw.js'));
run(['--experimental-vm-modules','scripts/check-module-graph.mjs']);
run(['--experimental-vm-modules','tests/production-minification.mjs']);
console.log('Final Strip build includes the bounded-shadow removal fix and completion-relative capture cooldown.');
