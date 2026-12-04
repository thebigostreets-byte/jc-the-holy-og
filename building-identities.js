import {fictionalizeIdentities,resortProfileByName} from './vegas-resort-profiles.js';
import {fictionalBusinessForSource} from './fictional-businesses.js';
let pending;
const sourceRecipeNames=new Map();
export function fictionalBuildingIdentities(buildings){
 const identities=fictionalizeIdentities(buildings);
 const names=new Map(Object.keys(identities).map(id=>[id,fictionalBusinessForSource(id)?.name||identities[id].name])),counts=new Map();
 for(const name of names.values())counts.set(name,(counts.get(name)||0)+1);
 for(const [id,source]of Object.entries(buildings||{})){
  const base=names.get(id),name=counts.get(base)>1?`${base} ${id.replace(/^NGA14-/,'')}`:base;
  const referenceName=source.sourceName||source.name||'';
  sourceRecipeNames.set(name,referenceName);
  const {sourceName:discardSourceName,name:discardName,displayName:discardDisplayName,...record}=identities[id];
  identities[id]={...record,name,displayName:name,fictional:true,sourceReference:{id,name:referenceName,recordName:source.name||'',match:source.match||null}};
 }
 return identities;
}
export function loadBuildingIdentities(){
 return pending ||= fetch('./data/building-identities.json?v=257',{signal:AbortSignal.timeout(8000)}).then(r=>{if(!r.ok)throw Error('Building identities unavailable');return r.json();}).then(data=>fictionalBuildingIdentities(data.buildings)).catch(error=>{console.warn(error.message);return {};});
}
// Color directions are game art choices inspired by the named properties.
// Only the name/address relationship is sourced from the county footprint match.
export function identityPalette(name=''){
 const resort=resortProfileByName(name);if(resort)return {photo:resort.slot,vegasSlot:resort.slot,color:'#ffffff',roughness:resort.slot===2?.24:[0,4].includes(resort.slot)?.34:.78,profile:'vegas-'+resort.kind,scale:[24,32]};
 // Keep the already assigned architectural recipe while only its public
 // business label changes. Source labels never become display names here.
 name=sourceRecipeNames.get(name)||name;
 if(/Blood Bay/i.test(name))return {photo:5,asset:'bloodbay',color:'#ffffff',roughness:.28,profile:'blood-bay-crimson-glass',scale:[25,23]};
 if(/Obsidian Pyramid/i.test(name))return {photo:5,asset:'obsidian',color:'#ffffff',roughness:.24,profile:'obsidian-pyramid-glass',scale:[24,24]};
 if(/Scarlet Spire/i.test(name))return {photo:5,asset:'scarletspire',color:'#ffffff',roughness:.3,profile:'scarlet-spire-observation-glass',scale:[12,12]};
 if(/Ashen Keep/i.test(name))return {photo:2,asset:'ashenkeep',color:'#ffffff',roughness:.88,profile:'ashen-keep-stone',scale:[5,5]};
 if(/Signature at MGM/i.test(name))return {photo:5,asset:'bronze',color:'#ffffff',roughness:.38,profile:'signature-bronze-glass',scale:[22,26]};
 if(/Luxor/i.test(name))return {photo:5,stripPhoto:2,color:'#ffffff',roughness:.36,profile:'black-glass-pyramid'};
 if(/^666$|^MGM Grand(?: Hotel & Casino)?$/i.test(name))return {photo:0,stripPhoto:5,color:'#b91f2f',roughness:.32,profile:'infernal-red-glass'};
 if(/Wynn|Encore/i.test(name))return {photo:5,stripPhoto:1,asset:'bronze',color:'#ffffff',roughness:.36,profile:'bronze-glass',scale:[22,26]};
 if(/Mandalay|Delano/i.test(name))return {photo:5,stripPhoto:0,color:'#ffffff',roughness:.34,profile:'source-bay-glass'};
 if(/Trump/i.test(name))return {photo:5,asset:'bronze',color:'#ffffff',roughness:.34,profile:'bronze-glass',scale:[22,26]};
 if(/Paris Las Vegas/i.test(name))return {photo:2,stripPhoto:1,color:'#ffffff',roughness:.78,profile:'paris-limestone'};
 if(/Bellagio/i.test(name))return {photo:1,stripPhoto:3,color:'#ffffff',roughness:.72,profile:'bellagio-stone'};
 if(/Caesars/i.test(name))return {photo:3,stripPhoto:1,color:'#ffffff',roughness:.8,profile:'roman-limestone'};
 if(/New York.?New York/i.test(name))return {photo:4,stripPhoto:5,color:'#ffffff',roughness:.86,profile:'new-york-streetfront'};
 if(/Venetian|Palazzo/i.test(name))return {photo:2,stripPhoto:1,color:'#fffaf3',roughness:.77,profile:'venetian-classic'};
 if(/Cosmopolitan|Aria|Vdara|Waldorf/i.test(name))return {photo:5,stripPhoto:4,color:'#f5fbff',roughness:.32};
 if(/Flamingo/i.test(name))return {photo:1,stripPhoto:5,color:'#fff4f4',roughness:.8};
 // Keep named Strip landmarks out of the generic hashed-facade path. These
 // are distinct authored game-art directions; they do not claim surveyed paint.
 if(/Planet Hollywood|The Cromwell|Horseshoe/i.test(name))return {photo:1,stripPhoto:1,color:'#fff8eb',roughness:.55,profile:'warm-modern-glass'};
 if(/Excalibur/i.test(name))return {photo:2,stripPhoto:3,color:'#f7eee1',roughness:.8,profile:'castle-stone'};
 if(/Mirage/i.test(name))return {photo:1,stripPhoto:0,color:'#fff3da',roughness:.58,profile:'tropical-warm-glass'};
 if(/Treasure Island/i.test(name))return {photo:0,stripPhoto:0,color:'#fff8e8',roughness:.55,profile:'island-glass'};
 if(/Resorts World/i.test(name))return {photo:5,stripPhoto:4,color:'#f6f5f3',roughness:.3,profile:'contemporary-silver-glass'};
 if(/Fontainebleau/i.test(name))return {photo:5,stripPhoto:4,color:'#f4f5fa',roughness:.3,profile:'pale-blue-glass'};
 if(/Sahara/i.test(name))return {photo:2,stripPhoto:1,color:'#f2e6d2',roughness:.62,profile:'desert-modern'};
 if(/Circus Circus/i.test(name))return {photo:0,stripPhoto:5,color:'#fff3df',roughness:.7,profile:'circus-tower'};
 if(/The Strat|Stratosphere/i.test(name))return {photo:5,stripPhoto:4,color:'#f6f4ef',roughness:.34,profile:'strat-silver-tower'};
 if(/Psalms Place|Palms Place|Palms Casino|Palms Resort/i.test(name))return {photo:5,color:'#f1f1f4',roughness:.32,profile:'psalms-glass'};
 if(/The Cromwell|Horseshoe/i.test(name))return {photo:2,color:'#f4eee5',roughness:.78,profile:'landmark-stone'};
 return null;
}
