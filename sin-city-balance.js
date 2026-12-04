const KEY='jc-sin-city-balance-v1';
const clamp=n=>Math.max(0,Math.min(100,n));

export function createSinCityBalance(storage){
 if(storage===undefined)try{storage=globalThis.localStorage;}catch{storage=null;}

 let value=50,good=0,evil=0;
 try{const saved=JSON.parse(storage?.getItem(KEY)||'null');if(saved&&Number.isFinite(saved.value)){value=clamp(saved.value);good=Number(saved.good)||0;evil=Number(saved.evil)||0;}}catch{}
 function record(action,amount){const n=Math.max(0,Number(amount)||0);if(!n)return value;if(action==='good'){good+=n;value=clamp(value+n);}else if(action==='evil'){evil+=n;value=clamp(value-n);}else return value;try{storage?.setItem(KEY,JSON.stringify({value,good,evil}));}catch{}return value;}
 function read(){return {value,good,evil,evilPercent:100-value,label:value>=65?'HOPEFUL':value<=35?'CORRUPTED':'CONTESTED'};}
 return {record,read};
}
