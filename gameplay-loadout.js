export function formatGameLoadout({weapon='SIDEARM',ammo=null,capacity=8,pack='EMPTY'}={}){
 const name=String(weapon||'NONE').trim().toUpperCase()||'NONE';
 const count=Number.isFinite(ammo)?`${Math.max(0,Math.trunc(ammo))}/${Math.max(1,Math.trunc(capacity)||8)}`:'';
 const inventory=String(pack||'EMPTY').trim().toUpperCase()||'EMPTY';
 return `WEAPON | ${name}${count?` | AMMO ${count}`:''} | PACK | ${inventory}`;
}
