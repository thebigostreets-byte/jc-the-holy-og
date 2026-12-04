import {VEGAS_RESORT_PROFILES} from './vegas-resort-profiles.js';

// These are game identities, not statements about operating businesses or
// rights clearance. Keys refer to the existing authored Strip plan only.
const rows=[
 ['bellagio','NGA14-259847','Mirror Shores'],
 ['paris','NGA14-524433','Etoile Court'],
 ['caesars','NGA14-339105','Marble Crown'],
 ['cosmopolitan','NGA14-505899','Prism Terrace'],
 ['flamingo','NGA14-506099','Neon Gardens'],
 ['venetian','NGA14-338802','Canal Citadel'],
 ['palazzo','NGA14-524746','Canal Citadel Grand Tower'],
 ['wynn','NGA14-526856','Gilded Horizon'],
 ['encore','NGA14-503947','Gilded Horizon North'],
 ['aria','NGA14-516873','Prism City'],
 ['mgm','NGA14-536631','Verdant Crown'],
 ['newyork','NGA14-533640','Liberty District'],
 ['excalibur','NGA14-536759','Crownkeep'],
 ['luxor','NGA14-369223','Lumen Pyramid'],
 ['mandalay','NGA14-395311','Sunvault Bay'],
 ['highroller',null,'Halo Wheel'],
 ['sphere',null,'Orbit Hall'],
 ['planet-hollywood','NGA14-525154','Starlight Junction'],
 ['horseshoe','NGA14-337352','Copper Crest'],
 ['linq','NGA14-504628','Lantern Walk'],
 ['harrahs','NGA14-338880','Amber Promenade'],
 ['treasure-island','NGA14-506618','Canyon Pearl'],
 ['park-mgm','NGA14-514497','Juniper Court'],
 ['waldorf','NGA14-517783','Quiet Meridian'],
 ['vdara','NGA14-506210','Silver Arc'],
 ['vanderpump','NGA14-504378','Velvet Atrium'],
 ['casino-royale','NGA14-336835','Desert Lantern'],
 ['trump','NGA14-524926','Solstice Tower'],
 ['w-las-vegas','NGA14-374191','Dunehaven Tower'],
 ['resorts-world','NGA14-532588','Ruby Horizon'],
 ['circus-circus','NGA14-356837','Carnival Court'],
 ['fontainebleau','NGA14-511312','Azure Crest'],
 ['sahara','NGA14-510955','Dune Royale'],
 ['strat','NGA14-509292','Skyneedle']
];
export const STRIP_FICTIONAL_BUSINESSES=Object.freeze(Object.fromEntries(rows.map(([key,sourceId,fallback])=>[
 key,Object.freeze({key,sourceId,name:VEGAS_RESORT_PROFILES[sourceId]?.name||fallback,propertyRef:`strip:plan:${key}`})
])));
const bySource=new Map(Object.values(STRIP_FICTIONAL_BUSINESSES).filter(row=>row.sourceId).map(row=>[row.sourceId,row]));
export function fictionalBusinessForSource(id){return bySource.get(id)||null;}
export function fictionalPlanBusiness(key){
 const business=STRIP_FICTIONAL_BUSINESSES[key];
 if(!business)throw Error(`Missing fictional Strip business identity: ${key}`);
 return business;
}
