import * as THREE from './three.module.js';
import {surfaceMaterial} from './volume-surfaces.js';
import {installCharacterSurfaceMask} from './character-surface-mask.js';
import {flightAttitude} from './jc-flight-state.js';

const palette={
  jc:{skin:0xd3a080,cloth:0xffffff,accent:0xffdb82,pants:0xf3f3ef},
  satan:{skin:0xc92725,cloth:0x141419,accent:0xdd263d,pants:0x101015},
  civilian:{skin:0xc78f70,cloth:0x293b50,accent:0xd29c60,pants:0x202b38},
  authority:{skin:0x9b684f,cloth:0x203951,accent:0xe1bc68,pants:0x182736},
  angel:{skin:0xe4b89d,cloth:0xf1ead5,accent:0xffd875,pants:0xd8d1bd},
  demon:{skin:0x9b5c57,cloth:0x321c2b,accent:0xff526a,pants:0x1e1725},
};
const sph=new THREE.SphereGeometry(1,12,10), cyl=new THREE.CylinderGeometry(.13,.17,.58,10,1), smallCyl=new THREE.CylinderGeometry(.105,.13,.5,9,1);
const heroSphere=new THREE.SphereGeometry(1,32,24),heroCylinder=new THREE.CylinderGeometry(.13,.17,.58,24,3),heroForearm=new THREE.CylinderGeometry(.105,.13,.5,24,3);
const satanSphere=new THREE.SphereGeometry(1,16,12);
const sharedGeometry=new Set([sph,cyl,smallCyl,heroSphere,heroCylinder,heroForearm,satanSphere]);
const combatEase=v=>{v=THREE.MathUtils.clamp(v,0,1);return v*v*(3-2*v);};
function mat(color,roughness=.7,metalness=0,emissive=0){return new THREE.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:emissive?1.2:0});}
function orb(parent,material,position,scale){
  let geometry=sph;
  if(material.userData.heroSurface){
    geometry=material.userData.boundedSphereDetail
      ?(Math.max(...scale)>=.12?satanSphere:sph)
      :heroSphere;
  }
  const m=new THREE.Mesh(geometry,material);m.position.set(...position);m.scale.set(...scale);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function segment(parent,material,geometry,position){const m=new THREE.Mesh(material.userData.heroSurface?(geometry===cyl?heroCylinder:geometry===smallCyl?heroForearm:geometry):geometry,material);m.position.set(...position);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
export function createCharacter3D({faction='civilian',player=false}={}){
  const isSatan=faction==='satan',colors=palette[faction]||palette.civilian,group=new THREE.Group();group.name=`${faction} ${player?'player':'NPC'} 3D character`;group.rotation.order='YXZ';
  const skin=surfaceMaterial(faction==='satan'||faction==='demon'?3:2,colors.skin,{pbr:player}),shirt=surfaceMaterial(faction==='satan'||faction==='demon'?1:0,colors.cloth,{pbr:player}),trim=mat(colors.accent,.38,.3, faction==='angel'?0x362600:faction==='demon'?0x31000b:0),pants=surfaceMaterial(faction==='satan'||faction==='demon'?1:0,colors.pants,{pbr:player}),boot=mat(faction==='jc'?0xffffff:0x171a21,.42,.22),iris=mat(faction==='demon'?0xff435d:0x27384a,.22,0, faction==='demon'?0x8e0011:0),glow=mat(colors.accent,.3,.42,colors.accent),hair=mat(faction==='satan'?0x08080a:faction==='demon'?0x211723:faction==='authority'?0x252d39:faction==='angel'?0xf0e6d1:0x302b2c);
  for(const material of [skin,shirt,trim,pants,boot,iris,glow,hair]){
    material.userData.heroSurface=player;
    material.userData.boundedSphereDetail=player&&isSatan;
  }
  if(player){skin.map=null;skin.roughness=.58;shirt.roughness=.86;pants.roughness=.82;boot.roughness=.48;}
  const torso=new THREE.Group();torso.position.y=1.76;group.add(torso);
  if(faction==='satan'||faction==='jc'){
    const profile=[[0,-.47],[.29,-.47],[.35,-.39],[.37,-.22],[.38,.04],[.42,.26],[.38,.39],[.26,.49],[0,.49]].map(([r,y])=>new THREE.Vector2(r,y));
    const hoodie=new THREE.Mesh(new THREE.LatheGeometry(profile,player?40:20),shirt);hoodie.scale.z=.66;hoodie.name=faction==='jc'?'JC tailored ivory hoodie':'Satan tailored black hoodie';hoodie.castShadow=hoodie.receiveShadow=true;torso.add(hoodie);
  }else orb(torso,shirt,[0,.06,0],[.39,.53,.23]);orb(torso,player?shirt:faction==='satan'?shirt:trim,[0,.48,0],[.2,.08,.21]);
  // Raised waist belt and a compact chest insignia give factions a readable silhouette.
  const belt=new THREE.Mesh(new THREE.TorusGeometry(.35,player?.028:.045,8,32),player?shirt:faction==='satan'?shirt:trim);belt.position.set(0,-.37,0);belt.rotation.x=Math.PI/2;torso.add(belt);
  if(faction!=='jc'&&faction!=='satan')orb(torso,glow,[0,.11,.236],[.075,.11,.035]);
  const head=new THREE.Group();head.position.set(0,.79,0);torso.add(head);
  orb(head,skin,[0,0,0],[.245,.29,.235]);if(faction!=='satan')orb(head,hair,[0,.205,-.025],[.25,.115,.24]);
  if(faction==='satan'){
    const goatee=orb(head,hair,[0,-.205,.186],[.083,.105,.057]);goatee.name='Satan pointed black goatee';
    const moustache=orb(head,hair,[0,-.095,.229],[.087,.025,.018]);moustache.name='Satan black moustache';
    orb(head,skin,[0,-.025,.233],[.043,.075,.055]).name='Satan sculpted nose';
    for(const side of [-1,1]){
      orb(head,skin,[side*.235,-.015,0],[.045,.085,.035]).name='Satan ear';
      const brow=orb(head,hair,[side*.085,.075,.215],[.066,.014,.021]);brow.rotation.z=side*.12;brow.name='Satan black eyebrow';
    }
    orb(head,mat(0x511418,.9),[0,-.135,.229],[.063,.012,.018]).name='Satan mouth';
  }
  const flightHair=[],flightGarments=[];
  if(faction==='jc'){
    hair.color.setHex(0x493529);
    // The emailed likeness has its hood folded behind the neck, with long
    // exposed hair rather than the earlier white hood wrapped around the face.
    const hood=orb(torso,shirt,[0,.44,-.19],[.29,.12,.18]);hood.name='JC folded down hood';flightGarments.push({mesh:hood,phase:.2,amplitude:.045});
    orb(head,hair,[0,-.08,-.18],[.25,.36,.10]).name='JC long back hair';
    for(const side of [-1,1])for(let lock=0;lock<4;lock++){
      const curl=orb(head,hair,[side*(.18+lock*.017),-.08-lock*.055,.035-lock*.04],[.047,.27,.063]);
      curl.rotation.z=side*(.08+lock*.018);curl.name='JC long wavy hair';flightHair.push({mesh:curl,base:curl.rotation.clone(),phase:(side+1)*1.7+lock*.73});
    }
  }
  for(const x of [-.088,.088])orb(head,iris,[x,.015,.213],[.026,.025,.012]);
  if(player&&faction==='jc'){
    orb(head,skin,[0,-.025,.233],[.041,.073,.052]).name='JC sculpted nose';
    orb(head,hair,[0,-.185,.18],[.135,.105,.064]).name='JC sculpted beard';
    orb(head,hair,[0,-.09,.23],[.085,.023,.017]).name='JC moustache';
    for(const side of [-1,1]){
      orb(head,skin,[side*.235,-.015,0],[.04,.08,.035]).name='JC ear';
      const brow=orb(head,hair,[side*.088,.075,.217],[.065,.013,.018]);brow.rotation.z=side*.08;
    }
  }
  // Shoulders, articulated arms, fingers, and hands.
  const arms=[],legs=[];
  for(const side of [-1,1]){
    const arm=new THREE.Group();arm.position.set(side*.43,.39,0);torso.add(arm);arm.name=side>0?'right shoulder':'left shoulder';
    orb(arm,player?shirt:faction==='satan'?shirt:trim,[0,-.015,0],[.175,.205,.175]);segment(arm,shirt,cyl,[0,-.32,0]);
    const elbow=new THREE.Group();elbow.position.y=-.62;arm.add(elbow);elbow.name=side>0?'right elbow':'left elbow';orb(elbow,player?shirt:faction==='satan'?shirt:skin,[0,-.02,0],[.115,.12,.115]);segment(elbow,shirt,smallCyl,[0,-.27,0]);
    const hand=new THREE.Group();hand.position.y=-.57;elbow.add(hand);hand.name=side>0?'right weapon grip':'left support grip';orb(hand,skin,[0,0,.025],[.12,.13,.105]);
    if(player){
      for(let finger=0;finger<4;finger++)orb(hand,skin,[(finger-1.5)*.045,-.125,.045],[.024,.085-finger*.006,.027]).name='Articulated hand finger';
      const thumb=orb(hand,skin,[side*.105,-.045,.075],[.036,.075,.035]);thumb.rotation.z=side*.4;
      orb(elbow,shirt,[0,-.48,0],[.111,.055,.111]).name='Ribbed sleeve cuff';
    }
    arms.push({arm,elbow,hand,side});
    const leg=new THREE.Group();leg.position.set(side*.2,1.42,0);group.add(leg);leg.name=side>0?'right leg':'left leg';orb(leg,player?pants:faction==='satan'?pants:trim,[0,0,0],[.18,.17,.19]);const thigh=segment(leg,pants,cyl,[0,-.39,0]);if(player)thigh.scale.set(1.23,1.23,1.3);
    const knee=new THREE.Group();knee.position.y=-.74;leg.add(knee);orb(knee,pants,[0,0,0],[.13,.14,.14]);const shin=segment(knee,pants,smallCyl,[0,-.28,0]);if(player)shin.scale.set(1.15,1.14,1.15);
    orb(knee,boot,[0,-.57,.10],[.16,.1,.25]);legs.push({leg,knee,side});
  }
  if(faction==='satan'){
    const detail=(parent,name,size,position,material=shirt)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size),material);mesh.name=name;mesh.position.set(...position);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;};
    const hood=new THREE.Mesh(new THREE.TorusGeometry(.225,.075,8,24,Math.PI*1.65),shirt);hood.name='Satan folded hood';hood.rotation.set(Math.PI/2,0,Math.PI*.175);hood.position.set(0,.47,-.045);torso.add(hood);
    detail(torso,'Satan kangaroo pocket',[.44,.19,.04],[0,-.19,.245]);
    detail(torso,'Satan red zipper seam',[.009,.58,.012],[0,.04,.26],trim);
    for(const side of [-1,1]){
      const cord=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.25,6),shirt);cord.position.set(side*.095,.28,.26);cord.name='Satan hoodie drawstring';torso.add(cord);
      detail(torso,'Satan red drawstring tip',[.013,.045,.013],[side*.095,.145,.26],trim);
    }
    for(const {elbow,side} of arms){detail(elbow,'Satan sleeve red piping',[.008,.43,.012],[side*.105,-.25,.075],trim);orb(elbow,shirt,[0,-.49,0],[.115,.06,.112]).name='Satan ribbed cuff';}
    for(const {leg,knee,side} of legs){
      detail(leg,'Satan cargo pocket',[.11,.21,.18],[side*.16,-.30,.015],pants);
      detail(leg,'Satan red trouser seam',[.009,.50,.012],[side*.158,-.37,.055],trim);
      detail(knee,'Satan sneaker sole',[.32,.055,.47],[0,-.65,.10],boot);
      for(let i=0;i<3;i++)detail(knee,'Satan sneaker lace',[.16,.009,.012],[0,-.52+i*.025,.28-i*.035],hair);
    }
    skin.roughness=.72;shirt.roughness=.9;pants.roughness=.92;
  }
  if(faction==='jc'){
    // Readable geometry from every angle: a real hoodie pocket, drawstrings,
    // subtle seam and cross insignias, rather than a camera-facing body plane.
    const detail=(parent,w,h,d,x,y,z,material=shirt)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);parent.add(m);return m;};
    detail(torso,.43,.17,.045,0,-.17,.22);
    const chain=new THREE.Mesh(new THREE.TorusGeometry(.165,.008,8,32,Math.PI),trim);chain.rotation.z=Math.PI;chain.position.set(0,.36,.27);chain.name='JC gold necklace';torso.add(chain);
    for(const x of [-.095,.095]){const cord=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,.24,5),trim);cord.name='JC hoodie drawstring';cord.position.set(x,.28,.25);torso.add(cord);flightGarments.push({mesh:cord,phase:x>0?1.2:0,amplitude:.12});}
    detail(torso,.018,.09,.018,0,.14,.28,trim);detail(torso,.065,.017,.018,0,.16,.285,trim);
    if(player&&globalThis.document?.createElement){
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const context=canvas.getContext?.('2d');
      if(context?.fillText){
        context.clearRect(0,0,512,256);context.fillStyle='#161719';context.textAlign='center';context.textBaseline='middle';context.font='900 100px Arial, sans-serif';context.fillText('HOLY',256,72);context.fillText('SHIT',256,178);
        const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
        const material=new THREE.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2});
        const label=new THREE.Mesh(new THREE.PlaneGeometry(.40,.23),material);label.position.set(0,.10,.276);label.name='JC HOLY SHIT hoodie lettering';torso.add(label);group.userData.ownedCharacterTextures=[map];
      }
    }
    for(const {knee} of legs){detail(knee,.024,.11,.015,0,-.55,.346,trim);detail(knee,.075,.022,.015,0,-.53,.35,trim);}
    const halo=new THREE.Mesh(new THREE.TorusGeometry(.29,.018,5,24),glow);halo.position.set(0,.49,0);halo.rotation.x=Math.PI/2;head.add(halo);
  }
  if(faction==='angel'){
    const halo=new THREE.Mesh(new THREE.TorusGeometry(.25,.035,6,20),glow);halo.position.set(0,3.02,0);halo.rotation.x=Math.PI/2;group.add(halo);
    for(const side of [-1,1]){const wing=orb(group,mat(0xfff6e3),[side*.48,1.98,-.16],[.23,.67,.09]);wing.rotation.z=side*-.42;}
  }
  if(faction==='demon')for(const side of [-1,1]){const horn=segment(head,trim,new THREE.ConeGeometry(.085,.32,7),[side*.16,.28,-.04]);horn.rotation.z=side*-.34;}
  if(faction==='authority'){const cap=orb(head,trim,[0,.24,0],[.27,.09,.25]);cap.material=trim;}
  const poses=Array.from({length:67},(_,i)=>({arm:[0,0],elbow:[0,0],body:0,lean:0,spread:0}));
  // 0–13 miracles and interaction gestures.
  [[-.15,-.15],[.15,.15],[-1.08,-.82],[1.12,1.12],[-.55,-.45],[1.85,-1.85],[-1.55,1.55],[-.8,-.8],[2.35,2.35],[-.45,.8],[1.35,-1.2],[.72,.72],[-1.2,1.2],[2.65,2.65]].forEach((a,i)=>{poses[i].arm=a;poses[i].elbow=i===5?[-.5,-.5]:[0,0];poses[i].body=[0,0,.06,-.06,0,.08,-.05,0,.03,0,0,0,.04,.1][i];});
  // 14–21 hover, strafe, glide, rise, dive, cruise, and braking.
  const flight=[[0,0],[.18,-.12],[-.12,.18],[.04,-.04],[-.08,-.08],[-2.1,-2.1],[0,0],[.45,.45]];
  const flightSpread=[1.45,1.25,1.25,1.5,1.25,.35,Math.PI/2,.78];
  flight.forEach((a,i)=>{poses[14+i].arm=a;poses[14+i].spread=flightSpread[i];poses[14+i].elbow=i===5?[-.8,-.8]:i===7?[-1.05,-1.05]:[.05,.05];poses[14+i].body=i===4?.48:i===5?-.12:0;poses[14+i].lean=i===1?-.24:i===2?.24:0;});
  // Align the whole body with travel and keep the ascent spine straight.
  for(const i of [15,16,20])poses[i].arm=[-Math.PI,-Math.PI];
  poses[18]={arm:[-.08,-.08],elbow:[0,0],body:0,lean:0,spread:1.25};
  poses[22]={arm:[.12,.12],elbow:[-.2,-.2],body:.05,lean:0,spread:1.2};
  if(faction==='jc'){
   // Relaxed upright flight; broad arm spreads remain deliberate bank/glide poses.
   poses[14].spread=.32;poses[14].elbow=[-.10,-.10];
   poses[18].spread=.28;poses[22].spread=.38;
  }
  // All weapon atlas indices have articulated equivalents; arms aim independently
  // while the legs retain locomotion and the actual equipment stays in the hand.
  for(let i=39;i<=54;i++)poses[i]={arm:[-.65,-1.25],elbow:[-.8,-.45],body:0,lean:0};
  for(const i of [41,42,43,44,47,48,49,50])poses[i]={arm:[-.45,-1.0],elbow:[-.6,-.65],body:0,lean:0};
  poses[45]={arm:[-.3,-1.7],elbow:[-.45,-.7],body:0,lean:0};poses[46]={arm:[-.4,-2.05],elbow:[-.4,-.25],body:0,lean:0};
  // Additional generated rig poses: guard, windup, thrust, sweep, recoil,
  // follow-through, recover, crouch aim, hit stagger, kneel, dodge and cast.
  const combatRows=[[-1.3,-1.3,-.06],[-.5,-2.1,-.18],[-.7,-1.6,.10],[-1.1,.4,.24],[-.9,-1.4,-.08],[-.5,-.25,.16],[-.55,-.8,0],[-1.15,-1.3,.10],[.35,.6,-.25],[-.8,-.8,.3],[.9,-.5,.22],[-2.2,-2.2,0]];
  combatRows.forEach(([left,right,body],i)=>{poses[55+i]={arm:[left,right],elbow:[-.65,-.55],body,lean:i===10?.45:0};});
  const combat={active:false,weapon:'sidearm',target:new THREE.Vector3(),grip:new THREE.Vector3(),now:0,attackStarted:-Infinity};
  const down=new THREE.Vector3(0,-1,0),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),shoulder=new THREE.Vector3(),elbowPoint=new THREE.Vector3(),localTarget=new THREE.Vector3(),support=new THREE.Vector3(),pole=new THREE.Vector3(),parentQ=new THREE.Quaternion(),boneQ=new THREE.Quaternion();
  function pointBone(bone,point){bone.getWorldPosition(a);b.copy(point).sub(a).normalize();bone.parent.getWorldQuaternion(parentQ).invert();boneQ.setFromUnitVectors(down,b);bone.quaternion.copy(parentQ).multiply(boneQ);bone.updateWorldMatrix(false,true);}
  function solveArm(chain,goal){
   chain.arm.getWorldPosition(a);shoulder.copy(a);const axis=b.copy(goal).sub(shoulder),distance=THREE.MathUtils.clamp(axis.length(),.05,1.185);axis.normalize();
   pole.set(chain.side*.7,-.8,-.35).transformDirection(group.matrixWorld);pole.addScaledVector(axis,-pole.dot(axis));
   // At vertical aim angles the preferred elbow plane can collapse onto the
   // arm axis. Pick a stable perpendicular in that singular case so the elbow
   // does not snap or produce a degenerate bone rotation.
   if(pole.lengthSq()<1e-6){pole.set(Math.abs(axis.y)<.9?0:1,Math.abs(axis.y)<.9?1:0,0);pole.addScaledVector(axis,-pole.dot(axis));}
   pole.normalize();
   const along=(.62*.62-.57*.57+distance*distance)/(2*distance),bend=Math.sqrt(Math.max(0,.62*.62-along*along));
   elbowPoint.copy(shoulder).addScaledVector(axis,along).addScaledVector(pole,bend);pointBone(chain.arm,elbowPoint);pointBone(chain.elbow,goal);
  }
  const paint={skin,hoodie:shirt,trim,pants,hair,shoes:boot};
  const flightPoseState={pitch:0,bank:0,heading:0,active:false,poseArm:[0,0],poseElbow:[0,0],poseBody:0,poseLean:0,poseSpread:0,poseReady:false,poseBlending:false,poseTime:0},flightTarget={};
  const api={paint,
   setFlightMotion({flying=false,dt=1/60,...motion}={}){
    if(!flying){flightPoseState.active=false;flightPoseState.pitch=flightPoseState.bank=flightPoseState.heading=0;for(const {leg} of legs)leg.rotation.z=0;delete group.userData.flightAttitude;return;}
    const target=flightAttitude(motion,flightTarget);
    const fastCruise=group.userData.lastPose===20&&!motion.braking&&!motion.diving&&Math.abs(motion.lateral||0)<.25;
    const blend=1-Math.exp(-(fastCruise?14:8)*Math.max(0,Math.min(.1,dt)));
    // JC's modeled front is +Z. Tip the chest down and turn the body in
    // world space so the head and extended hands lead along the flight path.
    const jcFlight=faction==='jc';
    const desiredPitch=jcFlight?-target.pitch:target.pitch;
    const desiredHeading=jcFlight?Math.PI-target.heading:-target.heading-(motion.yaw||0);
    if(!flightPoseState.active){
     flightPoseState.pitch=group.rotation.x;
     flightPoseState.bank=group.rotation.z;
     flightPoseState.heading=jcFlight?desiredHeading:group.rotation.y;
     flightPoseState.active=true;
    }
    flightPoseState.pitch+=(desiredPitch-flightPoseState.pitch)*blend;
    flightPoseState.bank+=(target.bank-flightPoseState.bank)*blend;
    flightPoseState.heading+=Math.atan2(Math.sin(desiredHeading-flightPoseState.heading),Math.cos(desiredHeading-flightPoseState.heading))*blend;
    group.rotation.x=flightPoseState.pitch;group.rotation.y=flightPoseState.heading;group.rotation.z=flightPoseState.bank;
    for(const {leg,knee,side} of legs){
     if(faction==='jc'&&group.userData.lastPose===20&&!motion.braking){
      leg.rotation.set(0,0,0);knee.rotation.set(0,0,0);continue;
     }
     leg.rotation.x=-.035;leg.rotation.z=side*(motion.braking?.10:.025);knee.rotation.x=target.knee;}
    group.userData.flightAttitude={pitch:flightPoseState.pitch,bank:flightPoseState.bank};
   },
   setSurfaceFrame(frame,options){return installCharacterSurfaceMask(group).setFrame(frame,options);},
   clearSurfaceFrame(){group.userData.surfaceMask?.clear();},
   setWeaponAim(point,{weapon='sidearm',now=0,speed=0,gripPoint=null}={}){
    if(!point){combat.active=false;return;}
    combat.active=true;combat.weapon=weapon;combat.now=now;combat.target.copy(point);group.updateWorldMatrix(true,true);
    if(gripPoint)combat.grip.copy(gripPoint);
    else{
     localTarget.copy(point);group.worldToLocal(localTarget);localTarget.sub(c.set(.43,2.15,0)).normalize();
     const elapsed=now-combat.attackStarted,duration=weapon==='pitchfork'?480:weapon==='sidearm'?180:350,t=THREE.MathUtils.clamp(elapsed/duration,0,1),pulse=elapsed>=0&&elapsed<duration?Math.sin(t*Math.PI):0;
     const thrust=elapsed<0||elapsed>=duration?0:t<.28?-.15*combatEase(t/.28):t<.64?THREE.MathUtils.lerp(-.15,.12,combatEase((t-.28)/.36)):THREE.MathUtils.lerp(.12,0,combatEase((t-.64)/.36));
     const sweep=['sword','peterSword','edenSword','rod'].includes(weapon)&&elapsed>=0&&elapsed<duration?Math.sin(t*Math.PI*2)*.26:0;
     combat.grip.set(.43+sweep,2.15+(weapon==='sling'?pulse*.22:0),0).addScaledVector(localTarget,.82+(weapon==='sidearm'?-.09*pulse:thrust));group.localToWorld(combat.grip);
    }
    solveArm(arms[1],combat.grip);support.copy(combat.target).sub(combat.grip).normalize().multiplyScalar(weapon==='pitchfork'||weapon==='rod'?.28:.10).add(combat.grip);solveArm(arms[0],support);group.userData.weapon=weapon;
   },
   getWeaponGripWorld(out=new THREE.Vector3()){group.updateWorldMatrix(true,true);return arms[1].hand.getWorldPosition(out);},
   clearWeaponAim(){combat.active=false;},
   attackWeapon(now=0,weapon=combat.weapon){combat.attackStarted=now;combat.weapon=weapon;},
   setPaint(region,color){const material=paint[region];if(!material)return false;material.color.set(color);material.needsUpdate=true;return true;},setPose(index=0,gait=0,speed=0,now=0,flying=false){
    const targetPose=poses[index]||poses[0],airborne=flying&&index>=14&&index<=22;
    if(!flightPoseState.poseReady||(!airborne&&!flightPoseState.poseBlending)){
     flightPoseState.poseArm[0]=targetPose.arm[0];flightPoseState.poseArm[1]=targetPose.arm[1];flightPoseState.poseElbow[0]=targetPose.elbow[0];flightPoseState.poseElbow[1]=targetPose.elbow[1];
     flightPoseState.poseBody=targetPose.body;flightPoseState.poseLean=targetPose.lean;flightPoseState.poseSpread=targetPose.spread;flightPoseState.poseReady=true;
    }else{
     const dt=flightPoseState.poseTime?THREE.MathUtils.clamp((now-flightPoseState.poseTime)/1000,0,.1):1/60,blend=1-Math.exp(-13*dt);
     for(let side=0;side<2;side++){flightPoseState.poseArm[side]+=(targetPose.arm[side]-flightPoseState.poseArm[side])*blend;flightPoseState.poseElbow[side]+=(targetPose.elbow[side]-flightPoseState.poseElbow[side])*blend;}
     flightPoseState.poseBody+=(targetPose.body-flightPoseState.poseBody)*blend;flightPoseState.poseLean+=(targetPose.lean-flightPoseState.poseLean)*blend;flightPoseState.poseSpread+=(targetPose.spread-flightPoseState.poseSpread)*blend;
     flightPoseState.poseBlending=airborne||Math.abs(targetPose.body-flightPoseState.poseBody)+Math.abs(targetPose.lean-flightPoseState.poseLean)+Math.abs(targetPose.arm[0]-flightPoseState.poseArm[0])+Math.abs(targetPose.arm[1]-flightPoseState.poseArm[1])>.012;
    }
    flightPoseState.poseTime=now;
    const pose=flightPoseState.poseBlending?{arm:flightPoseState.poseArm,elbow:flightPoseState.poseElbow,body:flightPoseState.poseBody,lean:flightPoseState.poseLean,spread:flightPoseState.poseSpread}:targetPose,step=(index>=31&&index<=38)?1:index>=23&&index<=30?.66:index>=39&&speed>.2?Math.min(1,speed/8):0;
    gait=gait/8*Math.PI*2;
    const stride=step?Math.sin(gait):0;torso.position.y=1.76+(isSatan?Math.sin(now*.002+gait)*.012:0);torso.rotation.z=pose.body+pose.lean+stride*(isSatan?.055:.04);torso.rotation.x=flying?0:Math.sin(gait)*step*.025+(index===62?.2:index===63?-.24:index===64?.35:0);torso.rotation.y=isSatan?stride*(step?.045:.012):0;head.rotation.y=isSatan?(step?Math.sin(gait+Math.PI/2)*.035:Math.sin(now*.0011)*.025):0;
    const armsForward=faction==='jc'&&airborne&&(index===20||((index===15||index===16)&&speed>=24));
    group.rotation.x=airborne&&[15,16,17,20].includes(index)?(faction==='jc'?1:-1)*Math.PI/2:airborne&&index===19?-Math.PI:0;
    for(const {arm,elbow,side} of arms){
     if(armsForward){
      arm.rotation.set(-Math.PI,0,side*.08);
      elbow.rotation.set(0,0,0);
      continue;
     }
     const swing=step?Math.sin(gait+(side>0?Math.PI:0))*(isSatan?.72:.56):0;arm.rotation.set((pose.arm[side>0?1:0]||0)+swing,0,side*((pose.spread||0)+(pose.lean||0)*.4));elbow.rotation.set((pose.elbow[side>0?1:0]||0)+(step?(isSatan?-.18:-.14):0),0,0);}
    for(const {leg,knee,side} of legs){const swing=step?Math.sin(gait+(side>0?Math.PI:0))*(index>=31&&index<=38?.78:isSatan?.64:.48):0;leg.rotation.x=swing+(index===19?-.36:index===21?-.1:0);knee.rotation.x=index===21?.62:index===62||index===64?1.1:step?Math.max(0,Math.sin(gait+(side>0?Math.PI:0)))*(isSatan?.72:.62):index===19?.8:0;}
    group.rotation.z=airborne&&[18,20].includes(index)?0:THREE.MathUtils.lerp(group.rotation.z,pose.lean*.22,.3);
    const wind=airborne?THREE.MathUtils.clamp((speed-12)/900,0,1):0;
    torso.rotation.z+=airborne?Math.sin(now*.008)*wind*.018:0;
    for(const item of flightHair){item.mesh.rotation.x=item.base.x-wind*.18+Math.sin(now*(.004+wind*.009)+item.phase)*wind*.10;item.mesh.rotation.z=item.base.z+Math.sin(now*(.005+wind*.01)+item.phase)*wind*.11;}
    for(const item of flightGarments){item.mesh.rotation.x=Math.sin(now*(.005+wind*.01)+item.phase)*wind*item.amplitude;item.mesh.rotation.z=Math.sin(now*(.004+wind*.008)+item.phase)*wind*item.amplitude*.7;}
    if(combat.active)api.setWeaponAim(combat.target,{weapon:combat.weapon,now,speed});
    group.userData.lastPose=index;group.userData.lastSpeed=speed;group.userData.lastUpdated=now;
  }};
  group.userData.character=api;group.userData.dispose=()=>{group.userData.surfaceMask?.dispose();for(const texture of group.userData.ownedCharacterTextures||[])texture.dispose();const owned=new Set(group.userData.disposeOwnedMaterials||[]);group.traverse(o=>{if(o.isMesh){sharedGeometry.has(o.geometry)?null:o.geometry.dispose();if(o.material)owned.add(o.material);}});owned.forEach(m=>m.dispose());};
  return group;
}
