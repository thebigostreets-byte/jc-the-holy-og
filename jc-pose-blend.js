import {setMaterialMap} from './runtime-performance.js';
import * as THREE from './three.module.js';

// One reusable outgoing sprite. Texture clones share image storage, with
// independent UV transforms so advancing a sheet cannot change the old frame.
export class PoseBlend {
 constructor(sprite,duration=70){
  this.sprite=sprite;this.duration=duration;this.key=null;this.started=-Infinity;
  this.maps=new Map();this.ghost=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false,depthTest:true}));
  this.ghost.name='JC outgoing pose';this.ghost.visible=false;
 }
 begin(key,now){
  if(key===this.key)return;
  const sprite=this.sprite,map=sprite.material.map;
  if(this.key!==null&&sprite.visible&&map){
   let prior=this.maps.get(map);
   if(!prior){prior=map.clone();this.maps.set(map,prior);}
   prior.offset.copy(map.offset);prior.repeat.copy(map.repeat);
   setMaterialMap(this.ghost.material,prior);
   this.ghost.position.copy(sprite.position);this.ghost.scale.copy(sprite.scale);
   this.ghost.center.copy(sprite.center);
   this.ghost.material.rotation=sprite.material.rotation;
   if(this.ghost.parent!==sprite.parent)sprite.parent?.add(this.ghost);
   this.started=now;
  }
  this.key=key;
 }
 update(now,visible=true){
  const t=Math.max(0,Math.min(1,(now-this.started)/this.duration));
  const blend=t*t*(3-2*t);
  this.sprite.material.opacity=visible?blend:1;
  this.ghost.material.opacity=1-blend;
  this.ghost.visible=visible&&blend<1&&!!this.ghost.material.map;
 }
 reset(){this.key=null;this.started=-Infinity;this.ghost.visible=false;this.sprite.material.opacity=1;}
 dispose(){this.reset();this.ghost.removeFromParent();this.ghost.material.dispose();for(const map of this.maps.values())map.dispose();this.maps.clear();}
}
