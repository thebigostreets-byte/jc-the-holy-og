import {NPC_POWERS,npcIndividual,grantNpcPower,chooseNpcPower,applyNpcPower} from './npc-empowerment.js';
import * as THREE from './three.module.js';
import {createGroqCrowdPlanner} from './groq-crowd-planner.js';
import {createPopulation,chooseDecision,householdForSlot} from './npc-population.js?v=243';
import {createNpcMemoryStore} from './npc-memory.js?v=244-detailed-prayers';
import {shouldUpdateNpc,npcStepSeconds,selectNpcRelocations,npcCanRelocate,findNpcRelocationSpot,isNpcInteractionTarget} from './npc-simulation.js?v=225';
import {avatarFor} from './npc-avatars.js?v=city-identity-and-walk-roster-3';
import {directConversationObservation} from './npc-perception.js?v=232';
import {createNpcRumor} from './npc-rumors.js?v=1';
import {createHelpRequest,canResolveHelpRequest,isNpcInjured} from './npc-help-requests.js?v=244-detailed-prayers';
import {createPrayerLocator} from './prayer-locator.js?v=276';
import {createAtlasBatch,installAtlasMaterial,writeAtlasFrame} from './image-cutout-engine.js?v=1';
import {npcEvidencePressure} from './npc-mind.js';
import {createWantedState,recordWitnessedPlayerCrime,updateWantedState,wantedLabel} from './npc-law-response.js?v=1';

export const npcSpriteAssets=Object.freeze({
  civilian:['civilian-01.webp','civilian-02.webp','civilian-03.webp','civilian-04.webp','civilian-05.webp','civilian-06.webp','civilian-07.webp','civilian-08.webp'],
  authority:['authority-01.webp','authority-02.webp','authority-03.webp','authority-04.webp','authority-05.webp','authority-06.webp','authority-07.webp','authority-08.webp'],
  angel:['angel-01.webp','angel-02.webp','angel-03.webp','angel-04.webp'],
  demon:['demon-01.webp','demon-02.webp','demon-03.webp','demon-04.webp']
});
export function npcSpriteVariant(faction,avatar){const file=String(avatar||'').replace(/\.(?:png|webp)$/,'');return Math.max(0,(npcSpriteAssets[faction]||[]).findIndex(path=>path.startsWith(`${file}.`)));}
export function npcAtlasFrame(faction,variant,{moving=false,gaitFrame=0,variantsPerFaction=8}={}){const factionIndex=Math.max(0,['civilian','authority','angel','demon'].indexOf(faction)),identity=Math.max(0,Math.min(variantsPerFaction-1,Math.trunc(variant)||0));return moving?(gaitFrame*variantsPerFaction+identity)*4+factionIndex:identity*4+factionIndex;}
export function resolveNpcCount(count,{mobile=false}={}){const fallback=mobile?180:500,maximum=mobile?240:625,requested=Number.isFinite(Number(count))?Math.round(Number(count)):fallback;return Math.max(1,Math.min(maximum,requested||fallback));}

function chooseOpen(x,z,isSafe,isRoadway=()=>false) {
  if (isSafe(x,z,2)&&!isRoadway(x,z)) return [x,z];
  for (let radius=5;radius<=32;radius+=5) for(let n=0;n<12;n++) {
    const a=n*Math.PI/6,px=x+Math.cos(a)*radius,pz=z+Math.sin(a)*radius;
    if(isSafe(px,pz,2)&&!isRoadway(px,pz)) return [px,pz];
  }
  return [x,z];
}

export function configureNpcAtlasMaterial(material,columns,rows) {
  return installAtlasMaterial(material,{columns,rows,attribute:'jcAtlasCell',key:'jc-npc-photo'});
}

export function createNpcAtlasBatch({texture,material,columns,rows,capacity,name,directions=8,gaitFrames=1,cellAspect=null}) {
  // Atlas cells include the transparent padding around the whole person. Match
  // their pixel aspect instead of compressing a square cell into a thin plane.
  const aspect=cellAspect??(texture.image?.width&&texture.image?.height?(texture.image.width/columns)/(texture.image.height/rows):gaitFrames===2?1230/1278:1);
  const mesh=createAtlasBatch({texture,material,columns,rows,capacity,width:3.25*aspect,height:3.25,name,attribute:'jcAtlasCell',kind:'npc'});
  const oldGeometry=mesh.geometry,geometry=new THREE.PlaneGeometry(3.25*aspect,3.25,4,8);
  geometry.setAttribute('jcAtlasCell',oldGeometry.getAttribute('jcAtlasCell'));oldGeometry.dispose();mesh.geometry=geometry;
  const poses=new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4);poses.setUsage(THREE.DynamicDrawUsage);geometry.setAttribute('jcNpcPose',poses);
  const install=material.onBeforeCompile,cacheKey=material.customProgramCacheKey();
  material.onBeforeCompile=shader=>{
    install(shader);
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 jcNpcPose;').replace('#include <begin_vertex>',`#include <begin_vertex>
      float jcLeg=1.0-smoothstep(0.35,0.43,uv.y);
      float jcSide=uv.x<0.5?-1.0:1.0;
      float jcStep=sin(jcNpcPose.x+jcSide*1.5707963)*jcNpcPose.y;
      transformed.x+=jcLeg*jcStep*0.055;
      transformed.y+=jcLeg*abs(jcStep)*0.035;
      float jcArm=smoothstep(0.22,0.38,abs(uv.x-0.5))*smoothstep(0.38,0.47,uv.y)*(1.0-smoothstep(0.68,0.76,uv.y));
      transformed.y+=jcArm*(jcStep*0.055+(jcNpcPose.z==1.0?0.13+0.045*sin(jcNpcPose.x):jcNpcPose.z==2.0?0.14:0.0));
      transformed.x+=jcArm*jcSide*(jcNpcPose.z==1.0?0.055:0.0);
      float jcUpper=smoothstep(0.36,0.85,uv.y);
      transformed.x+=jcUpper*jcNpcPose.w*(jcNpcPose.z==2.0?0.07:0.025)*jcNpcPose.y;
      transformed.y-=jcUpper*(jcNpcPose.z<0.0?0.16:jcNpcPose.z==3.0?0.06:0.0);
      transformed.y-=jcUpper*(jcNpcPose.z==5.0?0.42:jcNpcPose.z==8.0?0.21:0.0);
      transformed.y+=jcArm*(jcNpcPose.z==4.0?0.32:jcNpcPose.z==6.0?0.24:jcNpcPose.z==7.0?0.16*sin(jcNpcPose.x*2.0):0.0);
      transformed.x+=jcUpper*(jcNpcPose.z==7.0?0.10*sin(jcNpcPose.x*2.0):0.0);
    `);
  };
  material.customProgramCacheKey=()=>`${cacheKey}:articulated-photo-v1`;
  mesh.userData.photoAtlas.poses=poses;
  mesh.userData.photoAtlas.atlasCells=mesh.userData.photoAtlas.cells;mesh.userData.photoAtlas.directions=directions;mesh.userData.photoAtlas.gaitFrames=gaitFrames;
  return mesh;
}

export function rebuildNpcPhotoBatches({npcs,batches,cameraPosition,centerPosition=null,maxDistance=Infinity,now=null}) {
  const counts=new Uint16Array(2),dummy=new THREE.Object3D(),maxDistanceSq=maxDistance*maxDistance;
  for(const npc of npcs){
    if(!npc.sprite||npc.volumeVisible||npc.inVehicle)continue;
    if(centerPosition){const dx=npc.position.x-centerPosition.x,dz=npc.position.z-centerPosition.z;if(dx*dx+dz*dz>maxDistanceSq)continue;}
    const angle=Math.atan2(cameraPosition.x-npc.position.x,cameraPosition.z-npc.position.z);
    const batchIndex=npc.moving?1:0,batch=batches[batchIndex],atlasInfo=batch.userData.photoAtlas;
    const gaitFrames=atlasInfo.gaitFrames||1,gaitFrame=gaitFrames>1?Math.floor((((npc.gait/(Math.PI*2))%1)+1)%1*gaitFrames):0;
    const frame=npcAtlasFrame(npc.faction,npc.spriteVariant,{moving:batchIndex===1,gaitFrame,variantsPerFaction:atlasInfo.rows*atlasInfo.columns/(4*gaitFrames)});
    const index=counts[batchIndex]++;
    writeAtlasFrame(batch,index,frame);
    const screenDirection=Math.sin((npc.sprite.rotation?.y||0)-angle),gesture=npc.state==='injured'||npc.health<45?-1:npc.state==='socializing'||npc.state==='respond'?1:npc.state==='fear'||npc.state==='retreat'?2:npc.state==='working'?3:now<(npc.powerPoseUntil||0)?4:npc.state==='first-aid'||npc.state==='praying'?5:npc.state==='photographing'||npc.state==='recording'?6:npc.state==='dancing'?7:npc.state==='stunned'?8:0;
    atlasInfo.poses?.setXYZW(index,(npc.gait||0)+(npc.moving?0:(now||0)*.0015),npc.moving?gesture===2?1.4:1:gesture>=4?1:0,gesture,screenDirection);
    let position=npc.position;
    if(Number.isFinite(now)){
      const elapsed=Math.max(0,Math.min(.15,(now-(npc.lastPhotoAt??now-50))/1000)),blend=1-Math.exp(-18*elapsed);
      npc.photoPosition ||= npc.position.clone();if(npc.photoPosition.distanceToSquared(npc.position)>144)npc.photoPosition.copy(npc.position);else npc.photoPosition.lerp(npc.position,blend);position=npc.photoPosition;npc.lastPhotoAt=now;
      const facing=screenDirection<-.25?-1:screenDirection>.25?1:(npc.photoFacing||1);npc.photoFacing=facing;npc.photoScale??=facing;npc.photoScale+=(facing-npc.photoScale)*blend;
    }
    const stride=npc.moving?Math.sin(npc.gait):0;dummy.position.set(position.x,position.y+.075+Math.abs(stride)*.055,position.z);dummy.rotation.set(0,angle,npc.collapse?Math.PI/2:stride*.025);const crouching=gesture===5||gesture===8;dummy.scale.set(npc.photoScale??1,crouching?.76:1,1);if(crouching)dummy.position.y-=.38;if(gesture===7)dummy.rotation.z+=Math.sin((now||0)*.006)*.12;dummy.updateMatrix();batch.setMatrixAt(index,dummy.matrix);
  }
  for(let i=0;i<2;i++){const batch=batches[i],cells=batch.userData.photoAtlas.cells||batch.userData.photoAtlas.atlasCells;batch.count=counts[i];if(counts[i]){batch.instanceMatrix.needsUpdate=true;if(cells)cells.needsUpdate=true;if(batch.userData.photoAtlas.poses)batch.userData.photoAtlas.poses.needsUpdate=true;}}
  return counts;
}

export function createNpcSystem({scene,player,groundAt,isSafe,isRoadway=()=>false,canRelocate=()=>true,onReport,onPower=()=>{},onWantedChange=()=>{},onHelpCallout=()=>{},onDeath=()=>{},onPlayerHit=detail=>globalThis.JC_NPC_PLAYER_HIT?.(detail),count=500,camera,getInfluencer=()=>'jesus',getCityBalance=()=>50,vehicleAt=()=>null,onVehicleHit=()=>{},canSee=()=>true,getScentSources=()=>[]}) {
  const root=new THREE.Group();root.name='JC responsive photographic crowd';scene.add(root);
  root.visible=true;
  const npcs=[];
  const projectileGeo=new THREE.SphereGeometry(.16,6,4),projectileMat=new THREE.MeshBasicMaterial({color:0xffdc8b}),projectileMesh=new THREE.InstancedMesh(projectileGeo,projectileMat,24),shots=[],shotDummy=new THREE.Object3D();projectileMesh.count=0;projectileMesh.frustumCulled=false;root.add(projectileMesh);let nextCombatAt=0,combatCursor=0;
  const memoryStore=createNpcMemoryStore();
  globalThis.addEventListener?.('pagehide',memoryStore.flush);
  const scentedNpcs=new Set();
  let scentCursor=0,nextScentScan=0;
  const population=createPopulation();let lastMemorySave=0,lastSocialUpdate=0,socialCursor=0;
  const mobile=!!globalThis.matchMedia?.('(pointer:coarse), (max-width:800px)').matches;
  const size=resolveNpcCount(count,{mobile});
  const variantsPerFaction=Math.max(...Object.values(npcSpriteAssets).map(assets=>assets.length)),walkGaitFrames=8;
  const createIdentityAtlas=gaitFrames=>{
    if(!globalThis.document)return new THREE.Texture();
    // Cell size controls memory independently of the simulated crowd count.
    // Preserve every identity and all eight poses with smaller mobile cells.
    const cellWidth=mobile||globalThis.JC_LOW_GPU?64:128,cellHeight=cellWidth*1.5,columns=gaitFrames>1?8:4,rows=Math.ceil(4*variantsPerFaction*gaitFrames/columns),canvas=document.createElement('canvas');canvas.width=cellWidth*columns;canvas.height=cellHeight*rows;
    const context=canvas.getContext('2d',{alpha:true});context.clearRect(0,0,canvas.width,canvas.height);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=mobile||globalThis.JC_LOW_GPU?1:2;
    texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;
    const factions=['civilian','authority','angel','demon'];let pending=0;
    for(let faction=0;faction<factions.length;faction++)for(let variant=0;variant<npcSpriteAssets[factions[faction]].length;variant++){
      const image=new Image();pending++;
      image.onload=()=>{
        const draw=(identityRow,gait=-1)=>{
          const frame=identityRow*4+faction,column=frame%columns,row=Math.floor(frame/columns);
          const scale=Math.min((cellWidth-cellWidth*.07)/image.naturalWidth,(cellHeight-cellHeight*.03125)/image.naturalHeight),width=image.naturalWidth*scale,height=image.naturalHeight*scale,x=column*cellWidth+(cellWidth-width)/2,y=row*cellHeight+(cellHeight-height)/2;
          if(gait<0){context.drawImage(image,x,y,width,height);return;}
          const hip=y+height*.61,centerX=x+width/2,angle=Math.sin(gait/gaitFrames*Math.PI*2)*.19;
          context.save();context.beginPath();context.rect(x,y,width,hip-y);context.clip();context.drawImage(image,x,y,width,height);context.restore();
          for(const side of [-1,1]){
            context.save();context.beginPath();context.rect(side<0?x:x+width/2,hip,width/2,height);context.clip();
            context.translate(centerX,hip);context.rotate(side*angle);context.drawImage(image,-width/2,y-hip,width,height);context.restore();
          }
        };
        if(gaitFrames===1)draw(variant);else for(let gait=0;gait<gaitFrames;gait++)draw(gait*variantsPerFaction+variant,gait);
        pending--;if(!pending)texture.needsUpdate=true;
      };
      image.onerror=()=>{pending--;console.warn(`NPC identity sprite failed: ${npcSpriteAssets[factions[faction]][variant]}`);if(!pending)texture.needsUpdate=true;};
      image.src=`./npc-avatars/${npcSpriteAssets[factions[faction]][variant]}`;
    }
    return texture;
  };
  const atlas=createIdentityAtlas(1),material=new THREE.MeshBasicMaterial({map:atlas,transparent:false,alphaTest:.2,side:THREE.DoubleSide});
  const walkAtlas=createIdentityAtlas(walkGaitFrames),walkMaterial=new THREE.MeshBasicMaterial({map:walkAtlas,transparent:false,alphaTest:.2,side:THREE.DoubleSide});
  const batches=[
    createNpcAtlasBatch({texture:atlas,material,columns:4,rows:variantsPerFaction,directions:1,gaitFrames:1,capacity:size,cellAspect:2/3,name:'photo NPCs · idle · 24 distinct identities · one draw batch'}),
    createNpcAtlasBatch({texture:walkAtlas,material:walkMaterial,columns:8,rows:variantsPerFaction*walkGaitFrames/2,directions:1,gaitFrames:walkGaitFrames,capacity:size,cellAspect:2/3,name:'photo NPCs · eight-pose walk cycle · 24 distinct identities · one draw batch'})
  ];
  for(const batch of batches)root.add(batch);
  // Preserve the photographic eight-view characters at conversation distance.
  // Switching these to the old primitive body rig discarded their faces/outfits.
  const volumeCrowd={update(){return false;},dispose(){}};
  const groqPlanner=createGroqCrowdPlanner();
  const legBatches=[];
  let fireTexture=null;const fireSprites=[];if(globalThis.document){const canvas=document.createElement('canvas');canvas.width=64;canvas.height=96;const ctx=canvas.getContext('2d');const glow=ctx.createRadialGradient(32,57,3,32,57,38);glow.addColorStop(0,'#fff3ad');glow.addColorStop(.25,'#ffb32b');glow.addColorStop(.64,'#ff3914cc');glow.addColorStop(1,'#a90c0000');ctx.fillStyle=glow;ctx.fillRect(0,0,64,96);ctx.fillStyle='#ff6827';ctx.beginPath();ctx.moveTo(18,76);ctx.quadraticCurveTo(8,43,28,8);ctx.quadraticCurveTo(25,45,39,48);ctx.quadraticCurveTo(57,25,52,10);ctx.quadraticCurveTo(74,55,46,82);ctx.closePath();ctx.fill();fireTexture=new THREE.CanvasTexture(canvas);for(let i=0;i<12;i++){const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:fireTexture,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sprite.scale.set(1.4,2.1,1);sprite.visible=false;root.add(sprite);fireSprites.push(sprite);}}
  let demonReleaseTexture=null;const demonReleases=[];
  if(globalThis.document){demonReleaseTexture=new THREE.TextureLoader().load('./npc-avatars/demon-01.webp');demonReleaseTexture.colorSpace=THREE.SRGBColorSpace;for(let i=0;i<6;i++){const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:demonReleaseTexture,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));sprite.name='transient demon released from possession';sprite.scale.set(1.35,2.7,1);sprite.visible=false;root.add(sprite);demonReleases.push({sprite,start:0,duration:1900,origin:new THREE.Vector3()});}}
  let lastReport=0,lastSimulation=-Infinity,lastBatchBuild=-Infinity,lastPoliceDispatch=0;
  const wanted=createWantedState(),lastKnownPlayerPosition=new THREE.Vector3();let playerWantedSeen=false;
  let batchesDirty=true,simulationCursor=0,relocationCursor=0;
  let previousCameraX=NaN,previousCameraZ=NaN,previousPlayerX=NaN,previousPlayerZ=NaN;
  const restorative=new Set(['heal','shield','cleanse','sunrise','sanctuary','restore','grace-surge','rain','fire-suppressed','rebuild','bless','redemption-wave','prayer-comforted']);
  const travel=new Set(['flight','hypersonic','hover','glide','sky-lift','leap','teleport','recall','phase-step']);
  const npcVehicles=new Set();
  const labels={civilian:'CIVILIANS',authority:'RESPONDERS',angel:'ANGELS',demon:'DEMONS'};
  const prayerBeacon=new THREE.Group();prayerBeacon.name='Nearest unanswered prayer beacon';prayerBeacon.visible=false;
  const prayerBeam=new THREE.Mesh(new THREE.CylinderGeometry(.06,.42,7,10,1,true),new THREE.MeshBasicMaterial({color:0xffd369,transparent:true,opacity:.24,depthWrite:false,blending:THREE.AdditiveBlending}));prayerBeam.position.y=3.8;prayerBeacon.add(prayerBeam);
  const prayerRing=new THREE.Mesh(new THREE.TorusGeometry(.82,.09,8,28),new THREE.MeshBasicMaterial({color:0xffe6a0,toneMapped:false}));prayerRing.rotation.x=Math.PI/2;prayerRing.position.y=.12;prayerBeacon.add(prayerRing);root.add(prayerBeacon);

  for(let i=0;i<size;i++) {
    const member=i%3,householdIndex=Math.floor(i/3),faction=householdIndex%32<27?'civilian':householdIndex%32<30?'authority':householdIndex%32===30?'angel':'demon',angle=householdIndex*2.3999632297,ring=35+Math.floor(householdIndex/21)*55;
    const [homeX,homeZ]=chooseOpen(player.position.x+Math.cos(angle)*ring,player.position.z+Math.sin(angle)*ring,isSafe,isRoadway);
    const offset=member===0?0:member===1?2.0:-2.0,[x,z]=chooseOpen(homeX+Math.cos(angle+Math.PI/2)*offset,homeZ+Math.sin(angle+Math.PI/2)*offset,isSafe,isRoadway);
    const gender=faction==='angel'||faction==='demon'?'male':undefined,profile=population.forSlot(homeX,homeZ,i,{gender}),household=householdForSlot(i,homeX,homeZ),avatar=avatarFor(faction,profile.gender,i),spriteVariant=npcSpriteVariant(faction,avatar);
    const surname=household.householdSurname;
    profile.householdSurname=surname;profile.name=`${profile.givenName} ${surname}`;
    const householdHome={x:homeX,z:homeZ,neighborhood:household.neighborhood,style:household.homeStyle};
    const criminalIntent=faction==='civilian'&&Math.random()<.012;
    const npc={...profile,...household,slot:i,contactId:String(profile.id??i),faction,avatar,spriteVariant,name:profile.name,sprite:null,householdHome,homePosition:{x:homeX,z:homeZ},position:new THREE.Vector3(x,groundAt(x,z)+1.55,z),target:new THREE.Vector3(x,0,z),event:null,state:'idle',nextWander:performance.now()+(i%35)*170+Math.random()*900,emotionUntil:0,gait:Math.random()*Math.PI*2,stepDistance:0,collapse:null,health:100,hasWeapon:faction==='authority'&&i%4===0||criminalIntent&&Math.random()<.5,criminalIntent};
    npc.individual=npcIndividual(npc);npc.pace=npc.individual.pace;try{const saved=JSON.parse(localStorage.getItem('jc-npc-powers')||'{}')[npc.contactId];if(Array.isArray(saved))npc.powers=saved.filter(id=>NPC_POWERS[id]);}catch{}
    npc.recordSimulationClaim=message=>population.updateSimulationBelief(npc,message);
    npc.witnessMemory=memoryStore.get(npc.id);
    npc.observedPlayer=null;
    npcs.push(npc);
    const sprite=new THREE.Object3D();sprite.position.set(x,groundAt(x,z),z);
    Object.assign(sprite.userData,{faction,avatar,name:npc.name,emotion:'calm',character:{setPose(){}}});npc.sprite=sprite;
  }
  const householdMembers=new Map();
  for(const npc of npcs){if(!householdMembers.has(npc.householdId))householdMembers.set(npc.householdId,[]);householdMembers.get(npc.householdId).push(npc);}
  for(const members of householdMembers.values())for(const npc of members){
    npc.householdMembers=members.filter(other=>other!==npc).map(other=>({name:other.name,role:other.householdRole,relationship:npc.householdRole==='parent'&&other.householdRole==='adult child'?'adult child':npc.householdRole==='adult child'&&other.householdRole==='parent'?'parent':npc.householdRole==='partner'?'partner':npc.householdRole==='housemate'?'housemate':npc.householdRole==='sibling'?'sibling':other.householdRole}));
    npc.friends=npc.householdMembers.filter(person=>['partner','housemate','sibling','relative'].includes(person.relationship)).map(person=>person.name);
    npc.enemies=[];
  }
  for(const npc of npcs){const saved=(npc.witnessMemory?.entries||[]).filter(entry=>entry.kind==='request').at(-1);if(saved?.requestStatus!=='open'||Date.now()-saved.at>86400000)continue;npc.helpRequest={id:saved.requestId,type:saved.requestType,requesterId:String(npc.id),targetId:saved.requestTargetId||String(npc.id),action:saved.requestAction,urgency:Number(saved.urgency)||1,createdAt:saved.at,objective:saved.requestObjective||saved.text,text:saved.text,prayerText:saved.prayerText||saved.text};npc.prayerPending=true;if(npc.helpRequest.type==='medical'){npc.health=40;npc.state='injured';}else if(npc.helpRequest.type==='comfort')npc.state='fear';}
  for(const npc of npcs){const request=npc.helpRequest;if(request?.type!=='household-medical')continue;const patient=npcs.find(person=>String(person.id)===String(request.targetId));if(patient){patient.health=Math.min(patient.health??100,40);patient.state='injured';}}

  const eventWitnessText={flight:'saw {actor} take flight above the street',hypersonic:'saw {actor} streak through the sky at hypersonic speed','hypersonic-impact':'saw {actor} hit a building at hypersonic speed',hover:'saw {actor} hover above the street',glide:'saw {actor} glide over the city','sky-lift':'saw {actor} rise into the air',leap:'saw {actor} leap high above the ground',teleport:'saw {actor} vanish and reappear nearby','phase-step':'saw {actor} pass through an obstacle','beam-down':'saw {actor} descend in a flash of light',rain:'saw {actor} call rain over the street',lightning:'saw lightning strike near {actor}',heal:'saw {actor} heal someone nearby',bless:'saw {actor} bless someone nearby',shield:'saw {actor} shield people nearby',cleanse:'saw {actor} cleanse the area',sunrise:'saw a wave of light spread from {actor}',sanctuary:'saw {actor} create a place of safety','redemption-wave':'saw {actor} send a bright wave through the street',rebuild:'saw {actor} repair the surroundings','dive-impact':'saw {actor} dive hard into the street','traffic-impact':'saw a traffic collision nearby','dark-attack':'saw Satan attack nearby','divine-intervention':'saw AI JC intervene nearby','soul-taker-shot':'saw {actor} fire a .44 pistol nearby','soul-taker-hit':'saw {actor} hit someone with a .44 pistol','npc-item-pickup':'saw {actor} pick up a {item}','npc-item-gathered':'saw {actor} collect a {item}','npc-item-delivered':'saw {actor} deliver a {item} to someone','npc-item-use':'saw {actor} use a {item}','player-item-pickup':'saw {actor} pick up a {item}','player-item-use':'saw {actor} use a {item}','npc-gunfire':'saw {actor} fire a weapon nearby','gunfire':'saw a weapon fired nearby','gunfire-hit':'saw a person struck by gunfire nearby','demon-emerged':'saw a demon emerge from a possessed person nearby','hellfire':'saw a fire break out nearby','fire-suppressed':'saw a fire go out nearby','relic-activated':'saw {actor} activate a strange relic','prayer-answered':'saw {actor} answer a prayer nearby','prayer-comforted':'saw {actor} stop and listen to a frightened resident','npc-helped':'saw {actor} help someone in the neighborhood','npc-socialized':'saw {actor} stop to talk with a neighbor'};
  function refreshMemory(npc){npc.witnessMemory=memoryStore.get(npc.id);return npc.witnessMemory;}
  function rememberHelpRequest(npc,request,status,text=request.text){memoryStore.remember(npc,{key:`request:${request.id}:${status}`,kind:'request',requestId:request.id,requestType:request.type,requestTargetId:request.targetId,requestAction:request.action,requestStatus:status,requestObjective:request.objective,urgency:request.urgency,prayerText:request.prayerText,text,at:Date.now()},{once:true});refreshMemory(npc);}
  function recordHelpResolution(npc,request,text){const at=Date.now();memoryStore.remember(npc,{key:`help-resolution:${request.id}`,kind:'event',eventId:`help:${request.id}`,actorIdentity:'JC the Holy OG',witnessType:'direct',confidence:1,text,at},{once:true});rememberHelpRequest(npc,request,'resolved',`Answered request: ${request.objective}`);npc.prayerPending=false;npc.helpRequest=null;invalidatePrayerCache();}
  function canWitness(npc,position,range=112){
    const target=position?.isVector3?position:new THREE.Vector3(position?.x||0,position?.y||0,position?.z||0);
    if(npc.position.distanceTo(target)>range||Math.abs(npc.position.y-target.y)>95)return false;
    const eye=npc.position.clone().add(new THREE.Vector3(0,1.15,0)),focus=target.clone().add(new THREE.Vector3(0,1.35,0));
    return !!canSee(eye,focus,npc);
  }

  function observePlayer({identity='JC the Holy OG',appearance='',state='grounded',at=Date.now()}={}){
    for(const npc of npcs){
      if(!canWitness(npc,player.position)){npc.observedPlayer=null;continue;}
      const previous=npc.observedPlayer,direct=previous?.speakerVisible&&previous.identity===identity
        ?directConversationObservation(npc,player.position,{identity,appearance,state,canSee:canWitness(npc,player.position,65)}):null;
      npc.observedPlayer=direct?{...direct,at}:{identity,appearance,state,speakerVisible:false,at};
      npc.witnessMemory=memoryStore.observe(npc,{identity,appearance,state,at,deferPersist:true});
    }
  }

  function recognizeSpeaker(npc,{identity='JC the Holy OG',appearance='',state='grounded',at=Date.now()}={}){
    if(!npcs.includes(npc))return null;
    const observation=directConversationObservation(npc,player.position,{identity,appearance,state,canSee:canWitness(npc,player.position,65)});
    if(!observation)return null;
    observation.at=at;npc.observedPlayer=observation;
    memoryStore.remember(npc,{key:`direct-speaker:${observation.identity}`,kind:'identity',sense:'sight',text:`I recognized ${observation.identity} as the person speaking to me, visibly ${observation.proximity} ${observation.direction}.`,at},{dedupeMs:30000});
    refreshMemory(npc);return observation;
  }

  function report(now) {
    if(now-lastReport<2200)return;
    const active=new Map();
    for(const npc of npcs)if(npc.event&&npc.emotionUntil>now)active.set(npc.faction,npc.state);
    if(wanted.stars){onReport?.(`POLICE RESPONSE ${wantedLabel(wanted.stars)} · BREAK LINE OF SIGHT TO LOSE THEM`);lastReport=now;return;}
    if(!active.size)return;
    const text=[...active].map(([faction,state])=>`${labels[faction]} ${state.toUpperCase()}`).join(' · ');
    lastReport=now;onReport?.(text);
  }

  const audibleIncidents={
    gunfire:{range:94,text:'gunfire',danger:true},
    'npc-gunfire':{range:84,text:'gunfire',danger:true},
    'soul-taker-shot':{range:94,text:'gunfire',danger:true},
    'traffic-impact':{range:46,text:'a crash',danger:true},
    'hypersonic-impact':{range:100,text:'a heavy impact',danger:true},
    'dive-impact':{range:88,text:'a heavy impact',danger:true},
    lightning:{range:115,text:'thunder',danger:false}
  };

  function recordAmbientSound(context,hearers){
    const sound=audibleIncidents[context.type];
    if(!sound||!hearers.length)return;
    let reactions=0;
    const nearest=hearers.sort((a,b)=>a.position.distanceToSquared(context.center)-b.position.distanceToSquared(context.center)).slice(0,24);
    for(const npc of nearest){
      const key=`hearing:${context.eventId}`;
      if(npc.witnessMemory?.entries.some(entry=>entry.key===key))continue;
      const distance=npc.position.distanceTo(context.center);
      const confidence=Math.max(.28,.72-distance/(3*sound.range));
      npc.witnessMemory=memoryStore.remember(npc,{
        key,kind:'event',sense:'hearing',eventId:context.eventId,eventType:context.type,danger:sound.danger,
        witnessType:'direct',hearsayDepth:0,confidence,text:`I heard ${sound.text} nearby.`,at:context.at
      },{deferPersist:true});
      if(!sound.danger||reactions>=6||npc.faction!=='civilian'||npc.inVehicle||npc.missionHeld||
        npc.gatherTask||npc.task||npc.prayerPending||npc.health<45||npc.emotionUntil>context.now)continue;
      if(distance>19&&(npc.courage??.5)>.44)continue;
      npc.state='fear';
      npc.event={type:'heard-danger',position:context.center,time:context.now};
      npc.emotionUntil=context.now+3600;
      npc.decision='flee';
      startTravelTask(npc,'evacuate',`moving away after hearing ${sound.text}`,context.center,30,context.now,'fear',2200);
      if(npc.sprite)npc.sprite.userData.emotion=npc.state;
      reactions++;
    }
    if(reactions)batchesDirty=true;
  }

  function updateScent(now){
    if(now<nextScentScan)return;
    nextScentScan=now+700;
    const sources=(getScentSources()||[]).slice(0,16).filter(fire=>fire.position&&fire.smoke>.05);
    const sourceId=fire=>`${fire.id}:${fire.createdAt??0}`;
    const activeIds=new Set(sources.map(sourceId));
    for(const npc of scentedNpcs){
      if(npc.currentScent&&activeIds.has(npc.currentScent.sourceId)&&!npc.collapse&&!npc.dead)continue;
      npc.currentScent=null;
      scentedNpcs.delete(npc);
    }
    if(!sources.length)return;

    const at=Date.now(),limit=Math.min(npcs.length,mobile?72:128);
    for(let checked=0;checked<limit;checked++,scentCursor=(scentCursor+1)%npcs.length){
      const npc=npcs[scentCursor];
      if(npc.collapse||npc.dead)continue;
      let strongest=null,intensity=0;
      for(const fire of sources){
        const dx=npc.position.x-fire.position.x,dz=npc.position.z-fire.position.z;
        const distanceSq=dx*dx+dz*dz,range=12+44*Math.min(1,fire.smoke);
        if(Math.abs(npc.position.y-fire.position.y)>12||distanceSq>=range*range)continue;
        const strength=fire.smoke*(1-Math.sqrt(distanceSq)/range);
        if(strength>intensity){strongest=fire;intensity=strength;}
      }
      if(!strongest){
        npc.currentScent=null;
        scentedNpcs.delete(npc);
        continue;
      }
      const id=sourceId(strongest),key=`scent:${id}`;
      const changed=npc.currentScent?.sourceId!==id;
      npc.currentScent={text:'smoke nearby',at,sourceId:id,intensity};
      scentedNpcs.add(npc);
      if(!changed||npc.witnessMemory?.entries.some(entry=>entry.key===key))continue;
      npc.witnessMemory=memoryStore.remember(npc,{
        key,kind:'event',sense:'scent',eventId:key,eventType:'smoke',danger:true,witnessType:'direct',
        hearsayDepth:0,confidence:Math.min(.95,.48+intensity*.5),text:'I smelled smoke nearby.',at
      },{deferPersist:true});
    }
  }

  function signalContext(type,position,{actorIdentity=null,item=null,influenceActor=true}={}) {
    const now=performance.now(),at=Date.now(),center=position.clone(),actor=actorIdentity|| (getInfluencer()==='satan'?'Satan':'JC the Holy OG'),eventId=`${type}:${Math.round(center.x)}:${Math.round(center.z)}:${Math.floor(at/5000)}`;
    const peaceful=restorative.has(type)||travel.has(type)||['npc-item-pickup','npc-item-gathered','npc-item-delivered','player-item-pickup','npc-socialized','npc-helped','prayer-answered'].includes(type)||(['npc-item-use','player-item-use'].includes(type)&&['battery','medkit','relic'].includes(item));
    return {type,now,at,center,actor,eventId,peaceful,item,influenceActor};
  }

  function reactToSignal({type,now,at,center,actor,eventId,peaceful,item,influenceActor},nearby,finish=true) {
    const danger=!peaceful;
    const helpers=new Set(danger?nearby.filter(npc=>npc.faction==='civilian'&&!npc.collapse&&!npc.missionHeld&&(npc.kindness||0)>.55&&(npc.courage||0)>.42).sort((a,b)=>a.position.distanceToSquared(center)-b.position.distanceToSquared(center)).slice(0,Math.min(3,Math.max(1,Math.ceil(nearby.length*.035)))):[]);
    for(const npc of nearby) {
      const witnessed=(eventWitnessText[type]||`saw ${String(type).replace(/[-_]/g,' ')} happen nearby`).replaceAll('{actor}',actor).replaceAll('{item}',String(item||'item').replace(/[-_]/g,' '));
      npc.witnessMemory=memoryStore.remember(npc,{key:'event:'+eventId,kind:'event',sense:'sight',eventType:type,danger,eventId,actorIdentity:actor,witnessType:'direct',hearsayDepth:0,confidence:1,text:'I '+witnessed+'.',at},{deferPersist:true});
      npc.event={type,position:center.clone(),time:now};npc.memory={type,time:now};population.remember(npc,type);npc.decision=chooseDecision(npc,{danger,miracle:true});npc.emotionUntil=now+6500;
      if(influenceActor!==false)population.influence(npc,actor.toLowerCase().includes('satan')?'satan':'jesus',peaceful);
      if(danger&&npc.gatherTask){if(npc.gatherTask.row)npc.gatherTask.row.claimedBy=null;npc.gatherTask=null;}
      if(danger&&npc.task?.kind==='socialize')releaseSocialPair(npc,now);
      if(danger)npc.task=null;
      npc.state=npc.faction==='civilian'?(peaceful?(npc.decision==='investigate'?'awe':'idle'):(helpers.has(npc)?'respond':'fear')):npc.faction==='authority'?(peaceful?'awe':'respond'):npc.faction==='angel'?'awe':'retreat';
      npc.currentActivity='';
      if(npc.faction==='civilian'){
        if(npc.trapped&&npc.missionHeld){npc.currentActivity='trapped and signaling for help';continue;}
        if(!peaceful&&helpers.has(npc)){
          npc.decision='help';
          const victim=nearby.filter(person=>person!==npc&&person.faction==='civilian'&&!person.collapse).sort((a,b)=>a.position.distanceToSquared(center)-b.position.distanceToSquared(center))[0];
          const taskCenter=victim?.position||center;
          startTravelTask(npc,'assist',victim?`checking on ${victim.name} after ${String(type).replace(/[-_]/g,' ')}`:`checking on residents after ${String(type).replace(/[-_]/g,' ')}`,taskCenter,victim?1.8:4+helpers.size,now,'respond',4200);
          if(victim)npc.task.targetId=victim.id;
        }
        else if(!peaceful){npc.decision='flee';startTravelTask(npc,'evacuate',`getting away from ${String(type).replace(/[-_]/g,' ')}`,center,32+Math.random()*12,now,'fear',2800);}
        else if(npc.decision==='investigate'){startTravelTask(npc,'investigate',`checking out ${String(type).replace(/[-_]/g,' ')}`,center,5+Math.random()*4,now,'awe',2600);}
        else if(npc.decision==='observe')npc.target.copy(npc.position);
        else startTravelTask(npc,'observe',`watching ${String(type).replace(/[-_]/g,' ')}`,center,9,now,'awe',1800);
      }
      else if(npc.faction==='authority'){
        const [x,z]=chooseOpen(center.x,center.z,isSafe,isRoadway);npc.target.set(x,groundAt(x,z)+1.55,z);
        if(danger){npc.task={kind:'respond',phase:'travel',label:`responding to ${String(type).replace(/[-_]/g,' ')}`,actionState:'respond',until:0,duration:4500,eventId};npc.currentActivity=npc.task.label;}
      } else if(npc.faction==='angel')setDestination(npc,player.position,20);
      else setDestination(npc,player.position,34);
      if(npc.faction==='civilian'&&!peaceful&&!npc.missionHeld&&!npc.collapse){
        const kind=npc.individual?.kind;
        if(kind==='medic'||kind==='protector'){const patient=nearby.filter(other=>other!==npc&&!other.collapse&&other.health<75).sort((a,b)=>a.health-b.health)[0];if(patient){startTravelTask(npc,'assist',`${kind==='medic'?'giving first aid to':'protecting'} ${patient.name}`,patient.position,1.8,now,kind==='medic'?'first-aid':'guarding',4200);npc.task.targetId=patient.id;}}
        else if(kind==='skeptic'&&npc.position.distanceTo(center)>22){npc.target.copy(npc.position);npc.state='recording';npc.currentActivity='recording the incident from a safe distance';}
        else if(kind==='tourist'){npc.currentActivity='escaping danger and searching for their travel companions';}
        else if(kind==='courier'){npc.currentActivity='abandoning the delivery route to find shelter';npc.speedUntil=now+2200;}
      }
      npc.sprite?.userData && (npc.sprite.userData.emotion=npc.state);
    }
    batchesDirty=true;
    if(finish)report(now);
  }

  function signal(type,position,radius=95,options={}) {
    const context=signalContext(type,position,options),nearby=[],hearers=[];
    const sightRange=Math.min(112,radius),sound=audibleIncidents[type];
    const hearingRange=sound?Math.min(sound.range,radius)*.78:0;
    for(const npc of npcs){
      const distanceSq=npc.position.distanceToSquared(context.center);
      if(distanceSq<=sightRange*sightRange&&canWitness(npc,context.center,sightRange))nearby.push(npc);
      else if(hearingRange>0&&distanceSq<=hearingRange*hearingRange&&!npc.collapse&&!npc.dead&&npc.name!==options.actorIdentity)hearers.push(npc);
    }
    reactToSignal(context,nearby);
    recordAmbientSound(context,hearers);
    if(type==='npc-gunfire'&&nearby.some(npc=>npc.name!==options.actorIdentity&&!npc.collapse)){
      const suspect=npcs.find(npc=>npc.faction==='civilian'&&npc.name===options.actorIdentity&&npc.hasWeapon);
      if(suspect)startPursuit(suspect,context.now);
    }
    return nearby;
  }

  const activePursuits=new Set();
  function startPursuit(suspect,now){
    if(activePursuits.has(suspect))return;
    const officer=npcs.filter(npc=>npc.faction==='authority'&&!npc.collapse&&npc.position.distanceToSquared(suspect.position)<100*100).sort((a,b)=>a.position.distanceToSquared(suspect.position)-b.position.distanceToSquared(suspect.position))[0];
    if(!officer)return;
    suspect.wantedUntil=now+18000;suspect.pursuedBy=officer;officer.pursuing=suspect;
    suspect.event={type:'police-pursuit',position:officer.position.clone(),time:now};suspect.emotionUntil=now+18000;suspect.state='fear';suspect.currentActivity='running from the police';
    officer.event={type:'police-pursuit',position:suspect.position.clone(),time:now};officer.emotionUntil=now+18000;officer.state='respond';officer.currentActivity=`pursuing ${suspect.name} after gunfire`;
    setDestination(suspect,officer.position,35);officer.target.copy(suspect.position);activePursuits.add(suspect);batchesDirty=true;
  }
  function updatePursuits(now){
    for(const suspect of activePursuits){
      const officer=suspect.pursuedBy;
      if(!officer||officer.collapse||suspect.collapse||now>suspect.wantedUntil){if(officer){officer.pursuing=null;officer.currentActivity='';}suspect.pursuedBy=null;activePursuits.delete(suspect);continue;}
      const distance=suspect.position.distanceTo(officer.position);
      if(distance<2.7){suspect.wantedUntil=0;suspect.pursuedBy=null;suspect.hasWeapon=false;suspect.state='idle';suspect.target.copy(suspect.position);suspect.currentActivity='stopped by police';officer.pursuing=null;officer.target.copy(officer.position);officer.currentActivity=`stopped ${suspect.name}`;activePursuits.delete(suspect);continue;}
      if(distance<15||suspect.position.distanceToSquared(suspect.target)<9)setDestination(suspect,officer.position,35);
      officer.target.copy(suspect.position);officer.state='respond';suspect.state='fear';
    }
  }

  function clearPlayerPursuit(npc){
    npc.playerPursuit=false;npc.event=null;npc.emotionUntil=0;npc.currentActivity='';npc.task=null;
    if(npc.state==='respond')npc.state='idle';npc.target.copy(npc.position);
  }

  function updatePlayerWanted(now){
    const officers=npcs.filter(npc=>npc.faction==='authority'&&!npc.collapse);
    const seen=officers.some(npc=>canWitness(npc,player.position,250));
    playerWantedSeen=!!wanted.stars&&seen;
    const status=updateWantedState(wanted,now,{officerSight:seen});
    if(status.cleared){for(const npc of officers)if(npc.playerPursuit)clearPlayerPursuit(npc);onWantedChange({stars:0,cleared:true});batchesDirty=true;}
    if(!wanted.stars||now-lastPoliceDispatch<900)return;
    lastPoliceDispatch=now;
    if(seen)lastKnownPlayerPosition.copy(player.position);
    const destination=seen?player.position:lastKnownPlayerPosition;
    const eligible=officers.filter(npc=>npc.position.distanceToSquared(destination)<280*280&&!npc.pursuing)
      .sort((a,b)=>a.position.distanceToSquared(destination)-b.position.distanceToSquared(destination));
    const assigned=new Set(eligible.slice(0,wanted.stars));
    for(const officer of officers){
      if(!officer.playerPursuit&&!assigned.has(officer))continue;
      if(!assigned.has(officer)){clearPlayerPursuit(officer);continue;}
      officer.playerPursuit=true;officer.state='respond';officer.decision='pursue';
      // The crime signal also creates a generic "respond at the incident" task.
      // Letting that task finish can plant an officer at the victim instead of
      // following JC's live/last-known position throughout the pursuit.
      if(officer.task?.kind==='socialize')releaseSocialPair(officer,now);
      officer.task=null;
      officer.currentActivity=seen?'pursuing the player':'searching the last reported location';
      officer.event={type:'police-pursuit',position:lastKnownPlayerPosition.clone(),time:now};
      officer.emotionUntil=wanted.expiresAt;officer.target.copy(destination);officer.nextWander=wanted.expiresAt;
    }
  }

  function reportPlayerCrime(victim,{actorIdentity,cause,downed,witnesses,now}){
    if(!['JC the Holy OG','Satan'].includes(actorIdentity)||!['civilian','authority'].includes(victim.faction))return false;
    const reporters=witnesses.filter(person=>person!==victim&&!person.collapse&&['civilian','authority'].includes(person.faction));
    // A surviving assault victim can call for help; a person killed outright
    // cannot report the attack. Fatal violence needs a living bystander.
    if(!downed&&!victim.collapse)reporters.push(victim);
    const witnessCount=new Set(reporters).size;
    const firearm=/sidearm|sling|shot|soul-taker|pitchfork|rod-of-god|sword|crossbow/i.test(cause);
    const result=recordWitnessedPlayerCrime(wanted,{witnessCount,severity:(firearm?3:2)+(downed?2:0),now});
    if(!result)return false;
    lastKnownPlayerPosition.copy(player.position);onWantedChange({...result,cleared:false});
    onReport?.(`POLICE RESPONSE ${wantedLabel(wanted.stars)} · ${victim.name.toUpperCase()} REPORTED ${downed?'A FATAL ATTACK':'AN ASSAULT'}`);
    batchesDirty=true;return true;
  }

  // Travel miracles must respond to input before crowd visibility and path searches run.
  // Each frame handles a bounded portion; combat and damage keep synchronous reactions.
  let disposed=false;
  function signalDeferred(type,position,radius=95,options={}) {
    if(!travel.has(type)){signal(type,position,radius,options);return;}
    const context=signalContext(type,position,options),radiusSq=radius*radius;
    const candidates=npcs.filter(npc=>npc.position.distanceToSquared(context.center)<=radiusSq);
    let cursor=0;
    const schedule=callback=>globalThis.requestAnimationFrame?globalThis.requestAnimationFrame(callback):setTimeout(callback,0);
    function step(){
      if(disposed)return;
      const witnesses=[],start=performance.now();
      while(cursor<candidates.length&&witnesses.length<3&&performance.now()-start<2){
        const npc=candidates[cursor++];
        if(canWitness(npc,context.center,Math.min(112,radius)))witnesses.push(npc);
      }
      if(witnesses.length)reactToSignal(context,witnesses,false);
      if(cursor<candidates.length)schedule(step);else report(performance.now());
    }
    schedule(step);
  }

  function releasePossession(npc,at=performance.now()){
    if(!npc?.possessed)return false;npc.possessed=false;npc.allegiance='neutral';
    const fx=demonReleases.length?(demonReleases.find(row=>!row.sprite.visible)||demonReleases.reduce((old,row)=>row.start<old.start?row:old,demonReleases[0])):null;
    if(fx){fx.start=at;fx.origin.set(npc.position.x,groundAt(npc.position.x,npc.position.z)+.15,npc.position.z);fx.sprite.position.copy(fx.origin);fx.sprite.material.opacity=.96;fx.sprite.scale.set(1.35,2.7,1);fx.sprite.visible=true;}
    signal('demon-emerged',npc.position,62,{actorIdentity:'JC the Holy OG'});return true;
  }
  function applyDamage(npc,{origin=null,hitPoint=null,damage=30,actorIdentity='JC the Holy OG',cause='weapon',eventType=null,signalRadius=52}={}){
    if(!npcs.includes(npc)||npc.collapse||(npc.health??100)<=0)return null;
    const now=performance.now(),impact=hitPoint?.isVector3?hitPoint.clone():npc.position.clone();
    const amount=Number(damage),appliedDamage=(Number.isFinite(amount)?Math.max(0,amount):30)*(now<(npc.shieldUntil||0)?.15:1);
    if(appliedDamage===0)return {health:npc.health??100,downed:false,demonReleased:false,applied:false};
    const normalizedCause=String(cause||'weapon'),hitEvent=String(eventType|| (normalizedCause==='shot'?'gunfire-hit':`${normalizedCause}-hit`));
    npc.health=Math.max(0,(npc.health??100)-appliedDamage);
    const witnesses=signal(hitEvent,impact,signalRadius,{actorIdentity});npc.lastDamageBy=actorIdentity;npc.lastDamageCause=normalizedCause;
    if(hitEvent==='gunfire-hit')npc.lastShotBy=actorIdentity;
    npc.event={type:hitEvent,position:impact.clone(),time:now};npc.emotionUntil=now+6200;
    if(npc.health<=0){
      const victim={id:npc.id,name:npc.name,faction:npc.faction,allegiance:npc.allegiance};
      const away=npc.position.clone().sub(origin?.isVector3?origin:impact).setY(0);if(away.lengthSq()<.01)away.set(0,0,1);away.normalize();
      npc.collapse={position:npc.position.clone().add(new THREE.Vector3(0,1.1,0)),vy:1.15,vx:away.x*1.05,vz:away.z*1.05,floor:groundAt(npc.position.x,npc.position.z)+1.55,start:now,fate:'death',downCause:normalizedCause};npc.dead=true;
      npc.state='falling';npc.decision='help';npc.currentActivity='down and awaiting help';npc.target.copy(npc.position);
      const demonReleased=releasePossession(npc,now);reportPlayerCrime(npc,{actorIdentity,cause:normalizedCause,downed:true,witnesses,now});onDeath({victim,killer:actorIdentity,cause:normalizedCause});npc.event={type:hitEvent,position:impact.clone(),time:now};npc.emotionUntil=now+6200;batchesDirty=true;return {health:npc.health,downed:true,demonReleased,applied:true};
    }
    npc.state='fear';npc.decision='flee';npc.currentActivity='escaping after being hit';setDestination(npc,impact,22+Math.random()*12);reportPlayerCrime(npc,{actorIdentity,cause:normalizedCause,downed:false,witnesses,now});batchesDirty=true;
    return {health:npc.health,downed:false,demonReleased:false,applied:true};
  }
  function hitByShot(npc,options={}){return applyDamage(npc,{...options,cause:'shot',eventType:'gunfire-hit'});}
  function prayerObjective(npc){const request=npc.helpRequest,objective=request?.type==='household-medical'?npcs.find(person=>String(person.id)===String(request.targetId)):npc;return objective&&!objective.collapse?objective:npc;}
  const prayerLocator=createPrayerLocator({npcs,prayerObjective});
  function invalidatePrayerCache(){prayerLocator.invalidate();}
  function nearestPrayer(position=player.position){return prayerLocator.find(position);}
  function answerPrayer(position,radius=85,requestedId=null,action='intercede'){
    let requester=null;for(const npc of npcs){if(!npc.prayerPending||npc.faction!=='civilian'||npc.collapse||!npc.helpRequest)continue;if(requestedId!=null&&String(npc.id)!==String(requestedId))continue;requester=npc;break;}
    if(!requester)return null;const request=requester.helpRequest;if(!canResolveHelpRequest(request,action))return null;
    const patient=prayerObjective(requester);if(patient.position.distanceTo(position)>radius||!isNpcInjured(patient))return null;
    patient.health=100;patient.collapse=null;patient.trapped=false;patient.missionHeld=false;patient.protected=true;patient.state='awe';patient.currentActivity='rescued by JC';patient.emotionUntil=performance.now()+4200;patient.event={type:'prayer-answered',position:patient.position.clone(),time:performance.now()};patient.decision='help';patient.target.copy(patient.position);
    requester.state='awe';requester.emotionUntil=performance.now()+4200;requester.event={type:'prayer-answered',position:patient.position.clone(),time:performance.now()};requester.decision='help';requester.target.copy(requester.position);
    const detail=patient===requester?`JC healed me after I asked for help.`:`JC reached ${patient.name} and healed them after I asked for help.`;
    population.remember(requester,'prayer-answered');signal('prayer-answered',patient.position,40,{actorIdentity:'JC the Holy OG'});if(requester.position.distanceTo(patient.position)>40)population.influence(requester,'jesus',true);
    recordHelpResolution(requester,request,detail);if(patient!==requester){population.remember(patient,'healed-by-jc');memoryStore.remember(patient,{key:`help-received:${request.id}`,kind:'event',eventId:`help-received:${request.id}`,actorIdentity:'JC the Holy OG',witnessType:'direct',confidence:1,text:`JC healed me when ${requester.name} asked for help.`,at:Date.now()},{once:true});refreshMemory(patient);}
    batchesDirty=true;return requester;
  }
  function resolvePrayer(npc,action,actorIdentity='JC the Holy OG'){
    if(!npcs.includes(npc)||!npc.prayerPending||!npc.helpRequest||!canResolveHelpRequest(npc.helpRequest,action))return null;
    if(actorIdentity!=='JC the Holy OG'||action!=='talk'||npc.position.distanceTo(player.position)>8.5)return null;
    const request=npc.helpRequest;npc.state='respond';npc.decision='help';npc.emotionUntil=performance.now()+4200;npc.event={type:'prayer-comforted',position:npc.position.clone(),time:performance.now()};npc.target.copy(npc.position);
    population.remember(npc,'prayer-comforted');signal('prayer-comforted',npc.position,36,{actorIdentity,influenceActor:true});recordHelpResolution(npc,request,'I was frightened, and JC stayed to listen. I felt less alone.');batchesDirty=true;return request;
  }
  function ruinLives(position,radius=70){let affected=0;for(const npc of npcs){if(affected>=8||npc.faction!=='civilian'||npc.collapse||npc.position.distanceTo(position)>radius)continue;npc.health=Math.max(0,(npc.health??100)-32);npc.inventory=[];npc.state='fear';npc.decision='flee';npc.emotionUntil=performance.now()+6500;npc.event={type:'life-ruined',position:position.clone(),time:performance.now()};setDestination(npc,position,36+affected*2);population.remember(npc,'devil-ruined-life');population.influence(npc,'satan',false);affected++;}batchesDirty=true;return affected;}
  function tickCombat(dt,now){
    if(now>=nextCombatAt){
      nextCombatAt=now+1500;
      const eligible=npcs.filter(npc=>npc.hasWeapon&&!npc.collapse&&!npc.inVehicle&&now>=(npc.stunnedUntil||0)&&npc.position.distanceToSquared(player.position)<110*110);
      for(let n=0;n<Math.min(4,eligible.length);n++){
        const shooter=eligible[combatCursor++%eligible.length];
        if(!shooter||shooter.collapse||!shooter.hasWeapon||shooter.faction!=='authority'&&!shooter.criminalIntent)continue;
        let victim=null,nearest=38,playerTarget=false;
        const playerDistance=shooter.position.distanceTo(player.position);
        if(shooter.faction==='authority'&&shooter.playerPursuit&&wanted.stars>0&&playerDistance<nearest&&canWitness(shooter,player.position,42)){
          victim=player;nearest=playerDistance;playerTarget=true;
        }
        for(const candidate of npcs){
          if(candidate===shooter||candidate.collapse||candidate.faction==='angel'||candidate.faction===shooter.faction)continue;
          if(shooter.faction==='authority'&&candidate.faction!=='demon'&&!(candidate.wantedUntil>now&&candidate.hasWeapon))continue;
          if(shooter.faction==='civilian'&&!['authority','demon'].includes(candidate.faction))continue;
          const d=shooter.position.distanceTo(candidate.position);
          if(d<nearest){nearest=d;victim=candidate;playerTarget=false;}
        }
        if(victim&&now-(shooter.lastShot||0)>3200&&(shooter.faction!=='civilian'||Math.random()<.4)){
          shooter.lastShot=now;
          const position=shooter.position.clone().add(new THREE.Vector3(0,.8,0));
          const aimPoint=victim.position.clone().add(new THREE.Vector3(0,.7,0));
          const direction=aimPoint.clone().sub(position).normalize();
          shots.push({from:shooter,target:victim,playerTarget,position,aimPoint,direction,started:now});
          signal('npc-gunfire',shooter.position,32,{actorIdentity:shooter.name,influenceActor:false});
          if(shots.length>24)shots.shift();
        }
      }
    }
    const dummy=shotDummy;let count=0;
    for(let i=shots.length-1;i>=0;i--){
      const s=shots[i],target=s.target;
      if(!target||!s.playerTarget&&target.collapse||s.playerTarget&&wanted.stars===0){shots.splice(i,1);continue;}
      const step=75*dt;
      if(s.playerTarget){
        const aimX=player.position.x,aimY=player.position.y+.7,aimZ=player.position.z;
        const dx=aimX-s.position.x,dy=aimY-s.position.y,dz=aimZ-s.position.z,along=dx*s.direction.x+dy*s.direction.y+dz*s.direction.z;
        if(along<=step){
          const travel=Math.max(0,along),mx=s.position.x+s.direction.x*travel,my=s.position.y+s.direction.y*travel,mz=s.position.z+s.direction.z*travel;
          if((aimX-mx)**2+(aimY-my)**2+(aimZ-mz)**2<=1.25**2)onPlayerHit({shooter:s.from,damage:14,weapon:'police-sidearm'});
          shots.splice(i,1);continue;
        }
        s.position.addScaledVector(s.direction,step);
      }else{
        const delta=target.position.clone().add(new THREE.Vector3(0,.7,0)).sub(s.position),distance=delta.length();
        if(distance<=step+1.5){applyDamage(target,{origin:s.from.position,hitPoint:s.position,damage:22,actorIdentity:s.from.name,cause:'shot',eventType:'gunfire-hit',signalRadius:28});population.remember(target,'gunfire');shots.splice(i,1);continue;}
        s.position.addScaledVector(delta.normalize(),step);
      }
      dummy.position.copy(s.position);dummy.scale.setScalar(1);dummy.updateMatrix();projectileMesh.setMatrixAt(count++,dummy.matrix);
    }
    projectileMesh.count=count;if(count)projectileMesh.instanceMatrix.needsUpdate=true;
  }

  function setDestination(npc,center,distance) {
    const direction=npc.position.clone().sub(center).setY(0);
    if(direction.lengthSq()<.01)direction.set(Math.cos(npcs.indexOf(npc)),0,Math.sin(npcs.indexOf(npc)));
    direction.normalize();
    const [x,z]=chooseOpen(center.x+direction.x*distance,center.z+direction.z*distance,isSafe,isRoadway);
    npc.target.set(x,groundAt(x,z)+1.55,z);
  }

  function setNearDestination(npc,center,distance){
    const direction=npc.position.clone().sub(center).setY(0);
    if(direction.lengthSq()<.01)direction.set(Math.cos(Number(npc.id)||npc.slot||0),0,Math.sin(Number(npc.id)||npc.slot||0));
    direction.normalize();const [x,z]=chooseOpen(center.x+direction.x*distance,center.z+direction.z*distance,isSafe,isRoadway);npc.target.set(x,groundAt(x,z)+1.55,z);
  }
  function startTravelTask(npc,kind,label,center,distance,now,actionState='respond',duration=3000){
    if(kind==='evacuate')setDestination(npc,center,distance);else setNearDestination(npc,center,distance);
    npc.task={kind,phase:'travel',label,actionState,until:0,duration,eventId:`${npc.event?.type||kind}:${Math.round(center.x)}:${Math.round(center.z)}:${Math.floor(now/1000)}`};npc.currentActivity=label;
  }
  function releaseSocialPair(npc,now=performance.now()) {
    const partner=npcs.find(person=>String(person.id)===String(npc.socialPartnerId??npc.task?.partnerId));
    if(partner){partner.socialReservedUntil=0;partner.socialPartnerId=null;partner.currentActivity='';partner.target.copy(partner.position);partner.state='idle';partner.nextWander=now+1800;}
    npc.socialPartnerId=null;
  }
  function clearNpcVehicleTask(npc,task=npc.task){
    if(!task?.vehicleModel)return;
    root.remove(task.vehicleModel);task.vehicleModel.traverse(object=>{if(object.isMesh){object.geometry.dispose();if(Array.isArray(object.material))object.material.forEach(material=>material.dispose());else object.material.dispose();}});npcVehicles.delete(task.vehicleModel);npc.sprite.visible=true;npc.inVehicle=false;
  }
  function createNpcVehicleModel(npc,x,z,heading){
    const model=new THREE.Group();model.name=`${npc.name}'s ${npc.vehicle.type}`;const bodyColor=({silver:0x9da6af,white:0xe7e7e2,black:0x252b31,red:0x862e35,blue:0x375d83})[npc.vehicle.color]||0x7b8790;
    const paint=new THREE.MeshStandardMaterial({color:bodyColor,metalness:.42,roughness:.36}),glass=new THREE.MeshStandardMaterial({color:0x182b38,metalness:.32,roughness:.24}),rubber=new THREE.MeshStandardMaterial({color:0x111315,roughness:.88}),lamp=new THREE.MeshBasicMaterial({color:0xffe6a5});
    const add=(geometry,material,position,scale)=>{const mesh=new THREE.Mesh(geometry,material);mesh.position.set(...position);if(scale)mesh.scale.set(...scale);mesh.castShadow=true;model.add(mesh);return mesh;};
    add(new THREE.BoxGeometry(1,1,1),paint,[0,.62,0],[4.05,.72,1.82]);add(new THREE.BoxGeometry(1,1,1),paint,[-.18,1.18,0],[2.16,.78,1.58]);add(new THREE.BoxGeometry(1,1,1),glass,[-.18,1.19,0],[1.92,.54,1.5]);
    const wheelGeometry=new THREE.CylinderGeometry(.36,.36,.2,12);wheelGeometry.rotateX(Math.PI/2);for(const wx of [-1.25,1.25])for(const wz of [-.89,.89])add(wheelGeometry,rubber,[wx,.38,wz]);
    for(const side of [-1,1])add(new THREE.BoxGeometry(.09,.14,.3),lamp,[1.98,.75,side*.55]);
    model.position.set(x,groundAt(x,z),z);model.rotation.y=heading;root.add(model);npcVehicles.add(model);return model;
  }
  function startVehicleTrip(npc){
    if(!npc||npc.collapse||npc.missionHeld||npc.gatherTask||npc.prayerPending||npc.inVehicle||npc.vehicle?.type==='walk'||npcVehicles.size>=12)return false;
    if(npc.task?.partnerId!=null)releaseSocialPair(npc);
    if(npc.task?.vehicleModel)clearNpcVehicleTask(npc,npc.task);
    const towardHome=npc.homePosition?Math.atan2(npc.homePosition.x-npc.position.x,npc.homePosition.z-npc.position.z):((Number(npc.id)||npc.slot||1)*2.3999632297),heading=Number.isFinite(towardHome)?towardHome:0;
    const carX=npc.position.x+Math.sin(heading)*3.1,carZ=npc.position.z+Math.cos(heading)*3.1;
    if(!isSafe(carX,carZ,1.1)||isRoadway(carX,carZ))return false;
    const doorX=carX+Math.cos(heading)*2.3,doorZ=carZ-Math.sin(heading)*2.3,[x,z]=chooseOpen(doorX,doorZ,isSafe,isRoadway);
    const vehicleModel=createNpcVehicleModel(npc,carX,carZ,heading-Math.PI/2),driveDistance=36,driveX=carX+Math.sin(heading)*driveDistance,driveZ=carZ+Math.cos(heading)*driveDistance;
    npc.target.set(x,groundAt(x,z)+1.55,z);npc.state='respond';npc.currentActivity=`walking to their ${npc.vehicle.color} ${npc.vehicle.type}`;
    npc.task={kind:'get_in_car',phase:'travel',label:npc.currentActivity,vehicleModel,carStart:{x:carX,z:carZ},driveEnd:{x:driveX,z:driveZ},heading,startedAt:0,duration:7200,until:0,eventId:`car:${npc.id}:${Math.floor(performance.now()/1000)}`};
    npc.event=null;npc.emotionUntil=0;return true;
  }
  function socialPartnerFor(npc,now){
    let best=null,bestScore=Infinity;
    for(const other of npcs){if(other===npc||other.collapse||other.event&&now<other.emotionUntil||other.missionHeld||other.gatherTask||other.task||other.socialReservedUntil>now)continue;
      const sameHome=other.householdId&&other.householdId===npc.householdId,sameArea=other.neighborhood&&other.neighborhood===npc.neighborhood,distance=npc.position.distanceToSquared(other.position);
      if(distance>42*42||(!sameHome&&!sameArea))continue;
      const score=distance-(sameHome?1600:0)-((npc.friends||[]).includes(other.name)?500:0);
      if(score<bestScore){best=other;bestScore=score;}
    }
    return best;
  }
  function startRoutineTask(npc,now){
    const date=new Date(),decision=npc.aiPlan?.expires>now?npc.aiPlan.action:chooseDecision(npc,{hour:date.getHours(),day:date.getDay(),cityBalance:population.cityBalance(getCityBalance()),safetyPressure:npcEvidencePressure(npc)});npc.decision=decision;
    const anchor=npc.homePosition||npc.position,seed=(Number(npc.id)||npc.slot||0)*2.3999632297+(npc.routineCount||0)*1.618,angle=Math.sin(seed)*Math.PI,homeRadius=decision==='work'?54+Math.abs(Math.sin(seed*1.71))*70:decision==='explore'?28+Math.abs(Math.sin(seed*2.37))*42:decision==='socialize'?12:3;
    if(decision==='socialize'){
      const partner=socialPartnerFor(npc,now);
      if(partner){const side=((Number(npc.id)||npc.slot||0)%2?1:-1),offset=new THREE.Vector3(Math.cos(angle+Math.PI/2)*side*1.8,0,Math.sin(angle+Math.PI/2)*side*1.8);npc.socialPartnerId=partner.id;partner.socialPartnerId=npc.id;partner.socialReservedUntil=now+30000;partner.currentActivity=`waiting to talk with ${npc.name}`;partner.state='socializing';partner.target.copy(partner.position);partner.emotionUntil=now+30000;
        npc.task={kind:'socialize',phase:'travel',label:`meeting ${partner.name} for a conversation`,actionState:'socializing',until:0,duration:6000,partnerId:partner.id,expiresAt:now+30000,offset,eventId:`social:${npc.id}:${partner.id}:${Math.floor(now/1000)}`};npc.currentActivity=npc.task.label;npc.target.set(partner.position.x+offset.x,groundAt(partner.position.x+offset.x,partner.position.z+offset.z)+1.55,partner.position.z+offset.z);npc.routineCount=(npc.routineCount||0)+1;return;
      }
    }
    const [x,z]=chooseOpen(anchor.x+Math.cos(angle)*homeRadius,anchor.z+Math.sin(angle)*homeRadius,isSafe,isRoadway);npc.target.set(x,groundAt(x,z)+1.55,z);
    const labels={work:`on shift as a ${npc.occupation||'local'} in ${npc.neighborhood||'the neighborhood'}`,rest:'resting at home',explore:`exploring ${npc.neighborhood||'the neighborhood'}`,socialize:`taking a walk near home`};
    npc.task={kind:decision,phase:'travel',label:decision==='work'?labels.work:(npc.individual?.travel||labels[decision])||`going about the day near ${npc.neighborhood||'home'}`,actionState:decision==='work'?'working':decision==='rest'?'resting':decision==='explore'?'investigating':'wander',until:0,duration:decision==='work'?18000:decision==='rest'?12000:decision==='explore'?5000:3500,eventId:`routine:${npc.id}:${Math.floor(now/1000)}`};if(decision!=='work')npc.task.actionState=({medic:'first-aid',performer:'dancing',tourist:'photographing',courier:'checking',skeptic:'recording',devout:'praying',protector:'guarding',opportunist:'collecting'})[npc.individual?.kind]||npc.task.actionState;npc.task.duration=npc.individual?.duration||npc.task.duration;npc.currentActivity=npc.task.label;npc.state=decision==='work'||decision==='socialize'?'respond':'wander';npc.routineCount=(npc.routineCount||0)+1;
  }
  function updateNpcTask(npc,now){
    const task=npc.task;if(!task)return;
    if(task.kind==='get_in_car'){
      if(task.phase==='travel'&&npc.position.distanceTo(npc.target)<1.8){task.phase='board';task.until=now+650;npc.state='respond';npc.currentActivity=`getting into their ${npc.vehicle.type}`;npc.target.copy(npc.position);}
      if(task.phase==='board'&&now>=task.until){task.phase='drive';task.startedAt=now;task.until=now+task.duration;npc.inVehicle=true;npc.sprite.visible=false;npc.currentActivity=`driving their ${npc.vehicle.color} ${npc.vehicle.type}`;npc.state='driving';}
      if(task.phase==='drive'){
        const t=Math.max(0,Math.min(1,(now-task.startedAt)/task.duration)),x=task.carStart.x+(task.driveEnd.x-task.carStart.x)*t,z=task.carStart.z+(task.driveEnd.z-task.carStart.z)*t;
        task.vehicleModel.position.set(x,groundAt(x,z),z);npc.position.set(x,groundAt(x,z)+1.55,z);npc.target.copy(npc.position);npc.sprite.position.set(x,npc.position.y-1.55,z);
        if(t>=1){memoryStore.remember(npc,{key:`${task.eventId}:complete`,kind:'event',eventId:`${task.eventId}:complete`,actorIdentity:npc.name,witnessType:'direct',confidence:1,text:`I drove my ${npc.vehicle.color} ${npc.vehicle.type} across the neighborhood.`,at:Date.now()},{once:true});refreshMemory(npc);clearNpcVehicleTask(npc,task);npc.task=null;npc.currentActivity='';npc.state='idle';npc.nextWander=now+8000;}
      }
      return;
    }
    if(task.kind==='socialize'&&task.partnerId!=null){const partner=npcs.find(person=>String(person.id)===String(task.partnerId));if(!partner||partner.collapse||now>task.expiresAt){releaseSocialPair(npc,now);npc.task=null;npc.currentActivity='';return;}partner.socialReservedUntil=now+1600;partner.currentActivity=task.phase==='act'?`talking with ${npc.name}`:`waiting to talk with ${npc.name}`;partner.state='socializing';partner.target.copy(partner.position);if(task.phase==='act'){const toward=npc.position.clone().sub(partner.position);if(toward.lengthSq()>.01)partner.sprite.rotation.y=Math.atan2(toward.x,toward.z);}}
    if(task.kind==='socialize'&&task.phase==='act'){
      const partner=npcs.find(person=>String(person.id)===String(task.partnerId));
      if(!partner||npc.position.distanceTo(partner.position)>3.2){task.phase='travel';task.until=0;if(partner){const offset=task.offset||new THREE.Vector3(1.5,0,0);npc.target.set(partner.position.x+offset.x,groundAt(partner.position.x+offset.x,partner.position.z+offset.z)+1.55,partner.position.z+offset.z);}return;}
    }
    if(task.phase==='travel'&&npc.position.distanceTo(npc.target)<1.8){
      if(task.kind==='socialize'){const partner=npcs.find(person=>String(person.id)===String(task.partnerId));if(!partner||npc.position.distanceTo(partner.position)>3.2)return;}
      task.phase='act';task.until=now+task.duration;npc.state=task.actionState;if(['rest','explore'].includes(task.kind)&&npc.individual)npc.currentActivity=npc.individual.action;npc.target.copy(npc.position);npc.emotionUntil=task.until;if(task.kind==='socialize'){const partner=npcs.find(person=>String(person.id)===String(task.partnerId));if(partner){npc.sprite.rotation.y=Math.atan2(partner.position.x-npc.position.x,partner.position.z-npc.position.z);partner.sprite.rotation.y=Math.atan2(npc.position.x-partner.position.x,npc.position.z-partner.position.z);}}
    }
    if(task.phase==='act'&&now>=task.until){
      if(task.kind==='socialize'){const partner=npcs.find(person=>String(person.id)===String(task.partnerId));if(partner&&npc.position.distanceTo(partner.position)<=3.2){population.converse(npc,partner);for(const person of [npc,partner]){memoryStore.remember(person,{key:`${task.eventId}:${person.id}`,kind:'event',eventId:task.eventId,actorIdentity:person.name,witnessType:'direct',confidence:1,text:`I stopped to talk with ${person===npc?partner.name:npc.name} in the neighborhood.`,at:Date.now()},{once:true});refreshMemory(person);}releaseSocialPair(npc,now);}}
      else if(task.kind==='assist'){
        const patient=npcs.find(person=>String(person.id)===String(task.targetId));
        if(patient&&npc.position.distanceTo(patient.position)<5){
          if(npc.individual?.kind==='medic'&&!patient.collapse){patient.health=Math.min(100,(patient.health??100)+15);onPower({id:'heal',source:npc,target:patient});}
          patient.protected=true;patient.target.copy(patient.position);
          if(!patient.prayerPending){const request=createHelpRequest(patient,householdMembers.get(patient.householdId)||[],Date.now());if(request){patient.helpRequest=request;patient.prayerPending=true;invalidatePrayerCache();rememberHelpRequest(patient,request,'open');onHelpCallout?.({npc:patient,request,distance:patient.position.distanceTo(player.position)});}}
          if(patient.state==='fear')patient.state='respond';
          const text=patient.prayerPending?`I stayed with ${patient.name} and alerted JC that they need ${patient.helpRequest?.objective||'help'}.`:`I checked on ${patient.name} and stayed with them after the incident.`;
          population.remember(npc,'npc-helped');memoryStore.remember(npc,{key:`assisted:${task.eventId}`,kind:'event',eventId:`assisted:${task.eventId}`,actorIdentity:npc.name,witnessType:'direct',confidence:1,text,at:Date.now()},{once:true});refreshMemory(npc);
          memoryStore.remember(patient,{key:`assisted-by:${task.eventId}`,kind:'event',eventId:`assisted-by:${task.eventId}`,actorIdentity:npc.name,witnessType:'direct',confidence:1,text:`${npc.name} came over and stayed with me after the incident.`,at:Date.now()},{once:true});refreshMemory(patient);
        } else {memoryStore.remember(npc,{key:`checked-area:${task.eventId}`,kind:'event',eventId:`checked-area:${task.eventId}`,actorIdentity:npc.name,witnessType:'direct',confidence:1,text:`I checked the area after ${String(npc.event?.type||'the incident').replace(/[-_]/g,' ')} and looked for anyone who needed help.`,at:Date.now()},{once:true});refreshMemory(npc);}
      }
      else if(task.kind==='investigate'){memoryStore.remember(npc,{key:`investigated:${task.eventId}`,kind:'event',eventId:`investigated:${task.eventId}`,actorIdentity:npc.name,witnessType:'direct',confidence:1,text:`I went closer to see what happened nearby.`,at:Date.now()},{once:true});refreshMemory(npc);}
      else if(['work','rest','explore'].includes(task.kind)){const text=task.kind==='work'?`I spent time on a simulated shift as a ${npc.occupation||'local'} in ${npc.neighborhood||'the neighborhood'}.`:task.kind==='rest'?'I went home and rested for a while.':`I explored around ${npc.neighborhood||'the neighborhood'}.`;population.remember(npc,`npc-${task.kind}`);memoryStore.remember(npc,{key:`${task.eventId}:complete`,kind:'event',eventId:`${task.eventId}:complete`,actorIdentity:npc.name,witnessType:'direct',confidence:1,text,at:Date.now()},{once:true});refreshMemory(npc);}
      npc.task=null;npc.currentActivity='';npc.socialPartnerId=null;npc.state='idle';npc.event=null;npc.nextWander=now+(task.kind==='work'?30000:task.kind==='rest'?12000:3500);
    }
  }

  function recycleDeadNpc(npc,now){
    if(npc.task?.vehicleModel)clearNpcVehicleTask(npc,npc.task);
    if(npc.gatherTask?.row)npc.gatherTask.row.claimedBy=null;
    if(npc.pursuedBy)npc.pursuedBy.pursuing=null;activePursuits.delete(npc);
    npc.generation=(npc.generation||0)+1;
    const angle=(npc.slot*2.3999632297+npc.generation*1.618),distance=380+(npc.slot%7)*20;
    const [x,z]=chooseOpen(player.position.x+Math.cos(angle)*distance,player.position.z+Math.sin(angle)*distance,isSafe,isRoadway);
    const profile=population.forSlot(x,z,npc.slot+size*npc.generation);
    Object.assign(npc,profile);npc.name=`${profile.givenName} ${npc.householdSurname}`;npc.contactId=String(profile.id);
    npc.avatar=avatarFor(npc.faction,profile.gender,npc.slot+npc.generation);npc.spriteVariant=npcSpriteVariant(npc.faction,npc.avatar);npc.position.set(x,groundAt(x,z)+1.55,z);npc.target.copy(npc.position);
    npc.sprite.position.set(x,groundAt(x,z),z);npc.sprite.userData.name=npc.name; npc.sprite.userData.avatar=npc.avatar;
    npc.powers=[];npc.powerCooldowns={};npc.stunnedUntil=0;npc.shieldUntil=0;npc.speedUntil=0;npc.individual=npcIndividual(npc);npc.pace=npc.individual.pace;npc.health=100;npc.dead=false;npc.collapse=null;npc.event=null;npc.memory=null;npc.task=null;npc.gatherTask=null;npc.prayerPending=false;npc.helpRequest=null;npc.inventory=[];npc.hasWeapon=npc.faction==='authority'&&Math.random()<.25;npc.criminalIntent=npc.faction==='civilian'&&Math.random()<.012;npc.wantedUntil=0;npc.pursuedBy=null;npc.currentActivity='';npc.state='idle';npc.emotionUntil=0;npc.nextWander=now+Math.random()*4000;npc.witnessMemory=memoryStore.get(npc.id);npc.observedPlayer=null;npc.currentScent=null;scentedNpcs.delete(npc);
    batchesDirty=true;
  }

  function update(dt,now=performance.now()) {
    if(typeof root!=='undefined'&&!root.visible)return;
    if(typeof demonReleases!=='undefined')for(const fx of demonReleases){if(!fx.sprite.visible)continue;const t=Math.max(0,Math.min(1,(now-fx.start)/fx.duration));if(t>=1){fx.sprite.visible=false;continue;}fx.sprite.position.set(fx.origin.x,fx.origin.y+t*2.1,fx.origin.z);fx.sprite.material.opacity=.96*(1-t);fx.sprite.scale.set(1.35*(.85+t*.3),2.7*(1-t*.22),1);fx.sprite.material.rotation=Math.sin(now*.009)*.035;}
    const pendingPrayer=nearestPrayer(player.position);prayerBeacon.visible=!!pendingPrayer;if(pendingPrayer){prayerBeacon.position.set(pendingPrayer.npc.position.x,groundAt(pendingPrayer.npc.position.x,pendingPrayer.npc.position.z),pendingPrayer.npc.position.z);const pulse=1+Math.sin(now*.006)*.08;prayerRing.scale.setScalar(pulse);}
    if(!nextPrayerAt)nextPrayerAt=now+18000;
    if(now>nextPrayerAt){const activeRequests=npcs.reduce((total,n)=>total+(n.prayerPending?1:0),0);const candidates=activeRequests<3?npcs.map(n=>({npc:n,request:!n.prayerPending&&!n.collapse&&n.faction==='civilian'&&n.position.distanceTo(player.position)<120?createHelpRequest(n,householdMembers.get(n.householdId)||[],Date.now()):null})).filter(item=>item.request).sort((a,b)=>a.npc.position.distanceToSquared(player.position)-b.npc.position.distanceToSquared(player.position)):[];const candidate=candidates[0]?.npc,request=candidates[0]?.request;if(candidate&&request){candidate.helpRequest=request;candidate.prayerPending=true;invalidatePrayerCache();candidate.event={type:'prayer-request',position:candidate.position.clone(),time:now};candidate.emotionUntil=now+20000;candidate.state=request.type==='comfort'?'fear':'respond';candidate.target.copy(candidate.position);rememberHelpRequest(candidate,request,'open');onReport?.(`${candidate.name.toUpperCase()} NEEDS HELP · ${request.objective.toUpperCase()} · ${request.text}`);onHelpCallout?.({npc:candidate,request,distance:candidate.position.distanceTo(player.position)});batchesDirty=true;}nextPrayerAt=now+12000;}
    if(typeof previousCameraX==='undefined'){
      const playerPosition=player.position,cameraPosition=camera?.position||playerPosition;
      const npcList=npcs||[];
      for(const npc of npcList){
        if(!npc.sprite)continue;
        const dx=npc.target.x-npc.position.x,dz=npc.target.z-npc.position.z,length=Math.hypot(dx,dz),running=npc.state==='fear'||npc.state==='retreat',speed=running?4.4:npc.state==='respond'?2.6:1.1;
        if(length>.12){const step=Math.min(length,speed*dt),oldX=npc.position.x,oldZ=npc.position.z,nx=oldX+dx/length*step,nz=oldZ+dz/length*step;if(isSafe(nx,nz,1.4)){npc.position.x=nx;npc.position.z=nz;}else if(isSafe(nx,oldZ,1.4))npc.position.x=nx;else if(isSafe(oldX,nz,1.4))npc.position.z=nz;const moved=Math.hypot(npc.position.x-oldX,npc.position.z-oldZ);if(moved>.0001){npc.position.y=groundAt(npc.position.x,npc.position.z)+1.55;npc.gait+=moved*(running?.95:.62);npc.blockedSince=null;}else if(dt>0){npc.blockedSince??=now;if(now-npc.blockedSince>350){const angle=Math.atan2(dz,dx)+Math.PI/2;const [x,z]=chooseOpen(npc.position.x+Math.cos(angle)*5,npc.position.z+Math.sin(angle)*5,isSafe);npc.target.set(x,groundAt(x,z)+1.55,z);npc.nextWander=now+800;npc.blockedSince=null;}}npc.moving=moved>.0001;}else npc.moving=false;
        npc.sprite.position.set(npc.position.x,npc.position.y-1.55,npc.position.z);if(length>.12)npc.sprite.rotation.y=Math.atan2(dx,dz);npc.pose=npc.moving?(running?31+Math.floor(npc.gait/.45)%8:23+Math.floor(npc.gait/.6)%8):npc.state==='respond'?6:npc.state==='awe'?11:0;npc.animationSpeed=npc.moving?speed:0;
      }
      rebuildNpcPhotoBatches({npcs:npcList,batches,cameraPosition});
      report(now);return;
    }
    const playerPosition=player.position;
    tickCombat(dt,now);updatePursuits(now);updatePlayerWanted(now);
    updateScent(now);
    const px=playerPosition.x,pz=playerPosition.z,cameraPosition=camera?.position||playerPosition,cameraX=cameraPosition.x,cameraZ=cameraPosition.z;
    const cameraMoved=!Number.isFinite(previousCameraX)||Math.abs(cameraX-previousCameraX)>1.5||Math.abs(cameraZ-previousCameraZ)>1.5;
    const playerMoved=!Number.isFinite(previousPlayerX)||Math.abs(px-previousPlayerX)>1.25||Math.abs(pz-previousPlayerZ)>1.25;
    // Spread the full 500-person update across frames: each NPC runs at 12.5 Hz.
    const shouldSimulate=now-lastSimulation>=80;
    let changed=false;
    if(shouldSimulate){
      const elapsed=lastSimulation<0?Math.max(.008,dt):Math.max(.008,(now-lastSimulation)/1000);
      lastSimulation=now;
      const airborne=!!(globalThis.JC_AUTOPILOT_TARGET_TILE||globalThis.JC_AUTOPILOT_PREPARING||globalThis.JC_AUTOPILOT_LANDING||(globalThis.JC_FLIGHT_HEIGHT||0)>40);
      const relocation=selectNpcRelocations(npcs,playerPosition,now,relocationCursor,{mobile,airborne});relocationCursor=relocation.cursor;
      for(const npc of npcs) {
      if(!npc.sprite)continue;
      if(npc.missionHeld){npc.moving=false;npc.target.copy(npc.position);continue;}
      if(!shouldUpdateNpc(npc,now,(npc.position.x-px)**2+(npc.position.z-pz)**2))continue;
      const npcElapsed=npcStepSeconds(npc,now);
      if(now<(npc.stunnedUntil||0)&&!npc.collapse){npc.moving=false;npc.state='stunned';npc.target.copy(npc.position);changed=true;continue;}
      if(npc.powers?.length&&now>=(npc.nextPowerCheck||0)){npc.nextPowerCheck=now+500;const choice=chooseNpcPower(npc,npcs,now,(a,b)=>canSee(a.position,b.position,a));if(choice)applyNpcPower(npc,choice,now,{damage:applyDamage,push:(target,origin,distance)=>pushNpc(target,origin,distance),effect:detail=>{onPower(detail);batchesDirty=true;}});}

      const impact=vehicleAt(npc.position.x,npc.position.z,2.4);if(impact&&now-(npc.lastTrafficImpact||0)>1800){npc.lastTrafficImpact=now;npc.health=Math.max(0,(npc.health??100)-38);npc.state='injured';npc.emotionUntil=now+2600;population.remember(npc,'traffic-impact');memoryStore.remember(npc,{key:'traffic:hit',kind:'event',text:'I was struck by a vehicle in the street.',at:Date.now()});refreshMemory(npc);onVehicleHit(npc);const away=new THREE.Vector3(npc.position.x-impact.x,0,npc.position.z-impact.z).normalize();npc.collapse={position:npc.position.clone().add(new THREE.Vector3(0,3,0)),vy:3.5,vx:away.x*3,vz:away.z*3,floor:groundAt(npc.position.x,npc.position.z)+1.55,start:now,fate:'traffic'};continue;}
      let distance=npc.position.distanceTo(playerPosition);
      if(isRoadway(npc.position.x,npc.position.z)&&!npc.gatherTask){const [x,z]=chooseOpen(npc.position.x,npc.position.z,isSafe,isRoadway);npc.target.set(x,groundAt(x,z)+1.55,z);npc.state='wander';npc.nextWander=now+1800;}
      if(relocation.candidates.has(npc)&&npcCanRelocate(npc,playerPosition,now)&&!isNpcInteractionTarget(npcs,npc)){
        const attempt=npc.relocationAttempts||0,spot=findNpcRelocationSpot({slot:npc.slot,player:playerPosition,attempt,cameraPosition:camera?.position,canRelocate,isSafe,isRoadway});
        npc.relocationAttempts=spot?0:attempt+1;
        if(spot){
          const {x,z,px:targetX,pz:targetZ}=spot,household=householdForSlot(npc.slot,x,z);Object.assign(npc,household);npc.homePosition={x,z};npc.householdHome={x,z,neighborhood:household.neighborhood,style:household.homeStyle};npc.position.set(targetX,groundAt(targetX,targetZ)+1.55,targetZ);npc.target.copy(npc.position);npc.event=null;npc.memory=null;npc.task=null;npc.currentActivity='';npc.state='idle';npc.nextWander=now+1800;distance=npc.position.distanceTo(playerPosition);
        }
      }
      if((npc.allegiance==='satanic'&&getInfluencer()==='jesus'||npc.allegiance==='religious'&&getInfluencer()==='satan')&&distance<48&&now>npc.emotionUntil) {
        npc.state='retreat';npc.event={type:'JC-nearby',position:playerPosition.clone(),time:now};npc.emotionUntil=now+3500;setDestination(npc,playerPosition,38);
      }
      if((npc.allegiance==='religious'&&getInfluencer()==='jesus'||npc.allegiance==='satanic'&&getInfluencer()==='satan')&&distance<60&&now>npc.emotionUntil) {
        npc.state='awe';npc.event={type:'JC-nearby',position:playerPosition.clone(),time:now};npc.emotionUntil=now+2600;setDestination(npc,playerPosition,Math.max(12,Math.min(26,distance*.55)));
      }
      if(npc.event&&now<npc.emotionUntil) {
        // The event target is chosen once in signal(); per-frame work stays light.
      } else {
        npc.event=null;
        if(npc.socialReservedUntil>now&&!npc.task){npc.state='socializing';npc.target.copy(npc.position);npc.currentActivity||='talking with a neighbor';if(npc.socialPartnerId!=null){const partner=npcs.find(person=>String(person.id)===String(npc.socialPartnerId));if(partner){npc.sprite.rotation.y=Math.atan2(partner.position.x-npc.position.x,partner.position.z-npc.position.z);}}}
        else if(!npc.task&&!npc.gatherTask&&(now>npc.nextWander||npc.position.distanceTo(npc.target)<1.5))startRoutineTask(npc,now);
      }
      const dx=npc.target.x-npc.position.x,dz=npc.target.z-npc.position.z,len=Math.hypot(dx,dz);
      if(npc.collapse){const c=npc.collapse;c.vy-=9.81*npcElapsed;c.position.y+=c.vy*npcElapsed;c.position.x+=c.vx*npcElapsed;c.position.z+=c.vz*npcElapsed;if(c.position.y<=c.floor){c.position.y=c.floor;c.vy=0;if(c.fate==='satan'){c.burnUntil??=now+2200;if(!c.fire){c.fire=fireSprites.find(sprite=>!sprite.visible)||fireSprites[0];if(c.fire){c.fire.visible=true;c.fire.position.set(c.position.x,c.floor+.85,c.position.z);}}if(c.fire)c.fire.material.rotation=Math.sin(now*.02)*.08;if(now>=c.burnUntil){if(c.fire)c.fire.visible=false;npc.collapse=null;npc.position.set(player.position.x+300+Math.random()*120,groundAt(player.position.x+300,player.position.z+300)+1.55,player.position.z+300);npc.target.copy(npc.position);npc.state='idle';npc.nextWander=now+1000;npc.event=null;}}else if(c.fate==='death'&&now-c.start>4200){recycleDeadNpc(npc,now);changed=true;continue;}else if((c.fate==='shot'||c.fate==='weapon')&&now-c.start>4200){npc.position.set(c.position.x,c.floor,c.position.z);npc.collapse=null;npc.health=Math.max(25,npc.health||0);npc.state='injured';npc.currentActivity=c.fate==='shot'?'recovering from the gunshot':'recovering from an attack';npc.emotionUntil=now+4500;npc.event={type:c.fate==='shot'?'recovered-from-gunshot':'recovered-from-attack',position:npc.position.clone(),time:now};setDestination(npc,npc.position,9);}else if(c.fate!=='shot'&&c.fate!=='weapon'&&c.fate!=='death'&&now-c.start>1250){npc.position.copy(c.position);npc.collapse=null;npc.state='awe';npc.emotionUntil=now+4200;npc.event={type:'rescued',position:player.position.clone(),time:now};setDestination(npc,player.position,Math.max(10,npc.position.distanceTo(player.position)));}}else npc.position.copy(c.position);npc.sprite.position.set(npc.position.x,npc.position.y-1.55,npc.position.z);changed=true;continue;}
      const running=npc.state==='fear'||npc.state==='retreat'||npc.playerPursuit;
      const speed=(npc.playerPursuit?5.2:running?4.4:npc.state==='respond'?2.6:1.1)*(npc.pace||1)*(now<(npc.speedUntil||0)?2.4:1);
      if(len>.12) {
        const step=Math.min(len,speed*npcElapsed),nx=npc.position.x+dx/len*step,nz=npc.position.z+dz/len*step;
        const previousX=npc.position.x,previousZ=npc.position.z;
        if(isSafe(nx,nz,1.4)&&!isRoadway(nx,nz)){npc.position.x=nx;npc.position.z=nz;}
        else if(isSafe(nx,npc.position.z,1.4)&&!isRoadway(nx,npc.position.z))npc.position.x=nx;
        else if(isSafe(npc.position.x,nz,1.4)&&!isRoadway(npc.position.x,nz))npc.position.z=nz;
        const moved=Math.hypot(npc.position.x-previousX,npc.position.z-previousZ);
        if(moved>.0001){npc.position.y=groundAt(npc.position.x,npc.position.z)+1.55;npc.stepDistance+=moved;npc.gait+=moved*Math.PI*2/(running?2.6:1.45);npc.blockedSince=null;}
        else if(elapsed>0){npc.blockedSince??=now;if(now-npc.blockedSince>350){const angle=Math.atan2(dz,dx)+Math.PI/2;const [x,z]=chooseOpen(npc.position.x+Math.cos(angle)*5,npc.position.z+Math.sin(angle)*5,isSafe,isRoadway);npc.target.set(x,groundAt(x,z)+1.55,z);npc.nextWander=now+800;npc.blockedSince=null;}}
        npc.moving=moved>.0001;
      }
      if(len<=.12)npc.moving=false;
      npc.sprite.position.set(npc.position.x,npc.position.y-1.55,npc.position.z);
      let faceX=dx,faceZ=dz;
      if(!npc.moving&&npc.socialPartnerId!=null){const partner=npcs.find(other=>other.id===npc.socialPartnerId);if(partner){faceX=partner.position.x-npc.position.x;faceZ=partner.position.z-npc.position.z;}}
      if(Math.hypot(faceX,faceZ)>.12){const desiredYaw=Math.atan2(faceX,faceZ),delta=Math.atan2(Math.sin(desiredYaw-npc.sprite.rotation.y),Math.cos(desiredYaw-npc.sprite.rotation.y));npc.sprite.rotation.y+=Math.max(-7*npcElapsed,Math.min(7*npcElapsed,delta));}
      const pose=npc.moving?(running?31:23)+Math.floor(npc.gait/(Math.PI*2)*8)%8:npc.state==='respond'||npc.state==='socializing'?6:npc.state==='working'?3:npc.state==='investigating'||npc.state==='awe'?11:0;npc.pose=pose;npc.animationSpeed=npc.moving?speed:0;
      if(typeof updateNpcTask==='function')updateNpcTask(npc,now);
      changed=true;
      }
    }
    groqPlanner.update(npcs,playerPosition,now);
    const volumeChanged=volumeCrowd.update(npcs,playerPosition,now);
    batchesDirty ||= changed||cameraMoved||playerMoved||volumeChanged||batches.some(batch=>batch.count>0);
    if(batchesDirty&&now-lastBatchBuild>=(mobile?50:33)){
      rebuildNpcPhotoBatches({npcs,batches,cameraPosition,centerPosition:playerPosition,maxDistance:220,now});
      batchesDirty=false;lastBatchBuild=now;previousCameraX=cameraX;previousCameraZ=cameraZ;previousPlayerX=px;previousPlayerZ=pz;
    }
    if(now-lastSocialUpdate>2000){
      lastSocialUpdate=now;const cells=new Map();for(const npc of npcs){const key=`${Math.floor(npc.position.x/12)},${Math.floor(npc.position.z/12)}`;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(npc);}
      let rumorsThisTick=0;
      for(let n=0;n<16;n++){const speaker=npcs[socialCursor++%npcs.length];if(speaker.collapse||speaker.moving)continue;const cx=Math.floor(speaker.position.x/12),cz=Math.floor(speaker.position.z/12);let heard=0;for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const listener of cells.get(`${cx+dx},${cz+dz}`)||[]){if(heard>=2||listener===speaker||listener.collapse||now-(listener.lastPersuaded||0)<15000||speaker.position.distanceToSquared(listener.position)>144)continue;population.converse(speaker,listener);if(rumorsThisTick<2){const rumor=createNpcRumor(speaker,listener);if(rumor&&memoryStore.remember(listener,rumor,{once:true})){refreshMemory(listener);population.remember(listener,'heard-rumor');rumorsThisTick++;}}listener.lastPersuaded=now;heard++;}}
    }
    if(now-lastMemorySave>10000){population.flush();memoryStore.flush();lastMemorySave=now;}
    report(now);
  }

  function collapseAt({position,heightMetres=24}={},fate='jesus'){if(!position)return 0;const center=new THREE.Vector3(position.x,position.y,position.z),radius=Math.max(18,Math.min(70,(heightMetres||24)*.8));let count=0;for(const npc of npcs){if(npc.faction!=='civilian'||npc.collapse||npc.position.distanceTo(center)>radius)continue;const angle=Math.random()*Math.PI*2,spawn=new THREE.Vector3(npc.position.x,center.y+Math.max(7,(heightMetres||24)*(.55+Math.random()*.35)),npc.position.z);npc.collapse={position:spawn,vy:-2-Math.random()*4,vx:Math.cos(angle)*2,vz:Math.sin(angle)*2,floor:groundAt(spawn.x,spawn.z)+1.55,start:performance.now(),fate:fate==='satan'?'satan':'jesus'};npc.position.copy(spawn);population.remember(npc,fate==='satan'?'infernal-collapse':'rescued');population.influence(npc,fate,fate!=='satan');npc.state='falling';npc.event={type:'building-collapse',position:center.clone(),time:performance.now()};npc.emotionUntil=performance.now()+8000;count++;if(count>=12)break;}batchesDirty=true;return count;}
  function pushNpc(npc,origin,distance){const dx=npc.position.x-origin.x,dz=npc.position.z-origin.z,len=Math.hypot(dx,dz)||1;for(let t=1;t<=Math.abs(distance);t++){const x=npc.position.x+dx/len*Math.sign(distance),z=npc.position.z+dz/len*Math.sign(distance);if(!isSafe(x,z,1.4)||isRoadway(x,z))break;npc.position.set(x,groundAt(x,z)+1.55,z);}npc.target.copy(npc.position);batchesDirty=true;}
  function grantAbility(npc,id,enabled=true){const ok=npcs.includes(npc)&&grantNpcPower(npc,id,enabled);if(ok){try{const saved=JSON.parse(localStorage.getItem('jc-npc-powers')||'{}');saved[npc.contactId]=npc.powers;localStorage.setItem('jc-npc-powers',JSON.stringify(saved));}catch{}npc.currentActivity=`${enabled?'received':'released'} ${NPC_POWERS[id].name}`;memoryStore.remember(npc,{key:`power:${id}:${enabled}`,kind:'event',text:`${enabled?'I received':'I released'} the ability ${NPC_POWERS[id].name}.`,at:Date.now()});refreshMemory(npc);batchesDirty=true;}return ok;}
  let nextPrayerAt=0;
  return {npcs,grantAbility,pushNpc,observePlayer,recognizeSpeaker,startVehicleTrip,resolvePrayer,memorySummary:id=>memoryStore.summary(id),population,populationSize:population.size,signal,signalDeferred,applyDamage,hitByShot,releasePossession,answerPrayer,nearestPrayer,wantedLevel:()=>wanted.stars,wantedInfo:()=>({stars:wanted.stars,officerSight:playerWantedSeen}),ruinLives,collapseAt,update,setVisible(value){root.visible=!!value;},dispose(){disposed=true;globalThis.removeEventListener?.('pagehide',memoryStore.flush);memoryStore.flush();for(const npc of npcs)if(npc.task?.vehicleModel)clearNpcVehicleTask(npc,npc.task);groqPlanner.dispose();volumeCrowd.dispose();population.flush();scene.remove(root);for(const mesh of batches)mesh.geometry.dispose();prayerBeam.geometry.dispose();prayerBeam.material.dispose();prayerRing.geometry.dispose();prayerRing.material.dispose();projectileGeo.dispose();projectileMat.dispose();fireSprites.forEach(s=>{s.material.dispose();});demonReleases.forEach(row=>row.sprite.material.dispose());demonReleaseTexture?.dispose();fireTexture?.dispose();atlas.dispose();material.dispose();walkAtlas.dispose();walkMaterial.dispose();}};
}
