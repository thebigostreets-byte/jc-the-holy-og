import * as THREE from './three.module.js';
import {projectWaypoint} from './jc-waypoint.js';

const jesusMissions=[
 {title:'Street-side triage',instruction:'Heal the injured resident',powers:['heal','restore'],reward:25},
 {title:'A safe place',instruction:'Protect the frightened resident with Shield or Sanctuary',powers:['shield','sanctuary'],reward:30},
 {title:'Hope on the Strip',instruction:'Bless the doubtful resident',powers:['bless','redemption-wave'],reward:35},
 {title:'First-aid delivery',instruction:'Find a FIRST AID kit, then press J or tap MORE / USE ITEM near the injured resident',powers:[],item:'medkit',reward:40}
];
const satanMissions=[
 {title:'A willing heart',instruction:'Use Soul Corruption on the marked resident',powers:['soul-corruption'],reward:25},
 {title:'Spread despair',instruction:'Use Ruin Lives near the marked resident',powers:['ruin-lives'],reward:30},
 {title:'Break the landmark',instruction:'Destroy a building near the marked resident',powers:['building-destruction','crumble','explode','judgment-storm','heavenly-spear'],reward:35},
 {title:'Set the Strip ablaze',instruction:'Get within 80 m of the marked resident and use Hellfire; the fire must ignite within 125 m of them',powers:['lightning'],event:'building-fire',reward:40}
];

export function createCityMissions({scene,player,npcs,population,camera,onReward=()=>{},onSatanReward=()=>{},onStatus=()=>{},onMissionAction=()=>{}}){
 const panel=document.createElement('div');panel.id='jcMissionPanel';panel.className='jc-mission-panel';panel.style.cssText='position:fixed;left:176px;top:150px;z-index:45;max-width:280px;background:#101728ed;color:#fff;border:1px solid #dfbc70;border-radius:12px;padding:12px;font:14px/1.4 system-ui;pointer-events:auto;box-shadow:0 8px 24px #0009';
 panel.hidden=true;
 const text=document.createElement('div'),button=document.createElement('button');text.style.whiteSpace='pre-line';button.type='button';button.textContent='START RESCUE';button.style.cssText='margin-top:8px;padding:8px 12px;border-radius:8px;background:#e7c579;color:#201c14;border:0;font-weight:800';panel.append(text,button);document.body.append(panel);
 const waypoint=document.createElement('div');waypoint.id='jcMissionWaypoint';waypoint.style.cssText='position:fixed;z-index:48;display:none;pointer-events:none;transform:translate(-50%,-50%);text-align:center;color:#fff4ce;font:700 12px/1.3 system-ui;text-shadow:0 2px 5px #000';waypoint.innerHTML='<span style="display:block;font-size:34px;color:#ffd376;text-shadow:0 0 10px #ffc84d,0 2px 5px #000">▲</span><span></span>';document.body.append(waypoint);const waypointText=waypoint.querySelector('span:last-child');
 const approach=document.createElement('progress');approach.className='jc-mission-approach';approach.max=1;approach.value=0;approach.hidden=true;approach.ariaLabel='Approach the marked resident';panel.append(approach);
 const marker=new THREE.Mesh(new THREE.TorusGeometry(1.4,.055,5,32),new THREE.MeshBasicMaterial({color:0xffd376,toneMapped:false}));marker.rotation.x=Math.PI/2;marker.visible=false;scene.add(marker);
 let mode='jesus',active=null,completed={jesus:0,satan:0},next=0,last=0,hintText='',hintUntil=0;
 const begunSessions=new Set();
 try{completed.jesus=Number(localStorage.getItem('jc-rescues'))||0;completed.satan=Number(localStorage.getItem('jc-satan-missions'))||0;}catch{}
 const startLabel=()=>mode==='satan'?'START INFERNAL MISSION':'START RESCUE';
 const missionsForMode=()=>mode==='satan'?satanMissions:jesusMissions;
 const displayName=target=>String(target?.name||'resident').replace(/\s+\d{4,}$/,'').trim();
 const storageKey=()=>mode==='satan'?'jc-satan-missions':'jc-rescues';
 const saveCompleted=()=>{try{localStorage.setItem(storageKey(),String(completed[mode]));}catch{}};
 function complete(message){const finished=active;completed[mode]++;saveCompleted();(mode==='satan'?onSatanReward:onReward)(finished.reward);text.textContent=`${message} · +${finished.reward} ${mode==='satan'?'infernal favor':'grace'} · ${completed[mode]} ${mode==='satan'?'infernal missions':'rescues'}`;active=null;hintText='';hintUntil=0;marker.visible=false;waypoint.style.display='none';button.hidden=true;approach.hidden=true;next=performance.now()+6500;onStatus(`${message} · +${finished.reward} ${mode==='satan'?'INFERNAL FAVOR':'GRACE'}`);}
 function start(){if(active)return false;const candidates=npcs.filter(n=>n.faction==='civilian'&&!n.collapse&&!n.missionHeld&&Number(n.health??100)>0&&n.position.distanceTo(player.position)<180).sort((a,b)=>a.position.distanceToSquared(player.position)-b.position.distanceToSquared(player.position));const target=candidates[completed[mode]%Math.min(3,candidates.length)];if(!target){text.textContent='Move closer to residents to find a mission.';return false;}const mission=missionsForMode()[completed[mode]%missionsForMode().length];active={...mission,target,mode,startDistance:target.position.distanceTo(player.position)};target.missionHeld=true;target.target.copy(target.position);
  if(mode==='jesus'){target.state=mission.item||mission.powers.includes('heal')?'injured':'fear';if(mission.item||mission.powers.includes('heal'))target.health=25;button.textContent='START RESCUE';text.textContent=`${mission.title}\nGO TO ${target.name}\n${mission.instruction}`;}
  else{target.state='tempted';target.emotionUntil=performance.now()+9000;button.textContent='START INFERNAL MISSION';text.textContent=`${mission.title}\nTARGET: ${target.name}\n${mission.instruction}`;}
  const distance=Math.round(target.position.distanceTo(player.position)),name=displayName(target);text.textContent=mode==='satan'?`${mission.title} · TARGET: ${name} · ${distance} m\n${mission.instruction}`:`${mission.title} · GO TO ${name} · ${distance} m\n${mission.instruction}`;waypointText.textContent=`${name} · ${distance} m`;waypoint.style.display='block';if(camera){const screen=projectWaypoint(camera,target.position.clone().add(new THREE.Vector3(0,1.6,0)),innerWidth,innerHeight,74,{element:waypoint});waypoint.style.display=screen.hidden?'none':'block';waypoint.style.left=`${screen.x}px`;waypoint.style.top=`${screen.y}px`;waypoint.firstElementChild.style.transform=`rotate(${screen.angle}rad)`;}hintText='';hintUntil=0;button.hidden=true;marker.visible=true;
  refreshAction();return true;
 }
 const missionRange=mission=>mission.mode==='satan'&&mission.powers.includes('ruin-lives')?75:mission.mode==='satan'&&(mission.powers.includes('building-destruction')||mission.event==='building-fire')?80:18;
 const powerLabels={heal:'HEAL RESIDENT',shield:'PROTECT RESIDENT',bless:'BLESS RESIDENT','soul-corruption':'CORRUPT SOUL','ruin-lives':'SPREAD DESPAIR',crumble:'CRUMBLE BUILDING',lightning:'CAST HELLFIRE'};
 function refreshAction(){
  if(active)validateTarget();
  approach.hidden=!active;if(!active){button.textContent=startLabel();button.disabled=false;return;}
  const distance=active.target.position.distanceTo(player.position),range=missionRange(active),remaining=Math.max(0,Math.ceil(distance-range));
  approach.value=Math.max(0,Math.min(1,1-Math.max(0,distance-range)/Math.max(1,active.startDistance-range)));
  button.hidden=false;button.disabled=remaining>0||!!active.item&&!active.itemCollected;
  const powerId=active.powers.find(id=>id!=='building-destruction');
  button.textContent=active.item&&!active.itemCollected?'FIND FIRST AID':remaining>0?`GET ${remaining} M CLOSER`:active.item?'DELIVER FIRST AID':powerLabels[powerId]||'USE MISSION POWER';
 }
 button.onclick=()=>{if(!active){start();return;}refreshAction();if(!active||button.disabled)return;onMissionAction({powerId:active.powers.find(id=>id!=='building-destruction'),itemId:active.item||null,target:active.target});};
 function beginSession(){if(begunSessions.has(mode)||completed[mode]>0||active)return false;if(!start())return false;begunSessions.add(mode);onStatus(mode==='satan'?'FIRST MISSION · FOLLOW THE GOLD MARKER TO YOUR TARGET':'FIRST RESCUE · FOLLOW THE GOLD MARKER, THEN TAP HEAL RESIDENT');return true;}
 function validateTarget(){if(!active)return false;if(!active.target.collapse&&Number(active.target.health??100)>0)return true;active.target.missionHeld=false;active=null;marker.visible=false;waypoint.style.display='none';button.hidden=false;button.disabled=false;approach.hidden=true;next=performance.now()+1500;text.textContent='This resident is unavailable. Start another mission.';return false;}
 function canUsePower(id){if(active&&!validateTarget())return true;if(!active||active.mode!==mode||!active.powers.includes(id))return true;const {target}=active,distance=target.position.distanceTo(player.position),name=displayName(target),range=active.mode==='satan'&&active.powers.includes('ruin-lives')?75:active.mode==='satan'&&(active.powers.includes('building-destruction')||active.event==='building-fire')?80:18;if(distance<=range)return true;const remaining=Math.max(1,Math.ceil(distance-range)),rounded=Math.round(distance);hintText=`${active.title} · ${name.toUpperCase()} IS ${rounded} M AWAY · GET WITHIN ${range} M\n${active.instruction}`;hintUntil=performance.now()+2600;text.textContent=hintText;onStatus(`MOVE ${remaining} M CLOSER TO ${name.toUpperCase()} TO HELP`);return false;}
 function usePower(id){if(!validateTarget())return false;if(!active||active.mode!==mode||!active.powers.includes(id))return false;if(!canUsePower(id))return 'too-far';const {target}=active;
  if(mode==='jesus'){target.health=100;target.protected=true;target.state='awe';target.missionHeld=false;target.emotionUntil=performance.now()+7000;population.remember(target,'rescued');population.influence(target,'jesus',true);complete('RESIDENT SAVED');return true;}
  if(id==='soul-corruption'){target.missionHeld=false;target.state='tempted';target.decision='approach';target.emotionUntil=performance.now()+9000;target.courage=Number.isFinite(target.courage)?target.courage:0;population.remember(target,'soul-corruption');population.influence(target,'satan',true);complete('SOUL CORRUPTED');return true;}
  if(id==='ruin-lives'){target.missionHeld=false;target.courage=Number.isFinite(target.courage)?target.courage:0;population.remember(target,'devil-ruined-life');population.influence(target,'satan',true);complete('DESPAIR SPREAD');return true;}
  if(id==='building-destruction')return false;
  // Building abilities complete only after the map engine confirms a nearby
  // building was actually destroyed, through the event listener below.
  return true;
 }
 function pickupItem(itemId){if(!active||mode!=='jesus'||active.mode!=='jesus'||active.item!==itemId)return false;active.itemCollected=true;hintText='FIRST AID SECURED · USE IT WITHIN 18 M OF THE MARKED RESIDENT';hintUntil=performance.now()+5000;onStatus('FIRST AID SECURED · RETURN TO THE MARKED RESIDENT');return true;}
 function useItem(itemId){if(!validateTarget())return false;if(!active||mode!=='jesus'||active.mode!=='jesus'||active.item!==itemId)return false;if(!active.itemCollected){hintText='FIND A FIRST AID KIT BEFORE HELPING THIS RESIDENT';hintUntil=performance.now()+3000;onStatus('FIND A FIRST AID KIT FOR THE MARKED RESIDENT');return 'not-collected';}const {target}=active,distance=target.position.distanceTo(player.position);if(distance>18){const remaining=Math.max(1,Math.ceil(distance-18));onStatus(`MOVE ${remaining} M CLOSER TO DELIVER FIRST AID`);hintText=`FIRST-AID DELIVERY · GET WITHIN 18 M OF ${displayName(target).toUpperCase()}`;hintUntil=performance.now()+3000;return 'too-far';}target.health=100;target.protected=true;target.state='awe';target.missionHeld=false;target.emotionUntil=performance.now()+7000;population.remember(target,'rescued');population.influence(target,'jesus',true);complete('FIRST AID DELIVERED');return true;}
 function onBuildingDestroyed(event){if(active&&!validateTarget())return;if(mode!=='satan'||!active||active.mode!=='satan'||!active.powers.includes('building-destruction'))return;const p=event?.detail?.position;if(!p)return;const point=new THREE.Vector3(p.x,p.y,p.z);if(active.target.position.distanceTo(point)>125)return;active.target.missionHeld=false;active.target.courage=Number.isFinite(active.target.courage)?active.target.courage:0;population.remember(active.target,'infernal-building-destruction');population.influence(active.target,'satan',true);complete('BUILDING DESTROYED');}
 function onFireStarted(event){if(active&&!validateTarget())return false;if(mode!=='satan'||!active||active.mode!=='satan'||active.event!=='building-fire'||event?.source!=='satan'||event?.result!=='ignited'||!event.position)return false;const point=new THREE.Vector3(event.position.x,event.position.y||0,event.position.z);if(active.target.position.distanceTo(point)>125)return false;active.target.missionHeld=false;population.remember(active.target,'infernal-fire');population.influence(active.target,'satan',true);complete('HELLFIRE IGNITED');return true;}
 globalThis.window?.addEventListener?.('jc:building-destroyed',onBuildingDestroyed);
 function setMode(value){if(value!=='jesus'&&value!=='satan')return false;if(value===mode)return true;active?.target&&(active.target.missionHeld=false);active=null;hintText='';hintUntil=0;marker.visible=false;waypoint.style.display='none';mode=value;button.textContent=startLabel();text.textContent=mode==='satan'?`INFERNAL MISSIONS · ${completed.satan} completed`:`CITY RESCUES · ${completed.jesus} saved`;next=0;return true;}
 function update(now,visible){panel.hidden=!visible;marker.visible=!!active&&visible;waypoint.style.display=active&&visible?'block':'none';if(!visible)return;if(active){marker.position.copy(active.target.position);marker.position.y-=1.45;if(camera){const position=projectWaypoint(camera,active.target.position.clone().add(new THREE.Vector3(0,1.6,0)),innerWidth,innerHeight,74,{element:waypoint});waypoint.style.display=position.hidden?'none':'block';waypoint.style.left=`${position.x}px`;waypoint.style.top=`${position.y}px`;waypoint.firstElementChild.style.transform=`rotate(${position.angle}rad)`;}if(now-last>180){last=now;const distance=Math.round(player.position.distanceTo(active.target.position)),name=displayName(active.target);text.textContent=now<hintUntil?hintText:mode==='satan'?`${active.title} · TARGET: ${name} · ${distance} m\n${active.instruction}`:`${active.title} · GO TO ${name} · ${distance} m\n${active.instruction}`;waypointText.textContent=`${name} · ${distance} m`;}}
  else if(now>next){button.hidden=false;if(mode==='satan'){text.textContent=`INFERNAL MISSIONS · ${completed.satan} completed`;}
   else{text.textContent=`CITY RESCUES · ${completed.jesus} saved`;}}
 }
 function updateMission(now,visible){
  if(active)validateTarget();
  update(now,visible);refreshAction();
 }
 return {canUsePower,usePower,pickupItem,useItem,getTargetForPower:id=>validateTarget()&&active.powers.includes(id)?active.target:null,fireStarted:onFireStarted,update:updateMission,start,beginSession,setMode,getMode:()=>mode,getProgress:()=>({...completed}),getState:()=>({mode,active:active?{title:active.title,target:displayName(active.target),distance:active.target.position.distanceTo(player.position),range:missionRange(active),powerId:active.powers.find(id=>id!=='building-destruction'),itemId:active.item||null}:null,completed:{...completed}}),dispose(){if(active)active.target.missionHeld=false;globalThis.window?.removeEventListener?.('jc:building-destroyed',onBuildingDestroyed);scene.remove(marker);marker.geometry.dispose();marker.material.dispose();panel.remove();waypoint.remove();}};
}
