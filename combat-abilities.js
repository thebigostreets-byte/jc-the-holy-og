import {isLiveWeaponTarget,finiteWeaponVector} from './weapon-aim.js';
export const DARK_ABILITIES=[
 ['Soul','life-drain','Life Drain',18,5],['Soul','dread-roar','Dread Roar',18,6],['Soul','infernal-armor','Infernal Armor',22,10],['Soul','blood-pact','Blood Pact',8,12],
 ['Combat','firebolt','Firebolt',12,2],['Combat','hellfire-nova','Hellfire Nova',36,8],['Combat','shadow-lance','Shadow Lance',20,4],['Combat','abyss-chain','Abyss Chain',18,5],['Combat','ground-rupture','Ground Rupture',28,6],['Combat','soul-cage','Soul Cage',25,8],['Combat','infernal-blink','Infernal Blink',12,3],['Combat','demon-frenzy','Demon Frenzy',15,9]
].map(([group,id,name,cost,cooldown])=>({group,id,name,cost,cooldown}));
// These effects supplement the existing world/terrain effect of each power.
export const COMBAT_EFFECTS=Object.freeze({
 'light-pulse':{radius:28,damage:26},'divine-beam':{radius:110,damage:38,single:true},'chain-light':{radius:100,damage:24,limit:4},'radiance-nova':{radius:56,damage:42,push:8},cleanse:{radius:45,damage:28},exorcise:{radius:65,damage:45},shockwave:{radius:40,damage:24,push:14},lightning:{radius:130,damage:32,limit:4},'heavenly-spear':{radius:105,damage:60,single:true},'judgment-storm':{radius:140,damage:42,limit:5},'redemption-wave':{radius:105,damage:55},crumble:{radius:55,damage:24,single:true},
 telekinesis:{radius:40,stun:2600,push:6,single:true},stasis:{radius:40,stun:6000},vortex:{radius:50,pull:10,damage:10},singularity:{radius:65,pull:17,damage:30},repel:{radius:40,push:18},attract:{radius:55,pull:14},'sonic-boom':{radius:48,push:12,damage:32},
 'firebolt':{radius:100,damage:34,single:true},'hellfire-nova':{radius:38,damage:44,push:9},'shadow-lance':{radius:95,damage:50,single:true},'abyss-chain':{radius:50,pull:16,stun:1700,limit:3},'ground-rupture':{radius:32,damage:36,push:12},'soul-cage':{radius:40,stun:5500,limit:4},'dread-roar':{radius:55,terror:6000,push:12},'life-drain':{radius:45,damage:30,single:true,drain:true}
});
export function combatTargets(npcs,origin,side,spec,locked=null){
 if(!Array.isArray(npcs)||!finiteWeaponVector(origin)||!Number.isFinite(spec?.radius)||spec.radius<=0)return [];
 const faction=side==='satan'?'angel':'demon',radiusSquared=spec.radius**2;
 const distance=n=>Math.pow(n.position.x-origin.x,2)+Math.pow(n.position.y-origin.y,2)+Math.pow(n.position.z-origin.z,2);
 const valid=n=>isLiveWeaponTarget(n)&&n.faction===faction&&distance(n)<=radiusSquared;
 const list=[...new Set(npcs)].filter(valid).sort((a,b)=>distance(a)-distance(b));
 const index=list.indexOf(locked);
 if(index>0){list.splice(index,1);list.unshift(locked);}
 return list.slice(0,spec.single?1:spec.limit??12);
}
