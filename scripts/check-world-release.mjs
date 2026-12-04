import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
const tests=['startup-preload','startup-progress-ui','background-startup','city-startup','world-pack','full-world-geometry','full-world-lod','full-world-progress','hd-quality','cinematic-look','cinematic-hd','release-quality','release-checkpoint','release-cache','device-city-cache','device-worker','permanent-city','flight-state','control-upgrade','gameplay-regressions','performance-guardrails','render-lifecycle','webgl-fallback','webgl2-startup','strip-benchmark-materials','strip-persistent-budget','strip-surface-finish','npc-motion','world-time'];
const report={startedAt:new Date().toISOString(),scope:'Node source and production-contract checks; excludes browser rendering and browser offline persistence.',results:[]};
let failures=0;fs.mkdirSync('qa-release',{recursive:true});
for(const test of tests){
 const started=performance.now();
 const result=spawnSync(process.execPath,['tests/'+test+'.mjs'],{encoding:'utf8',timeout:120000,maxBuffer:16000000});
 const passed=result.status===0&&!result.error&&!result.signal;
 const diagnostics=[result.error?.message,result.signal?'Terminated by '+result.signal:null].filter(Boolean).join('\n');
 fs.writeFileSync('qa-release/'+test+'.log',(result.stdout||'')+(result.stderr||'')+(diagnostics?'\n'+diagnostics+'\n':''));
 report.results.push({test,passed,status:result.status,signal:result.signal,durationMs:Math.round(performance.now()-started),error:result.error?.message||null});
 if(!passed){failures++;console.error('FAILED '+test+(diagnostics?' '+diagnostics:''));console.error((result.stderr||'').split('\n').filter(line=>/AssertionError|ReferenceError|TypeError|Fatal process|at file:/.test(line)).slice(0,4).map(line=>line.slice(0,500)).join('\n'));}else console.log('PASS '+test);
}
Object.assign(report,{completedAt:new Date().toISOString(),passed:failures===0,total:tests.length,failed:failures});
fs.writeFileSync('qa-release/release-check-report.json',JSON.stringify(report,null,2)+'\n');
if(failures)throw Error(`${failures} release checks failed.`);
console.log(`PASS ${tests.length} world-release suites.`);
