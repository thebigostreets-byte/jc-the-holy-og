import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=readFileSync('jc-map-game.js','utf8');
const move=src.slice(src.indexOf('function moveSafely('),src.indexOf('\nlet lastCarCall=',src.indexOf('function moveSafely(')));
function simulate(dx,dz,wall=Infinity){
  let probes=0;
  const player={position:{x:0,y:250,z:0}},velocity={x:dx,z:dz};
  const context={game:null,player,velocity,performance:{now:()=>1},lastImpact:0,flying:true,hypersonic:false,
    THREE:{MathUtils:{clamp:(n,a,b)=>Math.min(b,Math.max(a,n))}},
    blockedAt:(x)=>{probes++;return x>=wall;}};
  vm.runInNewContext(move+';moveSafely('+dx+','+dz+')',context);
  return {...player.position,probes};
}
for(const [dx,dz] of [[80,0],[0,-80],[0,0]]){
  const r=simulate(dx,dz);
  assert.ok(Math.abs(r.x-dx)<1e-8 && Math.abs(r.z-dz)<1e-8);
  assert.equal(r.probes,Math.ceil(Math.hypot(dx,dz)/.8));
}
const wall=simulate(80,8,17);
assert.ok(wall.x<17 && wall.x>16 && Math.abs(wall.z-8)<1e-8,'slide along a wall without passing through it');
console.log('PASS 0 hover probes, 100 axis-aligned probes per 80 m, diagonal wall slide');
