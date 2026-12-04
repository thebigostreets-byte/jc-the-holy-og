import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {installReleaseExperience} from '../release-experience.js';
import {CHECKPOINT_KEY,CHECKPOINT_BACKUP} from '../release-state.js';

// Exercise the installed event handlers without requiring a GPU or browser.
const elements=[];
class Element extends EventTarget{
 constructor(tag='div'){super();this.tagName=tag.toUpperCase();this.open=false;this.hidden=false;this.children=new Map();this.classes=new Set();elements.push(this);this.classList={add:(...values)=>values.forEach(v=>this.classes.add(v)),remove:(...values)=>values.forEach(v=>this.classes.delete(v)),contains:value=>this.classes.has(value),toggle:(value,on=!this.classes.has(value))=>{on?this.classes.add(value):this.classes.delete(value);return on;}};}
 setAttribute(){}
 append(){}
 remove(){this.removed=true;}
 querySelector(selector){if(!this.children.has(selector))this.children.set(selector,new Element(selector==='input'?'input':selector==='output'?'output':'button'));return this.children.get(selector);}
 showModal(){this.open=true;}
 close(){if(!this.open)return;this.open=false;queueMicrotask(()=>this.dispatchEvent(new Event('close')));}
 focus(){document.activeElement=this;}
 click(){this.onclick?.({target:this});}
 closest(selector){return selector.split(',').some(tag=>tag.toUpperCase()===this.tagName)?this:null;}
}
class Document extends EventTarget{
 constructor(){super();this.body=new Element('body');this.head=new Element('head');this.hidden=true;this.activeElement=new Element('button');}
 createElement(tag){return new Element(tag);}
 querySelector(selector){for(const part of selector.split(',')){const [id,className]=part.slice(1).split('.');const element=elements.find(e=>!e.removed&&e.id===id);if(element&&(!className||element.classList.contains(className)))return element;}return null;}
}
const saved=new Map(['window','document','localStorage'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
const values=new Map();
const storage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};
const window=new EventTarget(),document=new Document();
for(const [key,value]of Object.entries({window,document,localStorage:storage}))Object.defineProperty(globalThis,key,{configurable:true,value});
for(const id of ['jcSettings','jcSettingsPanel','jcWheel','jcWeaponWheel','jcTalk']){const e=new Element();e.id=id;}
const game={camera:new THREE.PerspectiveCamera(60),controls:{target:new THREE.Vector3(4,5,6),enabled:false},player:{position:new THREE.Vector3(1,2,3)}};
game.camera.position.set(10,20,30);
const checkpoint={version:1,faction:'jc',position:{x:1,y:2,z:3},grace:100,day:true,ability:'flight',lights:[],flying:false,heading:0};
let pauseCalls=0,settingsOpened=0,captureFails=false,playing=true,api;
const restoreAttempts=[];let failedGrace;
function key(code,target=window,repeat=false){const event=new Event('keydown',{cancelable:true});Object.defineProperties(event,{code:{value:code},repeat:{value:repeat},target:{value:target}});window.dispatchEvent(event);return event;}
const settle=()=>new Promise(resolve=>queueMicrotask(resolve));
try{
 api=installReleaseExperience({game,isPlaying:()=>playing,pauseInput:()=>pauseCalls++,capture:()=>{if(captureFails)throw Error('capture failed');return checkpoint;},restore:async data=>{restoreAttempts.push(data.grace);if(data.grace===failedGrace)throw Error('District failed to load');},setTime:()=>{},openSettings:()=>{settingsOpened++;document.querySelector('#jcSettingsPanel').classList.add('open');window.JC_WORLD_SCALE=0;}});
 assert.equal(window.JC_RELEASE_PAUSED,true,'installing in an already hidden tab pauses immediately');
 document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));assert.equal(window.JC_RELEASE_PAUSED,false);
 const menu=document.querySelector('#jcReleasePause'),help=document.querySelector('#jcReleaseHelp'),bar=document.querySelector('#jcReleaseBar'),photo=document.querySelector('#jcReleasePhoto'),slider=photo.querySelector('input');
 key('Escape');assert.equal(menu.open,true);assert.equal(window.JC_WORLD_SCALE,0);
 bar.querySelector('[data-help]').click();assert.equal(menu.open,false);assert.equal(help.open,true);await settle();assert.equal(api.snapshot().help,true);assert.equal(window.JC_RELEASE_PAUSED,true,'closing the pause menu must not unpause Controls');
 key('F6');assert.equal(help.open,false);assert.equal(photo.hidden,false);await settle();assert.equal(api.snapshot().photo,true);assert.equal(api.snapshot().help,false);assert.equal(window.JC_RELEASE_PAUSED,true,'Controls closes before photo mode takes ownership of pause');
 game.camera.position.set(50,60,70);game.camera.fov=90;game.controls.target.set(9,8,7);
 assert.equal(key('F6',slider).defaultPrevented,true);assert.equal(photo.hidden,true);assert.deepEqual(game.camera.position.toArray(),[10,20,30]);assert.equal(game.camera.fov,60);assert.deepEqual(game.controls.target.toArray(),[4,5,6]);assert.equal(game.controls.enabled,false);assert.equal(window.JC_RELEASE_PAUSED,false,'F6 exits after focusing the photo slider');
 api.enterPhoto();key('Escape',slider);assert.equal(window.JC_RELEASE_PHOTO,false,'Escape exits after focusing the photo slider');
 bar.querySelector('[data-help]').click();const cancel=new Event('cancel',{cancelable:true});help.dispatchEvent(cancel);assert.equal(cancel.defaultPrevented,true);await settle();assert.equal(help.open,false);assert.equal(window.JC_RELEASE_PAUSED,false);
 api.openMenu();api.enterPhoto();api.exitPhoto();api.openMenu();await settle();assert.equal(api.snapshot().menu,true);assert.equal(window.JC_RELEASE_PAUSED,true,'a queued close event must not clear a reopened dialog pause');
 menu.querySelector('[data-settings]').click();await settle();assert.equal(settingsOpened,1);assert.equal(window.JC_WORLD_SCALE,0,'queued dialog close cannot restart the world under game settings');document.querySelector('#jcSettingsPanel').classList.remove('open');
 key('F5',slider);assert.ok(values.has(CHECKPOINT_KEY),'global save shortcut still works with a focused input');
 captureFails=true;assert.equal(api.save().ok,false,'capture failures report an unsuccessful save without throwing');captureFails=false;assert.equal(api.save().ok,true,'a failed capture does not leave saving stuck');
 api.enterPhoto();window.dispatchEvent(new Event('blur'));api.exitPhoto();assert.equal(window.JC_RELEASE_PAUSED,true,'exiting photo cannot clear the background pause');window.dispatchEvent(new Event('focus'));assert.equal(window.JC_RELEASE_PAUSED,false);
 document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('focus'));assert.equal(window.JC_RELEASE_PAUSED,true,'focus cannot clear hidden-tab pause');document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));assert.equal(window.JC_RELEASE_PAUSED,false);
 values.set(CHECKPOINT_BACKUP,JSON.stringify({...checkpoint,grace:64}));
 failedGrace=100;
 const warn=console.warn;
 try{console.warn=()=>{};assert.equal(await api.continue(),true,'valid backup resumes after primary restore fails');}
 finally{console.warn=warn;}
 assert.deepEqual(restoreAttempts,[100,64]);
 playing=false;bar.querySelector('[data-help]').click();assert.equal(help.open,false,'Controls does not create a modal outside gameplay');assert.ok(pauseCalls>0);
 console.log('PASS release menu/help/photo ownership, slider shortcuts, camera restoration, queued close events, settings pause, hidden-tab/focus pause and recoverable save capture');
}finally{
 api?.dispose();
 for(const [key,descriptor]of saved){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}
}
