import * as THREE from './three.module.js';
import {finiteWeaponVector} from './weapon-aim.js';

export const WEAPON_IMPACT_PROFILES=Object.freeze(Object.fromEntries(Object.entries({
 sidearm:{mark:.22,aspect:1,particles:6,spread:.9,life:550},
 'soul-taker':{mark:.3,aspect:1,particles:8,spread:1.2,life:650,tint:[1,.22,.28]},
 rod:{mark:1.3,aspect:1,particles:12,spread:2.4,life:800,tint:[.55,.8,1]},
 sling:{mark:.34,aspect:1,particles:7,spread:1.2,life:650},
 sword:{mark:.42,aspect:2.6,particles:7,spread:1.5,life:550},
 peterSword:{mark:.3,aspect:2.1,particles:5,spread:1.1,life:450},
 edenSword:{mark:.6,aspect:3,particles:10,spread:1.9,life:800,tint:[1,.86,.38]},
 pitchfork:{mark:.28,aspect:.7,particles:8,spread:1.4,life:600,tint:[1,.3,.22]},
 ark:{mark:.9,aspect:1,particles:12,spread:1.6,life:900,tint:[1,.9,.6]}
}).map(([id,profile])=>[id,Object.freeze(profile)])));
const impactAliases=Object.freeze({'rod-of-god':'rod','sling-stone':'sling','soulTaker':'soul-taker','divine-sword':'sword','peter-short-sword':'peterSword','sword-of-eden':'edenSword','infernal-pitchfork':'pitchfork'});
export function weaponImpactProfile(weapon){return WEAPON_IMPACT_PROFILES[impactAliases[weapon]||weapon]||WEAPON_IMPACT_PROFILES.sidearm;}
export function inferWeaponImpactSurface({building=null,surface,material}={}){
 if(['body','stone','metal','wood','glass'].includes(surface))return surface;
 if(!building&&!material)return 'body';
 const materials=material?[material]:building?.material?[building.material].flat():(building?.children||[]).flatMap(child=>[child.material].flat()).filter(Boolean);
 const label=[surface,building?.userData?.surface,...materials.map(item=>[item?.name,item?.userData?.physicalSurface,item?.userData?.surface].filter(Boolean).join(' '))].filter(Boolean).join(' ').toLowerCase();
 if(/glass|window|mirror/.test(label))return 'glass';if(/metal|steel|alumin|iron|bronze|gold/.test(label))return 'metal';if(/wood|timber|plywood/.test(label))return 'wood';return 'stone';
}
const impactSurfaces=Object.freeze({
 body:{color:[1,.65,.18],gravity:6,spread:1,life:1},stone:{color:[.82,.72,.57],gravity:7,spread:1,life:1},
 metal:{color:[1,.82,.34],gravity:9.81,spread:2.3,life:.65},wood:{color:[.62,.39,.17],gravity:7,spread:.8,life:1.25},glass:{color:[.54,.83,.95],gravity:9.81,spread:1.7,life:1.1}
});

// Reuse collider bounds already computed for movement, in world coordinates.
export function createShotBroadphase(getFootprints,getCells=null,cellSize=64) {
  const ray=new THREE.Ray(),intersection=new THREE.Vector3(),seen=new Set(),seenBoxes=new Set(),candidates=[];
  const query=(origin,direction,range)=>{
    query.originBlocker=null;
    seen.clear();seenBoxes.clear();candidates.length=0;
    if(!finiteWeaponVector(origin)||!finiteWeaponVector(direction)||!Number.isFinite(range)||range<=0||Math.hypot(direction.x,direction.y,direction.z)<1e-8)return candidates;
    ray.set(origin,ray.direction.copy(direction).normalize());
    const cells=getCells?.();
    let footprints=null;
    if(cells?.size&&Number.isFinite(range)&&range>0&&Number.isFinite(cellSize)&&cellSize>0){
      // The movement collider grid already covers each box. Sample no farther
      // apart than half a cell and visit neighboring cells at each sample, so
      // shots along a cell edge cannot skip thin cover.
      const steps=Math.max(1,Math.ceil(range/(cellSize*.5)));
      if(steps<=128){
        const nearby=[];
        for(let i=0;i<=steps;i++){
          const distance=range*i/steps;
          const cx=Math.floor((origin.x+ray.direction.x*distance)/cellSize),cz=Math.floor((origin.z+ray.direction.z*distance)/cellSize);
          for(let z=cz-1;z<=cz+1;z++)for(let x=cx-1;x<=cx+1;x++){
            for(const box of cells.get(`${x}:${z}`)||[]){
              if(seenBoxes.has(box))continue;
              seenBoxes.add(box);
              const ob=box.userData?.owner;
              if(ob)nearby.push({box,ob});
            }
          }
        }
        footprints=nearby;
      }
    }
    for(const {box,ob} of footprints||getFootprints()){
      if(!ob||ob.visible===false||!ob.parent)continue;
      if(box.containsPoint(origin)&&!query.originBlocker)query.originBlocker=ob;
      if(seen.has(ob))continue;
      const hit=ray.intersectBox(box,intersection);
      if(!hit||hit.distanceToSquared(origin)>range*range)continue;
      seen.add(ob);candidates.push(ob);
    }
    return candidates;
  };
  query.originBlocker=null;
  return query;
}

function chipTexture(){
  const size=128,pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x-size/2)/(size/2),v=(y-size/2)/(size/2),r=Math.hypot(u,v),angle=Math.atan2(v,u);
    const noise=((x*73+y*137+x*y*17)%101)/100,edge=.75+Math.sin(angle*9)*.09+Math.sin(angle*17)*.06;
    const crack=Math.abs(Math.sin(angle*7+r*4))<.07&&r>.35;
    const alpha=r<edge?(r<.3?230:crack?210:Math.max(0,110*(1-r/edge)+noise*45)):0;
    const light=r<.3?24:90+noise*60;
    const i=(y*size+x)*4;pixels[i]=light;pixels[i+1]=light*.91;pixels[i+2]=light*.77;pixels[i+3]=alpha;
  }
  const texture=new THREE.DataTexture(pixels,size,size);texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;
  texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;return texture;
}

export function createWeaponImpacts(scene,{mobile=false}={}){
  const root=new THREE.Group();root.name='bounded weapon impact marks and dust';scene.add(root);
  // These world-space effects remain visible when JC uses a photographic pose.
  // The equipped 3D rig is hidden in that mode, including its attached flash.
  const pixels=new Uint8Array(64*64*4),smokePixels=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){const u=(x-31.5)/31.5,v=(y-31.5)/31.5,r=Math.hypot(u,v),a=Math.atan2(v,u),core=Math.exp(-r*r*65),rays=Math.pow(Math.max(0,Math.cos(a*5)),12)*Math.exp(-r*5),glow=Math.exp(-r*r*7),i=(y*64+x)*4;pixels[i]=255;pixels[i+1]=Math.round(150+105*core);pixels[i+2]=Math.round(35+220*core);pixels[i+3]=Math.round(Math.max(0,Math.min(1,core+rays*.85+glow*.18))*(1-Math.min(1,r)**4)*255);smokePixels[i]=smokePixels[i+1]=smokePixels[i+2]=210;smokePixels[i+3]=Math.round(Math.max(0,1-r)**2*(.78+.22*Math.sin(u*21+Math.sin(v*17)))*255);}
  const flashMap=new THREE.DataTexture(pixels,64,64),smokeMap=new THREE.DataTexture(smokePixels,64,64);for(const t of [flashMap,smokeMap]){t.needsUpdate=true;t.magFilter=t.minFilter=THREE.LinearFilter;t.colorSpace=THREE.SRGBColorSpace;}
  const muzzles=Array.from({length:mobile?8:12},()=>{const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:flashMap,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false})),smoke=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeMap,color:0xbbb7b1,transparent:true,depthWrite:false,opacity:0}));flash.name='World muzzle flare';smoke.name='World muzzle smoke';flash.visible=smoke.visible=false;root.add(flash,smoke);return {flash,smoke,start:-Infinity,origin:new THREE.Vector3()};});let muzzleCursor=0;
  const capacity=mobile?16:32,particleCapacity=mobile?64:128,texture=chipTexture(),markGeometry=new THREE.PlaneGeometry(1,1);
  const marks=Array.from({length:capacity},()=>{
    const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    const mesh=new THREE.Mesh(markGeometry,material);mesh.visible=false;root.add(mesh);return {mesh,expires:0,owner:null,attached:false};
  });
  const traces=Array.from({length:mobile?8:16},()=>{
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3).setUsage(THREE.DynamicDrawUsage));
    const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({transparent:true,opacity:.95,toneMapped:false}));line.visible=false;line.frustumCulled=false;root.add(line);
    return {line,from:new THREE.Vector3(),to:new THREE.Vector3(),started:0,duration:0};
  });
  const positions=new Float32Array(particleCapacity*3),colors=new Float32Array(particleCapacity*3),geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const points=new THREE.Points(geometry,new THREE.PointsMaterial({size:.16,vertexColors:true,transparent:true,opacity:.85,depthWrite:false,toneMapped:false}));points.frustumCulled=false;root.add(points);
  points.material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat particleRadius=length(gl_PointCoord-vec2(.5));diffuseColor.a*=1.-smoothstep(.08,.5,particleRadius);');};
  points.material.customProgramCacheKey=()=> 'jc-soft-impact-particles-342';
  const particles=Array.from({length:particleCapacity},()=>({active:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,start:0,life:550,gravity:6}));
  const normal=new THREE.Vector3(),zAxis=new THREE.Vector3(0,0,1);
  let markCursor=0,particleCursor=0,traceCursor=0,disposed=false;
  function trace(from,to,now,color){
    if(disposed)return;
    const muzzle=muzzles[muzzleCursor++%muzzles.length];muzzle.start=now;muzzle.origin.copy(from);muzzle.flash.position.copy(from);muzzle.flash.material.color.set(color??0xffdf8b);muzzle.flash.material.opacity=1;muzzle.flash.material.rotation=muzzleCursor*2.39996;muzzle.flash.scale.setScalar(.48);muzzle.flash.visible=true;muzzle.smoke.position.copy(from);muzzle.smoke.scale.setScalar(.14);muzzle.smoke.material.opacity=.16;muzzle.smoke.visible=true;
    const row=traces[traceCursor++%traces.length];row.from.copy(from);row.to.copy(to);row.started=now;row.duration=Math.max(45,Math.min(150,from.distanceTo(to)/700*1000));row.line.material.color.set(color);row.line.visible=true;
    const a=row.line.geometry.getAttribute('position');a.setXYZ(0,from.x,from.y,from.z);a.setXYZ(1,from.x+(to.x-from.x)*.06,from.y+(to.y-from.y)*.06,from.z+(to.z-from.z)*.06);a.needsUpdate=true;
  }
  function hit({point,normal:surfaceNormal,building=null,weapon='sidearm',surface,material,now=performance.now(),confirmed=true}={}){
    if(disposed||!point||!confirmed||![point.x,point.y,point.z,now].every(Number.isFinite))return;
    normal.copy(surfaceNormal||zAxis).normalize();if(!Number.isFinite(normal.lengthSq())||normal.lengthSq()<.01)normal.copy(zAxis);
    const profile=weaponImpactProfile(weapon),surfaceId=inferWeaponImpactSurface({building,surface,material}),response=impactSurfaces[surfaceId];
    if(building){
      const row=marks[markCursor++%capacity],size=profile.mark;
      row.mesh.position.copy(point).addScaledVector(normal,.045);row.mesh.quaternion.setFromUnitVectors(zAxis,normal);
      row.mesh.scale.set(size*profile.aspect,size,1);row.mesh.visible=true;row.mesh.material.opacity=1;row.mesh.material.color.set(surfaceId==='metal'?0x5d6570:surfaceId==='wood'?0x8b6544:surfaceId==='glass'?0xb6d9df:0xffffff);row.mesh.userData.weaponImpact=weapon;row.mesh.userData.impactSurface=surfaceId;row.expires=now+(surfaceId==='glass'?18000:45000);row.owner=building;row.attached=!!building.parent;
    }
    for(let i=0;i<profile.particles;i++){
      const index=particleCursor++%particleCapacity,p=particles[index],angle=i*2.39996;
      p.active=true;p.x=point.x;p.y=point.y;p.z=point.z;p.start=now;p.life=profile.life*response.life;p.gravity=response.gravity;
      const speed=profile.spread*response.spread;
      p.vx=normal.x*2+Math.cos(angle)*speed;p.vy=normal.y*2+1.5+(i%3)*.5;p.vz=normal.z*2+Math.sin(angle)*speed;
      const c=index*3,color=surfaceId==='body'&&profile.tint?profile.tint:response.color;colors[c]=color[0];colors[c+1]=color[1];colors[c+2]=color[2];
    }
    geometry.getAttribute('color').needsUpdate=true;
  }
  function update(now,dt){
    if(disposed)return;
    dt=Math.min(.05,Math.max(0,dt));
    for(const muzzle of muzzles){const age=now-muzzle.start;muzzle.flash.visible=age>=0&&age<70;if(muzzle.flash.visible){muzzle.flash.material.opacity=(1-age/70)**2;muzzle.flash.scale.setScalar(.25+.23*(1-age/70));}muzzle.smoke.visible=age>=0&&age<650;if(muzzle.smoke.visible){const t=age/650;muzzle.smoke.position.copy(muzzle.origin);muzzle.smoke.position.y+=t*.5;muzzle.smoke.position.x+=t*.13;muzzle.smoke.scale.setScalar(.14+t*.48);muzzle.smoke.material.opacity=.16*(1-t);muzzle.smoke.material.rotation=t*.6;}}
    for(const row of traces){
      if(!row.line.visible)continue;const t=(now-row.started)/row.duration;if(t>=1){row.line.visible=false;continue;}
      const head=Math.min(1,Math.max(.06,t)),tail=Math.max(0,head-.18),a=row.line.geometry.getAttribute('position');
      a.setXYZ(0,row.from.x+(row.to.x-row.from.x)*tail,row.from.y+(row.to.y-row.from.y)*tail,row.from.z+(row.to.z-row.from.z)*tail);
      a.setXYZ(1,row.from.x+(row.to.x-row.from.x)*head,row.from.y+(row.to.y-row.from.y)*head,row.from.z+(row.to.z-row.from.z)*head);a.needsUpdate=true;
      row.line.material.opacity=.95*(1-t*.65);
    }
    for(const row of marks){if(!row.mesh.visible)continue;if(now>=row.expires||row.attached&&(!row.owner?.parent||row.owner.children.length>0&&row.owner.children.every(child=>!child.visible))){row.mesh.visible=false;row.owner=null;continue;}row.mesh.material.opacity=Math.min(1,(row.expires-now)/3000);}
    let count=0;
    for(let i=0;i<particleCapacity;i++){
      const p=particles[i];if(!p.active)continue;if(now-p.start>p.life){p.active=false;continue;}
      p.vy-=p.gravity*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      const j=count*3,k=i*3;positions[j]=p.x;positions[j+1]=p.y;positions[j+2]=p.z;
      // Pack active colors with their particles, without temporary vectors.
      const fade=Math.max(0,1-(now-p.start)/p.life);
      displayColors[j]=colors[k]*fade;displayColors[j+1]=colors[k+1]*fade;displayColors[j+2]=colors[k+2]*fade;count++;
    }
    geometry.setDrawRange(0,count);points.visible=count>0;
    if(count){geometry.getAttribute('position').needsUpdate=true;geometry.getAttribute('color').needsUpdate=true;}
  }
  const displayColors=new Float32Array(particleCapacity*3);geometry.setAttribute('color',new THREE.BufferAttribute(displayColors,3).setUsage(THREE.DynamicDrawUsage));
  geometry.setDrawRange(0,0);
  return {hit,trace,update,visualStats:()=>({muzzleCapacity:muzzles.length,flashes:muzzles.filter(m=>m.flash.visible).length,smoke:muzzles.filter(m=>m.smoke.visible).length}),stats:()=>({marks:marks.filter(row=>row.mesh.visible).length,particles:particles.filter(p=>p.active).length,tracers:traces.filter(row=>row.line.visible).length,capacity,particleCapacity}),dispose(){disposed=true;scene.remove(root);markGeometry.dispose();texture.dispose();flashMap.dispose();smokeMap.dispose();for(const m of muzzles){m.flash.material.dispose();m.smoke.material.dispose();}marks.forEach(row=>row.mesh.material.dispose());traces.forEach(row=>{row.line.geometry.dispose();row.line.material.dispose();});geometry.dispose();points.material.dispose();}};
}
