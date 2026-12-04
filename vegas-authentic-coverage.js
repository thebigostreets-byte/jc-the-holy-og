// Shared replacement footprints; importing this module does not build landmark geometry.
import {VEGAS_LANDMARK_ANCHORS,VEGAS_PLAN_ORIGIN} from './vegas-authentic-plan.js';
const sphereX=VEGAS_LANDMARK_ANCHORS.sphere.easting-VEGAS_PLAN_ORIGIN[0],sphereZ=VEGAS_PLAN_ORIGIN[1]-VEGAS_LANDMARK_ANCHORS.sphere.northing;
export const VEGAS_AUTHENTIC_ZONES=Object.freeze({
 "bellagio": [
  -2495,
  -2050,
  2810,
  3335
 ],
 "paris": [
  -1995,
  -1620,
  2935,
  3260
 ],
 "caesars": [
  -2495,
  -2030,
  2430,
  2820
 ],
 "cosmopolitan": [
  -2380,
  -2015,
  3260,
  3530
 ],
 "flamingo": [
  -1990,
  -1520,
  2475,
  2820
 ],
 "venetian": [
  -1990,
  -1460,
  1915,
  2300
 ],
 "palazzo": [
  -1700,
  -1440,
  1660,
  1950
 ],
 "wynn": [
  -1600,
  -1200,
  1311,
  1571
 ],
 "encore": [
  -1600,
  -1200,
  1060,
  1320
 ],
 "aria": [
  -2570,
  -2150,
  3510,
  3830
 ],
 "mgm": [
  -2000,
  -1450,
  4000,
  4490
 ],
 "newyork": [
  -2380,
  -2010,
  4000,
  4440
 ],
 "excalibur": [
  -2430,
  -2015,
  4430,
  4790
 ],
 "luxor": [
  -2400,
  -2020,
  4790,
  5190
 ],
 "mandalay": [
  -2390,
  -1910,
  5195,
  5570
 ],
 "highroller": [
  -1640,
  -1420,
  2330,
  2530
 ],
 "sphere": [
  sphereX-115,
  sphereX+115,
  sphereZ-115,
  sphereZ+115
 ],
 "planet-hollywood": [
  -1990,
  -1670,
  3255,
  3535
 ],
 "horseshoe": [
  -1840,
  -1500,
  2785,
  2960
 ],
 "linq": [
  -1925,
  -1560,
  2388,
  2515
 ],
 "harrahs": [
  -1925,
  -1580,
  2225,
  2390
 ],
 "treasure-island": [
  -2110,
  -1810,
  1590,
  1910
 ],
 "park-mgm": [
  -2450,
  -2070,
  3830,
  4065
 ],
 "waldorf": [
  -2180,
  -2045,
  3710,
  3855
 ],
 "vdara": [
  -2555,
  -2370,
  3330,
  3515
 ],
 "vanderpump": [
  -1980,
  -1835,
  2738,
  2865
 ],
 "casino-royale": [
  -1900,
  -1750,
  2160,
  2252
 ],
 "trump": [
  -2080,
  -1940,
  1070,
  1280
 ],
 "w-las-vegas": [
  -2445,
  -2285,
  5160,
  5360
 ],
 "resorts-world": [
  -1720,
  -1220,
  435,
  910
 ],
 "circus-circus": [
  -1560,
  -1070,
  65,
  470
 ],
 "fontainebleau": [
  -1015,
  -650,
  38,
  450
 ],
 "sahara": [
  -925,
  -490,
  -525,
  -175
 ],
 "strat": [
  -680,
  -280,
  -1090,
  -700
 ]
});
const zones=Object.values(VEGAS_AUTHENTIC_ZONES);for(const zone of zones)Object.freeze(zone);
// Explicit source ownership for the authored Strip plan. These 15 identifiers
// were cross-checked against the 2014 source collider centers and their plan
// property bounds; each source center is within 15 m of its plan anchor and
// overlaps that property's bounds. This is a placement link, not proof that
// the authored approximation matches the real building's facade or massing.
export const VEGAS_PLAN_ANCHORED_SOURCE_IDS=Object.freeze([
 'NGA14-338802','NGA14-524746','NGA14-526856','NGA14-536759','NGA14-369223',
 'NGA14-395311','NGA14-337352','NGA14-506618','NGA14-517783','NGA14-506210',
 'NGA14-504378','NGA14-336835','NGA14-524926','NGA14-374191','NGA14-509292'
]);
const anchoredSourceIds=new Set(VEGAS_PLAN_ANCHORED_SOURCE_IDS);
export function hasVegasPlanSourceReplacement(buildingId){return anchoredSourceIds.has(buildingId);}
export function containsAuthenticVegas(x,z){
 return zones.some(zone=>x>=zone[0]&&x<=zone[1]&&z>=zone[2]&&z<=zone[3]);
}
export function markAuthenticVegasSource(object,buildingId){
 if(!globalThis.window?.JC_AUTHENTIC_VEGAS_READY||!hasVegasPlanSourceReplacement(buildingId)||object.userData?.vegasResort||object.userData?.authoredLandmark)return false;
 object.visible=false;object.userData??={};
 object.userData.authenticReplaced=true;
 object.userData.vegasReplacedFootprint=true;
 return true;
}
