import assert from 'node:assert/strict';
import {createSinCityBalance} from '../sin-city-balance.js';
const data=new Map(),store={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
const city=createSinCityBalance(store);assert.equal(city.read().value,50);city.record('good',12);city.record('evil',5);assert.equal(city.read().value,57);assert.equal(city.read().good,12);assert.equal(city.read().evil,5);assert.equal(createSinCityBalance(store).read().value,57);city.record('evil',100);assert.equal(city.read().value,0);assert.equal(city.read().label,'CORRUPTED');city.record('good',200);assert.equal(city.read().value,100);assert.equal(city.read().label,'HOPEFUL');
console.log('PASS: persistent Sin City balance shifts, bounds and state labels.');
