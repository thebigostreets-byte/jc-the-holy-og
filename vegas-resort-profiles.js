// Fictional venues on source GIS anchors. Names and architecture are game art.
// Heights describe the replacement game model, not the 2014 survey extrusion.
export const VEGAS_RESORT_PROFILES=Object.freeze({
 'NGA14-369223':{name:'Lumen Pyramid',kind:'pyramid',height:108,width:195,depth:195,slot:2,tile:'C15_R12',neon:0xff240c,lighting:'pyramid-edges'},
 'NGA14-395311':{name:'Sunvault Bay',kind:'gold-fan',height:145,slot:0,tile:'C15_R12',neon:0xffbd55,lighting:'radial-crown'},
 'NGA14-536759':{name:'Crownkeep',kind:'castle',height:84,slot:3,tile:'C15_R12',neon:0xff7da7,lighting:'turret-rings'},
 'NGA14-533640':{name:'Liberty District',kind:'skyline-cluster',height:130,slot:5,tile:'C15_R13',neon:0xbc9aff,lighting:'festival-steps'},
 'NGA14-516873':{name:'Prism City',kind:'curved-blue',height:160,slot:4,tile:'C15_R13',neon:0x58cfff,lighting:'prism-fins'},
 'NGA14-259847':{name:'Mirror Shores',kind:'lake-palace',height:145,slot:1,tile:'C15_R14',neon:0x99ffe1,lighting:'palace-cornices'},
 'NGA14-524433':{name:'Etoile Court',kind:'chateau-tower',height:115,slot:5,tile:'C15_R14',neon:0xffd48d,lighting:'lattice-beacons'},
 'NGA14-339105':{name:'Marble Crown',kind:'roman-palace',height:100,slot:3,tile:'C15_R14',neon:0xffaa83,lighting:'column-uplights'},
 'NGA14-505899':{name:'Prism Terrace',kind:'terrace-towers',height:150,slot:4,tile:'C15_R14',neon:0xdf83ff,lighting:'terrace-ribbons'},
 'NGA14-506099':{name:'Neon Gardens',kind:'pink-resort',height:76,slot:1,tile:'C15_R14',neon:0xff69c7,lighting:'garden-dashes'},
 'NGA14-338802':{name:'Canal Citadel',kind:'canal-palace',height:125,slot:1,tile:'C15_R15',neon:0x70f0ff,lighting:'canal-arcade'},
 'NGA14-524746':{name:'Canal Citadel Grand Tower',kind:'italian-tower',height:192,slot:1,tile:'C15_R15',neon:0xffad64,lighting:'grand-crown'},
 'NGA14-526856':{name:'Gilded Horizon',kind:'curved-gold',height:187,slot:0,tile:'C16_R16',neon:0xffdf85,lighting:'double-crown'},
 'NGA14-503947':{name:'Gilded Horizon North',kind:'curved-gold',height:192,slot:0,tile:'C16_R16',neon:0xffab70,lighting:'horizon-blades'},
 'NGA14-532588':{name:'Ruby Horizon',kind:'ruby-tower',height:190,slot:4,tile:'C16_R16',neon:0xff5679,lighting:'ruby-portals'},
 'NGA14-511312':{name:'Azure Crest',kind:'curved-blue',height:205,width:150,depth:42,slot:4,tile:'C16_R17',neon:0x86aaff,lighting:'azure-crown'},
 'NGA14-509292':{name:'Skyneedle',kind:'observation-tower',height:366,slot:4,tile:'C17_R18',neon:0xb988ff,lighting:'observation-halo'},
});
export const VEGAS_RESORT_IDS=Object.freeze(Object.keys(VEGAS_RESORT_PROFILES));
export function resortProfile(id){return VEGAS_RESORT_PROFILES[id]||null;}
export function resortProfileByName(name){return Object.values(VEGAS_RESORT_PROFILES).find(p=>p.name.toLowerCase()===String(name).toLowerCase())||null;}
export function fictionalVenueName(record,id){
 const profile=resortProfile(id);if(profile)return profile.name;
 // Keep every visible POI fictional, including secondary hotel footprints.
 let seed=2166136261;for(const c of id)seed=Math.imul(seed^c.charCodeAt(0),16777619);seed>>>=0;
 const first=['Desertlight','Silver Dune','Canyonlight','Golden Vale','Moonstone','Starlit','Copper Sky','Oasis Crest','Velvet Dawn','Sundial','Amber Mesa','Nightfall'];
 const category=record?.category||'',kind=/casino|resort/i.test(category)?'Resort':/meeting|convention/i.test(category)?'Pavilion':/residential|condo|timeshare/i.test(category)?'Residences':/stadium|arena/i.test(category)?'Arena':'Hotel';
 return first[seed%first.length]+' '+kind+' '+String(seed%900+100);
}
export function fictionalizeIdentities(buildings){
 return Object.fromEntries(Object.entries(buildings||{}).map(([id,record])=>{const name=fictionalVenueName(record,id);return [id,{...record,name,displayName:name,fictional:true,architectureStyle:resortProfile(id)?.kind||null}];}));
}
