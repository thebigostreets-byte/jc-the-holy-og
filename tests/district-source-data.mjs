import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const manifest=read('data/district-details/manifest.json'),city=read('city-manifest.json').manifest;
const tiles=new Map(city.sections.map(s=>[s.id,s])),counts={},ids=new Set(),sources=new Set();
for(const tile of manifest.tiles){
 assert(tiles.has(tile),`unknown city tile ${tile}`);
 const [west,south,east,north]=tiles.get(tile).bounds;
 for(const f of read(`data/district-details/${tile}.json`)){
  assert(!ids.has(f.id),`duplicate feature ${f.id}`);ids.add(f.id);
  assert(f.p.length&&f.p.every(p=>p.length===2&&p.every(Number.isFinite)),`invalid feature geometry ${f.id}`);
  const x=f.p.reduce((n,p)=>n+p[0],0)/f.p.length+manifest.origin[0],y=manifest.origin[1]-f.p.reduce((n,p)=>n+p[1],0)/f.p.length;
  assert(x>=west-.1&&x<=east+.1&&y>=south-.1&&y<=north+.1,`misplaced ${f.id}`);
  if(f.sourceId){for(const [px,pz]of f.p){const ex=px+manifest.origin[0],ny=manifest.origin[1]-pz;assert(ex>=west-.02&&ex<=east+.02&&ny>=south-.02&&ny<=north+.02,`fragment outside tile ${f.id}`);}}
  const source=f.sourceId||f.id;if(!sources.has(source)){sources.add(source);counts[f.kind]=(counts[f.kind]||0)+1;}
 }
}
assert.deepEqual(counts,manifest.counts);
if(manifest.fragments!==undefined)assert.equal(ids.size,manifest.fragments);
for(const kind of ['fuel','pool','shopping','course','neighborhood'])assert(counts[kind]>0,`missing ${kind}`);
assert.equal(manifest.license,'ODbL-1.0');
console.log(`Verified ${sources.size} source features and ${ids.size} fragments in ${manifest.tiles.length} authoritative city tiles.`,counts);
