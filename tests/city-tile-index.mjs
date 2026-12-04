import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PACKAGED_CITY_TILE_IDS} from '../city-tile-index.js';

const assets=JSON.parse(fs.readFileSync(new URL('../scripts/public-assets.json',import.meta.url),'utf8'));
const manifest=JSON.parse(fs.readFileSync(new URL('../city-manifest.json',import.meta.url),'utf8'));
const identities=JSON.parse(fs.readFileSync(new URL('../data/building-identities.json',import.meta.url),'utf8')).buildings;
const tilePaths=assets.filter(path=>/^tiles\/C\d{2}_R\d{2}\.glb\.br$/.test(path));
const expected=manifest.manifest.sections.map(section=>section.id).sort();
const packaged=tilePaths.map(path=>path.slice(6,-7)).sort();
assert.deepEqual([...PACKAGED_CITY_TILE_IDS].sort(),packaged,'runtime tile index matches the packaged GLBs');
assert.deepEqual(packaged,expected,'every manifest tile is packaged exactly once');
assert.equal(new Set(packaged).size,1225,'the complete city has 1,225 unique streamed tiles');
assert.equal(identities['NGA14-536631'].displayName,'666','the MGM footprint is presented under its new in-game name');
assert.equal(identities['NGA14-536631'].sourceName,'MGM Grand Hotel & Casino','the original source identity remains traceable');
assert.equal(identities['NGA14-462006'].displayName,'Psalms Place','Palms Place is presented as Psalms Place');
assert.equal(identities['NGA14-462006'].sourceName,'Palms Place','the original source identity remains traceable');

// The navigable Strip spine runs south to north through C15_R11..R17.
// The resort footprints that spill east of that spine remain separately streamable.
const sections=new Map(manifest.manifest.sections.map(section=>[section.id,section]));
const stripSpine=Array.from({length:7},(_,i)=>`C15_R${String(i+11).padStart(2,'0')}`);
assert.ok(stripSpine.every(id=>sections.has(id)&&PACKAGED_CITY_TILE_IDS.has(id)),
  'every 1-km Strip spine section from Mandalay Bay through Sahara must be packaged');
const spineFeatures=stripSpine.reduce((total,id)=>total+sections.get(id).buildings,0);
assert.equal(spineFeatures,2313,'the 7-km central Strip spine has 2,313 mapped building features');
for(const [name,tile] of [
  ['Mandalay Bay','C15_R12'],['Luxor','C15_R12'],['MGM Grand','C15_R13'],
  ['Bellagio Las Vegas','C15_R14'],['Venetian Casino Resort','C15_R15'],
  ['Wynn Las Vegas','C16_R16'],['Resorts World Las Vegas','C16_R16'],
  ['Fontainebleau Las Vegas','C16_R17'],['Sahara Las Vegas','C16_R17']
]){
  assert.ok(Object.values(identities).some(poi=>poi.name.includes(name)&&poi.tile===tile),
    `${name} anchor must map to ${tile}`);
  assert.ok(PACKAGED_CITY_TILE_IDS.has(tile),`${name} tile must be available to the runtime streamer`);
}
const fullStripCoverage=stripSpine.concat('C16_R16','C16_R17');
assert.ok(fullStripCoverage.every(id=>PACKAGED_CITY_TILE_IDS.has(id)));
console.log(`All 1,225 city tiles are indexed; full Strip route covers ${stripSpine.length} continuous 1-km spine tiles (${spineFeatures.toLocaleString()} features) plus two east-side resort anchor tiles.`);
