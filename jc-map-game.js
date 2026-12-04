import {installPlaceFinder,drawPlaces} from './vegas-places.js';
import {initialDaylight,blenderFacadeGlow,blenderFacadeTint,setBlenderSurfaceLighting} from './blender-realism.js?v=475-color-grounding';
import {installReleaseExperience} from './release-experience.js?v=phone-resume-v1';
import {NPC_POWERS} from './npc-empowerment.js';
import {DARK_ABILITIES,COMBAT_EFFECTS,combatTargets} from './combat-abilities.js';
import {createAirportWorld} from './airport-world.js';
import {autopilotSteering,AUTOPILOT_HYPERSONIC_SPEED} from './autopilot.js?v=hypersonic-v1';
import {autopilotStreamPolicy} from './predictive-streaming.js?v=276';
import {sectionAtWorldPosition} from './city-streaming.js';
import {findLandingSpotAsync} from './landing-spot.js';
import {createRuntimePerformance,setMaterialMap} from './runtime-performance.js';
import {nearestAvailableSoul} from './soul-targeting.js';
const runtimePerformance=createRuntimePerformance();window.JC_PERFORMANCE=runtimePerformance;
import {createStandardController} from './standard-controller.js';
import {createDivineDriveState,stepDivineDrive,resetDivineDrive,activateDivineShield,toggleDivineHover} from './divine-driving.js';
import {installDeviceCityDownload} from './device-city-ui.js';
import {installStartupPreload} from './startup-preload.js?v=instant-render-v1';
import {preparePlayableScene} from './city-startup.js';
import {createPersonalCarSprite} from './vehicle-sprites.js?v=338-cpu-aim';
import {inferWeaponImpactSurface,createWeaponImpacts,createShotBroadphase} from './weapon-impacts.js?v=411-combat-grid';
import {createSkyView} from './sky-view.js';
import {setTextIfChanged} from './frame-work.js';
import {formatGameLoadout} from './gameplay-loadout.js?v=1';
import {wantedHudModel} from './wanted-hud-model.js';
import {createJCGuardian} from './jc-guardian.js';
const guardianEnabled=new URLSearchParams(location.search).get('guardian')==='1';
const guardian=createJCGuardian({report:event=>{if(event.type==='subsystem-failure'||event.type==='circuit-open')console.warn('JC Guardian',event);}});
window.JC_GUARDIAN={enabled:guardianEnabled,snapshot:()=>guardian.snapshot()};
function guardedSimulation(name,action){return guardianEnabled?guardian.execute(name,action):action();}
import {readGraphicsQuality,createPlayerGrounding} from './hd-quality.js?v=strip-evening-v1';
import {accelerateVelocity,groundAcceleration} from './realistic-motion.js';
import {createCharacterContact} from './character-contact.js';
import {createPlayerGroundLight} from './player-ground-light.js';
import {loadPhotoFacades,loadMobileFacades,getFacadeEmissiveMap} from './photo-facades.js?v=291';
import {createCraterSystem} from './crater-system.js';
import {createCinematicLook} from './cinematic-look.js?v=339-night-fill';
import * as THREE from './three.module.js';
import {cloneBuildingMaterial} from './map-materials.js?v=221';

import {stickAxis, n64StickAxis, isN64Pad, readN64Camera, standardPadActions, standardPadHolds, response, advanceChain, advanceGait, advanceLook, setFlightForward,flightCameraDistance,flightCameraElevation,touchSlideAxis,cameraClearance} from './jc-control-math.js?v=300';
import {transitionFlight,shouldTouchDown,alignFlightVelocity,flightHeightAboveTerrain,flightControlTuning,flightAttitude,manualFlightSpeed,manualFlightVerticalSpeed} from './jc-flight-state.js';
import {createLightDash} from './light-dash.js';
import {createMiracleEffects} from './jc-miracle-effects.js';
import {loadRearWalk,loadPoseSheet,FLIGHT_CELLS} from './rear-walk.js';
import {cachedGroundSample} from './ground-sampling.js';
import {addBackgroundMusic} from './background-music.js';
import {createCityMissions} from './city-missions.js?v=382-infernal-fire-objective';
let cityMissions=null;
import {createNpcSystem} from './jc-npcs.js?v=393-detailed-prayers';
import {createNpcConversation} from './npc-conversation.js?v=315-detailed-prayers';
import {NPC_TALK_RANGE_METERS} from './npc-perception.js?v=232';
import {createCharacter3D} from './jc-character3d.js?v=real-flight-pose-alignment-v1';
import {loadRigSpriteSheets,rigSpriteView} from './jc-rig-sprites.js?v=satan-rig-v1';
import {loadMaskedPoseSheets,maskedPoseFrame} from './jc-masked-poses.js?v=303';
import {PoseBlend} from './jc-pose-blend.js';
import {createWeaponProps} from './volume-weapons.js?v=338-cpu-aim';
import {isLiveWeaponTarget,writeWeaponTargetPoint} from './weapon-aim.js?v=338-cpu-aim';
import {createGunshotAudio} from './weapon-audio.js?v=411-weapon-feedback';
import {surfaceMaterial} from './volume-surfaces.js';
import {cleanPoseImage} from './pose-cleanup.js';
import {abilityWheelPage,minimapPoint,compassHeading} from './jc-hud-model.js';
import {flightPoseForMotion,flightLabelForMotion,flightSpeedForInput,selectGroundPose,miraclePose,weaponActionPose,resolvePoseVisual,poseWeaponAnchor,sampleWeaponAimFrame} from './jc-character-pose.js?v=real-flight-pose-alignment-v1';
import {setNpcApiKey,clearNpcApiKey} from './npc-dialogue.js?v=314-voices';
import {classifyGesture,gestureAbility} from './jc-gesture-input.js?v=216';
import {createHoldWheelGesture,holdWheelSlot} from './jc-hold-wheel.js';
import {createFireSystem} from './fire-system.js?v=255';
import {createEmergencyDirector} from './emergency-director.js?v=255';
import {createAircraftRescue} from './aircraft-rescue.js?v=1';
import {createStreetPickups} from './street-pickups.js?v=314-items';
import {createAfterlifeLedger,createHeavenGateVisual} from './afterlife-ledger.js?v=314-souls';
import {createMouseGameplayControls,pickWeaponTarget,pickWeaponImpact} from './mouse-game-controls.js?v=338-cpu-aim';
import {createVehicleModelKit} from './vehicle-model.js';
import {projectWaypoint} from './jc-waypoint.js';
import {CITY_TRAVEL_POINTS,STRIP_START} from './city-play-zones.js?v=strip-spawn-v1';
import {installBoulderHighway} from './boulder-highway.js?v=1';
import {createSinCityBalance} from './sin-city-balance.js?v=1';
import {queryGridBounds} from './spatial-grid.js?v=1';
const sinCityBalance=createSinCityBalance();
const afterlife=createAfterlifeLedger();
let heavenGateVisual=null;
import {createRivalAgent} from './rival-agent.js?v=392';

const buildingLabel=ob=>ob?.userData?.identity?.displayName||ob?.userData?.identity?.name||ob?.userData?.mappedUse||ob?.userData?.buildingId||'building';

const style = document.createElement('style');
 style.textContent = `
body.jc-playing header,body.jc-playing aside,body.jc-playing .views,body.jc-playing .compass{display:none}
body.jc-playing #viewport{inset:0}
body.jc-playing #status{display:none}
#jcHud{display:none;position:fixed;inset:0;z-index:6;pointer-events:none;color:#fff;font:600 14px Arial,sans-serif}
body.jc-playing #jcHud{display:block}
#jcStick,#jcLookStick{width:min(23vw,92px);height:min(23vw,92px);min-width:68px;min-height:68px;border:2px solid #f9d87880;border-radius:50%;background:#091018a8;pointer-events:auto;touch-action:none;position:relative;flex-shrink:0}
#jcLookStick{border-color:#a9dfff88;background:#071520ad}
#jcStick i,#jcLookStick i{position:absolute;left:32%;top:32%;width:36%;height:36%;border-radius:50%;background:#ffe4a6aa;pointer-events:none}
#jcLookStick i{background:#a9dfffbb}
#jcFeedback{position:absolute;top:28%;left:50%;transform:translateX(-50%);background:#091018df;padding:10px 16px;border-bottom:2px solid #f9d878;opacity:0;transition:opacity .15s;text-align:center}
#jcRun{font-size:14px;color:#ffdf91}#jcAbilityReady{display:block;margin-top:6px;color:#b8eddf}#jcMouseMode{display:block;margin-top:6px;color:#f9d878;font-size:10px;letter-spacing:.06em}
#jcTarget{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:#ffe29c;font-size:14px;text-shadow:0 2px 4px #000;text-align:center}
#jcTarget b{display:block;font-size:32px;font-weight:normal}#jcWeaknessReadout{display:none;position:absolute;left:50%;top:calc(50% + 34px);transform:translateX(-50%);min-width:min(310px,82vw);padding:9px 12px;border:1px solid #ff6b66aa;border-left:3px solid #ff493f;border-radius:8px;background:#130b11ef;color:#fff0e7;font:700 12px/1.5 Arial,sans-serif;text-align:left;text-shadow:0 1px 3px #000;box-shadow:0 0 20px #f23a3438;pointer-events:none}#jcWeaknessReadout.visible{display:block}#jcWeaknessReadout strong{display:block;color:#ff7d72;letter-spacing:.12em}#jcWeaknessReadout button{display:block;margin-top:5px;padding:5px 8px;border:1px solid #f0645f;border-radius:5px;background:#321019;color:#ffe7df;font-size:11px;pointer-events:auto}#jcFlight{position:absolute;right:12px;top:158px;background:#091018dc;padding:8px 12px;font-variant-numeric:tabular-nums}
#jcReticle{position:absolute;left:50%;top:50%;width:30px;height:30px;transform:translate(-50%,-50%);color:#fff4d5;filter:drop-shadow(0 1px 3px #000);pointer-events:none;transition:color .12s,transform .12s}
#jcReticle i{position:absolute;left:50%;top:50%;width:2px;height:8px;border-radius:2px;background:currentColor;transform:translate(-50%,-50%)}
#jcReticle i:nth-child(1){transform:translate(-50%,-50%) translateY(-11px)}#jcReticle i:nth-child(2){transform:translate(-50%,-50%) translateY(11px)}#jcReticle i:nth-child(3){transform:translate(-50%,-50%) rotate(90deg) translateY(-11px)}#jcReticle i:nth-child(4){transform:translate(-50%,-50%) rotate(90deg) translateY(11px)}
#jcReticle b{position:absolute;left:50%;top:50%;width:3px;height:3px;border-radius:50%;background:currentColor;transform:translate(-50%,-50%)}
#jcReticle.fired{animation:jcWeaponRecoil .18s ease-out}#jcReticle.hit-confirmed:after{content:'';position:absolute;inset:3px;border:2px solid #fff4bd;border-radius:50%;animation:jcHitConfirm .26s ease-out forwards}
@keyframes jcWeaponRecoil{0%{transform:translate(-50%,-50%) scale(1.5);opacity:.72}100%{transform:translate(-50%,-50%) scale(1);opacity:1}}@keyframes jcHitConfirm{0%{transform:scale(.65);opacity:1}100%{transform:scale(1.55);opacity:0}}
#jcReticle.assisted{color:#9cffb2;transform:translate(-50%,-50%) scale(1.12)}#jcReticle.locked{color:#ff7773;transform:translate(-50%,-50%) scale(1.2)}#jcHud:not(.jc-weapon-mode) #jcReticle{display:none}
#jcHud .jc-score button{padding:6px 9px;margin-top:6px;font-size:12px}
@media(max-height:520px){#jcHud .jc-top{top:4px}#jcHud .jc-score{padding:5px 8px}#jcHud .jc-ability{top:4px;right:125px}#jcFlight{top:78px}#jcHud .jc-touch{bottom:max(8px,env(safe-area-inset-bottom))}}
#jcHud .jc-top{position:absolute;top:12px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:start;gap:12px}
#jcHud .jc-score{padding:10px 13px;background:#091018df;border-left:3px solid #f9d878;line-height:1.6}
#jcHud .jc-score strong{font-size:18px}
#jcHud .sin-city-meter{position:relative;display:flex;align-items:center;width:190px;height:22px;margin:5px 0;padding:3px 6px;gap:5px;border:1px solid #ffffff33;border-radius:5px;background:#10141cdb;font:800 8px/1 Arial,sans-serif;letter-spacing:.08em}
#jcHud .sin-city-meter #sinCityBar{position:absolute;left:34px;right:34px;top:6px;height:8px;border-radius:3px;background:linear-gradient(90deg,#e64a42 0%,#e64a42 50%,#d8c06d 50%,#d8c06d 100%);transition:background .3s}
#jcHud .sin-city-meter .sin-city-evil,#jcHud .sin-city-meter .sin-city-good{position:relative;z-index:1;text-shadow:0 1px 4px #000}.sin-city-evil{color:#ff766c}.sin-city-good{margin-left:auto;color:#ffe18d}
#jcHud .sin-city-meter b{position:absolute;left:50%;top:14px;transform:translateX(-50%);font-size:7px;color:#eee;white-space:nowrap}
#jcHud button,#jcPlayReturn{border:1px solid #f9d87888;border-radius:5px;background:#101b24df;color:#fff;padding:11px 14px;font-weight:bold;cursor:pointer;pointer-events:auto}
#jcHud .jc-hint{position:absolute;bottom:12px;left:12px;padding:8px 10px;background:#091018d9;font-size:12px}
#jcHud .jc-touch{display:none;position:absolute;bottom:18px;left:10px;right:10px;grid-template-columns:minmax(68px,23vw) minmax(68px,23vw) minmax(116px,37vw);justify-content:space-between;align-items:end;gap:4px;pointer-events:none}
#jcGestureHint{display:none;position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + 142px);transform:translateX(-50%);padding:6px 9px;border:1px solid #f9d87855;border-radius:14px;background:#091018c9;color:#f5e5c1;font-size:10px;white-space:normal;text-align:center;width:min(95vw,480px);line-height:1.45;pointer-events:none}
#jcHud .jc-dpad{display:none;grid-template-columns:repeat(3,52px);grid-template-rows:repeat(2,52px);gap:4px;pointer-events:auto}
#jcHud .jc-dpad button{padding:0;touch-action:none}
#jcHud .jc-dpad button:first-child{grid-column:2}
#jcHud .jc-actions{pointer-events:auto}
#jcHud .jc-actions{display:grid;grid-template-columns:repeat(2,minmax(70px,1fr));gap:6px;width:158px;max-height:44vh;overflow-y:auto;overscroll-behavior:contain;justify-content:stretch}
#jcHud .jc-actions button{min-height:48px;touch-action:none}
#jcHud .jc-extras{display:none;grid-column:1/-1;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
#jcHud .jc-extras.open{display:grid}
#jcHud .jc-extras button{min-width:0;padding:7px 4px}
#jcHud .jc-ability{position:absolute;right:12px;top:70px;padding:9px 12px;background:#091018e8;border:1px solid #f9d87877;max-width:260px}
#jcHud .jc-ability strong{display:block;color:#ffdf91}
#jcAbilityControls{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}#jcAbilityControls button{min-width:0;min-height:42px;padding:7px 5px;font-size:9px;letter-spacing:.035em}#jcCastQuick{background:#5b4824;color:#fff3cf;border-color:#f9d878}
#jcOpenWheel,#jcOpenWeaponWheel{margin-top:0;padding:8px 10px;font-size:10px;letter-spacing:.06em}#jcOpenWeaponWheel{margin-left:5px}
#jcHud .jc-weapon-buttons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;width:min(420px,92vw);padding:16px;border:1px solid #e8c9839a;border-radius:14px;background:linear-gradient(145deg,#111d2aF5,#070d16F7);box-shadow:0 20px 70px #000c;pointer-events:auto}
#jcWeaponWheel{display:none;position:fixed;inset:0;z-index:36;align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom));background:#040810c9;backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);pointer-events:auto;touch-action:none}
#jcWeaponWheel.open{display:flex}#jcWeaponWheel .jc-weapon-panel{display:grid;gap:12px;width:min(420px,92vw);padding:16px;border:1px solid #e8c9839a;border-radius:14px;background:linear-gradient(145deg,#111d2aF5,#070d16F7);box-shadow:0 20px 70px #000c;pointer-events:auto}
#jcWeaponWheel .jc-weapon-title{display:flex;align-items:center;justify-content:space-between;color:#fff0c8;letter-spacing:.12em}#jcWeaponWheel .jc-weapon-title button{width:40px;height:40px;padding:0;border-radius:50%}
#jcWeaponWheel [data-weapon-id]{min-height:58px;padding:10px 8px;border:1px solid #ffffff2b;border-radius:9px;background:#111e2c;color:#f5eee1;font-size:12px;touch-action:manipulation}
#jcWeaponWheel [data-weapon-id][aria-pressed="true"]{border-color:#ffe293;background:#6c552bde;box-shadow:0 0 15px #ffd77c55;color:#fff5dd}
@media(max-width:800px),(pointer:coarse){#jcOpenWeaponWheel{display:none}#jcHud .jc-actions{width:min(43vw,178px)}#jcHud .jc-actions [data-action="weapon-fire"],#jcHud .jc-actions [data-action="weapon-target"]{border-color:#ffd878d9;background:#3b2d14ed;color:#fff1c9}}

#jcMinimap{position:absolute;top:142px;left:12px;width:144px;height:144px;border:1px solid #e8c983a0;border-radius:50%;overflow:hidden;background:#09131dee;box-shadow:0 4px 20px #000b;pointer-events:none}
#jcMinimap canvas{display:block;width:100%;height:100%;border-radius:50%}
#jcStreetReadout{position:absolute;left:12px;top:294px;max-width:144px;padding:6px 8px;border:1px solid #e8c98388;border-radius:6px;background:#091018e8;color:#fff1c9;font:700 10px/1.25 Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase;text-shadow:0 1px 3px #000;pointer-events:none}
#jcCompass{position:absolute;inset:5px 0 auto;display:flex;justify-content:center;align-items:center;gap:4px;text-align:center;color:#fff2c9;font:800 9px/1 Arial,sans-serif;text-shadow:0 1px 4px #000;letter-spacing:.08em}
#jcCompass b{color:#ff765e;font-size:11px}
#jcWheel{display:none;position:fixed;inset:0;z-index:35;align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom));background:#040810b8;backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);pointer-events:auto;touch-action:none}
#jcWheel.open{display:block}
#jcWheel.open{display:flex}
#jcWheel .jc-wheel-panel{width:min(440px,96vw);display:grid;justify-items:center;gap:10px;filter:drop-shadow(0 12px 35px #0009)}
#jcWheel .jc-wheel-title{width:100%;display:flex;justify-content:space-between;align-items:center;margin:0 5px;color:#f4e8cd;letter-spacing:.12em}
#jcWheel .jc-groups{display:flex;justify-content:center;gap:6px;width:100%}
#jcWheel .jc-groups button{min-height:40px;padding:8px 14px;border-radius:22px;background:#111d29;color:#dce7f0;border:1px solid #ffffff28}
#jcWheel .jc-groups button[aria-pressed=true]{background:#90733d70;border-color:#f0d28b;color:#fff1c9}
#jcWheel .jc-list{position:relative;width:min(82vw,370px);height:min(82vw,370px);max-width:calc(100dvh - 210px);max-height:calc(100dvh - 210px);min-width:260px;min-height:260px;border:1px solid #e8c9837a;border-radius:50%;background:radial-gradient(circle,#08121f 0 25%,#111d2ccf 26% 56%,#0b1420e8 57% 100%);box-shadow:inset 0 0 30px #0009,0 0 30px #0008;overflow:hidden}
#jcWheel .jc-list:before{content:"";position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(from -22.5deg,transparent 0deg 44deg,#e8c98335 44.5deg 45deg);mask:radial-gradient(circle,transparent 0 25%,#000 26% 100%);pointer-events:none}
#jcWheel .jc-wheel-slot{position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-50%);width:26%;height:22%;min-width:54px;min-height:56px;padding:4px 2px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border-radius:12px;background:#101b28d9;border:1px solid #ffffff1e;color:#e8edf1;text-align:center;font-size:10px;line-height:1.1;touch-action:manipulation;user-select:none;-webkit-user-select:none}
#jcWheel .jc-wheel-slot.selected{border-color:#ffe293;background:#6c552bde;box-shadow:0 0 18px #ffd77c8c;color:#fff5dd}
#jcWheel .jc-wheel-slot img{width:24px;height:24px;object-fit:contain;pointer-events:none}
#jcWheel .jc-wheel-slot small{font-size:8px;color:#d4c7ac;pointer-events:none}
#jcWheel .jc-wheel-core{position:absolute;left:50%;top:50%;width:37%;height:37%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border-radius:50%;background:#08111ce8;border:1px solid #e8c98345;text-align:center;pointer-events:none;padding:7px}
#jcWheel .jc-wheel-core strong{font-size:13px;color:#fff0c8;line-height:1.1}
#jcWheel .jc-wheel-core small{color:#bfcbd7;font-size:9px}
#jcWheel .jc-wheel-nav{display:flex;gap:6px;pointer-events:auto}
#jcWheel .jc-wheel-nav button{padding:5px 10px;border-radius:15px;font-size:10px;background:#182536;border-color:#ffffff30;color:#f4e8cd}
#jcWheel .jc-wheel-title button{border-radius:50%;width:38px;height:38px;padding:0}
#jcWheel.hold-open{background:#04081085;backdrop-filter:none;-webkit-backdrop-filter:none}
#jcWheel.hold-open .jc-wheel-panel{position:fixed;left:var(--hold-x);top:var(--hold-y);width:var(--hold-size);height:var(--hold-size);display:block;transform:translate(-50%,-50%);filter:none}
#jcWheel.hold-open .jc-wheel-title{display:none}
#jcWheel.hold-open .jc-groups{position:absolute;top:-50px;left:0}
#jcWheel.hold-open .jc-groups button{padding:8px 10px}
#jcWheel.hold-open .jc-list{width:100%;height:100%;min-width:0;min-height:0;max-width:none;max-height:none;overflow:visible}
#jcWheel.hold-open .jc-wheel-slot{min-width:0;min-height:0}
#jcWheel .jc-hold-caption,#jcWheel .jc-hold-cursor{display:none;pointer-events:none}
#jcWheel.hold-open .jc-hold-caption{display:block;position:absolute;top:calc(100% + 12px);left:0;width:100%;color:#fff1c9;text-align:center;font-size:10px;line-height:1.4;text-shadow:0 1px 4px #000}
#jcWheel.hold-open .jc-hold-cursor{display:block;position:absolute;left:calc(50% + var(--hold-dx,0px));top:calc(50% + var(--hold-dy,0px));transform:translate(-50%,-50%);width:12px;height:12px;border:2px solid #fff6d6;border-radius:50%;background:#d5ac4d;box-shadow:0 0 12px #ffe293;z-index:2}
#jcSettingsPanel{display:none;position:fixed;z-index:38;left:50%;top:50%;transform:translate(-50%,-50%);width:min(380px,92vw);padding:20px;background:#09131df5;border:1px solid #e8c983;border-radius:12px;color:#fff;pointer-events:auto;box-shadow:0 12px 45px #000c}#jcSettingsPanel.open{display:grid;gap:10px}#jcSettingsPanel h3{margin:0;color:#ffe2a0}#jcSettingsPanel label,#jcSettingsPanel p,#jcSettingsPanel span{font-size:12px;color:#c8d1dc}#jcSettingsPanel input{padding:11px;background:#111d29;border:1px solid #75808d;border-radius:5px;color:#fff}
#jcHud .jc-mini-label{top:127px}
@media(max-width:440px){#jcMinimap{width:122px;height:122px;top:142px}#jcStreetReadout{top:270px;max-width:122px;font-size:9px}#jcHud .jc-mini-label{top:127px}#jcWheel .jc-wheel-panel{gap:8px}#jcWheel .jc-list{width:min(88vw,340px);height:min(88vw,340px);min-width:248px;min-height:248px;max-width:calc(100dvh - 190px);max-height:calc(100dvh - 190px)}#jcWheel .jc-wheel-slot{font-size:9px;min-width:48px;min-height:50px}#jcWheel .jc-wheel-slot img{width:20px;height:20px}#jcWheel .jc-wheel-core strong{font-size:11px}}
#jcPlayReturn{display:none;position:fixed;top:12px;right:12px;z-index:7}
body:not(.jc-playing) #jcPlayReturn{display:block}
#jcHud .jc-mini-label{position:absolute;left:20px;top:129px;color:#e5d5aa;font-size:8px;letter-spacing:.14em;text-shadow:0 1px 4px #000}
@media(max-width:800px),(pointer:coarse){#jcHud .jc-touch{display:grid;bottom:calc(env(safe-area-inset-bottom) + 12px)}#jcHud .jc-hint{display:none}#jcGestureHint{display:block}#jcHud .jc-score{font-size:12px}#jcHud .jc-score strong{font-size:15px}#jcHud .jc-ability{top:76px;right:8px;font-size:12px}#jcHud .jc-ability button{min-height:44px}#jcHud .jc-actions{width:min(37vw,146px);max-height:42vh;gap:5px}#jcHud .jc-actions button{padding:7px 5px;font-size:12px;min-height:46px}}
`;
style.textContent += '@media(max-width:800px){#jcMissionPanel{left:12px!important;top:306px!important;max-width:calc(100vw - 24px)}}#jcIncidentStatus{position:absolute;left:14px;top:198px;max-width:270px;padding:7px 10px;border:1px solid #ff9e4c66;border-radius:7px;background:#130d0be8;color:#ffe8ca;font:700 10px/1.35 system-ui;letter-spacing:.045em;display:none;pointer-events:none}#jcActionDebug{position:fixed;z-index:10020;left:50%;top:12px;transform:translateX(-50%);width:min(620px,calc(100vw - 24px));max-height:45vh;overflow:auto;padding:12px;border:1px solid #ffd27c;background:#0a1118f2;color:#eef5ff;font:12px/1.5 ui-monospace,monospace;white-space:pre-wrap;pointer-events:none}#jcHud,#jcHud *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}#jcTalk input,#jcTalk textarea{-webkit-user-select:text;user-select:text}#jcHud button,#jcStick,#jcLookStick{touch-action:none}@media(max-width:800px){#jcIncidentStatus{left:10px;top:202px;max-width:210px;font-size:9px}}';
document.head.append(style);

const hud = document.createElement('div');
hud.id = 'jcHud';
 hud.innerHTML = `<div class="jc-top"><div class="jc-score"><span id="jcProgressTitle">JC · STRIP RESTORATION</span><br><strong id="jcScore">0 / 8</strong> <span id="jcProgressUnit">LIGHTS</span> &nbsp; GRACE <span id="jcGrace">100</span>%<div id="sinCityMeter" class="sin-city-meter" role="meter" aria-label="Sin City good and evil balance" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><span class="sin-city-evil">EVIL</span><i id="sinCityBar"></i><span class="sin-city-good">GOOD</span><b id="sinCityLabel">CONTESTED</b></div><div id="jcAfterlife" aria-live="polite">DEATHS 0 · DEDUCTIONS 0 · SOULS WAITING 0</div><div id="jcRun">Restore 8 lights · start moving to begin</div><button id="jcRestart" type="button">RESTART RUN</button><button id="jcSettings" type="button">SETTINGS</button><button id="jcCallCar" type="button">CALL CAR</button></div><button id="jcEditor" type="button">PAINT BUILDINGS</button></div><div class="jc-ability">SELECTED MIRACLE<strong id="jcSelected">Light Pulse</strong><span id="jcState">Grounded</span><span id="jcElectric">STORM 0%</span><span id="jcAbilityReady">Ready · Q casts selected miracle</span><span id="jcMouseMode">WEAPON MODE · LEFT FIRE · RIGHT TARGET</span><div id="jcAbilityControls"><button id="jcCastQuick" type="button" aria-label="Cast selected miracle">CAST</button><button id="jcOpenWheel" type="button" aria-label="Choose a miracle">POWER</button></div></div><div class="jc-mini-label">CITY RADAR</div><div id="jcStreetReadout">STREET · LOCATING…</div><div id="jcMinimap" aria-label="Circular minimap with compass"><canvas id="jcMinimapCanvas" width="288" height="288" aria-label="Nearby buildings, people and lights"></canvas><div id="jcCompass"><b>▲</b><span id="jcHeadingReadout">N 000°</span></div></div><div class="jc-hint">WASD move · Drag to look / aim · Right stick look / flight pitch · Mouse: left fire · right target/next · middle toggles ability mode (left/right presets) · Shift super-run · Space dash / rise · Ctrl descend · F fly · Hold G speed up · V dive · B brake · K building target · L light target · T teleport · Q cast · Tab miracles · H call car · E enter/exit · O Heaven Gate · U save soul · J use item</div><div id="jcFeedback" role="status" aria-live="polite"></div><div id="jcTarget"></div><div id="jcWeaknessReadout"></div><div id="jcFlight"></div><div class="jc-touch"><div id="jcStick" role="group" aria-label="Left joystick: move"><i></i></div><div id="jcLookStick" role="group" aria-label="Right joystick: look and steer flight pitch"><i></i></div><div class="jc-actions"><button data-action="weapon-fire" type="button" aria-label="Fire equipped weapon">FIRE</button><button data-action="weapon-target" type="button" aria-label="Lock or cycle enemy">TARGET</button><button data-move="e" type="button">RISE</button><button data-move="c" type="button">DROP</button><button data-move="b" type="button">BRAKE</button><button data-move="g" type="button">HOLD TO SPEED UP</button><button data-action="light-dash" type="button" aria-label="Aim white beam and dash to destination while flying">LIGHT DASH</button><button data-move="Shift" type="button" aria-label="Hold for super-speed running">SUPER RUN</button><button data-action="dive" type="button">DIVE</button><button data-action="fly" type="button">FLY</button><button data-action="land" type="button">LAND</button><button data-action="more" type="button" aria-expanded="false">MORE</button><div class="jc-extras"><button data-action="weapon-wheel" type="button">WEAPON WHEEL</button><button data-action="lock" type="button">LIGHT TARGET</button><button data-action="teleport" type="button">PORTAL</button><button data-action="car" type="button">JC CAR</button><button data-action="heaven-gate" type="button">HEAVEN GATE</button><button data-action="save-soul" type="button">SAVE SOUL</button><button data-action="use-item" type="button">USE ITEM</button><button data-action="preset" type="button">PRESET 1</button><button data-action="preset" type="button">PRESET 2</button><button data-action="preset" type="button">PRESET 3</button><button data-action="preset" type="button">PRESET 4</button><button data-action="edit-presets" type="button">EDIT PRESETS</button></div></div></div><div id="jcSettingsPanel" role="dialog" aria-modal="true"><h3>GAME SETTINGS</h3><label for="jcGroqKey">OpenAI or Groq key for NPC dialogue</label><input id="jcGroqKey" type="password" autocomplete="new-password" placeholder="sk-… or gsk_…"><p>Held in memory in this tab only; clear it or reload to remove it.</p><span id="jcKeyStatus">Using game key if configured</span><button id="jcKeyApply" type="button">USE KEY</button><button id="jcKeyClear" type="button">CLEAR KEY</button><button id="jcSettingsClose" type="button">CLOSE</button></div><div id="jcWheel" role="dialog" aria-label="JC miracles" aria-modal="true"><div class="jc-wheel-panel"><div class="jc-wheel-title"><strong>CHOOSE A MIRACLE</strong><button id="jcWheelClose" type="button" aria-label="Close miracles">✕</button></div><div class="jc-groups" role="tablist" aria-label="Miracle category"></div><div class="jc-list" role="group" aria-label="Miracle selection wheel"><div class="jc-wheel-core"><span id="jcWheelFocus">SELECT AN ABILITY</span><strong>44 MIRACLES · 44 POWERS</strong><small id="jcWheelCost">3 CATEGORIES</small><div class="jc-wheel-nav"><button id="jcWheelPrev" type="button" aria-label="Previous miracles">‹</button><button id="jcWheelNext" type="button" aria-label="Next miracles">›</button></div></div></div></div></div>`;
const incidentStatus=document.createElement('div');incidentStatus.id='jcIncidentStatus';incidentStatus.setAttribute('role','status');incidentStatus.setAttribute('aria-live','polite');incidentStatus.hidden=true;hud.append(incidentStatus);
const actionDebug=document.createElement('pre');actionDebug.id='jcActionDebug';actionDebug.hidden=true;document.body.append(actionDebug);
const loadoutStatus=document.createElement('span');loadoutStatus.id='jcLoadoutStatus';loadoutStatus.setAttribute('role','status');loadoutStatus.setAttribute('aria-live','polite');loadoutStatus.style.cssText='display:block;margin-top:4px;max-width:min(44vw,230px);font:700 9px/1.35 Arial,sans-serif;color:#e8d39c;overflow-wrap:anywhere';loadoutStatus.textContent='WEAPON · SIDEARM · PACK · EMPTY';hud.querySelector('.jc-ability').append(loadoutStatus);
document.body.append(hud);
const hudToolsToggle=document.createElement('button');hudToolsToggle.id='jcHudDetailToggle';hudToolsToggle.type='button';hudToolsToggle.textContent='INFO +';hudToolsToggle.setAttribute('aria-expanded','false');hudToolsToggle.setAttribute('aria-label','Show full HUD');hudToolsToggle.setAttribute('aria-controls','jcStatusPanel jcAbilityPanel jcMissionPanel');hud.querySelector('.jc-score').id='jcStatusPanel';hud.querySelector('.jc-ability').id='jcAbilityPanel';hud.append(hudToolsToggle);
hudToolsToggle.onclick=()=>{resetInput();const expanded=document.body.classList.toggle('jc-hud-expanded');hudToolsToggle.textContent=expanded?'INFO −':'INFO +';hudToolsToggle.setAttribute('aria-expanded',String(expanded));hudToolsToggle.setAttribute('aria-label',expanded?'Hide extra HUD':'Show full HUD');if(!expanded)npcPowerPanel.hidden=true;};
window.addEventListener('keydown',event=>{if(event.code==='Escape'&&document.body.classList.contains('jc-hud-expanded')&&!document.querySelector('dialog[open],#jcSettingsPanel.open,#jcWheel.open,#jcWeaponWheel.open,#jcTalk.open')){event.preventDefault();event.stopImmediatePropagation();hudToolsToggle.click();}},{capture:true});
const weaponReticle=document.createElement('div');weaponReticle.id='jcReticle';weaponReticle.setAttribute('aria-hidden','true');weaponReticle.innerHTML='<i></i><i></i><i></i><i></i><b></b>';hud.append(weaponReticle);
const gestureHint=document.createElement('div');gestureHint.id='jcGestureHint';gestureHint.textContent='HOLD SCREEN → SLIDE TO CHOOSE → RELEASE TO EQUIP · CENTER TO CANCEL · TAP PERSON TO TALK · FLICK TO CAST';hud.append(gestureHint);
const timeButton=document.createElement('button');timeButton.id='jcTimeToggle';timeButton.type='button';timeButton.textContent='DAY';timeButton.setAttribute('aria-label','Switch to day lighting');hud.querySelector('.jc-score').append(timeButton);
const worldMapToggle=document.createElement('button');worldMapToggle.id='jcWorldMapToggle';worldMapToggle.type='button';worldMapToggle.textContent='VEGAS MAP';worldMapToggle.setAttribute('aria-expanded','false');worldMapToggle.setAttribute('aria-controls','jcWorldMap');hud.querySelector('.jc-score').append(worldMapToggle);
style.textContent += '#jcTimeToggle{display:block;margin-top:5px;padding:7px 11px;border:1px solid #f4ce78;border-radius:6px;background:#101b28;color:#ffe7ad;font-weight:900}#jcWorldMapToggle{display:block;margin-top:5px;padding:7px 11px;border:1px solid #8edcff;border-radius:6px;background:#101b28;color:#d7f5ff;font-weight:900}#jcWorldMap{display:none;position:absolute;left:12px;top:50%;transform:translateY(-50%);z-index:5;width:min(255px,78vw);max-height:min(65vh,540px);overflow:auto;padding:10px;background:#071018f2;border:1px solid #8edcffaa;border-radius:10px;box-shadow:0 8px 30px #000b;pointer-events:auto}#jcWorldMap.open{display:block}#jcWorldMap strong{display:block;color:#d7f5ff;margin:3px 0 8px}#jcWorldMap small{display:block;color:#b7c6d0;font-size:10px;line-height:1.35;margin:0 0 6px}#jcWorldMap button{display:block;width:100%;text-align:left;margin:5px 0;padding:9px 10px;border-color:#8edcff66}#jcWorldMap button:disabled{opacity:.55}#jcNpcReadout{position:absolute;left:12px;bottom:144px;max-width:min(390px,78vw);padding:7px 10px;background:#091018d9;border-left:2px solid #c4ffee;color:#c4ffee;font-size:11px;letter-spacing:.4px;pointer-events:auto}#jcNpcTalkButton{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + 178px);transform:translateX(-50%);display:none;pointer-events:auto;padding:11px 16px;border:1px solid #f1d17e;border-radius:8px;background:#111b2aee;color:#ffe6a4;font-weight:900;box-shadow:0 6px 18px #0009;z-index:2}#jcNpcTalkButton.available{display:block}#jcPeople{position:absolute;left:12px;top:48%;z-index:3;pointer-events:auto}#jcPeopleToggle{padding:9px 12px!important;background:#091018eF!important;border:1px solid #f9d878!important;color:#ffe6a4!important}#jcPeoplePanel{display:none;width:min(280px,78vw);max-height:38vh;overflow:auto;margin-top:6px;padding:8px;background:#091018f2;border:1px solid #f9d878;border-radius:8px}#jcPeoplePanel.open{display:block}#jcPeoplePanel button{display:block;width:100%;text-align:left;margin:4px 0;padding:8px!important}#jcPersonMarker{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:4;pointer-events:none;background:#071018e8;border:1px solid #ffe18c;border-radius:15px;padding:6px 10px;color:#ffe6a4;font-size:13px;text-shadow:0 1px 4px #000;white-space:nowrap;display:none}#jcPersonMarker.visible{display:block}#jcPersonMarker b{font-size:20px;vertical-align:middle;margin-right:5px}';
const releaseTravelPoints=CITY_TRAVEL_POINTS.filter(point=>{const match=/^C(\d+)_R(\d+)$/.exec(point.tile||'');return !!match&&Number(match[1])>=12&&Number(match[1])<=19&&Number(match[2])>=9&&Number(match[2])<=20;});
const worldMap=document.createElement('div');worldMap.id='jcWorldMap';worldMap.setAttribute('role','dialog');worldMap.setAttribute('aria-label','Las Vegas release area travel destinations');worldMap.innerHTML='<strong>LAS VEGAS · RELEASE AREA</strong><small>Choose a destination across the Strip, Downtown, the airport, Palms, Rio and connected neighborhoods.</small>'+releaseTravelPoints.map(point=>`<button type="button" data-city-tile="${point.tile}">${point.label}</button>`).join('');hud.append(worldMap);
const placeFinder=installPlaceFinder(worldMap,()=>player?.position,()=>game.origin,row=>!game?.stripOnlyRelease||!game?.isPlayableMapPoint||game.isPlayableMapPoint(row.easting,row.northing));
const npcReadout=document.createElement('div');npcReadout.id='jcNpcReadout';npcReadout.textContent='CITY FOLKS · OBSERVING';hud.append(npcReadout);
const wantedHud=document.createElement('section');wantedHud.id='jcWantedHud';wantedHud.hidden=true;wantedHud.setAttribute('role','status');wantedHud.setAttribute('aria-live','polite');wantedHud.innerHTML='<div class="jc-wanted-heading"><span>POLICE RESPONSE</span><strong data-wanted-level></strong></div><div class="jc-wanted-stars" aria-hidden="true"><span>★</span><span>★</span><span>★</span><span>★</span><span>★</span></div><small data-wanted-status></small>';hud.append(wantedHud);
const wantedHudStyle=document.createElement('style');wantedHudStyle.textContent='#jcWantedHud{position:absolute;right:12px;top:210px;z-index:4;width:min(230px,62vw);box-sizing:border-box;padding:10px 12px;border:1px solid #fa657777;border-left:3px solid #ff647a;border-radius:8px;background:linear-gradient(125deg,#1b1117f2,#080d15f2);box-shadow:0 8px 26px #0009;color:#fff0f1;font:800 10px/1.35 system-ui,sans-serif;letter-spacing:.09em;text-shadow:0 1px 3px #000;pointer-events:none}#jcWantedHud[hidden],#jcNpcReadout.wanted{display:none!important}#jcWantedHud .jc-wanted-heading{display:flex;justify-content:space-between;align-items:center;gap:8px;color:#ffc4cb}#jcWantedHud .jc-wanted-heading strong{color:#fff;font-size:9px;white-space:nowrap}#jcWantedHud .jc-wanted-stars{display:flex;gap:5px;margin:5px 0 3px;color:#59606b;font:900 20px/1 Arial,sans-serif;text-shadow:none}#jcWantedHud .jc-wanted-stars span.active{color:#ffd66e;filter:drop-shadow(0 0 5px #ffb84788)}#jcWantedHud small{display:block;color:#ffc8ce;font-size:9px;line-height:1.4;letter-spacing:.06em}@media(max-height:520px){#jcWantedHud{top:126px}}@media(max-width:440px){#jcWantedHud{right:8px;width:min(205px,61vw);padding:8px 10px}#jcWantedHud .jc-wanted-stars{font-size:18px}}@media(prefers-reduced-motion:no-preference){#jcWantedHud[data-seen="true"]{animation:jcWantedPulse 1.8s ease-in-out infinite}@keyframes jcWantedPulse{50%{border-left-color:#ff9aa8;box-shadow:0 8px 28px #0009,0 0 14px #f33b4a30}}}';document.head.append(wantedHudStyle);
const wantedHudStarNodes=[...wantedHud.querySelectorAll('.jc-wanted-stars span')];let lastWantedHudState='';
function updateWantedHud(state){const model=wantedHudModel(state||{});wantedHud.hidden=!model.visible;if(!model.visible){lastWantedHudState='';return;}const key=`${model.level}:${state?.officerSight?'seen':'search'}`;if(key===lastWantedHudState)return;lastWantedHudState=key;wantedHud.dataset.seen=String(!!state?.officerSight);wantedHud.setAttribute('aria-label',model.ariaLabel);wantedHud.querySelector('[data-wanted-level]').textContent=`${model.level} STAR${model.level===1?'':'S'}`;wantedHudStarNodes.forEach((node,index)=>{node.textContent=model.active[index]?'★':'☆';node.classList.toggle('active',model.active[index]);});wantedHud.querySelector('[data-wanted-status]').textContent=model.status;}
const wantedHudTimer=window.setInterval(()=>updateWantedHud(npcSystem?.wantedInfo?.()),250);window.addEventListener('pagehide',()=>window.clearInterval(wantedHudTimer),{once:true});
const npcTalkButton=document.createElement('button');npcTalkButton.id='jcNpcTalkButton';npcTalkButton.type='button';npcTalkButton.textContent='TALK';npcTalkButton.setAttribute('aria-label','Talk to nearby character');hud.append(npcTalkButton);
const gatherButton=document.createElement('button');gatherButton.type='button';gatherButton.id='jcGatherButton';gatherButton.textContent='ASK TO FIND AID';gatherButton.style.cssText='position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + 230px);transform:translateX(-50%);display:none;pointer-events:auto;padding:10px 12px;border:1px solid #9be6d0;border-radius:8px;background:#091b20ed;color:#d8fff1;font-weight:900;z-index:2';hud.append(gatherButton);
const pistolButton=document.createElement('button');pistolButton.type='button';pistolButton.id='jcPistolButton';pistolButton.textContent='SOUL-TAKER .44';pistolButton.setAttribute('aria-label','Fire Satan’s Soul-Taker .44 pistols');pistolButton.style.cssText='position:absolute;right:14px;bottom:calc(env(safe-area-inset-bottom) + 180px);display:none;pointer-events:auto;padding:13px 14px;border:1px solid #fa574e;border-radius:9px;background:#220e18ee;color:#ffe5df;font-weight:900;z-index:3';hud.append(pistolButton);pistolButton.onclick=fireSoulTaker;
const peopleUI=document.createElement('div');peopleUI.id='jcPeople';peopleUI.innerHTML='<button id=jcPeopleToggle type=button>PEOPLE · 0</button><div id=jcPeoplePanel aria-label=Saved people></div>';hud.append(peopleUI);
const personMarker=document.createElement('div');personMarker.id='jcPersonMarker';personMarker.setAttribute('aria-live','polite');hud.append(personMarker);
const prayerWaypoint=document.createElement('div');prayerWaypoint.id='jcPrayerWaypoint';prayerWaypoint.style.cssText='position:fixed;z-index:5;display:none;pointer-events:none;transform:translate(-50%,-50%);text-align:center;color:#fff4ce;font:800 12px/1.3 system-ui;text-shadow:0 2px 5px #000';prayerWaypoint.innerHTML='<span style="display:block;font-size:32px;color:#ffe08b;text-shadow:0 0 12px #ffca43,0 2px 5px #000">✦</span><span></span>';hud.append(prayerWaypoint);const prayerWaypointText=prayerWaypoint.querySelector('span:last-child');
const prayerCard=document.createElement('aside');prayerCard.id='jcPrayerCard';prayerCard.hidden=true;prayerCard.setAttribute('aria-live','polite');prayerCard.innerHTML='<strong></strong><p></p><small></small>';const prayerListenButton=document.createElement('button');prayerListenButton.type='button';prayerListenButton.id='jcPrayerListen';prayerListenButton.textContent='HEAR PRAYER';prayerListenButton.hidden=true;prayerListenButton.setAttribute('aria-label','Hear this prayer aloud');prayerCard.append(prayerListenButton);hud.append(prayerCard);prayerCard.style.cssText='position:fixed;z-index:8;left:12px;bottom:190px;width:min(350px,calc(100vw - 24px));box-sizing:border-box;padding:11px 13px;border:1px solid #efce7d;border-left:4px solid #ffdc79;border-radius:9px;background:#071018ed;color:#fff3d2;box-shadow:0 5px 20px #0009;font:500 13px/1.4 system-ui;pointer-events:none';prayerCard.querySelector('strong').style.cssText='display:block;color:#ffe18e;font-size:11px;letter-spacing:.5px';prayerCard.querySelector('p').style.cssText='margin:5px 0;color:#fff8e9';prayerCard.querySelector('small').style.cssText='display:block;color:#c8d4de;font-size:10px';prayerListenButton.style.cssText='display:block;margin-top:7px;padding:8px 12px;border:1px solid #efce7d;border-radius:7px;background:#302615;color:#fff0c7;font:800 11px system-ui;pointer-events:auto;touch-action:manipulation';
const prayerCardResponsive=document.createElement('style');prayerCardResponsive.textContent='@media(max-width:800px),(pointer:coarse){#jcPrayerCard{left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 218px);width:min(410px,calc(100vw - 24px));padding:8px 11px;font-size:12px}}@media(max-height:500px){#jcPrayerCard{bottom:calc(env(safe-area-inset-bottom) + 130px);max-height:100px;overflow:hidden}}';document.head.append(prayerCardResponsive);
let contacts=[];try{contacts=JSON.parse(localStorage.getItem('jc-saved-people-v1')||'[]');if(!Array.isArray(contacts))contacts=[];}catch{contacts=[];}
let selectedPerson=null;
const settingsPanel=hud.querySelector('#jcSettingsPanel');
const deviceDownload=installDeviceCityDownload(settingsPanel);
const graphicsLabel=document.createElement('label');graphicsLabel.htmlFor='jcGraphicsQuality';graphicsLabel.textContent='Graphics';
const graphicsSelect=document.createElement('select');graphicsSelect.id='jcGraphicsQuality';graphicsSelect.style.cssText='padding:11px;background:#111d29;color:white;font-size:16px;border:1px solid #75808d';
for(const [value,label] of [['cpu','CPU renderer · no WebGL'],['4k','4K UHD · maximum detail'],['hd','HD · high detail'],['balanced','Balanced'],['performance','Performance'],['integrated','Integrated graphics / Low GPU']]){const option=document.createElement('option');option.value=value;option.textContent=label;graphicsSelect.append(option);}
graphicsSelect.value=readGraphicsQuality();graphicsSelect.onchange=()=>{try{localStorage.setItem(matchMedia('(pointer:coarse), (max-width:800px)').matches||navigator.maxTouchPoints>1?'jc-phone-graphics-quality':'jc-graphics-quality',graphicsSelect.value);}catch{}const url=new URL(location.href);url.searchParams.set('quality',graphicsSelect.value);location.replace(url.href);};
settingsPanel.querySelector('h3').after(graphicsLabel,graphicsSelect);
const oneTileLabel=document.createElement('label');oneTileLabel.htmlFor='jcWholeCityMode';oneTileLabel.textContent='World area';
const oneTileMode=document.createElement('select');oneTileMode.id='jcWholeCityMode';oneTileMode.style.cssText='padding:11px;background:#111d29;color:white;font-size:16px;border:1px solid #75808d';
oneTileMode.innerHTML='<option value=strip>Vegas corridor · first release</option>';oneTileMode.value='strip';oneTileMode.disabled=true;
oneTileMode.setAttribute('aria-describedby','jcWholeCityModeHelp');
const oneTileHelp=document.createElement('p');oneTileHelp.id='jcWholeCityModeHelp';oneTileHelp.textContent='The first release connects the Strip, Downtown, airport, Palms, Rio and the neighborhoods between them. Nearby detail streams as you travel.';
oneTileMode.onchange=()=>{oneTileMode.value='strip';};
const neighborhoodLabel=document.createElement('label');neighborhoodLabel.htmlFor='jcNeighborhoodSelect';neighborhoodLabel.textContent='Visit a neighborhood';
const neighborhoodSelect=document.createElement('select');neighborhoodSelect.id='jcNeighborhoodSelect';neighborhoodSelect.style.cssText='padding:11px;background:#111d29;color:white;font-size:16px;border:1px solid #75808d';
function populateNeighborhoods(zones=[]){neighborhoodSelect.replaceChildren(new Option('Choose a district or neighborhood?',''),...zones.map(zone=>{const option=new Option(`${zone.name} ? ${zone.kind==='community'?'district':'neighborhood'}`,zone.id||zone.name);option.disabled=!zone.inMapBounds;return option;}));}
populateNeighborhoods(window.JC_NEIGHBORHOOD_ZONES||[]);
window.addEventListener('jc-neighborhoods-ready',event=>populateNeighborhoods(event.detail?.zones||[]));
neighborhoodSelect.onchange=async()=>{if(!neighborhoodSelect.value)return;try{if(window.JC_MAP_PLAYING)throw Error('Pause the game before changing the map view.');const zone=await window.studio?.visitNeighborhood?.(neighborhoodSelect.value);if(zone){const status=document.querySelector('#status');if(status)status.textContent=`Exploring ${zone.name} · ${zone.kind.replaceAll('-',' ')}`;}}catch(error){const status=document.querySelector('#status');if(status)status.textContent=error.message;}finally{neighborhoodSelect.value='';}};
const neighborhoodHelp=document.createElement('p');neighborhoodHelp.textContent='District boundaries follow Clark County maps. Neighborhood destinations use mapped place locations.';
settingsPanel.querySelector('h3').after(graphicsLabel,graphicsSelect,oneTileLabel,oneTileMode,oneTileHelp,neighborhoodLabel,neighborhoodSelect,neighborhoodHelp);
const mapCredits=document.createElement('p');mapCredits.innerHTML='Map data: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors (ODbL)</a> · City of Las Vegas GIS parking inventory. Some aerial tiles: <a href="https://apps.geo.fpac.usda.gov/geo-imagery/rest/services/naip/conus_naip/ImageServer" target="_blank" rel="noopener noreferrer">NAIP imagery provided by USDA Farm Service Agency</a>.';mapCredits.style.cssText='font-size:11px;line-height:1.4;color:#c8d1dc';settingsPanel.append(mapCredits);
const weaponChoices=[['sidearm','Sidearm / Soul-Taker'],['pitchfork','Infernal pitchfork'],['rod','Rod of God'],['sword','Divine sword'],['sling','David’s sling'],['peterSword','Peter’s short sword'],['edenSword','Sword of Eden'],['ark','Ark of the Covenant · relic']];
const weaponWheel=document.createElement('div');weaponWheel.id='jcWeaponWheel';weaponWheel.setAttribute('role','dialog');weaponWheel.setAttribute('aria-label','Weapon selection');weaponWheel.setAttribute('aria-modal','true');weaponWheel.innerHTML='<div class="jc-weapon-panel"><div class="jc-weapon-title"><strong>CHOOSE A WEAPON</strong><button type="button" data-close-weapon-wheel aria-label="Close weapon wheel">×</button></div><div class="jc-weapon-buttons" role="group" aria-label="Available weapons"></div></div>';hud.append(weaponWheel);
const openWeaponWheelButton=document.createElement('button');openWeaponWheelButton.id='jcOpenWeaponWheel';openWeaponWheelButton.type='button';openWeaponWheelButton.textContent='OPEN WEAPON WHEEL';hud.querySelector('.jc-ability').append(openWeaponWheelButton);
const mobileWeaponWheelButton=hud.querySelector('[data-action="weapon-wheel"]');
function activeWeaponChoices(){return weaponChoices.filter(([id])=>document.body.dataset.faction==='satan'?['pitchfork','sidearm'].includes(id):id!=='pitchfork');}
function refreshWeaponWheel(){const list=weaponWheel.querySelector('.jc-weapon-buttons');list.replaceChildren(...activeWeaponChoices().map(([id,name])=>{const button=document.createElement('button');button.type='button';button.dataset.weaponId=id;button.textContent=name;button.setAttribute('aria-pressed',String(id===selectedWeapon));button.onclick=()=>{selectedWeapon=id;weaponSelect.value=id;refreshWeaponWheel();weaponWheel.classList.remove('open');feedback(`${name.toUpperCase()} EQUIPPED`);};return button;}));}
const weaponSelect=document.createElement('select');weaponSelect.setAttribute('aria-label','Equipped weapon');weaponSelect.style.cssText=graphicsSelect.style.cssText;
for(const [id,name] of weaponChoices){const option=document.createElement('option');option.value=id;option.textContent=name;weaponSelect.append(option);}
weaponSelect.onchange=()=>{selectedWeapon=weaponSelect.value;refreshWeaponWheel();feedback(weaponSelect.selectedOptions[0].textContent.toUpperCase());};
settingsPanel.append(weaponSelect);
const jcPaint={hoodie:'#ffffff',pants:'#f3f3ef',trim:'#ffdb82',skin:'#d3a080',hair:'#35271f'};
function applyJcPaint(){const character=portrait?.userData?.character;if(!character||devilMode)return;for(const [region,color] of Object.entries(jcPaint))character.setPaint(region,color);}
const weaponModeButton=document.createElement('button');weaponModeButton.textContent='ABILITY MODE';weaponModeButton.onclick=()=>mouseControls.handleButton(1);settingsPanel.append(weaponModeButton);
function setSettingsOpen(open){
 settingsPanel.classList.toggle('open',open);if(open)standardController.suspend();resetInput();velocity.set(0,0,0);
 window.JC_WORLD_SCALE=open?0:1;last=performance.now();
 if(open)hud.querySelector('#jcSettingsClose').focus();else hud.querySelector('#jcSettings').focus();
}
hud.querySelector('#jcSettings').onclick=()=>setSettingsOpen(true);
hud.querySelector('#jcSettingsClose').onclick=()=>setSettingsOpen(false);
style.textContent+='#jcSettingsPanel{max-height:85dvh;overflow-y:auto;overscroll-behavior:contain}';
hud.querySelector('#jcKeyApply').onclick=()=>{const input=hud.querySelector('#jcGroqKey'),ok=setNpcApiKey(input.value);input.value='';hud.querySelector('#jcKeyStatus').textContent=ok?'Personal dialogue key active for this tab':'Enter an OpenAI or Groq key first';};
hud.querySelector('#jcKeyClear').onclick=()=>{clearNpcApiKey();hud.querySelector('#jcGroqKey').value='';hud.querySelector('#jcKeyStatus').textContent='Using game key if configured';};
style.textContent += '@media(max-width:800px),(pointer:coarse){#jcTalk{bottom:calc(env(safe-area-inset-bottom) + 170px)}}#jcTalk{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);width:min(420px,90vw);padding:12px;background:#08111eF2;border:1px solid #e0bf75;border-radius:10px;color:#f5f0df;display:none;pointer-events:auto;box-shadow:0 10px 35px #000b}#jcTalk.open{display:block}#jcTalkHead{display:flex;align-items:center;gap:10px}#jcTalk img{width:48px;height:58px;object-fit:contain;background:#111a28;border-radius:6px}#jcTalk strong{color:#ffdf94}#jcTalk small{display:block;color:#aebaca;margin-top:4px}#jcTalkLog{max-height:108px;overflow:auto;font-size:12px;line-height:1.45;padding:8px 0}#jcTalk form{display:flex;gap:6px}#jcTalk [data-voice]{min-width:42px;font-size:17px}#jcTalk input{min-width:0;flex:1;background:#111a28;color:white;border:1px solid #566273;border-radius:5px;padding:9px}#jcTalk button{background:#94702e;color:white;border:1px solid #efcf81;border-radius:5px;padding:8px 10px}#jcTalk button.close{margin-left:auto;background:#18212c}';
const talk=document.createElement('section');talk.id='jcTalk';talk.setAttribute('aria-label','Talk to nearby character');talk.innerHTML='<div id=jcTalkHead><img alt=""><div><strong></strong><small></small></div><button class=close type=button aria-label="Close conversation">×</button></div><div id=jcTalkLog role=log aria-live=polite></div><form><input maxlength=180 aria-label="Message to character" placeholder="Say something…"><button data-voice type=button aria-label="Record voice message with Groq Whisper" title="Record a message · Groq Whisper">🎙</button><button data-tts type=button aria-label="Repeat NPC reply aloud" title="Play NPC reply aloud">🔊</button><button type=submit>Send</button></form>';hud.append(talk);
let nearNpc=null;
let prayerTarget=null,prayerHudRefresh=0;
// People can be rendered during HUD setup before the game/NPC world exists.
// Declare the binding here so saved-contact rendering cannot hit the TDZ.
let npcSystem=null,lastEnemyHitFeedback=0;
globalThis.JC_NPC_PLAYER_HIT=({shooter,damage})=>{const now=performance.now();if(!devilMode&&now<shieldUntil){feedback('DIVINE SHIELD · GUNFIRE BLOCKED');return;}grace=Math.max(0,grace-damage);const dx=player.position.x-shooter.position.x,dz=player.position.z-shooter.position.z,length=Math.hypot(dx,dz)||1;velocity.x+=dx/length*.8;velocity.z+=dz/length*.8;if(now>=lastEnemyHitFeedback){feedback(`UNDER FIRE · ${shooter.name.toUpperCase()} · GRACE ${Math.round(grace)}%`);lastEnemyHitFeedback=now+850;}};
const npcPowerButton=document.createElement('button');npcPowerButton.id='jcNpcPowerToggle';npcPowerButton.type='button';npcPowerButton.textContent='GIVE NPC POWERS';npcPowerButton.style.cssText='position:absolute;left:12px;top:260px;pointer-events:auto';hud.append(npcPowerButton);
const npcPowerPanel=document.createElement('div');npcPowerPanel.hidden=true;npcPowerPanel.setAttribute('role','dialog');npcPowerPanel.setAttribute('aria-label','Grant NPC abilities');npcPowerPanel.style.cssText='position:absolute;left:12px;top:305px;max-height:45vh;overflow:auto;padding:12px;background:#101b24f5;border:1px solid #f9d878;pointer-events:auto;width:min(300px,85vw)';hud.append(npcPowerPanel);
function renderNpcPowers(){npcPowerPanel.replaceChildren();const npc=selectedPerson&&npcSystem?.npcs.includes(selectedPerson)&&selectedPerson.position.distanceTo(player.position)<30?selectedPerson:[...(npcSystem?.npcs||[])].filter(n=>!n.collapse&&n.position.distanceTo(player.position)<20).sort((a,b)=>a.position.distanceToSquared(player.position)-b.position.distanceToSquared(player.position))[0];const title=document.createElement('strong');title.textContent=npc?`${npc.name} · ${npc.individual?.kind||npc.faction}`:'MOVE WITHIN 20m OF A PERSON';npcPowerPanel.append(title);if(npc){for(const [id,spec] of Object.entries(NPC_POWERS)){const button=document.createElement('button');button.type='button';const has=npc.powers?.includes(id);button.textContent=`${has?'REMOVE':'GRANT'} ${spec.name.toUpperCase()}`;button.setAttribute('aria-pressed',String(!!has));button.style.cssText='display:block;margin:6px 0;width:100%';button.onclick=()=>{if(npc.position.distanceTo(player.position)>30){feedback('MOVE CLOSER TO THIS NPC');return;}if(npcSystem.grantAbility(npc,id,!has)){ringAt(npc.position,0xa8eaff,4);feedback(`${npc.name.toUpperCase()} · ${has?'RELEASED':'RECEIVED'} ${spec.name.toUpperCase()}`);}renderNpcPowers();};npcPowerPanel.append(button);}}const close=document.createElement('button');close.type='button';close.textContent='CLOSE';close.onclick=()=>npcPowerPanel.hidden=true;npcPowerPanel.append(close);}
npcPowerButton.onclick=()=>{npcPowerPanel.hidden=!npcPowerPanel.hidden;if(!npcPowerPanel.hidden){resetInput();renderNpcPowers();}};
const conversation=createNpcConversation({panel:talk,log:talk.querySelector('#jcTalkLog'),onOpen:()=>{standardController.suspend();resetInput();velocity.set(0,0,0);},onClose:()=>{standardController.suspend();resetInput();},onActionIntent:(npc,intent)=>intent==='get_in_car'&&!!npcSystem?.startVehicleTrip?.(npc),canDiscernTruth:()=>!devilMode,notice:message=>feedback(message)});
prayerListenButton.addEventListener('click',event=>{event.stopPropagation();const item=prayerTarget;if(!item?.npc?.prayerPending)return;const heard=conversation.callout(item.request.prayerText||item.request.text,item.npc,item.distance);if(!heard)feedback(`PRAYER ? ${item.request.prayerText||item.request.text}`);});
let helpCalloutReady=false,pendingHelpCallout=null,lastHelpCalloutAt=0;function playPendingHelpCallout(){const item=pendingHelpCallout;if(!helpCalloutReady||!item||conversation.isOpen||!item.npc.prayerPending||(coarseDevice&&devilMode))return;const distance=item.npc.position.distanceTo(player.position);if(distance>105||performance.now()-lastHelpCalloutAt<7000)return;pendingHelpCallout=null;lastHelpCalloutAt=performance.now();conversation.callout(item.request.prayerText||item.request.text,item.npc,distance);}const unlockHelpCallout=()=>{helpCalloutReady=true;playPendingHelpCallout();};window.addEventListener('pointerdown',unlockHelpCallout,{once:true});window.addEventListener('keydown',unlockHelpCallout,{once:true});function queueHelpCallout({npc,request,distance}){if(!npc||!request)return;const item={npc,request,distance};if(!pendingHelpCallout||request.urgency>=pendingHelpCallout.request.urgency)pendingHelpCallout=item;playPendingHelpCallout();}
function closestNpc(){
  if(!npcSystem||!player)return null;
  let nearest=null,nearestDistance=NPC_TALK_RANGE_METERS*NPC_TALK_RANGE_METERS;
  const eye=new THREE.Vector3(),focus=player.position.clone();focus.y+=1.35;
  for(const npc of npcSystem.npcs){
    if(!npc.sprite)continue;
    const distance=npc.position.distanceToSquared(player.position);
    if(distance>=nearestDistance)continue;
    eye.copy(npc.position);eye.y+=1.15;
    if(!visibleToNpc(eye,focus))continue;
    nearest=npc;nearestDistance=distance;
  }
  return nearest;
}
function persistContact(npc){
 if(!npc)return;const id=String(npc.contactId??npc.id??npc.name),entry={id,name:npc.name,faction:npc.faction||'civilian',avatar:npc.avatar||npc.file||null,gender:npc.gender||'male',allegiance:npc.allegiance||'neutral',personality:npc.personality||'',occupation:npc.occupation||'',alignmentScore:npc.alignmentScore||0};
 contacts=[entry,...contacts.filter(c=>String(c.id)!==id)].slice(0,40);try{localStorage.setItem('jc-saved-people-v1',JSON.stringify(contacts));}catch{};renderPeople();
}
let lastNpcObservation=0;
function visibleToNpc(eye,focus){
 const length=eye.distanceTo(focus),steps=Math.ceil(length/5);
 const dx=focus.x-eye.x,dy=focus.y-eye.y,dz=focus.z-eye.z;
 for(let i=1;i<steps;i++){const t=i/steps;if(blockedAt(eye.x+dx*t,eye.y+dy*t,eye.z+dz*t,.15))return false;}
 return true;
}
function observeNpcPlayer(){
 if(!npcSystem||!player||drivingCar)return;
 const state=hypersonic?'hypersonic':diving||descending?'descending':flying&&flightHeight<9?'hovering':flying?'flying':'grounded';
 const appearance=devilMode?'bald red-skinned Satan with a black goatee wearing a black sweatsuit; no hat or wings':'white hooded tracksuit, long dark hair, and white shoes with JC crosses';
 npcSystem.observePlayer({identity:devilMode?'Satan':'JC the Holy OG',state,appearance});
}
function renderPeople(){const panel=hud.querySelector('#jcPeoplePanel');hud.querySelector('#jcPeopleToggle').textContent=`PEOPLE · ${contacts.length}`;panel.replaceChildren();if(!contacts.length){const p=document.createElement('p');p.textContent='Tap a person in the city to talk and save them here.';p.className='jc-hint';panel.append(p);return;}for(const contact of contacts){const row=document.createElement('button');row.type='button';row.textContent=`${String(contact.id)===String(selectedPerson?.contactId)?'✦ ':''}${contact.name} · ${contact.faction}`;const memories=npcSystem?.memorySummary(contact.id)||[];if(memories.length){const detail=document.createElement('small');detail.style.cssText='display:block;font-size:10px;color:#d8c8a0';detail.textContent='REMEMBERS · '+memories.at(-1);row.append(detail);}row.addEventListener('click',()=>{const npc=npcSystem?.npcs.find(n=>String(n.contactId)===String(contact.id))||contact;selectedPerson=npc;openNpcTalk(npc);});panel.append(row);}}
function openNpcTalk(npc=nearNpc){
 if(!npc||!playing)return false;
 const identity=devilMode?'Satan':'JC the Holy OG',state=hypersonic?'hypersonic':diving||descending?'descending':flying&&flightHeight<9?'hovering':flying?'flying':'grounded',appearance=devilMode?'bald red-skinned Satan with a black goatee wearing a black sweatsuit; no hat or wings':'white hooded tracksuit, long dark hair, and white shoes with JC crosses';
 observeNpcPlayer();
 if(!npcSystem?.recognizeSpeaker?.(npc,{identity,state,appearance})){feedback(`${npc.name.toUpperCase()} CANNOT HEAR YOU · MOVE CLOSER AND CLEAR THEIR VIEW`);return false;}
 const comfort=npcSystem.resolvePrayer?.(npc,'talk',identity);if(comfort){sinCityBalance.record('good',1);feedback(`PRAYER ANSWERED · ${npc.name} FELT HEARD`);}
 persistContact(npc);selectedPerson=npc;renderPeople();conversation.open(npc);return true;
}
function pickPerson(clientX,clientY){if(!npcSystem||!game?.camera||!game?.renderer)return null;const rect=game.renderer.domElement.getBoundingClientRect(),limit=matchMedia('(pointer:coarse)').matches?48:34;let best=null,bestScore=Infinity;game.camera.updateMatrixWorld();for(const npc of npcSystem.npcs){if(!npc.sprite||npc.collapse)continue;const distance=npc.position.distanceTo(player.position);if(distance>180)continue;const point=npc.position.clone().add(new THREE.Vector3(0,.9,0)).project(game.camera);if(point.z< -1||point.z>1)continue;const x=rect.left+(point.x+1)*rect.width/2,y=rect.top+(1-point.y)*rect.height/2,screenDistance=Math.hypot(x-clientX,y-clientY);if(screenDistance>limit)continue;const score=screenDistance+distance*.035;if(score<bestScore){best=npc;bestScore=score;}}return best;}
function pickBuilding(clientX,clientY){if(!game?.camera||!game?.renderer)return null;const rect=game.renderer.domElement.getBoundingClientRect(),ndc=new THREE.Vector2((clientX-rect.left)/rect.width*2-1,-(clientY-rect.top)/rect.height*2+1);ray.setFromCamera(ndc,game.camera);const buildings=[...(game.buildings?.values?.()||[])].filter(ob=>ob.visible),hits=ray.intersectObjects(buildings,true);for(const hit of hits){let ob=hit.object;while(ob&&!ob.userData?.buildingId)ob=ob.parent;if(ob&&ob.position.distanceTo(player.position)<220)return ob;}return null;}
function applyScreenGesture(start,event){
 const result=classifyGesture(event.clientX-start.x,event.clientY-start.y,performance.now()-start.at,{fingers:start.fingers||1,points:start.path||[]});
 if(result.type==='swipe'){const ability=gestureAbility(result,selectedAbility,{faction:devilMode?'satan':'jc'});cast(ability);return;}
 if(result.type==='cancel')return;
 const npc=pickPerson(event.clientX,event.clientY),building=npc?null:pickBuilding(event.clientX,event.clientY);
 if(result.type==='hold'){
  if(npc){selectedPerson=lockedPerson=npc;feedback(`LOCKED ON · ${npc.name.toUpperCase()} · SWIPE TO CAST ${selectedAbility.toUpperCase()}`);}
  else if(building){lockedBuilding=building;feedback(`BUILDING LOCKED · ${buildingLabel(building)} · SWIPE TO CAST`);}
  return;
 }
 if(npc){selectedPerson=npc;if(openNpcTalk(npc))feedback(`${npc.name.toUpperCase()} · TALKING`);return;}
 if(building){lockedBuilding=building;feedback(`BUILDING SELECTED · ${buildingLabel(building)}`);}
}
hud.querySelector('#jcPeopleToggle').addEventListener('click',()=>hud.querySelector('#jcPeoplePanel').classList.toggle('open'));
renderPeople();
npcTalkButton.addEventListener('click',()=>{if(conversation.isOpen)conversation.close();else openNpcTalk();});
  hud.addEventListener('click',e=>{if(e.target.closest('button')&&!wheel.classList.contains('open'))e.target.closest('button').blur();});
const playReturn = document.createElement('button');
playReturn.id = 'jcPlayReturn';
playReturn.textContent = 'PRELOADING CITY';playReturn.disabled=true;
document.body.append(playReturn);

const score = hud.querySelector('#jcScore');
const progressTitle = hud.querySelector('#jcProgressTitle');
const progressUnit = hud.querySelector('#jcProgressUnit');
function updateFactionProgress(){
  setTextIfChanged(progressTitle,devilMode?'SATAN · INFERNAL MISSIONS':'JC · STRIP RESTORATION');
  setTextIfChanged(progressUnit,devilMode?'COMPLETED':'LIGHTS');
  const progress=devilMode?String(cityMissions?.getProgress().satan??0):runFinished?'STRIP RESTORED':`${redeemed} / ${souls.length||8}`;
  setTextIfChanged(score,progress);
}
const graceLabel = hud.querySelector('#jcGrace');
const stateLabel = hud.querySelector('#jcState');
const wheel = hud.querySelector('#jcWheel');
const keys = new Set();
const velocity = new THREE.Vector3();
const desired = new THREE.Vector3();
const forward = new THREE.Vector3();
const flightForward = new THREE.Vector3();
const right = new THREE.Vector3();
const ray = new THREE.Raycaster();
ray.layers.enable(30);
const down = new THREE.Vector3();
const footprints = [];
const collisionCells = new Map();
const cellSize=64;
const terrainHeightCache=new Map();
let terrainGround=null;
const padKeys = new Set();
let gamepadButtons = [];
const soulPickupPoint=new THREE.Vector3(),weaponAimPoint=new THREE.Vector3(),weaponCameraDirection=new THREE.Vector3();
const standardController=createStandardController();
let padAiming=false,carHeading=0;
const divineDrive=createDivineDriveState();
const driveInput={throttle:0,steer:0,brake:0,handbrake:false,boost:false,divine:true};
let carBoostUntil=0;
window.JC_DRIVING={snapshot:()=>({active:drivingCar,faction:devilMode?'satan':'jesus',speed:divineDrive.speed,heading:carHeading,charge:divineDrive.charge,boosting:divineDrive.boosting,hover:divineDrive.hover,hoverHeight:divineDrive.hoverHeight,shieldTime:divineDrive.shieldTime,shieldCooldown:divineDrive.shieldCooldown,position:player?{x:player.position.x,y:player.position.y,z:player.position.z}:null})};
const driveHint='DRIVE · W/S accelerate / reverse · A/D steer · B brake · Space drift · Shift/G divine boost · F hover · Q shield · E exit';
const padDriveHint='DRIVE · LS steer · R2 accelerate · L2 brake / reverse · × handbrake · ○ divine boost · ↑ hover · ← shield · △ exit · RS look';
function carPower(action){
 if(!drivingCar||!playing||settingsPanel.classList.contains('open')||conversation.isOpen||wheel.classList.contains('open')||weaponWheel.classList.contains('open')||game?.skyViewActive)return;
 if(devilMode){feedback('DIVINE CAR POWERS BELONG TO JC');return;}
 if(action==='hover'){if(!toggleDivineHover(divineDrive)){feedback('DIVINE HOVER · NEED MORE CHARGE');return;}feedback(divineDrive.hover?'DIVINE HOVER · GLIDE ABOVE THE ROAD':'DIVINE HOVER · LANDING');}
 if(action==='shield'){const ok=activateDivineShield(divineDrive);feedback(ok?'DIVINE SHIELD · RIVAL ATTACKS BLOCKED':divineDrive.shieldCooldown>0?`SHIELD RECHARGING · ${Math.ceil(divineDrive.shieldCooldown)}s`:'DIVINE SHIELD · NEED 22% CHARGE');}
 if(action==='boost')carBoostUntil=performance.now()+900;
}
function stopCarMotion(){divineDrive.speed=divineDrive.vx=divineDrive.vz=0;divineDrive.boosting=false;carBoostUntil=0;}

const controllerHint="PS5 · LS move / steer · RS camera · L2 aim / brake · R2 fire / accelerate · X sprint / hold to gain airspeed · □ flight brake / dash / handbrake · △ enter / exit · ○ cancel / flight brake · L1 weapons · R1 miracles · R3 target · ↑ flight · ← cast · ↓ talk / use item · → call car · Touchpad sky map · Options settings · Flight: L3 rise / R3 descend";
let n64Look={x:0,y:0};
let game, player, portrait, realisticAvatar, jcRealisticTexture=null, jcCutoutFront=null, jcCutoutBack=null, souls = [], grace = 100, redeemed = 0, playerStepPhase=0, jcCar=null, drivingCar=false, carSpeed=0;
let fireSystem=null,emergencyDirector=null,pickups=null,rivalAgent=null,electricCharge=0,lastVehicleHit=0,nextActionDebugAt=0;
let aircraftRescue=null,airportWorld=null;
const carPanel=document.createElement('div');carPanel.id='jcCarControls';carPanel.innerHTML='<button data-car-key="b" type="button">BRAKE</button><button data-car-key="Space" type="button">DRIFT</button><button data-car-key="g" data-divine-car type="button">BOOST</button><button data-car-power="hover" data-divine-car type="button">HOVER</button><button data-car-power="shield" data-divine-car type="button">SHIELD</button><button data-car-exit type="button">EXIT CAR</button>';
hud.querySelector('.jc-touch').append(carPanel);
const carReadout=document.createElement('div');carReadout.id='jcCarReadout';carReadout.setAttribute('role','status');hud.append(carReadout);
const carStyle=document.createElement('style');carStyle.textContent='#jcCarControls,#jcCarReadout{display:none}#jcHud.jc-driving .jc-actions{display:none}#jcHud.jc-driving #jcCarControls{display:grid;grid-template-columns:repeat(2,minmax(52px,1fr));gap:5px;pointer-events:auto;max-width:178px}#jcCarControls button{min-height:44px;touch-action:none;background:#182331e8;border:1px solid #eed18b;color:#fff;font:700 11px Arial;border-radius:8px}#jcHud.jc-driving #jcCarReadout{display:block;position:absolute;bottom:155px;left:50%;transform:translateX(-50%);background:#101924e8;border:1px solid #e6c66c;padding:8px 12px;text-align:center;font:700 12px Arial;color:#ffe4a3;white-space:nowrap}#jcHud.jc-demon-driving [data-divine-car]{display:none}@media(max-width:600px){#jcHud.jc-driving #jcCarReadout{bottom:200px;font-size:10px;padding:7px}}';document.head.append(carStyle);
for(const button of carPanel.querySelectorAll('[data-car-key]')){const key=button.dataset.carKey;button.addEventListener('pointerdown',e=>{if(!drivingCar)return;e.preventDefault();button.setPointerCapture(e.pointerId);keys.add(key);});for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,()=>keys.delete(key));}
for(const button of carPanel.querySelectorAll('[data-car-power]'))button.onclick=()=>carPower(button.dataset.carPower);
carPanel.querySelector('[data-car-exit]').onclick=()=>toggleCar();
const carWheels=[];
function createJCCar(scene,x,z,y){
 const group=new THREE.Group();group.name='JC unbranded white muscle coupe';
 const kit=createVehicleModelKit(),{geometries:g,materials:m}=kit;m.body.color.setHex(0xffffff);m.body.map=null;m.body.metalness=.18;m.body.roughness=.22;
 const mesh=(name,geometry,material,pos,scale=[1,1,1])=>{const ob=new THREE.Mesh(geometry,material);ob.name=name;ob.position.set(...pos);ob.scale.set(...scale);ob.castShadow=true;ob.receiveShadow=true;group.add(ob);return ob;};
 mesh('rounded touring-car body',g.body,m.body,[0,0,0]);mesh('formed roof and cabin',g.cabin,m.body,[0,0,0]);
 const gold=new THREE.MeshStandardMaterial({color:0xe6bd52,metalness:.9,roughness:.16,emissive:0x4d3006,emissiveIntensity:.16}),grille=new THREE.MeshStandardMaterial({color:0x090d11,metalness:.55,roughness:.36});
 const box=(name,size,pos,mat)=>mesh(name,new THREE.BoxGeometry(...size),mat,pos);
 box('front grille and intake', [.065,.24,.92],[2.18,.49,0],grille);box('front gold lip',[.09,.07,1.66],[2.17,.3,0],gold);box('rear diffuser',[.1,.12,1.62],[-2.16,.31,0],grille);
 box('windshield',[.06,.5,1.37],[.82,1.16,0],m.glass).rotation.z=-.42;box('rear glass',[.06,.46,1.28],[-1.02,1.15,0],m.glass).rotation.z=.42;
 for(const side of [-1,1]){
  box('front side window',[.78,.42,.035],[-.35,1.17,side*.79],m.glass).rotation.z=-.06;
  box('rear side window',[.62,.4,.035],[.45,1.17,side*.79],m.glass).rotation.z=.08;
  box('gold door handle',[.19,.035,.035],[-.15,.83,side*.946],gold);
  box('side mirror',[.25,.12,.13],[.72,1.05,side*.96],m.body);
  box('LED headlamp',[.08,.15,.34],[2.08,.7,side*.56],m.headlamp);
  box('red taillamp',[.08,.18,.38],[-2.09,.68,side*.55],m.tailLamp);
  box('gold side pinstripe',[1.05,.026,.025],[.1,.58,side*.948],gold);
 }
 for(const xWheel of [-1.35,1.35])for(const zWheel of [-.94,.94]){
  const root=new THREE.Group();root.position.set(xWheel,.4,zWheel);root.name=xWheel>0?'steerable front wheel':'rear wheel';
  const tire=mesh('rubber tire',g.tire,m.tire,[0,0,0]),rim=mesh('machined alloy rim',g.rim,gold,[0,0,0]),hub=mesh('wheel hub',g.hub,m.hub,[0,0,0]);
  group.remove(tire,rim,hub);root.add(tire,rim,hub);group.add(root);carWheels.push({tire,root,front:xWheel>0});
 }
 for(const side of [-1,1]){box('gold Christ emblem stem',[.045,.29,.016],[.08,.77,side*.956],gold);box('gold Christ emblem arms',[.2,.045,.018],[.08,.83,side*.957],gold);}
 box('hood Christ emblem stem',[.46,.016,.065],[1.45,.905,0],gold);box('hood Christ emblem arms',[.06,.018,.25],[1.57,.907,0],gold);
 const divine=new THREE.Group();divine.name='JC car halo and divine underglow';
 const halo=new THREE.Mesh(new THREE.TorusGeometry(.72,.07,10,36),new THREE.MeshStandardMaterial({color:0xffda63,emissive:0xffbd2e,emissiveIntensity:2.4,metalness:.72,roughness:.14,transparent:true,opacity:.96}));
 halo.name='floating gold roof halo';halo.rotation.x=Math.PI/2;halo.position.set(-.15,2.18,0);divine.add(halo);
 const divineGlow=new THREE.Mesh(new THREE.PlaneGeometry(4.45,1.75),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vUv;void main(){float r=length((vUv-.5)*2.);float a=(1.-smoothstep(.35,1.,r))*.48;gl_FragColor=vec4(1.,.68,.12,a);}'}));
 divineGlow.name='gold white divine underglow';divineGlow.rotation.x=-Math.PI/2;divineGlow.position.y=.08;divine.add(divineGlow);group.add(divine);
 const demon=new THREE.Group();demon.name='Satan demon car body kit';
 const infernal=new THREE.MeshStandardMaterial({color:0x5b0710,emissive:0x3c0005,emissiveIntensity:1.15,metalness:.78,roughness:.2});
 for(const side of [-1,1]){const horn=new THREE.Mesh(new THREE.ConeGeometry(.16,.9,9),infernal);horn.name='demon car horn';horn.position.set(.25,1.92,side*.48);horn.rotation.z=side*.24;demon.add(horn);const fang=new THREE.Mesh(new THREE.ConeGeometry(.12,.55,8),infernal);fang.name='front demon fang';fang.position.set(2.24,.42,side*.54);fang.rotation.z=-Math.PI/2;demon.add(fang);}
 const crest=new THREE.Mesh(new THREE.TorusGeometry(.46,.09,8,24),infernal);crest.name='infernal roof crest';crest.position.set(-.2,2.0,0);crest.rotation.x=Math.PI/2;demon.add(crest);
 const demonGlow=new THREE.Mesh(new THREE.PlaneGeometry(4.5,1.78),new THREE.MeshBasicMaterial({color:0xff1428,transparent:true,opacity:.58,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
 demonGlow.name='red infernal underglow';demonGlow.rotation.x=-Math.PI/2;demonGlow.position.y=.075;demon.add(demonGlow);demon.visible=false;group.add(demon);
 group.userData.vehicleKit=kit;group.userData.steeringAngle=0;group.userData.bodyMaterial=m.body;group.userData.goldMaterial=gold;group.userData.divineParts=divine;group.userData.demonParts=demon;group.position.set(x,y,z);scene.add(group);applyPersonalCarTheme(group,false);const model3D=new THREE.Group();model3D.name='drivable 3D vehicle fallback';for(const child of [...group.children])if(child!==divine&&child!==demon){group.remove(child);model3D.add(child);}group.add(model3D);group.userData.spriteController=createPersonalCarSprite(group,model3D,divine);return group;
}
function applyPersonalCarTheme(car,demonMode){
 if(!car)return;car.name=demonMode?'Satan infernal demon coupe':'JC white muscle coupe with gold trim';
 car.userData.bodyMaterial.color.setHex(demonMode?0x12050a:0xffffff);car.userData.bodyMaterial.emissive.setHex(demonMode?0x260006:0x000000);car.userData.bodyMaterial.emissiveIntensity=demonMode?.42:0;car.userData.bodyMaterial.metalness=demonMode?.8:.58;car.userData.bodyMaterial.roughness=demonMode?.19:.22;
 car.userData.goldMaterial.color.setHex(demonMode?0x9d111f:0xe6bd52);car.userData.goldMaterial.emissive.setHex(demonMode?0x520008:0x4d3006);car.userData.goldMaterial.emissiveIntensity=demonMode?.8:.16;
 car.userData.divineParts.visible=!demonMode;car.userData.demonParts.visible=demonMode;car.userData.faction=demonMode?'satan':'jesus';
}
const characterFrames = Array(55).fill(null);
const jcRigFrames=Object.fromEntries(['front','rear','left','right'].map(view=>[view,Array(67).fill(null)]));
const maskedPoseFrames={front:Array(67).fill(null),rear:Array(67).fill(null)};
const satanRigFrames=Object.fromEntries(['front','rear','left','right'].map(view=>[view,Array(67).fill(null)]));
let satanSpritesReady=null;
const satanMaskedPoseFrames={front:Array(67).fill(null),rear:Array(67).fill(null)};
function paintCharacterBody(index,preferredView=null,flightFacing=null){
 if(!portrait?.userData.character?.setSurfaceFrame)return false;
 const dx=game.camera.position.x-player.position.x,dz=game.camera.position.z-player.position.z;
 const facing=(dx*Math.sin(portrait.rotation.y)+dz*Math.cos(portrait.rotation.y))/Math.max(.001,Math.hypot(dx,dz));
 const view=preferredView|| (facing>=0?'front':'rear'),frames=devilMode?satanMaskedPoseFrames:maskedPoseFrames;
 const frame=(!devilMode?jcRigFrames[view]?.[index]:null)||frames[view]?.[index]||(devilMode&&index===0?frames[view]?.[23]:null);
 if(frame&&(devilMode||frame.source==='gmail-reference'||index>=55||index>=14&&index<=22)){portrait.userData.character.setSurfaceFrame(frame,{view,facing:Math.abs(flightFacing??facing)});return true;}
 portrait.userData.character.clearSurfaceFrame?.();return false;
}
let poseBlend=null,maskedFacingFront=false;
let weaponProps=null,weaponRig=null,selectedWeapon='sidearm',weaponNextAt=0;
refreshWeaponWheel();
let rearWalkReady=false;
const sheetOverrides=new Set();
function installPoseSheet(url,columns,rows,indices){
  return new Promise(resolve=>loadPoseSheet(url,columns,rows,indices.map((_,i)=>i),frames=>{
    installRealLifeFrames(frames,indices,columns);resolve();
  },rows===3?FLIGHT_CELLS:undefined,error=>{console.warn(error);resolve();}));
}
function installRealLifeFrames(frames,indices,columns){
  // One shared texture per sheet; frame changes only move its UV window.
  const rows=Math.ceil(frames.length/columns),atlas=document.createElement('canvas');
  atlas.width=256*columns;atlas.height=384*rows;
  const context=atlas.getContext('2d');
  frames.forEach((canvas,i)=>context.drawImage(canvas,i%columns*256,Math.floor(i/columns)*384));
  const texture=new THREE.CanvasTexture(atlas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;
  const obsolete=new Set(indices.map(index=>characterFrames[index]?.texture).filter(Boolean));
  frames.forEach((canvas,i)=>{
    const index=indices[i];characterFrames[index]={texture,source:'real-life',aspect:2/3,height:3.63,footInset:12/384,offset:[i%columns/columns,1-(Math.floor(i/columns)+1)/rows],repeat:[1/columns,1/rows]};sheetOverrides.add(index);
  });
  applyCharacterFrame(poseIndex);
  for(const prior of obsolete)if(!characterFrames.some(frame=>frame?.texture===prior))prior.dispose();
}
function installPoseImage(url,index){
 return new Promise(resolve=>{
  const image=new Image();
  const timer=setTimeout(()=>{image.onload=image.onerror=null;resolve();},15000);
  image.onerror=()=>{clearTimeout(timer);console.warn('JC pose unavailable:',url);resolve();};
  image.onload=()=>{
    clearTimeout(timer);
    const cleaned=cleanPoseImage(image),texture=new THREE.CanvasTexture(cleaned);
    texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearFilter;texture.generateMipmaps=false;
    const old=characterFrames[index];characterFrames[index]={texture,aspect:cleaned.width/cleaned.height,height:3.63,source:'real-life'};
    sheetOverrides.add(index);if(poseIndex===index)applyCharacterFrame(index);old?.texture.dispose();resolve();
  };
  image.src=url;
 });
}
async function loadCharacterFrames(){
  await installPoseImage('./character-art/jc-rear-idle-v1.webp',0);
  await new Promise(resolve=>loadRearWalk(frames=>{
    installRealLifeFrames(frames,[23,24,25,26,27,28,29,30],4);rearWalkReady=true;resolve();
  },error=>{console.warn(error);resolve();}));
  await installPoseSheet('./character-art/jc-rear-run-v2.webp',4,2,[31,32,33,34,35,36,37,38]);
  await installPoseSheet('./character-art/jc-rear-flight-v2.webp',3,3,[14,15,16,17,18,19,20,21,22]);
}
function installJcClothingOutline(material){
  const texel=new THREE.Vector2(1/512,1/1024),previous=material.onBeforeCompile,baseKey=material.customProgramCacheKey();
  material.userData.jcClothingOutlineTexel=texel;
  material.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);shader.uniforms.jcClothingTexel={value:texel};shader.uniforms.jcSatanMode={value:devilMode?1:0};
    material.userData.jcCharacterShaderUniforms=shader.uniforms;
    shader.fragmentShader='uniform vec2 jcClothingTexel;\nuniform float jcSatanMode;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
#ifdef USE_MAP
 vec2 jcStep=jcClothingTexel*2.0;
 vec4 jcCenter=texture2D(map,vMapUv);
 float jcMin=min(min(jcCenter.r,jcCenter.g),jcCenter.b);
 float jcMax=max(max(jcCenter.r,jcCenter.g),jcCenter.b);
 float jcGarment=step(0.24,jcMin)*(1.0-step(0.40,jcMax-jcMin))*step(0.08,jcCenter.a);
 vec4 jcN1=texture2D(map,vMapUv+vec2(jcStep.x,0.0)),jcN2=texture2D(map,vMapUv-vec2(jcStep.x,0.0));
 vec4 jcN3=texture2D(map,vMapUv+vec2(0.0,jcStep.y)),jcN4=texture2D(map,vMapUv-vec2(0.0,jcStep.y));
 float jcG1=step(0.24,min(min(jcN1.r,jcN1.g),jcN1.b))*(1.0-step(0.40,max(max(jcN1.r,jcN1.g),jcN1.b)-min(min(jcN1.r,jcN1.g),jcN1.b)))*step(0.08,jcN1.a);
 float jcG2=step(0.24,min(min(jcN2.r,jcN2.g),jcN2.b))*(1.0-step(0.40,max(max(jcN2.r,jcN2.g),jcN2.b)-min(min(jcN2.r,jcN2.g),jcN2.b)))*step(0.08,jcN2.a);
 float jcG3=step(0.24,min(min(jcN3.r,jcN3.g),jcN3.b))*(1.0-step(0.40,max(max(jcN3.r,jcN3.g),jcN3.b)-min(min(jcN3.r,jcN3.g),jcN3.b)))*step(0.08,jcN3.a);
 float jcG4=step(0.24,min(min(jcN4.r,jcN4.g),jcN4.b))*(1.0-step(0.40,max(max(jcN4.r,jcN4.g),jcN4.b)-min(min(jcN4.r,jcN4.g),jcN4.b)))*step(0.08,jcN4.a);
 vec2 jcWide=jcClothingTexel*2.5;
 vec4 jcW1=texture2D(map,vMapUv+vec2(jcWide.x,0.0)),jcW2=texture2D(map,vMapUv-vec2(jcWide.x,0.0));
 vec4 jcW3=texture2D(map,vMapUv+vec2(0.0,jcWide.y)),jcW4=texture2D(map,vMapUv-vec2(0.0,jcWide.y));
 float jcWG1=step(0.24,min(min(jcW1.r,jcW1.g),jcW1.b))*(1.0-step(0.40,max(max(jcW1.r,jcW1.g),jcW1.b)-min(min(jcW1.r,jcW1.g),jcW1.b)))*step(0.08,jcW1.a);
 float jcWG2=step(0.24,min(min(jcW2.r,jcW2.g),jcW2.b))*(1.0-step(0.40,max(max(jcW2.r,jcW2.g),jcW2.b)-min(min(jcW2.r,jcW2.g),jcW2.b)))*step(0.08,jcW2.a);
 float jcWG3=step(0.24,min(min(jcW3.r,jcW3.g),jcW3.b))*(1.0-step(0.40,max(max(jcW3.r,jcW3.g),jcW3.b)-min(min(jcW3.r,jcW3.g),jcW3.b)))*step(0.08,jcW3.a);
 float jcWG4=step(0.24,min(min(jcW4.r,jcW4.g),jcW4.b))*(1.0-step(0.40,max(max(jcW4.r,jcW4.g),jcW4.b)-min(min(jcW4.r,jcW4.g),jcW4.b)))*step(0.08,jcW4.a);
 float jcNearCoverage=(jcG1+jcG2+jcG3+jcG4)*0.25;
 float jcWideCoverage=(jcWG1+jcWG2+jcWG3+jcWG4)*0.25;
 float jcGarmentEdge=jcGarment*smoothstep(0.06,0.48,(1.0-jcNearCoverage)*0.78+(1.0-jcWideCoverage)*0.22);
 // Remove the source artwork's soft gold backdrop/sparks outside the cutout.
 // Keep antialiased body pixels and all opaque material; this only trims
 // low-opacity warm pixels that are not part of the pale garments.
 float jcWarmBackdrop=smoothstep(0.035,0.22,jcCenter.r-jcCenter.b)*step(0.08,jcCenter.g-jcCenter.b);
 float jcSoftBackdrop=(1.0-step(0.94,jcCenter.a))*(1.0-jcGarment)*jcWarmBackdrop;
 diffuseColor.a*=1.0-jcSoftBackdrop;
 // A restrained, texture-preserving rim: keep the lift inside garment pixels,
 // let the source folds and shadows show through, and never expand the alpha.
 float jcClothLuma=dot(diffuseColor.rgb,vec3(0.299,0.587,0.114));
 float jcRimStrength=jcGarmentEdge*(0.20+0.17*clamp(jcClothLuma,0.0,1.0));
 vec3 jcWarmRim=max(diffuseColor.rgb,vec3(1.0,0.74,0.39)*(0.35+0.55*jcClothLuma));
 diffuseColor.rgb=mix(diffuseColor.rgb,jcWarmRim,jcRimStrength);
 vec3 jcDevilRed=diffuseColor.rgb*vec3(1.28,0.25,0.20)+vec3(0.035,0.003,0.002);
 vec3 jcSatanTracksuit=mix(jcDevilRed,vec3(0.018,0.022,0.029),jcGarment);
 float jcScalpRegion=step(0.57,vMapUv.x)*(1.0-step(0.79,vMapUv.x))*step(0.60,vMapUv.y);
 float jcHairDark=1.0-step(0.25,max(max(jcCenter.r,jcCenter.g),jcCenter.b));
 float jcBaldHead=jcScalpRegion*jcHairDark;
 jcSatanTracksuit=mix(jcSatanTracksuit,vec3(0.48,0.075,0.055),jcBaldHead);
 jcSatanTracksuit=mix(jcSatanTracksuit,vec3(1.0,0.31,0.12),jcGarmentEdge*0.78);
 diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(1.0,0.67,0.23),jcGarmentEdge*0.9),jcSatanTracksuit,jcSatanMode);
#endif`);
  };
  material.customProgramCacheKey=()=>`jc-clothing-edge-v1:${baseKey}`;
}
function setClothingOutlineScale(map){
  const image=map?.image,width=image?.videoWidth||image?.naturalWidth||image?.width||512,height=image?.videoHeight||image?.naturalHeight||image?.height||1024;
  realisticAvatar?.material?.userData?.jcClothingOutlineTexel?.set(1/width,1/height);
}
const legacyPoseLoads=new Set();
function ensureLegacyPose(index){
 if(!Number.isInteger(index)||index<0||index>38||characterFrames[index]||legacyPoseLoads.has(index))return;
 legacyPoseLoads.add(index);const image=new Image();
 image.onload=()=>{if(sheetOverrides.has(index))return;const canvas=cleanPoseImage(image,{maxDimension:1024}),texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearFilter;texture.generateMipmaps=false;characterFrames[index]={texture,aspect:canvas.width/canvas.height,height:index>=14&&index<=22?3.05:3.4};};
 image.src=`./poses/pose-${index}.webp`;
}
function applyCharacterFrame(index){
 if(!realisticAvatar||!portrait)return;
 if(drivingCar){poseBlend?.reset();realisticAvatar.visible=false;portrait.visible=false;window.JC_ACTIVE_POSE={index,view:'3d',source:'vehicle'};return;}
 const material=realisticAvatar.material;
 const facingYaw=flying&&Math.hypot(velocity.x,velocity.z)>1?Math.atan2(velocity.x,-velocity.z):yaw;
 const forwardX=Math.sin(facingYaw),forwardZ=-Math.cos(facingYaw);
 const cameraX=game.camera.position.x-player.position.x,cameraZ=game.camera.position.z-player.position.z;
 const facingDot=cameraX*forwardX+cameraZ*forwardZ;
 const flightFrame=flying&&index>=14&&index<=22;
 const flightView=facingDot>0?'front':'rear';
 const activeFrames=devilMode?satanMaskedPoseFrames:maskedPoseFrames,activeRig=devilMode?satanRigFrames:jcRigFrames;
 const authoredFlight=flightFrame&&activeFrames[flightView]?.[index];
 // The authored sprites bank with one arm out. Use the articulated body
 // for powered flight on every preset so both arms can follow travel.
 const poweredJcFlight=!devilMode&&(index===20||((index===15||index===16)&&Math.hypot(velocity.x,velocity.z)>=24));
 const animatedFlightRig=flightFrame&&(!lowGraphics||poweredJcFlight);
 if(weaponCombatActive()||(flightFrame&&!authoredFlight)||animatedFlightRig){
  poseBlend?.reset();realisticAvatar.visible=false;portrait.visible=true;
  const flightFacing=flightFrame?facingDot/Math.max(.001,Math.hypot(cameraX,cameraZ)):null;
  const painted=paintCharacterBody(index,flightFrame?flightView:null,flightFacing);
  window.JC_ACTIVE_POSE={index,view:portrait.userData.surfacePaint?.view||'3d',source:painted?'painted-3d-body':'articulated-body',faction:devilMode?'satan':'jc'};return;
 }
 portrait.userData.character.clearSurfaceFrame?.();
 if(Math.abs(facingDot)>.25)maskedFacingFront=facingDot>0;
 const sideDot=-(cameraX*Math.cos(facingYaw)+cameraZ*Math.sin(facingYaw))/Math.max(.001,Math.hypot(cameraX,cameraZ));
 const sideView=rigSpriteView(facingDot/Math.max(.001,Math.hypot(cameraX,cameraZ)),sideDot);
 const view=authoredFlight?flightView:(sideView==='left'||sideView==='right')&&activeRig[sideView]?.[index]?sideView:maskedFacingFront?'front':'rear';
 const resolved=authoredFlight?{frame:authoredFlight,source:"flight-atlas"}:resolvePoseVisual(activeFrames,devilMode?[]:characterFrames,index,view,devilMode?null:maskedFacingFront?jcCutoutFront:jcCutoutBack,activeRig);
 if(!resolved){ensureLegacyPose(index);poseBlend?.reset();realisticAvatar.visible=false;portrait.visible=true;window.JC_ACTIVE_POSE={index,view:'3d',source:'loading-sprite'};return;}
 const {frame,source}=resolved,key=`${source}:${view}:${index}`;
 setClothingOutlineScale(frame.texture);
 poseBlend ||= new PoseBlend(realisticAvatar);poseBlend.duration=flightFrame?140:70;poseBlend.begin(key,performance.now());
 const texture=frame.texture;setMaterialMap(material,texture);
 if(frame.offset&&frame.repeat){texture.offset.fromArray(frame.offset);texture.repeat.fromArray(frame.repeat);}else{texture.offset.set(0,0);texture.repeat.set(1,1);}
 const height=frame.height||3.4,pivot=frame.pivot?.[1]??frame.footInset??0;
 realisticAvatar.scale.set(height*frame.aspect,height,1);realisticAvatar.center.set(frame.pivot?.[0]??.5,.5);realisticAvatar.userData.footInset=height*(frame.footInset||0);realisticAvatar.userData.footPivot=pivot;realisticAvatar.position.y=height*(.5-pivot);
 realisticAvatar.visible=true;portrait.visible=false;poseBlend.update(performance.now(),true);
 const handAnchor=frame.weaponAnchor?{x:frame.weaponAnchor[0]+.5-realisticAvatar.center.x,y:frame.weaponAnchor[1]}:poseWeaponAnchor(index,view);
 realisticAvatar.userData.weaponAnchor={x:handAnchor.x,y:handAnchor.y,view,index,source,hybrid:index>=55||source==='rig'};
 window.JC_ACTIVE_POSE={index,view,source,weaponAnchor:handAnchor};
}
function createSoulTakerProps(parent){
 const rig=new THREE.Group();rig.name='Dual Soul-Taker .44 high-definition game pistols';rig.visible=false;parent.add(rig);
 const body=surfaceMaterial(8,0xcccccc),edge=surfaceMaterial(8,0xff8899),sight=new THREE.MeshBasicMaterial({color:0xff4652});
 for(const side of [-1,1]){const gun=new THREE.Group();gun.name=side<0?'left Soul-Taker .44':'right Soul-Taker .44';gun.position.set(side*.52,1.12,.12);gun.rotation.y=Math.PI;rig.add(gun);
  const frame=new THREE.Mesh(new THREE.BoxGeometry(.13,.12,.38),body);frame.position.set(0,0,0);gun.add(frame);
  const barrel=new THREE.Mesh(new THREE.BoxGeometry(.09,.09,.34),edge);barrel.position.set(0,.045,-.32);gun.add(barrel);
  const grip=new THREE.Mesh(new THREE.BoxGeometry(.085,.22,.12),body);grip.position.set(0,-.15,.08);grip.rotation.x=-.2;gun.add(grip);
  const rail=new THREE.Mesh(new THREE.BoxGeometry(.035,.035,.19),sight);rail.position.set(0,.09,-.13);gun.add(rail);
  gun.traverse(object=>{if(object.isMesh){object.renderOrder=6;object.frustumCulled=false;object.material.depthTest=false;}});
 }
 return rig;
}
function startLightDash(){
 const result=game?.lightDash?.start(performance.now());
 if(result&&!result.ok)feedback(result.reason==='flight-only'?'TAKE FLIGHT TO LIGHT DASH':result.reason==='cooldown'?'LIGHT DASH RECHARGING':'LIGHT DASH ? NO CLEAR DESTINATION');
}
function setFlight(action){
  if(window.JC_AUTOPILOT_LANDING)window.JC_AUTOPILOT_TARGET_TILE=null;
  window.JC_AUTOPILOT_LANDING=false;
  if(['land','touchdown','impact','recall','dive'].includes(action)){abortAutopilotLanding();autopilotTarget=null;window.JC_AUTOPILOT_TARGET_TILE=null;window.JC_AUTOPILOT_PREPARING=false;}
  if(['takeoff','leap','sky-lift'].includes(action))runtimePerformance.markFlight(performance.now());
  const next=transitionFlight({flying,hypersonic,glide,diving,height:flightHeight,descending},action);
  flying=next.flying;hypersonic=next.hypersonic;glide=next.glide;diving=next.diving;
  hud.classList.toggle('jc-flight-controls',flying);hud.querySelector('[data-action="fly"]').textContent=flying?'LAND':'FLY';
  flightHeight=next.height;descending=next.descending;
  if(['land','touchdown'].includes(action)){velocity.set(0,0,0);manualAirSpeed=12;}
  poseOverride=-1;poseOverrideUntil=0;castingUntil=0;weaponPoseStarted=-Infinity;
  if(action==='takeoff'){poseOverride=14;poseOverrideUntil=performance.now()+460;}
  else if(action==='leap'||action==='sky-lift'){poseOverride=18;poseOverrideUntil=performance.now()+460;}
  else if(action==='touchdown'){poseOverride=21;poseOverrideUntil=performance.now()+420;}
  else if(action==='impact'){poseOverride=19;poseOverrideUntil=performance.now()+620;}
  return next;
}
let playing = false, yaw = 0, viewPitch = 0, last = performance.now(), lastGround = 0, terrainY = 0;
let devilMode=false;

let devilPistols=null;
let worldClock=performance.now();
const graphicsQuality=readGraphicsQuality();
let lowGraphics=['cpu','integrated','performance'].includes(graphicsQuality);
const coarseDevice = matchMedia('(pointer:coarse), (max-width:800px)').matches || navigator.maxTouchPoints>1 || new URLSearchParams(location.search).get('quality')==='mobile';
let playerGrounding=null,playerGroundLight=null;
let dashCooldown = 0, pulseCooldown = 0, lastTiles = -1, dragging = false;
let pointerX = 0, pointerY = 0, lookPointer = null, stickPointer = null, lookStickPointer = null;
const analog = {x:0,y:0}, touchStick = {x:0,y:0}, touchLookStick = {x:0,y:0};
let lockedSoul = null, lockedBuilding = null, lockedPerson = null, lockedEnemy=null, autoAimTarget=null, teleportAim = false, teleportTarget = null, teleportMarker = null, feedbackUntil = 0, nextHud = 0, runTime = 0, runActive = false, runFinished = false;
let chain = {count:0,last:0,points:0}, personalBest = 0;
try {personalBest = Number(localStorage.getItem('jc-restoration-best')) || 0;} catch {}
const runLabel=hud.querySelector('#jcRun'), feedbackLabel=hud.querySelector('#jcFeedback');
const targetLabel=hud.querySelector('#jcTarget'), flightLabel=hud.querySelector('#jcFlight');
const flightSpeedSelect=document.createElement('select');flightSpeedSelect.id='jcFlightSpeed';flightSpeedSelect.setAttribute('aria-label','Flight speed');flightSpeedSelect.style.cssText='margin-top:6px;padding:7px;background:#111d29;color:#fff;border:1px solid #75808d';
for(const [value,label] of [[15,'Precision · 15'],[35,'Easy · 35'],[75,'Cruise · 75'],[90,'Fast · 90'],[120,'Express · 120'],[180,'Fast cruise · 180'],[240,'High speed · 240'],[300,'Fast · 300'],[600,'Supersonic · 600'],[1200,'Supersonic · 1,200 m/s'],[1800,'Hypersonic · 1,800 m/s'],[2400,'Hypersonic max · 2,400 m/s']]){const option=document.createElement('option');option.value=String(value);option.textContent=label;flightSpeedSelect.append(option);}
flightSpeedSelect.value='2400';hud.querySelector('.jc-ability')?.append(flightSpeedSelect);
flightSpeedSelect.onchange=()=>{flightCruiseSpeed=Number(flightSpeedSelect.value)||2400;feedback(`FLIGHT SPEED · ${flightSpeedSelect.selectedOptions[0]?.textContent||flightCruiseSpeed}`);};
function installJcPoseSheet(spec,frames){
    if(spec.kind==='flight')try{game.renderer.initTexture?.(frames[0].texture);}catch(error){console.warn('Flight texture warmup skipped',error);}
    for(const frame of frames)maskedPoseFrames[spec.view][frame.index]=frame;
    window.JC_MASKED_POSE_STATUS[spec.view]=maskedPoseFrames[spec.view].filter(Boolean).length;
    applyCharacterFrame(poseIndex);
}
const weaknessReadout=hud.querySelector('#jcWeaknessReadout');
let gazePerson=null,lastGazeScan=0;
let soulTakerAmmo=8,soulTakerNext=0;
const soulTakerRounds=[];
const weaponTracers=[],slingStones=[],weaponAudio=createGunshotAudio();
let weaponShotTarget=null;
let weaponPoseStarted=-Infinity,weaponPoseId='sidearm',weaponCombatUntil=0;
function weaponCombatActive(now=performance.now()){return mouseControls.mode==='weapon'&&!drivingCar&&(!!currentWeaponLock()||padAiming||now<weaponCombatUntil);}
function engageWeaponCombat(now=performance.now()){weaponCombatUntil=Math.max(weaponCombatUntil,now+900);if(mouseControls.mode!=='weapon')mouseControls.handleButton(1);}
let weaponReticleTimer=0;
function showWeaponPose(id,duration=380){const now=performance.now();engageWeaponCombat(now);weaponPoseId=id;weaponPoseStarted=now;portrait?.userData?.character?.attackWeapon?.(now,id);showPose(weaponActionPose(id),duration);if(id==='sidearm'||id==='rod'||id==='sling'){weaponReticle.classList.add('fired');clearTimeout(weaponReticleTimer);weaponReticleTimer=setTimeout(()=>weaponReticle.classList.remove('fired'),190);}}
function weaknessFor(npc){
 const need=String(npc.helpRequest?.objective||npc.prayer?.objective||'').toLowerCase(),memories=npc.lifeMemory?.memories||[],health=Number(npc.health??100),recent=memories.at(-1)?.type||'';
 if(health<62||/injur|safe|protect|family|sick|hurt/.test(need))return ['FEAR OF LOSING SOMEONE','Offer protection'];
 if(npc.finances==='low'||/rent|money|job|bill|food/.test(need))return ['FINANCIAL STRAIN','Promise an easy way out'];
 if(npc.householdRole==='neighbor'||npc.personality==='reserved'||/lonely|listen|grief|alone/.test(need))return ['NEEDS BELONGING','Offer a place in your circle'];
 if(npc.personality==='skeptical'||(npc.courage||0)>.8)return ['HARD TO WIN OVER','Build trust before tempting'];
 if((npc.curiosity||0)>.64)return ['WANTS ANSWERS','Offer forbidden knowledge'];
 if(recent==='rescued'||recent==='healed')return ['GRATEFUL FOR HELP','Turn gratitude into loyalty'];
 return ['WANTS A BETTER LIFE','Offer power or status'];
}
function updateGazePerson(now){
 if(!devilMode||!playing||conversation.isOpen){gazePerson=null;weaknessReadout.classList.remove('visible');return;}
 if(now-lastGazeScan<180)return;lastGazeScan=now;
 if(lockedPerson&&!lockedPerson.collapse&&lockedPerson.position.distanceTo(player.position)<120){gazePerson=lockedPerson;}
 else {game.camera.updateMatrixWorld();let best=null,score=Infinity;for(const npc of npcSystem?.npcs||[]){if(npc.collapse||npc.faction!=='civilian')continue;const distance=npc.position.distanceTo(player.position);if(distance>100)continue;const screen=npc.position.clone().add(new THREE.Vector3(0,1.1,0)).project(game.camera);if(screen.z< -1||screen.z>1)continue;const center=Math.hypot(screen.x,screen.y);if(center>.115)continue;const value=center+distance*.00045;if(value<score){score=value;best=npc;}}gazePerson=best;}
 if(!gazePerson){weaknessReadout.classList.remove('visible');return;}
 const [weakness,temptation]=weaknessFor(gazePerson);weaknessReadout.innerHTML=`<strong>SOUL READ · ${gazePerson.name.toUpperCase()}</strong>WEAKNESS · ${weakness}<br>INFERNAL TEMPTATION · ${temptation}<button type="button">TEMPT · SOUL CORRUPTION</button><small>Game profile only · hold target to lock</small>`;weaknessReadout.classList.add('visible');
}
weaknessReadout.addEventListener('click',event=>{if(event.target.closest('button')&&devilMode&&gazePerson){lockedPerson=gazePerson;cast('soul-corruption');}});
function fireSoulTaker(){
 if(!devilMode)return;if(!playing||drivingCar||conversation.isOpen||settingsPanel.classList.contains('open')||wheel.classList.contains('open')||weaponWheel.classList.contains('open')||game?.skyViewActive)return;
 selectedWeapon='sidearm';weaponSelect.value='sidearm';
 const now=performance.now();if(now<soulTakerNext){feedback(`SOUL-TAKER · ${Math.max(0,(soulTakerNext-now)/1000).toFixed(1)}s`);return;}
 if(!soulTakerAmmo){soulTakerAmmo=8;soulTakerNext=now+900;feedback('SOUL-TAKER .44 · RELOADED');return;}
 soulTakerAmmo--;soulTakerNext=now+520;showWeaponPose('sidearm',250);weaponAim();weaponProps?.attack(now);weaponAudio.play('soul-taker');
 const {origin:from,direction}=weaponAim(),impact=resolveBarrelImpact(from,direction,105),target=impact.npc;
 const to=impact.point.isVector3?impact.point:new THREE.Vector3(impact.point.x,impact.point.y,impact.point.z);
 if(game.weaponImpacts?.trace)game.weaponImpacts.trace(from,to,now,0xff303f);else {const geometry=new THREE.BufferGeometry().setFromPoints([from,to]),material=new THREE.LineBasicMaterial({color:0xff303f,transparent:true,opacity:.95});const shot=new THREE.Line(geometry,material);shot.name='fictional Soul-Taker energy streak';shot.frustumCulled=false;game.scene.add(shot);soulTakerRounds.push({shot,until:now+115});}
 if(target){const result=damageWeaponNpc(target,{origin:from,hitPoint:to,damage:36,actorIdentity:'Satan',cause:'soul-taker',eventType:'soul-taker-hit',signalRadius:46});if(weaponDamageConfirmed(result)&&target.faction==='civilian')sinCityBalance.record('evil',2);feedback(weaponDamageConfirmed(result)?`SOUL-TAKER .44 · HIT ${target.name.toUpperCase()} · ${soulTakerAmmo}/8`:`SOUL-TAKER · TARGET NO LONGER VALID · ${soulTakerAmmo}/8`);}else{if(impact.building)damageWeaponBuilding(impact,12,'soul-taker');npcSystem?.signal('soul-taker-shot',from,34,{actorIdentity:'Satan'});feedback(`SOUL-TAKER .44 · ${soulTakerAmmo}/8`);}
}
function weaponAim(){
 const now=performance.now(),point=new THREE.Vector3(),fallback=player.position.clone().add(new THREE.Vector3(0,1.45,0)),lock=currentWeaponLock();
 const cameraOrigin=game.camera.getWorldPosition?.(new THREE.Vector3())||fallback.clone(),cameraDirection=game.camera.getWorldDirection(new THREE.Vector3()).normalize();
 autoAimTarget=lock?null:(typeof mouseControls==='undefined'||mouseControls.mode==='weapon')?pickWeaponTarget({candidates:weaponCandidates(),hostileFaction:devilMode?'angel':'demon',origin:cameraOrigin,direction:cameraDirection,maxDistance:selectedWeapon==='sling'?70:105,minAlignment:.965}):null;
 const target=lock||autoAimTarget;
 if(typeof weaponReticle!=='undefined'){weaponReticle.classList.toggle('locked',!!lock);weaponReticle.classList.toggle('assisted',!!autoAimTarget);}
 if(target)writeWeaponTargetPoint(target,point);
 else{const sight=resolveBarrelImpact(cameraOrigin,cameraDirection,200,false);point.copy(sight.point?.isVector3?sight.point:new THREE.Vector3(sight.point.x,sight.point.y,sight.point.z));}
 syncWeaponPresentation(now,point);
 const muzzle=weaponProps?.getMuzzleRay?.(),origin=muzzle?.origin?.clone?.()||fallback,direction=muzzle?.direction?.clone?.().normalize()||point.clone().sub(origin).normalize();
 return {origin,direction,point,locked:lock,contact:!!muzzle?.contact};
}
function weaponCandidates(){const people=npcSystem?.npcs||[];return rivalAgent?.weaponTarget?.active?[...people,rivalAgent.weaponTarget]:people;}
function currentWeaponLock(){
 const faction=devilMode?'angel':'demon';
 if(lockedEnemy&&(!isLiveWeaponTarget(lockedEnemy)||lockedEnemy.faction!==faction||!npcSystem?.npcs?.includes(lockedEnemy)&&lockedEnemy!==rivalAgent?.weaponTarget||lockedEnemy.position.distanceToSquared(player.position)>105*105))lockedEnemy=null;
 return lockedEnemy;
}
function syncWeaponPresentation(now,aimPoint){
 if(!weaponProps)return;
 const avatar=typeof realisticAvatar!=='undefined'?realisticAvatar:null,body=typeof portrait!=='undefined'?portrait:null,rig=typeof weaponRig!=='undefined'?weaponRig:null,visible=typeof drivingCar==='undefined'||!drivingCar;
 const aimFrame=sampleWeaponAimFrame(aimPoint.x-player.position.x,aimPoint.z-player.position.z);
 const bodyYaw=aimFrame.yaw,speed=typeof velocity!=='undefined'?Math.hypot(velocity.x,velocity.z):0;
 // Baked sprite weapons cannot follow an arbitrary target. Use the articulated
 // body and its actual hand mount for the entire aiming/firing interval.
 if(visible&&avatar){avatar.visible=false;poseBlend?.reset();}
 if(body&&visible){body.visible=true;body.rotation.y=Math.PI+bodyYaw;body.userData.character?.clearSurfaceFrame?.();body.userData.character?.setWeaponAim?.(aimPoint,{weapon:selectedWeapon,now,speed});body.updateWorldMatrix(true,true);}
 if(rig){rig.rotation.set(0,Math.PI+bodyYaw,0);rig.updateWorldMatrix(true,true);}
 const attachment={x:.56,y:1.13,z:.17,aimPoint,faction:devilMode?'satan':'jc'},grip=body?.userData.character?.getWeaponGripWorld?.(new THREE.Vector3());
 if(grip&&rig){rig.worldToLocal(grip);attachment.x=grip.x;attachment.y=grip.y;attachment.z=grip.z;}
 weaponProps.update?.(selectedWeapon,visible,now,attachment);
 const actualGrip=weaponProps.getGripWorld?.(new THREE.Vector3());if(actualGrip&&body?.userData.character?.setWeaponAim)body.userData.character.setWeaponAim(aimPoint,{weapon:selectedWeapon,now,speed,gripPoint:actualGrip});
 if(body?.visible&&!devilMode)paintCharacterBody(poseIndex);
 window.JC_ACTIVE_POSE={index:poseIndex,view:'3d',source:'weapon-360',aimFrame:aimFrame.index,nextAimFrame:aimFrame.next,aimBlend:aimFrame.blend,aimFrameCount:100,faction:devilMode?'satan':'jc'};
}
function aimedWeaponEnemy(faction,maxDistance=105){const {origin,direction}=weaponAim();return pickWeaponTarget({lockedEnemy,candidates:weaponCandidates(),hostileFaction:faction,origin,direction,maxDistance});}
function traceWeaponShot(from,to,now,color=0xffdf8b){if(game.weaponImpacts?.trace){game.weaponImpacts.trace(from,to,now,color);return;}const geometry=new THREE.BufferGeometry().setFromPoints([from,to]),material=new THREE.LineBasicMaterial({color,transparent:true,opacity:.95});const shot=new THREE.Line(geometry,material);shot.name='weapon shot tracer';shot.frustumCulled=false;game.scene.add(shot);weaponTracers.push({shot,until:now+115});}
function resolveBarrelImpact(origin,direction,maxDistance=105,checkMount=true){
 if(checkMount&&origin.distanceToSquared(player.position)<25){const hand=player.position.clone().add(new THREE.Vector3(0,1.45,0)),gap=origin.clone().sub(hand),distance=gap.length();if(distance>.001){const mountHit=resolveBarrelImpact(hand,gap.normalize(),distance,false);if(mountHit.blocked)return mountHit;}}
 const person=pickWeaponImpact({candidates:weaponCandidates(),origin,direction,maxDistance});
 const blockers=game.weaponColliderCandidates?.(origin,direction,maxDistance)||[];
 const originBlocker=game.weaponColliderCandidates?.originBlocker;if(originBlocker)return {npc:null,building:originBlocker,distance:0,point:origin.clone(),normal:direction.clone().negate(),blocked:true};
 if(!game.weaponColliderCandidates){const position=new THREE.Vector3();for(const ob of game.buildings?.values?.()||[]){if(ob.visible===false)continue;if(ob.getWorldPosition)ob.getWorldPosition(position);else position.copy(ob.position);if(position.distanceToSquared(origin)<(maxDistance+35)**2)blockers.push(ob);}}
 if(!blockers.length)return person||{npc:null,distance:maxDistance,point:origin.clone().addScaledVector(direction,maxDistance),blocked:false};
 const oldFar=ray.far;ray.set(origin,direction);ray.far=maxDistance;const wall=ray.intersectObjects(blockers,true).find(hit=>hit.distance>=0)||null;ray.far=oldFar;
 if(wall&&(!person||wall.distance<person.distance)){const building=blockers.find(ob=>ob===wall.object||ob.getObjectById?.(wall.object.id))||null;return {npc:null,building,distance:wall.distance,point:wall.point.clone(),normal:wall.face?.normal?.clone()?.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(wall.object.matrixWorld))||direction.clone().negate(),blocked:true};}
 return person||{npc:null,distance:maxDistance,point:origin.clone().addScaledVector(direction,maxDistance),blocked:false};
}
function damageWeaponNpc(npc,{origin,hitPoint,damage,actorIdentity,cause,eventType,signalRadius=22}={}){
 if(!npc)return null;
 const detail={origin,hitPoint,damage,actorIdentity,cause,eventType,signalRadius};
 const before=Number(npc.health??100),result=npc.rival?rivalAgent?.receiveWeaponDamage(damage):npcSystem?.applyDamage?.(npc,detail)??npcSystem?.hitByShot?.(npc,detail)??null;
 if(weaponDamageConfirmed(result)){game.weaponImpacts?.hit({point:hitPoint||npc.position,weapon:cause,confirmed:true});weaponAudio.impact?.('body');game.reportWeaponDamage?.({label:npc.name,damage:Math.max(0,before-Number(result.health)),health:result.health,maxHealth:100,downed:result.downed});}
 return result;
}
function weaponDamageConfirmed(result){return !!result&&result.applied!==false;}
function damageWeaponBuilding(impact,damage,weapon){
 if(!impact?.building)return null;
 const before=game.edits?.get(impact.building.userData.buildingId)?.buildingHealth;
 const result=game.damageBuilding?.(impact.building,damage,'explode');
 if(result?.damaged){game.weaponImpacts?.hit({point:impact.point,normal:impact.normal,building:result.destroyed?null:impact.building,weapon});weaponAudio.impact?.(inferWeaponImpactSurface({building:impact.building}));game.reportWeaponDamage?.({label:'STRUCTURE',damage:Math.min(damage,before??result.maxHealth??damage),health:result.health,maxHealth:result.maxHealth,downed:result.destroyed});if(result.destroyed)game.refreshWeaponColliders?.();}
 return result;
}
function launchSlingStone(impact,origin,now){
 if(slingStones.length>=8)return;
 const end=impact.point?.isVector3?impact.point.clone():new THREE.Vector3(impact.point.x,impact.point.y,impact.point.z),geometry=game.weaponStoneResources?.geometry||new THREE.SphereGeometry(.12,8,6),material=game.weaponStoneResources?.material||new THREE.MeshStandardMaterial({color:0x9b9384,roughness:.98}),stone=new THREE.Mesh(geometry,material),distance=origin.distanceTo(end);stone.userData.sharedWeaponResources=!!game.weaponStoneResources;
 stone.name='David sling stone projectile';stone.position.copy(origin);stone.frustumCulled=false;game.scene.add(stone);slingStones.push({stone,origin:origin.clone(),end,impact,start:now,duration:Math.max(160,distance/95*1000)});
}
function updateWeaponProjectiles(now){
 resolvePendingPitchfork(now);
 game.weaponImpacts?.update(now,Math.min(.05,Math.max(0,(now-(game.lastWeaponEffectsAt??now))/1000)));game.lastWeaponEffectsAt=now;game.refreshWeaponDamageHud?.(now);
 for(let i=weaponTracers.length-1;i>=0;i--){const row=weaponTracers[i];if(now<row.until)continue;game?.scene?.remove(row.shot);row.shot.geometry.dispose();row.shot.material.dispose();weaponTracers.splice(i,1);}
 for(let i=slingStones.length-1;i>=0;i--){const row=slingStones[i],t=Math.min(1,(now-row.start)/row.duration);row.stone.position.lerpVectors(row.origin,row.end,t);row.stone.position.y+=Math.sin(t*Math.PI)*1.3;if(t<1)continue;
  const npc=row.impact?.npc;if(npc&&!npc.collapse&&npc.position.distanceToSquared(row.end)<=Math.max(.75,Number(npc.hitRadius)||.62)**2){const hitPoint=row.end.clone(),result=damageWeaponNpc(npc,{origin:row.origin,hitPoint,damage:22,actorIdentity:'JC the Holy OG',cause:'sling',eventType:'sling-stone-hit',signalRadius:24});feedback(weaponDamageConfirmed(result)?`DAVID’S SLING · HIT ${npc.name.toUpperCase()} · ${result.downed?'DOWNED':'INJURED'}`:'DAVID’S SLING · TARGET NO LONGER VALID');}
  else if(row.impact?.building){const result=damageWeaponBuilding(row.impact,12,'sling');feedback(result?.damaged?'DAVID’S SLING · STONE CHIPPED COVER':'DAVID’S SLING · STONE BLOCKED BY COVER');}else if(npc)feedback('DAVID’S SLING · TARGET MOVED · MISS');else if(row.impact?.blocked)feedback('DAVID’S SLING · STONE BLOCKED BY COVER');
  game?.scene?.remove(row.stone);if(!row.stone.userData.sharedWeaponResources){row.stone.geometry.dispose();row.stone.material.dispose();}slingStones.splice(i,1);
 }
}
function resolvePendingPitchfork(now){
 const pending=game.pendingPitchforkStrike;if(!pending)return;
 if(!playing||drivingCar||!devilMode||selectedWeapon!=='pitchfork'||conversation.isOpen||settingsPanel.classList.contains('open')||wheel.classList.contains('open')||weaponWheel.classList.contains('open')||game.skyViewActive||now>pending.expires){game.pendingPitchforkStrike=null;return;}
 if(now<pending.at)return;game.pendingPitchforkStrike=null;
 const aim=weaponAim(),impact=resolveBarrelImpact(aim.origin,aim.direction,2.5),target=impact.npc;
 if(target&&target.position.distanceTo(player.position)<=4.5){const point=impact.point?.isVector3?impact.point:new THREE.Vector3(impact.point.x,impact.point.y,impact.point.z),result=damageWeaponNpc(target,{origin:aim.origin,hitPoint:point,damage:42,actorIdentity:'Satan',cause:'pitchfork',eventType:'pitchfork-thrust',signalRadius:20});feedback(weaponDamageConfirmed(result)?`INFERNAL PITCHFORK · ${target.name.toUpperCase()}`:'INFERNAL PITCHFORK · TARGET NO LONGER VALID');}
 else if(impact.building){damageWeaponBuilding(impact,12,'pitchfork');feedback('INFERNAL PITCHFORK · STRUCK COVER');}
 else feedback('INFERNAL PITCHFORK · MISSED / OUT OF REACH');
}
function fireSelectedWeapon(){
 if(!playing||drivingCar||conversation.isOpen||settingsPanel.classList.contains('open')||wheel.classList.contains('open')||weaponWheel.classList.contains('open')||game?.skyViewActive)return;
 const enemyFaction=devilMode?'angel':'demon',now=performance.now();
 if(!devilMode&&selectedWeapon==='ark'){if(now<weaponNextAt)return;weaponNextAt=now+1800;cast('shield');showWeaponPose('ark',550);weaponProps?.attack(now);weaponAudio.play('ark');feedback('ARK OF THE COVENANT · SANCTUARY');return;}
 const target=aimedWeaponEnemy(enemyFaction,selectedWeapon==='sling'?70:105);
 if(devilMode&&selectedWeapon!=='pitchfork'){fireSoulTaker();return;}
 if(!devilMode&&selectedWeapon==='pitchfork')return;
 if(now<weaponNextAt)return;
 if(selectedWeapon==='rod'){
  weaponNextAt=now+700;showWeaponPose('rod',550);weaponProps?.attack(now);weaponAudio.play('rod');
  const aim=weaponAim('rod'),impact=resolveBarrelImpact(aim.origin,aim.direction,130),end=impact.point?.isVector3?impact.point:new THREE.Vector3(impact.point.x,impact.point.y,impact.point.z);
  traceWeaponShot(aim.origin,end,now,0xbfeaff);ringAt(end,0xaed8ff,7);cinematicLook?.impact(end);
  if(impact.npc){const result=damageWeaponNpc(impact.npc,{origin:aim.origin,hitPoint:end,damage:55,actorIdentity:'JC the Holy OG',cause:'rod-of-god',eventType:'rod-of-god-hit',signalRadius:48});feedback(weaponDamageConfirmed(result)?`ROD OF GOD · ${impact.npc.name.toUpperCase()} · ${result.downed?'DOWNED':'STRUCK'}`:'ROD OF GOD · TARGET NO LONGER VALID');}
  else if(impact.building){const result=damageWeaponBuilding(impact,95,'rod');if(result?.damaged)feedback(result.destroyed?'ROD OF GOD · STRUCTURE DESTROYED':'ROD OF GOD · STRUCTURE DAMAGED');else feedback('ROD OF GOD · STRUCTURE IMPACT');}
  else feedback(impact.blocked?'ROD OF GOD · IMPACT BLOCKED':'ROD OF GOD · NO TARGET IN THE AIM LINE');
  return;
 }
 if(selectedWeapon==='sling'){
  weaponNextAt=now+800;showWeaponPose(selectedWeapon,380);weaponProps?.attack(now);weaponAudio.play('sling');const aim=weaponAim('sling'),impact=resolveBarrelImpact(aim.origin,aim.direction,70);launchSlingStone(impact,aim.origin,now);
  npcSystem?.signal('sling-stone',aim.origin,18,{actorIdentity:'JC the Holy OG'});feedback(impact.npc?'DAVID’S SLING · STONE IN FLIGHT':'DAVID’S SLING · STONE FIRED');return;
 }
 if(selectedWeapon==='pitchfork'){weaponNextAt=now+680;showWeaponPose('pitchfork',540);weaponProps?.attack(now);weaponAudio.play('pitchfork');game.pendingPitchforkStrike={at:now+240,expires:now+600};feedback('INFERNAL PITCHFORK · THRUST');return;}
 const melee={sword:{range:5,damage:35,label:'DIVINE SWORD HIT'},peterSword:{range:3.5,damage:28,label:'PETER’S SHORT SWORD HIT'},edenSword:{range:6,damage:52,label:'SWORD OF EDEN · LIGHT STRIKE'}}[selectedWeapon];
 if(melee){weaponNextAt=now+(selectedWeapon==='edenSword'?650:450);showWeaponPose(selectedWeapon,380);weaponProps?.attack(now);weaponAudio.play(selectedWeapon);const aim=weaponAim(),impact=resolveBarrelImpact(aim.origin,aim.direction,melee.range);if(impact.npc&&impact.npc.position.distanceTo(player.position)<=melee.range){const result=damageWeaponNpc(impact.npc,{origin:aim.origin,hitPoint:impact.point,damage:melee.damage,actorIdentity:'JC the Holy OG',cause:selectedWeapon,eventType:'melee-strike',signalRadius:20});feedback(weaponDamageConfirmed(result)?`${melee.label}${result.downed?' · DOWNED':''}`:`${melee.label} · TARGET NO LONGER VALID`);}else if(impact.building){damageWeaponBuilding(impact,Math.round(melee.damage*.3),selectedWeapon);feedback(`${melee.label} · STRUCK COVER`);}else feedback(target?`${melee.label} · OUT OF REACH`:`${melee.label} · SWING`);return;}
 weaponNextAt=now+340;showWeaponPose('sidearm',220);weaponProps?.attack(now);weaponAudio.play();
 const {origin,direction}=weaponAim();
 const impact=resolveBarrelImpact(origin,direction,105),end=impact.point.isVector3?impact.point:new THREE.Vector3(impact.point.x,impact.point.y,impact.point.z);
 traceWeaponShot(origin,end,now,0xffdf8b);npcSystem?.signal('gunfire',origin,42,{actorIdentity:devilMode?'Satan':'JC the Holy OG'});
 if(impact.npc){const result=damageWeaponNpc(impact.npc,{origin,hitPoint:end,damage:30,actorIdentity:devilMode?'Satan':'JC the Holy OG',cause:'sidearm',eventType:'sidearm-hit',signalRadius:42});feedback(weaponDamageConfirmed(result)?`SIDEARM HIT · ${impact.npc.name.toUpperCase()} · ${result.downed?'DOWNED':'INJURED'}`:'SIDEARM · TARGET NO LONGER VALID');}
 else {const result=impact.building?damageWeaponBuilding(impact,8,'sidearm'):null;feedback(result?.damaged?'SIDEARM IMPACT · COVER DAMAGED':impact.blocked?'SIDEARM IMPACT · BLOCKED BY COVER':'SIDEARM FIRED · NO PERSON IN THE BARREL LINE');}
}
function updateSoulTakerRounds(now){for(let i=soulTakerRounds.length-1;i>=0;i--){const row=soulTakerRounds[i];if(now<row.until)continue;game?.scene?.remove(row.shot);row.shot.geometry.dispose();row.shot.material.dispose();soulTakerRounds.splice(i,1);}}
function feedback(text) {feedbackLabel.textContent=text;feedbackUntil=performance.now()+2100;}
function toggleHeavenGate(){
  if(!playing||devilMode){feedback('JC OPENS HEAVEN’S GATE');return;}
  if(afterlife.read().gateOpen){afterlife.closeGate();heavenGateVisual?.hide();feedback('HEAVEN’S GATE CLOSED');return;}
  const forward=new THREE.Vector3(Math.sin(yaw),0,-Math.cos(yaw));
  heavenGateVisual?.show(player.position.clone().addScaledVector(forward,6));
  const result=afterlife.openGate();feedback(`HEAVEN’S GATE OPEN · ${result.admitted} SOULS WELCOMED`);
}
function saveQueuedSoul(){
  if(!playing||devilMode){feedback('JC CAN REDEEM A WAITING SOUL');return;}
  const result=afterlife.redeemSoul();
  if(!result){feedback('NO SOUL WAITING TO BE SAVED');return;}
  sinCityBalance.record('good',2);feedback(`ONE SOUL SAVED FROM HELL · ${result.waitingHell} STILL WAITING`);
}
function showPose(index,duration=800){
  if(index<0||index>54)return;
  poseOverride=index;poseOverrideUntil=performance.now()+duration;
  if(portrait?.userData.character){portrait.userData.character.setPose(index,playerStepPhase,0,performance.now(),flightHeight>0);poseIndex=index;}
  applyCharacterFrame(index);
}
const miracleLoads=new Map();
const activeMiracleSprites=new Map();
function trimMiracleTextures(){
  while(miracleTextures.size>8){
    const victim=[...miracleTextures.keys()].find(id=>!activeMiracleSprites.get(id));
    if(!victim)return;
    miracleTextures.get(victim).dispose();miracleTextures.delete(victim);
  }
}
function loadMiracleTexture(id){
  if(miracleTextures.has(id)){const texture=miracleTextures.get(id);miracleTextures.delete(id);miracleTextures.set(id,texture);return Promise.resolve(texture);}
  if(miracleLoads.has(id))return miracleLoads.get(id);
  const load=loadTextureSafe(imageLoader,`./miracles/${abilityArt(id)}.webp`,fallbackMiracleTexture).then(texture=>{
    texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=1;
    if(texture.image&&Math.max(texture.image.width,texture.image.height)>512){const ratio=512/Math.max(texture.image.width,texture.image.height),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(texture.image.width*ratio));canvas.height=Math.max(1,Math.round(texture.image.height*ratio));canvas.getContext('2d').drawImage(texture.image,0,0,canvas.width,canvas.height);texture.image=canvas;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.needsUpdate=true;}
    miracleTextures.set(id,texture);trimMiracleTextures();return texture;
  }).finally(()=>miracleLoads.delete(id));
  miracleLoads.set(id,load);return load;
}
function spawnMiracleSprite(id,position=player?.position){
  if(!position||!game)return;
  const base=position.clone();
  loadMiracleTexture(id).then(texture=>{
  if(!game?.scene||!playing)return;
  activeMiracleSprites.set(id,(activeMiracleSprites.get(id)||0)+1);
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false,opacity:.96,blending:THREE.AdditiveBlending}));
  sprite.position.copy(base).add(new THREE.Vector3(0,2.4,0));sprite.scale.set(3.4,3.4,1);game.scene.add(sprite);
  effects().sprite(sprite,()=>{const active=activeMiracleSprites.get(id)||1;if(active<=1)activeMiracleSprites.delete(id);else activeMiracleSprites.set(id,active-1);trimMiracleTextures();});
  }).catch(error=>console.warn('Miracle effect art unavailable',id,error));
}
function clearTeleportMarker(){if(teleportMarker){game?.scene?.remove(teleportMarker);teleportMarker.geometry.dispose();teleportMarker.material.dispose();teleportMarker=null;}}
function beginTeleportTarget(){if(!playing)return;teleportAim=true;teleportTarget=null;clearTeleportMarker();feedback('TELEPORT AIM · click or tap a clear landing point');}
function chooseTeleportPoint(clientX,clientY){
  if(!teleportAim||!game)return;
  const rect=game.renderer.domElement.getBoundingClientRect();
  const ndc=new THREE.Vector2((clientX-rect.left)/rect.width*2-1,-(clientY-rect.top)/rect.height*2+1);
  ray.setFromCamera(ndc,game.camera);
  const buildings=[...(game.buildings?.values?.()||[])].filter(ob=>ob.visible),hits=ray.intersectObjects(buildings,true);
  let point=null;
  if(hits.length){let ob=hits[0].object;while(ob&&!ob.userData?.buildingId)ob=ob.parent;if(ob){lockedBuilding=ob;const hit=hits[0].point;point=new THREE.Vector3(hit.x,groundAt(hit.x,hit.z)+Math.max(8,Number(ob.userData.heightMetres)||20)+3,hit.z);}}
  if(!point){const floor=new THREE.Plane(new THREE.Vector3(0,1,0),-terrainY);point=ray.ray.intersectPlane(floor,new THREE.Vector3());}
  if(!point){feedback('Choose a point on the city floor');return;}
  const offset=point.clone().sub(player.position);offset.y=0;if(offset.length()>1500){offset.setLength(1500);point.copy(player.position).add(offset);feedback('Teleport range capped at 1.5 km');}
  const safe=clearSpot(point.x,point.z);
  if(!flying&&Math.hypot(safe[0]-point.x,safe[1]-point.z)>8){feedback('That landing point is blocked');return;}
  const selectedBuilding=typeof lockedBuilding!=='undefined'?lockedBuilding:null;const buildingHeight=selectedBuilding&&hits.length?Math.max(8,Number(selectedBuilding.userData.heightMetres)||20)+3:flightHeight;
  teleportTarget=new THREE.Vector3(safe[0],groundAt(safe[0],safe[1])+buildingHeight,safe[1]);
  clearTeleportMarker();
  teleportMarker=new THREE.Mesh(new THREE.RingGeometry(2,2.4,32),new THREE.MeshBasicMaterial({color:0x9fe8ff,transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false}));
  teleportMarker.rotation.x=-Math.PI/2;teleportMarker.position.set(teleportTarget.x,groundAt(teleportTarget.x,teleportTarget.z)+.14,teleportTarget.z);game.scene.add(teleportMarker);
  teleportAim=false;feedback(selectedBuilding&&hits.length?`BUILDING DESTINATION · ${buildingLabel(selectedBuilding)} · CAST TELEPORT`:'DESTINATION LOCKED · click TELEPORT again or press T');
}
let touchGestureStart=null,dayMode=false,holdWheelGesture=null;
function gestureCenter(points){const values=[...points.values()];return {x:values.reduce((sum,p)=>sum+p.x,0)/values.length,y:values.reduce((sum,p)=>sum+p.y,0)/values.length};}
const touchMovePointers=new Map();
function resetInput(preserveHold=false){touchMovePointers.clear();game?.lightDash?.cancel('input-reset');if(preserveHold!==true)holdWheelGesture?.cancel();if(game)game.pendingPitchforkStrike=null;stopCarMotion();keys.clear();padKeys.clear();analog.x=analog.y=touchStick.x=touchStick.y=touchLookStick.x=touchLookStick.y=0;dragging=false;lookPointer=null;touchGestureStart=null;stickPointer=lookStickPointer=null;hud.querySelector('#jcStick i').style.transform='';hud.querySelector('#jcLookStick i').style.transform='';}
function toggleWheel(preserveHold=false){
  const opening=!wheel.classList.contains('open');
  if(opening){const catalog=activeMiracles();if(!catalog.some(a=>a.id===selectedAbility))setActiveMiracle(catalog[0].id);const selected=catalog.find(ability=>ability.id===selectedAbility);selectedGroup=selected?.group||'Travel';const groupItems=catalog.filter(ability=>ability.group===selectedGroup),index=groupItems.findIndex(ability=>ability.id===selectedAbility);wheelPage=Math.max(0,Math.floor(index/8));wheelFocusId=selectedAbility;renderWheel();}
  wheel.classList.toggle('open');resetInput(preserveHold===true);
}
function cycleBuildingTarget(){
  const candidates=nearbyBuildings(90,12);lockedBuilding=candidates[(candidates.indexOf(lockedBuilding)+1)%candidates.length]||null;
  feedback(lockedBuilding?`BUILDING TARGET · ${buildingLabel(lockedBuilding)}`:'No building in range');
}
function cycleTarget(){
  const candidates=souls.filter(s=>!s.userData.collected).sort((a,b)=>a.position.distanceToSquared(player.position)-b.position.distanceToSquared(player.position));
  lockedSoul=candidates[(candidates.indexOf(lockedSoul)+1)%candidates.length]||null;
  feedback(lockedSoul?'Light tracked · Q pulse within 18 m':'All lights restored');
}
function cycleEnemyTarget(){
  const hostileFaction=devilMode?'angel':'demon';
  const candidates=weaponCandidates().filter(npc=>!npc.collapse&&(npc.health??100)>0&&npc.faction===hostileFaction&&npc.position.distanceToSquared(player.position)<=105*105).sort((a,b)=>a.position.distanceToSquared(player.position)-b.position.distanceToSquared(player.position));
  if(!candidates.length){lockedEnemy=null;feedback('NO ENEMY IN WEAPON RANGE');return;}
  const index=candidates.indexOf(lockedEnemy);lockedEnemy=candidates[(index+1+candidates.length)%candidates.length];
  feedback(`TARGET LOCKED · ${lockedEnemy.name.toUpperCase()} · ${Math.sqrt(lockedEnemy.position.distanceToSquared(player.position)).toFixed(0)} M`);
}
function resetRun(){
  abortAutopilotLanding();autopilotTarget=null;carApproach=null;window.JC_AUTOPILOT_TARGET_TILE=null;window.JC_AUTOPILOT_PREPARING=false;game.pendingPitchforkStrike=null;
  setFlight('recall');weaponPoseStarted=-Infinity;weaponNextAt=0;
  miracleEffects?.clear();phaseUntil=timeScaleUntil=shieldUntil=graceSurgeUntil=sanctuaryUntil=stasisUntil=revealUntil=sunriseUntil=poseOverrideUntil=castingUntil=0;poseOverride=-1;lockedBuilding=null;
  clearTeleportMarker();teleportAim=false;teleportTarget=null;
  redeemed=0;runTime=0;runActive=false;runFinished=false;chain={count:0,last:0,points:0};lockedSoul=null;
  drivingCar=false;resetDivineDrive(divineDrive);stopCarMotion();hud.classList.remove('jc-driving','jc-demon-driving');if(player)player.visible=true;
  grace=100;cooldowns.clear();dashCooldown=pulseCooldown=0;flightHeight=0;flying=hypersonic=glide=diving=false;
  descending=0;velocity.set(0,0,0);player.position.copy(spawnPoint);terrainY=spawnPoint.y;
  for(const soul of souls){soul.position.copy(soul.userData.home);soul.userData.baseY=soul.position.y;soul.userData.collected=false;soul.visible=playing;}
  updateFactionProgress();resetInput();feedback(devilMode?'Run restarted. Follow the marked infernal mission.':'Restore all 8 lights. Chain pickups within 12 seconds.');
}
function blockedAt(x,y,z,radius=1.2){return (collisionCells.get(`${Math.floor(x/cellSize)}:${Math.floor(z/cellSize)}`)||[]).some(b=>x>b.min.x-radius&&x<b.max.x+radius&&z>b.min.z-radius&&z<b.max.z+radius&&y+3.6>b.min.y&&y<b.max.y)||!!game?.releaseCollision?.blockedAt(x,y,z,radius)||!!game?.environment?.blockedAt(x,y,z,radius)||!!game?.authenticDistrict?.blockedAt(x,y,z,radius);}
function hypersonicBreachAt(x,y,z){const boxes=collisionCells.get(`${Math.floor(x/cellSize)}:${Math.floor(z/cellSize)}`)||[];for(const box of boxes){const ob=box.userData?.owner;if(!ob||game.chunks?.has(ob.userData.buildingId)||!box.containsPoint(new THREE.Vector3(x,y+1,z)))continue;const p=ob.getWorldPosition(new THREE.Vector3());game.destroy(ob,'explode');cinematicLook?.impact(p);npcSystem?.signal('hypersonic-impact',p,85);refreshFootprints();return true;}return false;}
function moveSafely(dx,dz,phase=false){
  const startX=player.position.x,startZ=player.position.z;
  const withinReleaseArea=(x,z)=>!game?.stripOnlyRelease||!!game?.isPlayableMapPoint?.(game.origin[0]+x,game.origin[1]-z);
  const announceReleaseEdge=()=>{if(performance.now()-(window.JC_STRIP_EDGE_FEEDBACK||0)>1500){window.JC_STRIP_EDGE_FEEDBACK=performance.now();feedback('YOU HAVE REACHED THE EDGE OF THE CURRENT LAS VEGAS MAP');}};
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/(typeof hypersonic!=='undefined'&&hypersonic&&typeof flying!=='undefined'&&flying?2.5:.8)));
  for(let i=0;i<steps;i++){
    const x=THREE.MathUtils.clamp(player.position.x+dx/steps,-17490,17490),z=THREE.MathUtils.clamp(player.position.z+dz/steps,-17490,17490);
    if(x!==player.position.x){
      if(!withinReleaseArea(x,player.position.z)){velocity.x=0;announceReleaseEdge();}
      else if(phase||!blockedAt(x,player.position.y,player.position.z))player.position.x=x;else if(typeof hypersonic!=='undefined'&&hypersonic&&typeof flying!=='undefined'&&flying&&hypersonicBreachAt(x,player.position.y,player.position.z))player.position.x=x;else {if(performance.now()-lastImpact>300){showPose(10,350);feedback('Impact · use Phase Step or rise');lastImpact=performance.now();}velocity.x=0;}
    }
    if(z!==player.position.z){
      if(!withinReleaseArea(player.position.x,z)){velocity.z=0;announceReleaseEdge();}
      else if(phase||!blockedAt(player.position.x,player.position.y,z))player.position.z=z;else if(typeof hypersonic!=='undefined'&&hypersonic&&typeof flying!=='undefined'&&flying&&hypersonicBreachAt(player.position.x,player.position.y,z))player.position.z=z;else velocity.z=0;
    }
  }
  if(typeof flying!=='undefined'&&!flying&&typeof drivingCar!=='undefined'&&!drivingCar&&performance.now()-(typeof lastVehicleHit==='undefined'?0:lastVehicleHit)>950){const hit=typeof game!=='undefined'?game?.traffic?.vehicleAt?.(player.position.x,player.position.z,1.8):null;if(hit){lastVehicleHit=performance.now();grace=Math.max(0,grace-10);velocity.x+=(player.position.x-hit.x)*1.6;velocity.z+=(player.position.z-hit.z)*1.6;npcSystem?.signal('traffic-impact',player.position,22);feedback('TRAFFIC IMPACT · WATCH THE ROAD');}}
  return Math.hypot(player.position.x-startX,player.position.z-startZ);
}
let lastCarCall=-Infinity,carApproach=null;
let contactShadow=null;
let flying = false, hypersonic = false, glide = false, diving = false, flightHeight = 0, descending = 0, phaseUntil = 0, timeScaleUntil = 0, flightCruiseSpeed=2400, autopilotTarget=null;
let manualAirSpeed=12;
function abortAutopilotLanding(target=autopilotTarget){if(target?.landingController){target.landingController.abort();target.landingController=null;}}
let shieldUntil = 0, graceSurgeUntil = 0, sanctuaryUntil = 0, stasisUntil = 0, revealUntil = 0, sunriseUntil = 0;
let castingUntil = 0, poseIndex = -1, selectedAbility = 'light-pulse', selectedGroup = 'Travel';
const cooldowns = new Map(), redeemedBuildings = new Set();
const miracleTextures = new Map();
let poseOverride = -1, poseOverrideUntil = 0, lastImpact = 0;
// Flight poses are states, not consecutive frames of a looping animation.

let neutralTexture, cursedTextures = [], restoredTextures = [], spawnPoint, startQueued = false;
const abilities = [
  ['Travel','flight','Flight',0,0],['Travel','hypersonic','Hypersonic Flight',12,2],['Travel','teleport','Teleport',30,2],['Travel','beam-down','Beam Down',0,1],
  ['Travel','dash','Dash',25,.8],['Travel','hover','Hover',10,1],['Travel','leap','Leap',12,1],['Travel','glide','Glide',0,1],['Travel','sky-lift','Sky Lift',15,1],
  ['Travel','skydive','Skydive',0,1],['Travel','phase-step','Phase Step',22,7],['Travel','recall','Recall to Strip',20,5],['Travel','time-step','Time Step',20,8],
  ['Light','light-pulse','Light Pulse',35,1.5],['Light','divine-beam','Divine Beam',20,2],['Light','chain-light','Chain Light',34,4],['Light','radiance-nova','Radiance Nova',45,6],
  ['Light','shield','Shield',24,8],['Light','heal','Heal',12,6],['Light','cleanse','Cleanse',18,2],['Light','reveal','Reveal',8,5],['Light','sunrise','Sunrise',35,10],
  ['Light','sanctuary','Sanctuary',25,9],['Light','restore','Restore',25,4],['Light','grace-surge','Grace Surge',10,9],['Light','shockwave','Shockwave',35,5],
  ['World','rain','Rain',20,6],['World','lightning','Lightning',24,3],['World','telekinesis','Telekinesis',18,3],['World','crumble','Crumble',28,4],
  ['World','rebuild','Rebuild',18,3],['World','bless','Bless',15,2],['World','exorcise','Exorcise',40,6],['World','stasis','Stasis',22,7],['Light','answer-prayer','Answer Prayer',16,5],
  ['World','vortex','Vortex',26,5],['World','repel','Repel',12,2],['World','attract','Attract',12,2],['World','slow-time','Slow Time',24,8],['World','redemption-wave','Redemption Wave',55,12]
  ,['Light','heavenly-spear','Heavenly Spear',38,7],['Light','judgment-storm','Judgment Storm',48,10],['World','singularity','Singularity',36,9],['Travel','sonic-boom','Sonic Boom',30,6]
].map(([group,id,name,cost,cooldown])=>({group,id,name,cost,cooldown}));
const signatureAbilityIds = ['flight','hypersonic','teleport','dash','hover','leap','glide','sky-lift','skydive','phase-step','light-pulse','divine-beam','chain-light','radiance-nova','shield','heal','lightning','telekinesis','crumble','redemption-wave','heavenly-spear','judgment-storm','singularity','sonic-boom'];
const castableAbilityIds = new Set(['flight','hypersonic','teleport','beam-down','dash','hover','leap','glide','sky-lift','skydive','phase-step','recall','time-step','light-pulse','divine-beam','chain-light','radiance-nova','shield','heal','cleanse','reveal','sunrise','sanctuary','restore','grace-surge','shockwave','rain','lightning','telekinesis','crumble','rebuild','bless','exorcise','stasis','vortex','repel','attract','slow-time','redemption-wave','heavenly-spear','judgment-storm','singularity','sonic-boom','answer-prayer','soul-corruption']);
if(signatureAbilityIds.length !== 24 || signatureAbilityIds.some(id => !abilities.some(a => a.id === id) || !castableAbilityIds.has(id))) throw Error('JC signature ability contract failed');
if (abilities.length !== 44) throw Error('JC miracle catalog must contain 44 abilities');

const studioReady = new Promise(resolve => {
  const check = () => window.JC_BOOT_FAILED ? undefined : window.studio ? resolve(window.studio) : setTimeout(check, 100);
  check();
});

function refreshFootprints() {
  footprints.length = 0;
  collisionCells.clear();
  terrainHeightCache.clear();
  for (const group of game.loaded.values()) {
    if(!group.visible)continue;
    group.updateWorldMatrix(true, true);
    for (const ob of group.children) {
      if(ob.userData.vegasReplacedFootprint||game.chunks?.has(ob.userData.buildingId))continue;
      const c = ob.userData.collider;
      if (!c?.min || !c?.max) continue;
      for(const collider of ob.userData.authoredColliders?.length?ob.userData.authoredColliders:[c]){
      const box = new THREE.Box3(new THREE.Vector3(...collider.min), new THREE.Vector3(...collider.max)).applyMatrix4(ob.matrixWorld);
      box.userData={building:true,owner:ob};footprints.push({box, ob});
      for(let x=Math.floor((box.min.x-2)/cellSize);x<=Math.floor((box.max.x+2)/cellSize);x++)for(let z=Math.floor((box.min.z-2)/cellSize);z<=Math.floor((box.max.z+2)/cellSize);z++){
        const key=`${x}:${z}`;if(!collisionCells.has(key))collisionCells.set(key,[]);collisionCells.get(key).push(box);
      }
      }
    }
    group.userData.jcCollisionIndexed=true;
  }
  appendAirportColliders();
}
function appendAirportColliders(){for(const box of airportWorld?.colliders||[]){box.userData={...box.userData,building:true,owner:airportWorld.root};footprints.push({box,ob:airportWorld.root});for(let x=Math.floor((box.min.x-2)/cellSize);x<=Math.floor((box.max.x+2)/cellSize);x++)for(let z=Math.floor((box.min.z-2)/cellSize);z<=Math.floor((box.max.z+2)/cellSize);z++){const key=`${x}:${z}`;if(!collisionCells.has(key))collisionCells.set(key,[]);collisionCells.get(key).push(box);}}}
let footprintRefreshTimer=0;
function queueFootprintRefresh(){
  clearTimeout(footprintRefreshTimer);
  footprintRefreshTimer=setTimeout(()=>{footprintRefreshTimer=0;refreshFootprints();},120);
}

window.addEventListener('jc-landmark-replacements',queueFootprintRefresh);

function openSpace(x, z, radius = 2) {
  const nearby=collisionCells.get(`${Math.floor(x/cellSize)}:${Math.floor(z/cellSize)}`)||[];
  if(Number.isFinite(game?.releaseCollision?.roofAt(x,Infinity,z,radius)))return false;
  return !nearby.some(b=>x>b.min.x-radius&&x<b.max.x+radius&&z>b.min.z-radius&&z<b.max.z+radius);
}

function groundAt(x, z) {
  const pavement=airportWorld?.sample(x,z);if(Number.isFinite(pavement))return pavement;
  const mapped=game.roads?.sample(x,z);if(Number.isFinite(mapped))return mapped;
  const corridor=game.releaseGround?.sample(x,z);if(Number.isFinite(corridor))return corridor;
  if(!terrainGround){
    terrainGround=game.scene.getObjectByName('Connected 35 km terrain');
    if(terrainGround)terrainHeightCache.clear();
  }
  return cachedGroundSample(x,z,terrainHeightCache,(sx,sz)=>{
    if(!terrainGround)return NaN;
    ray.set(down.set(sx,3000,sz),new THREE.Vector3(0,-1,0));ray.far=6000;
    return ray.intersectObject(terrainGround,true)[0]?.point.y??NaN;
  },(sx,sz)=>{
    const cx=Math.floor(sx/cellSize),cz=Math.floor(sz/cellSize),seen=new Set();
    let distance=Infinity,elevation=130;
    for(let zc=cz-2;zc<=cz+2;zc++)for(let xc=cx-2;xc<=cx+2;xc++){
      for(const box of collisionCells.get(`${xc}:${zc}`)||[]){
        if(seen.has(box))continue;seen.add(box);
        const dx=Math.max(box.min.x-sx,0,sx-box.max.x),dz=Math.max(box.min.z-sz,0,sz-box.max.z),d=dx*dx+dz*dz;
        if(d<distance){distance=d;elevation=box.min.y;}
      }
    }
    return elevation;
  });
}

function atlasTile(base, quadrant) {
  const texture=base.clone();
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.repeat.set(.5,.5);
  texture.offset.set(quadrant%2*.5,quadrant<2 ? .5 : 0);
  texture.needsUpdate=true;
  return texture;
}

function buildingHash(id) {
  let hash=2166136261;
  for(const char of String(id))hash=Math.imul(hash^char.charCodeAt(0),16777619);
  return hash>>>0;
}

let cinematicLook=null;
let miracleEffects=null,craterSystem=null;
function effects(){return miracleEffects||(miracleEffects=createMiracleEffects(game.scene,coarseDevice||lowGraphics));}
const abilityArtIds={'heavenly-spear':'divine-beam','judgment-storm':'lightning',singularity:'vortex','sonic-boom':'hypersonic','answer-prayer':'heal','soul-corruption':'exorcise','ruin-lives':'shockwave',portal:'teleport'};
function abilityArt(id){return abilityArtIds[id]||(DARK_ABILITIES.some(a=>a.id===id)?id==='infernal-blink'?'teleport':id==='infernal-armor'?'shield':id==='life-drain'?'exorcise':'lightning':id);}
const vegasTints = [0xffecd0,0xffdeb8,0xfff1cf,0xffb994,0xffd797,0xffffe5,0xffc2a0,0xffe6c4,0xffcf9b,0xffd5b8];


function installVegasNight() {
  if (game.scene.userData.jcVegasNight) return;
  game.scene.userData.jcVegasNight = true;
  dayMode=initialDaylight();
  cinematicLook=createCinematicLook(game,coarseDevice||lowGraphics||!!game.renderer.isCPURenderer,{lowGpu:lowGraphics||!!game.renderer.isCPURenderer});
  cinematicLook.setDayMode(dayMode);setBuildingNightMode(!dayMode);
  timeButton.textContent=dayMode?'NIGHT':'DAY';
  timeButton.setAttribute('aria-label',dayMode?'Switch to night lighting':'Switch to day lighting');
  game.renderFrame=cinematicLook.render;
}

function canvasTexture(draw, width = 256, height = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

function fallbackFacadeTexture() {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#160716';
    ctx.fillRect(0, 0, w, h);
    for (let y = 12; y < h; y += 30) {
      for (let x = 8; x < w; x += 36) {
        ctx.fillStyle = ((x + y) % 72) ? '#ff2bd6' : '#16f4ff';
        ctx.fillRect(x, y, 12, 18);
      }
    }
    ctx.strokeStyle = '#fff066';
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, w - 12, h - 12);
  });
}

function fallbackMiracleTexture() {
  return canvasTexture((ctx,w,h)=>{
    ctx.clearRect(0,0,w,h);ctx.translate(w/2,h/2);ctx.strokeStyle='#ffe19a';ctx.shadowColor='#ffe19a';ctx.shadowBlur=18;ctx.lineWidth=8;
    ctx.beginPath();ctx.arc(0,0,w*.28,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff4ce';ctx.beginPath();ctx.arc(0,0,w*.08,0,Math.PI*2);ctx.fill();
  },256,256);
}

async function loadTextureSafe(loader, url, fallback) {
  try {
    let expired=false,timer;
    const pending=loader.loadAsync(url).then(texture=>{if(expired){texture.dispose();throw Error('Late texture discarded');}return texture;});
    const texture=await Promise.race([pending,new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error('Texture load timed out'));},10000);})]).finally(()=>clearTimeout(timer));
    const image=texture.image,maxSize=512;
    if(image&&Math.max(image.width,image.height)>maxSize){
      const ratio=maxSize/Math.max(image.width,image.height),canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      texture.image=canvas;texture.needsUpdate=true;
    }
    texture.anisotropy=1;return texture;
  } catch (error) {
    console.warn(`Using fallback texture for ${url}`, error);
    return fallback();
  }
}

function uniqueFacadeTexture(base, ownerId, salt = 0) {
  const hash = buildingHash(`${ownerId}:${salt}`);
  const texture = base.clone();
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  const repeatX = .72 + ((hash >>> 1) % 7) * .11;
  const repeatY = .78 + ((hash >>> 5) % 9) * .1;
  texture.repeat.set(repeatX, repeatY);
  texture.offset.set(((hash >>> 9) % 997) / 997, ((hash >>> 19) % 991) / 991);
  texture.center.set(.5,.5);
  texture.rotation = (((hash >>> 13) % 5) - 2) * .012;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(2, game?.renderer?.capabilities?.getMaxAnisotropy?.() || 1);
  texture.needsUpdate = true;
  texture.userData.jcUnique = ownerId;
  return texture;
}

function resolvedBuildingId(mesh, fallback) {
  let ob = mesh;
  while (ob) {
    if (ob.userData?.buildingId) return ob.userData.buildingId;
    ob = ob.parent;
  }
  return fallback || mesh.uuid;
}

function themedFacade(ownerId, redeemed = false) {
  const hash = buildingHash(ownerId);
  const library = redeemed ? restoredTextures : cursedTextures;
  const base = library[hash % library.length] || neutralTexture;
  return base; // Share the GPU image; each building owns its tint and glow.
}

let buildingNightMode=true;
function applyBuildingTheme(mesh, ownerId, redeemed = false) {
  // Traversal includes GIS building containers, which have no material.
  if(!mesh?.material)return;
  const edit=game.edits?.get(ownerId);
  if(setBlenderSurfaceLighting(mesh.material,buildingNightMode,blenderFacadeGlow(ownerId),blenderFacadeTint(ownerId))){mesh.material.userData.jcBuildingId=ownerId;return;}
  if(mesh.material.userData.jcHolyLuxor){mesh.material.emissive.setHex(0);mesh.material.emissiveIntensity=0;return;}
  if(mesh.userData?.jcLandmarkDetail){
    const material=mesh.material;
    if(!material)return;
    material.userData.jcBuildingId=ownerId;
    material.userData.jcNightIntensity??=material.emissiveIntensity||0;
    if(material.userData.vegasArchitecture){
      material.emissiveIntensity=buildingNightMode?(material.userData.jcNightIntensity||0):(material.userData.jcDayIntensity||0);
      return;
    }
    const skylineLandmark=ownerId==='NGA14-369223'||ownerId==='NGA14-509292';
    if(skylineLandmark&&material.emissive){material.emissive.set(ownerId==='NGA14-369223'?0xffd276:0xff7658);material.emissiveIntensity=Math.max(.28,material.userData.jcNightIntensity);}
    else if('emissiveIntensity' in material)material.emissiveIntensity=buildingNightMode?material.userData.jcNightIntensity:0;
    return;
  }
  if(mesh.material?.userData?.customTexture) return;
  // Physical materials already carry their paint, scale and reflectivity.
  // Preserve editor paint and uploaded textures when play mode themes the city.
  if(mesh.material?.userData?.physicalSurface||mesh.material?.name?.endsWith('_walls')){
    const material=mesh.material;
    const surface=material.map?.userData;
    if(surface?.daySurface){const next=buildingNightMode?surface.nightSurface:surface.daySurface;if(material.map!==next){material.map=next;material.needsUpdate=true;}}
    const hash=buildingHash(ownerId),glow=getFacadeEmissiveMap(material.map,{generated:true}),stripAlwaysLit=material.userData.stripAlwaysLit||String(material.userData.skinKey||'').startsWith('strip-');
    if(material.emissiveMap!==(glow||null))material.needsUpdate=true;
    material.emissiveMap=glow||null;
    if(material.userData.stripBenchmark){material.emissiveMap=glow||null;material.emissive.set(0xffe4be);material.emissiveIntensity=buildingNightMode&&glow?(Number.isFinite(edit?.glow)?edit.glow:.8):0;}
    else if(stripAlwaysLit&&glow&&!/roof/i.test(material.userData.physicalSurface)){material.emissive.set(0xffe4be);material.emissiveIntensity=buildingNightMode?(Number.isFinite(edit?.glow)?edit.glow:1.15):0;}
    else if(glow&&!/roof/i.test(material.userData.physicalSurface)&&edit?.glow!==0){material.emissive.set(redeemed?0xffd8a0:0xffffff);material.emissiveIntensity=buildingNightMode?(Number.isFinite(edit?.glow)?edit.glow:(redeemed ? .78 : .9+((hash>>>3)&31)/100)):0;}
    else if(Number.isFinite(edit?.glow)){material.emissive.set(edit.glow?material.color:0x000000);material.emissiveIntensity=edit.glow;}
    else{material.emissive.set(0x000000);material.emissiveIntensity=0;}
    material.userData.jcBuildingId=ownerId;
    return;
  }
  const hash = buildingHash(ownerId);
  if (!mesh.userData.jcMaterialClone) {
    mesh.material = cloneBuildingMaterial(mesh.material);
    mesh.userData.jcMaterialClone = true;
  }
  const material = mesh.material;
  material.map = themedFacade(ownerId, redeemed);
  material.color.setRGB(.86+((hash>>>8)&31)/230, (redeemed?.82:.74)+((hash>>>15)&31)/250, (redeemed?.80:.68)+((hash>>>22)&31)/240);
  // The bright windows glow; dark masonry stays dark instead of a neon wash.
  material.emissiveMap=getFacadeEmissiveMap(material.map);
  const heavenly=redeemed || hash%7===0;
  if(material.emissive)material.emissive.set(heavenly?0xffe1b0:vegasTints[(hash>>>11)%vegasTints.length]);
  if ('emissiveIntensity' in material) material.emissiveIntensity = edit?.glow===0 ? 0 : buildingNightMode ? .86+((hash>>>3)&31)/100 : 0;
  material.roughness = redeemed ? .58 : .62;
  material.metalness = .08;
  material.userData.original ??= {};
  material.userData.original.map = material.map;
  material.userData.original.color = material.userData.original.color || new THREE.Color();
  material.userData.original.color.copy(material.color);
  material.userData.wallpapered = true;
  material.userData.jcBuildingId = ownerId;
  material.needsUpdate = true;
}

function setBuildingNightMode(active){
  game?.authenticDistrict?.setNight(!!active);
  buildingNightMode=!!active;game?.setCityNightMode?.(buildingNightMode);game?.setProxyNightMode?.(buildingNightMode);
  for(const building of game?.buildings?.values?.()||[]){building.traverse?.(mesh=>{if(mesh.material?.userData?.jcBuildingId||mesh.userData?.buildingId){const id=mesh.material?.userData?.jcBuildingId||mesh.userData.buildingId;applyBuildingTheme(mesh,id,redeemedBuildings.has(id));}});}
}

function restoredMap(id) {
  return themedFacade(id, true);
}

function clearSpot(x, z) {
  if (openSpace(x, z, 4)) return [x, z];
  for (let radius = 8; radius < 140; radius += 8) {
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const px = x + Math.cos(angle) * radius, pz = z + Math.sin(angle) * radius;
      if (openSpace(px, pz, 4)) return [px, pz];
    }
  }
  return [x, z];
}

function createSouls(x, z) {
  for (const s of souls) game.scene.remove(s);
  souls = [];
  const geometry = new THREE.OctahedronGeometry(.8);
  const material = new THREE.MeshBasicMaterial({color:0xffde7e});
  for (let i = 0; i < 8; i++) {
    const [sx, sz] = clearSpot(x + (i % 2 ? 34 : -34), z + 320 - i * 90);
    const soul = new THREE.Mesh(geometry, material);
    soul.position.set(sx, groundAt(sx, sz) + 1.6, sz);
    soul.userData.baseY = soul.position.y;
    game.scene.add(soul);
    soul.userData.home=soul.position.clone();
    souls.push(soul);
  }
}

function collect(soul) {
  if (!soul.visible) return;
  soul.visible = false;
  soul.userData.collected = true;
  if(!runActive&&!runFinished)runActive=true;
  redeemed++;
  grace = Math.min(100, grace + 15);
  updateFactionProgress();
  chain=advanceChain(chain,runTime);
  showPose(redeemed === souls.length ? 12 : 9, redeemed === souls.length ? 2600 : 450);
  ringAt(soul.position,0xffe6a0,5);
  feedback(`LIGHT RESTORED · ${chain.count}× CHAIN · ${chain.points} POINTS`);
  if(lockedSoul===soul)lockedSoul=null;
  if (redeemed === souls.length) {
    runActive=false;runFinished=true;
    const previous=personalBest;
    if(!personalBest||runTime<personalBest){personalBest=runTime;try{localStorage.setItem('jc-restoration-best',String(personalBest));}catch{}}
    updateFactionProgress();
    feedback(`${runTime.toFixed(1)}s · ${chain.points} points${!previous||runTime<previous?' · PERSONAL BEST':''}`);
  }
}

function dash(charge = true) {
  if(globalThis.JC_RELEASE_PAUSED)return false;
  if(drivingCar)return;
  if (!playing || wheel.classList.contains('open') || dashCooldown > 0 || (charge && grace < 25)) return;
  const direction = desired.lengthSq() ? desired.clone().normalize() : forward.clone();
  const moved=moveSafely(direction.x*12,direction.z*12,performance.now()<phaseUntil);
  if(!(moved>=1)){feedback('DASH BLOCKED · move clear of the obstacle');return false;}
  ringAt(player.position,0xc8eeff,5);
  if (charge) grace -= 25;
  dashCooldown = .8;
  return true;
}

function beginDive(charge=false) {
  if(!playing||!flying||diving){feedback(flying?'DIVE ALREADY IN PROGRESS':'TAKE FLIGHT BEFORE DIVING');return;}
  if(charge&&grace<16){feedback('Need 16 grace to dive');return;}
  if(charge)grace-=16;
  setFlight('dive');feedback('DIVE · impact changes the street');
}

function resolveDiveImpact() {
  const impact=player.position.clone();
  cinematicLook?.impact(impact);
  const hit=nearbyBuildings(30,3);
  let broken=0;
  for(const ob of hit)if(ob?.userData?.buildingId){game.destroy(ob,'crumble');broken++;}
  if(broken)refreshFootprints();
  for(const soul of souls)if(soul.visible&&soul.position.distanceTo(impact)<20)collect(soul);
  ringAt(impact,0xffc986,broken?36:24);
  npcSystem?.signal('dive-impact',impact,100);
  feedback(broken?`DIVE IMPACT · ${broken} BUILDING${broken===1?'':'S'} CRUMBLED`:'DIVE IMPACT · SHOCKWAVE THROUGH THE STREET');
}

function pulse(charge = true) {
  if (!playing || pulseCooldown > 0 || (charge && grace < 35)) return;
  if (charge) grace -= 35;
  pulseCooldown = 1.5;
  for (const soul of souls) if (soul.visible && soul.position.distanceTo(player.position) < 18) collect(soul);
  ringAt(player.position,0xffe090,20);
}

function ringAt(position,color=0xffe090,max=20){effects().ring(position,color,max);}
function beamTo(destination,color=0xffe4a4){effects().beam(player.position.clone().add(new THREE.Vector3(0,2.4,0)),destination,color);}

function nearbyRuins(radius=55){
  let nearest=null,best=radius*radius;
  for(const [id,ob] of game.buildings||[]){if(!game.chunks?.has(id))continue;const point=ob.getWorldPosition(new THREE.Vector3());const d=(point.x-player.position.x)**2+(point.z-player.position.z)**2;if(d<best){best=d;nearest=ob;}}
  return nearest;
}
function nearbyBuildings(radius, count = 1) {
  const {x,z}=player.position;
  const distances=new Map();
  for(const box of queryGridBounds(collisionCells,x-radius,z-radius,x+radius,z+radius,cellSize)){
    const ob=box.userData?.owner;
    if(!ob?.userData.buildingId||game.chunks?.has(ob.userData.buildingId))continue;
    const distance=box.distanceToPoint(player.position);
    if(distance<radius&&distance<(distances.get(ob)??Infinity))distances.set(ob,distance);
  }
  return [...distances].sort((a,b)=>a[1]-b[1]).slice(0,count).map(([ob])=>ob);
}

function redeem(ob) {
  if (!ob||redeemedBuildings.has(ob.userData.buildingId)) return false;
  redeemedBuildings.add(ob.userData.buildingId);
  ob.traverse(mesh => {
    if (!mesh.isMesh || !mesh.material?.name?.endsWith('_walls')) return;
    applyBuildingTheme(mesh, ob.userData.buildingId, true);
  });
  ringAt(ob.getWorldPosition(new THREE.Vector3()), 0xffe5a8, 13);
  return true;
}

function moveSouls(mode, radius = 35) {
  for (const soul of souls) {
    if (!soul.visible || soul.position.distanceTo(player.position) > radius) continue;
    const direction = player.position.clone().sub(soul.position).setY(0);
    const separation=direction.length();direction.normalize();
    const distance = mode === 'repel' ? -25 : mode === 'vortex' ? Math.min(18,separation) : Math.min(25,separation);
    soul.position.addScaledVector(direction, distance);
    soul.userData.baseY = groundAt(soul.position.x, soul.position.z) + 1.6;
    if (soul.position.distanceTo(player.position) < 3) collect(soul);
  }
}

function rainEffect(){effects().rainAt(player.position);const managed=emergencyDirector?.suppressWithRain(player.position,220)||0,loose=managed?0:(fireSystem?.extinguish(player.position,220)||0),count=managed+loose;if(count){sinCityBalance.record('good',Math.min(5,count*2));npcSystem?.signal('fire-suppressed',player.position,220,{actorIdentity:'JC the Holy OG'});feedback(`MERCY RAIN · ${count} FIRE${count===1?'':'S'} SUPPRESSED`);}}

function beamDown() {
  if (!flying) return;
  const from=player.position.clone().add(new THREE.Vector3(0,2,0));
  const [x,z]=clearSpot(player.position.x,player.position.z);
  const point=new THREE.Vector3(x,groundAt(x,z),z);
  craterSystem ||= createCraterSystem(game,coarseDevice||lowGraphics);
  craterSystem.strike(point);
  terrainHeightCache.clear();terrainY=groundAt(x,z);lastGround=performance.now();
  setFlight('land');flightHeight=0;descending=0;velocity.set(0,0,0);
  player.position.set(x,terrainY,z);
  showPose(8,320);
  effects().beam(from,point,0xffffff,{width:1.35,duration:180});
  effects().beam(from,point,0xffc260,{width:2,duration:300});
  cinematicLook?.impact(point);
  ringAt(point,0xffe5ac,38);ringAt(point,0xffffff,18);
  moveSouls('repel',38);
  for(const ob of nearbyBuildings(18,2))game.destroy(ob,'crumble');
  refreshFootprints();
  npcSystem?.signal('beam-down',point);
  feedback('BEAM DOWN · GROUND IMPACT');
}

function stabilizeAfterTeleport(){
  if(!game||!player)return;
  playing=true;window.JC_MAP_PLAYING=true;document.body.classList.add('jc-playing');player.visible=true;
  if(game.controls)game.controls.enabled=false;
  snapCameraBehindPlayer();
}
function cameraFocus(){
 const focus=player.position.clone();
 focus.y+=drivingCar?1.9:2.3;
 if(drivingCar){
  const lead=THREE.MathUtils.clamp(divineDrive.speed*.16,-3,11);
  focus.x+=Math.sin(carHeading)*lead;
  focus.z-=Math.cos(carHeading)*lead;
 }else if(flying&&!devilMode){
  const speed=Math.hypot(velocity.x,velocity.z);
  const prone=THREE.MathUtils.smoothstep(speed,5,32);
  focus.y-=1.45*prone;
  focus.x+=Math.sin(yaw)*1.45*prone;
  focus.z-=Math.cos(yaw)*1.45*prone;
 }
 return focus;
}
function portalGateAt(point){if(!game?.scene)return;const gate=new THREE.Mesh(new THREE.TorusGeometry(2.15,.12,10,32),new THREE.MeshStandardMaterial({color:0x922cff,emissive:0x6513ad,emissiveIntensity:2.2,metalness:.3,roughness:.2,transparent:true,opacity:.95}));gate.name='Devil portal gate';gate.scale.set(.8,1.35,1);gate.position.copy(point).add(new THREE.Vector3(0,1.5,0));game.scene.add(gate);const started=performance.now(),animate=now=>{if(!gate.parent)return;const t=(now-started)/650;gate.material.opacity=Math.max(0,1-t);gate.rotation.y=t*2;gate.scale.y=1.35+Math.sin(t*Math.PI)*.4;if(t<1)requestAnimationFrame(animate);else{game.scene.remove(gate);gate.geometry.dispose();gate.material.dispose();}};requestAnimationFrame(animate);}
function callCar(){
 if(!jcCar||!player)return;
 const demonCar=jcCar.userData.faction==='satan';
 if(drivingCar){feedback(demonCar?'YOU ARE ALREADY IN THE DEMON CAR':'YOU ARE ALREADY IN JC CAR');return;}
 if(carApproach){feedback(demonCar?'DEMON CAR IS ON ITS WAY':'JC CAR IS ON ITS WAY');return;}
 const distance=jcCar.position.distanceTo(player.position);let clear=distance<100;
 for(let i=1;clear&&i<=12;i++){const p=jcCar.position.clone().lerp(player.position,i/12);if(blockedAt(p.x,p.y+1,p.z,3))clear=false;}
 let dockOffset=null;
 for(const radius of [5,8,11,14])for(let i=0;i<16&&!dockOffset;i++){
  const angle=yaw+i*Math.PI/8,x=player.position.x+Math.cos(angle)*radius,z=player.position.z+Math.sin(angle)*radius,y=Math.max(groundAt(x,z),player.position.y);
  if(!blockedAt(x,y+1,z,3)&&!game.traffic?.vehicleAt?.(x,z,2.4))dockOffset={x:x-player.position.x,z:z-player.position.z};
 }
 if(!dockOffset){feedback('NO CLEAR PARKING SPACE · MOVE TO AN OPEN AREA AND TRY AGAIN');return;}
 jcCar.visible=true;carApproach={stage:'lift',speed:0,local:clear,dockOffset,cruiseY:clear?Math.max(jcCar.position.y,player.position.y)+1:Math.max(650,jcCar.position.y+30,player.position.y+90)};
 feedback(demonCar?'DEMON CAR IS COMING · INFERNAL HOVER AUTOPILOT':'JC CAR IS COMING · DIVINE HOVER AUTOPILOT');
}
function updateCarApproach(dt){
 if(!carApproach||!jcCar||!player)return;
 const a=carApproach,offset=a.dockOffset||{x:Math.cos(yaw)*5,z:Math.sin(yaw)*5},targetX=player.position.x+offset.x,targetZ=player.position.z+offset.z;
 const target=new THREE.Vector3(targetX,Math.max(groundAt(targetX,targetZ),player.position.y),targetZ);
 a.cruiseY=Math.max(a.cruiseY,player.position.y+(a.local?1:90));
 if(a.stage==='lift'){jcCar.position.y=Math.min(a.cruiseY,jcCar.position.y+320*dt);if(jcCar.position.y>=a.cruiseY)a.stage='cruise';return;}
 const dx=target.x-jcCar.position.x,dz=target.z-jcCar.position.z,distance=Math.hypot(dx,dz);
 if(a.stage==='cruise'){
  a.speed=Math.min(a.local?18:1200,a.speed+600*dt,Math.max(12,Math.sqrt(2*600*Math.max(0,distance-6))));
  const step=Math.min(distance,a.speed*dt);if(distance>.01){jcCar.position.x+=dx/distance*step;jcCar.position.z+=dz/distance*step;jcCar.rotation.y=Math.atan2(-dz,dx);}
  jcCar.position.y=Math.max(jcCar.position.y,a.cruiseY);
  if(distance<7)a.stage='settle';return;
 }
 if(distance>20){a.stage='cruise';return;}
 const gap=target.clone().sub(jcCar.position),step=Math.min(gap.length(),80*dt);if(gap.length()>.01)jcCar.position.addScaledVector(gap.normalize(),step);
 if(jcCar.position.distanceTo(target)<.2){jcCar.position.copy(target);jcCar.userData.hoverHeight=Math.max(0,target.y-groundAt(target.x,target.z));carApproach=null;feedback(jcCar.userData.faction==='satan'?'DEMON CAR ARRIVED · E / DEMON CAR TO ENTER':'JC CAR ARRIVED · E / JC CAR TO ENTER');}
}
function toggleCar(){if(!jcCar||!player)return;if(drivingCar){const right=new THREE.Vector3(Math.cos(yaw),0,Math.sin(yaw)),forward=new THREE.Vector3(Math.sin(yaw),0,-Math.cos(yaw)),candidates=[right.clone().multiplyScalar(3.5),right.clone().multiplyScalar(-3.5),forward.clone().multiplyScalar(-4),forward.clone().multiplyScalar(4),right.clone().multiplyScalar(6)];let exit=null;for(const offset of candidates){const x=player.position.x+offset.x,z=player.position.z+offset.z,y=groundAt(x,z)+flightHeight;if(!blockedAt(x,y,z,.85)&&!game.traffic?.vehicleAt?.(x,z,1.2)){exit={x,y,z};break;}}if(!exit){feedback('NO CLEAR SPACE TO EXIT · MOVE THE CAR FIRST');return;}drivingCar=false;stopCarMotion();hud.classList.remove('jc-driving','jc-demon-driving');flying=flightHeight>0;player.visible=true;realisticAvatar.visible=false;jcCar.visible=true;player.position.set(exit.x,exit.y,exit.z);velocity.set(0,0,0);terrainY=groundAt(exit.x,exit.z);lastGround=performance.now();feedback(devilMode?'EXITED DEMON CAR':'EXITED JC CAR');return;}const distance=Math.hypot(player.position.x-jcCar.position.x,player.position.z-jcCar.position.z);if(distance>6){callCar();return;}if(carApproach){feedback('WAIT FOR YOUR CAR TO PARK');return;}drivingCar=true;carHeading=Math.PI/2-jcCar.rotation.y;stopCarMotion();divineDrive.heading=carHeading;divineDrive.steer=0;divineDrive.divine=!devilMode;divineDrive.hoverHeight=jcCar.userData.hoverHeight||0;divineDrive.hover=divineDrive.hoverHeight>0;yaw=carHeading;hypersonic=glide=diving=false;hud.classList.add('jc-driving');hud.classList.toggle('jc-demon-driving',devilMode);player.visible=false;realisticAvatar.visible=false;jcCar.visible=true;flightHeight=jcCar.userData.hoverHeight||0;flying=false;player.position.set(jcCar.position.x,jcCar.position.y,jcCar.position.z);velocity.set(0,0,0);feedback(devilMode?'DEMON CAR · W/S DRIVE · A/D STEER · SPACE DRIFT · E EXIT':'JC CAR · SHIFT BOOST · F HOVER · Q SHIELD · E EXIT');}
let cameraDistance=flightCameraDistance(),lastCameraDistanceAt=performance.now(),cameraRoom=1;
const cameraProbe=new THREE.Vector3();
function cameraBoom(){
  const now=performance.now(),elapsed=Math.max(0,now-lastCameraDistanceAt);lastCameraDistanceAt=now;
  const targetDistance=drivingCar?11+Math.min(9,Math.abs(divineDrive.speed)*.075):(padAiming?.78:1)*flightCameraDistance({flying,height:flightHeight,speed:Math.hypot(velocity.x,velocity.z),boosting:hypersonic,shoulderView:!devilMode});
  cameraDistance+=(targetDistance-cameraDistance)*(1-Math.exp(-7*elapsed/1000));
  const distance=cameraDistance;
  const focus=cameraFocus();
  const horizontal=Math.cos(viewPitch);
  const behind=focus.clone().add(new THREE.Vector3(-Math.sin(yaw)*horizontal*distance,(drivingCar?distance*.34:flightCameraElevation(distance,flying,!devilMode))-Math.sin(viewPitch)*distance,Math.cos(yaw)*horizontal*distance));
  let available=1;
  for(let step=1;step<=13;step++){
    const t=step/13;
    cameraProbe.lerpVectors(focus,behind,t);
    if(blockedAt(cameraProbe.x,cameraProbe.y,cameraProbe.z,.35)){
      available=Math.max(.04,(step-1)/13);
      break;
    }
  }
  cameraRoom=cameraClearance(cameraRoom,available,elapsed/1000);
  return behind.lerpVectors(focus,behind,cameraRoom);
}
function snapCameraBehindPlayer(){
  if(!game||!player)return;
  cameraRoom=1;
  cameraDistance=flightCameraDistance({flying,shoulderView:!devilMode});
  const focus=cameraFocus(), behind=cameraBoom();
  game.camera.position.copy(behind);game.camera.lookAt(focus);game.controls?.target?.copy(focus);
}
function teleport(distance = 75) {
  if(!game||!player){feedback('3D city is still loading');return;}
  try{
    const chosen=teleportTarget?.clone();
    if(chosen){
      if(!Number.isFinite(chosen.x)||!Number.isFinite(chosen.z)){teleportTarget=null;clearTeleportMarker();feedback('Choose another landing point');return;}
      const buildingLanding=!!lockedBuilding&&game.buildings?.get(lockedBuilding.userData.buildingId)===lockedBuilding;
      if(!buildingLanding&&!flying&&(!openSpace(chosen.x,chosen.z,2)||blockedAt(chosen.x,chosen.y,chosen.z,2))){teleportTarget=null;clearTeleportMarker();feedback('That destination is blocked');return;}
      const portalEntry=player.position.clone();clearTeleportMarker();teleportTarget=null;if(devilMode)portalGateAt(portalEntry);ringAt(portalEntry,devilMode?0x8428c9:0xaadcfb,11);player.position.x=chosen.x;player.position.z=chosen.z;terrainY=groundAt(chosen.x,chosen.z);flightHeight=Math.max(0,chosen.y-terrainY);lastGround=performance.now();player.position.y=terrainY+flightHeight;velocity.set(0,0,0);if(devilMode)portalGateAt(player.position);ringAt(player.position,devilMode?0xb243ec:0xaadcfb,12);castingUntil=performance.now()+400;stabilizeAfterTeleport();feedback(devilMode?'PORTAL TRAVERSED · ABYSSAL ENTRY':'TELEPORTED · 3D gameplay resumed');return;
    }
    const direction = desired.lengthSq() ? desired.clone().normalize() : forward.clone();
    let point = player.position.clone();
    for (let step=distance;step>3;step-=3) {
      const next = player.position.clone().addScaledVector(direction,step);
      if ((flying ? !blockedAt(next.x,groundAt(next.x,next.z)+flightHeight,next.z,2) : openSpace(next.x,next.z,2)) && Number.isFinite(groundAt(next.x,next.z))) {point=next;break;}
    }
    const portalEntry=player.position.clone();if(devilMode)portalGateAt(portalEntry);ringAt(portalEntry,devilMode?0x8428c9:0xaadcfb,11);player.position.x=point.x;player.position.z=point.z;terrainY=groundAt(point.x,point.z);lastGround=performance.now();player.position.y=terrainY+flightHeight;velocity.set(0,0,0);if(devilMode)portalGateAt(player.position);ringAt(player.position,devilMode?0xb243ec:0xaadcfb,11);castingUntil=performance.now()+400;stabilizeAfterTeleport();
  }catch(error){console.error('JC teleport recovered',error);teleportTarget=null;clearTeleportMarker();stabilizeAfterTeleport();feedback('Teleport recovered · 3D gameplay restored');}
}

function applyCombatAbility(id){
 const spec=COMBAT_EFFECTS[id];if(!spec)return 0;
 const now=performance.now(),targets=combatTargets(npcSystem?.npcs||[],player.position,devilMode?'satan':'jesus',spec,lockedEnemy);
 let hits=0;
 for(const npc of targets){
  if(spec.damage){
   const result=npcSystem.applyDamage(npc,{origin:player.position,damage:spec.damage,actorIdentity:devilMode?'Satan':'JC the Holy OG',cause:id,eventType:'power-hit'});
   if(!result?.applied)continue;
  }
  hits++;
  if(!npc.collapse){
   if(spec.stun){npc.stunnedUntil=now+spec.stun;npc.state='stunned';npc.target.copy(npc.position);}
   if(spec.terror){npc.state='fear';npc.emotionUntil=now+spec.terror;npc.event={type:id,position:player.position.clone(),time:now};}
   if(spec.push||spec.pull)npcSystem.pushNpc(npc,player.position,spec.push||-spec.pull);
  }
  ringAt(npc.position,devilMode?0xff603c:0x9feaff,5);
  if(spec.single||id.includes('chain'))traceWeaponShot(player.position.clone().add(new THREE.Vector3(0,2,0)),npc.position,now,devilMode?0xff603c:0x9feaff);
 }
 if(spec.drain&&hits)grace=Math.min(100,grace+hits*18);
 return hits;
}

function protectNearbyResidents(radius,duration){
 const now=performance.now();
 let protectedCount=0;
 for(const npc of npcSystem?.npcs||[]){
  if(protectedCount>=6)break;
  if(npc.faction!=='civilian'||npc.collapse||npc.possessed||npc.position.distanceToSquared(player.position)>radius*radius)continue;
  npc.shieldUntil=Math.max(npc.shieldUntil||0,now+duration);
  protectedCount++;
 }
 return protectedCount;
}
function pushNearbyThreats(radius,distance){
 let moved=0;
 for(const npc of npcSystem?.npcs||[]){
  if(moved>=6)break;
  if(npc.collapse||(!npc.possessed&&!npc.criminalIntent&&npc!==lockedEnemy)||npc.position.distanceToSquared(player.position)>radius*radius)continue;
  npcSystem.pushNpc(npc,player.position,distance);
  npc.stunnedUntil=Math.max(npc.stunnedUntil||0,performance.now()+1600);
  moved++;
 }
 return moved;
}
function exorciseNearby(radius){
 let freed=0;
 for(const npc of npcSystem?.npcs||[]){
  if(freed>=4)break;
  if(npc.collapse||!npc.possessed||npc.position.distanceToSquared(player.position)>radius*radius)continue;
  if(npcSystem.releasePossession(npc))freed++;
 }
 if(freed){sinCityBalance.record('good',freed*2);grace=Math.min(100,grace+freed*9);}
 return freed;
}

const flightCastIds=new Set(['flight','hypersonic','hover','leap','glide','sky-lift','skydive','beam-down']);

function cast(id = selectedAbility) {
  if(globalThis.JC_RELEASE_PAUSED)return;
  if(drivingCar){if(id==='flight')carPower('hover');else if(id==='shield')carPower('shield');else if(id==='hypersonic')carPower('boost');return;}
  if (!playing || settingsPanel.classList.contains('open') || conversation.isOpen || wheel.classList.contains('open')) return;
  const ability = (typeof activeMiracles==='function'?activeMiracles():abilities).find(a=>a.id===id);
  if (!ability) return;
  if((id==='teleport'||id==='portal')&&!teleportTarget){beginTeleportTarget();feedback(devilMode?'PORTAL AIM · choose a clear destination':'TELEPORT AIM · choose a clear destination');return;}
  if((cooldowns.get(id)||0)>performance.now()){feedback('Miracle recharging');return;}
  if(grace<ability.cost){feedback(`Need ${ability.cost} grace · release boost to recover`);return;}
  if(id==='skydive'&&(!flying||diving)){feedback(flying?'DIVE ALREADY IN PROGRESS':'TAKE FLIGHT BEFORE DIVING');return;}
  if(id==='beam-down'&&!flying){feedback('Already grounded');return;}
  if(id==='dash'&&dashCooldown>0||id==='light-pulse'&&pulseCooldown>0){feedback('Miracle recharging');return;}
  if(id==='answer-prayer'){const request=prayerTarget?.request,npc=prayerTarget?.npc,patient=prayerTarget?.target||npc;if(!request||!npc||!patient||request.action==='talk'){feedback(request?.action==='talk'?`THIS PRAYER NEEDS A CONVERSATION · TALK TO ${npc?.name?.toUpperCase()||'THE PERSON'}`:'NO UNANSWERED REQUESTS · HELP REQUESTS APPEAR WHEN SOMEONE NEEDS YOU');return;}if(request.action!=='intercede'||patient.position.distanceTo(player.position)>110){feedback('TOO FAR FROM THE PERSON WHO NEEDS HELP');return;}if(!patient.collapse&&Number(patient.health??100)>65&&!['injured','falling'].includes(patient.state)){feedback('THIS PRAYER NEEDS SOMEONE WHO IS HURT');return;}}
  if(lockedBuilding&&game.buildings?.get(lockedBuilding.userData.buildingId)!==lockedBuilding)lockedBuilding=null;
  const gestureTarget=typeof lockedPerson!=='undefined'&&lockedPerson&&!lockedPerson.collapse?lockedPerson:null;
  const corruptionTarget=id==='soul-corruption'?(cityMissions?.getTargetForPower?.(id)||(gestureTarget?.faction==='civilian'&&gestureTarget.position.distanceTo(player.position)<60?gestureTarget:npcSystem?.npcs?.filter(n=>n.faction==='civilian'&&!n.collapse&&n.position.distanceTo(player.position)<36).sort((a,b)=>a.position.distanceToSquared(player.position)-b.position.distanceToSquared(player.position))[0])):null;
  if(id==='soul-corruption'&&!corruptionTarget){feedback('MOVE CLOSER OR LOCK ON TO A RESIDENT');return;}
  if(id==='ruin-lives'&&!(npcSystem?.npcs||[]).some(n=>n.faction==='civilian'&&!n.collapse&&n.position.distanceTo(player.position)<=75)){feedback('NO CIVILIANS IN RANGE');return;}
  const buildingRadii={'divine-beam':110,'chain-light':100,'radiance-nova':56,reveal:75,lightning:130,telekinesis:40,crumble:55,'redemption-wave':105,'heavenly-spear':105,'judgment-storm':140};
  if(buildingRadii[id]&&!(['bless','restore','redemption-wave'].includes(id)&&cityMissions?.getTargetForPower?.(id))&&!nearbyBuildings(buildingRadii[id],1).length&&!(COMBAT_EFFECTS[id]&&combatTargets(npcSystem?.npcs||[],player.position,devilMode?'satan':'jesus',COMBAT_EFFECTS[id],lockedEnemy).length)&&!(rivalAgent&&rivalAgent.position.distanceTo(player.position)<=buildingRadii[id])){feedback('No building in range');return;}
  if(id==='exorcise'&&!(npcSystem?.npcs||[]).some(npc=>npc.possessed&&!npc.collapse&&npc.position.distanceToSquared(player.position)<=65*65)){feedback('NO POSSESSED RESIDENT IN RANGE');return;}
  if(id==='shockwave'&&!(npcSystem?.npcs||[]).some(npc=>!npc.collapse&&(npc.possessed||npc.criminalIntent||npc===lockedEnemy)&&npc.position.distanceToSquared(player.position)<=40*40)){feedback('NO THREATS IN SHOCKWAVE RANGE');return;}
  if(id==='rebuild'&&!nearbyRuins()){feedback('No collapsed building in range');return;}
  if(id==='teleport'&&teleportTarget&&(!Number.isFinite(teleportTarget.x)||!Number.isFinite(teleportTarget.z)||(!flying&&!(lockedBuilding&&game.buildings?.get(lockedBuilding.userData.buildingId)===lockedBuilding)&&(!openSpace(teleportTarget.x,teleportTarget.z,2)||blockedAt(teleportTarget.x,teleportTarget.y,teleportTarget.z,2))))){teleportTarget=null;clearTeleportMarker();feedback('Choose a clear landing point');return;}
  if(DARK_ABILITIES.some(a=>a.id===id)&&!(['firebolt','hellfire-nova'].includes(id)&&nearbyBuildings(COMBAT_EFFECTS[id].radius,1).length)&&COMBAT_EFFECTS[id]&&!combatTargets(npcSystem?.npcs||[],player.position,devilMode?'satan':'jesus',COMBAT_EFFECTS[id],lockedEnemy).length&&!(rivalAgent&&rivalAgent.position.distanceTo(player.position)<=COMBAT_EFFECTS[id].radius)){feedback('NO HOSTILE TARGET IN RANGE');return;}
  if(id==='dash'&&!dash(false))return;
  if(cityMissions?.canUsePower(id)===false)return;
  feedback(ability.name);
  const flightAbilities=flightCastIds;
  if(!flightAbilities.has(id)){weaponPoseStarted=-Infinity;showPose(miraclePose[id] ?? 5, id === 'redemption-wave' ? 2400 : 800);}
  spawnMiracleSprite(id);
  if(!runActive&&!runFinished)runActive=true;
  const witnessPosition=gestureTarget?.position||player.position,witnessRadius=gestureTarget?12:id==='redemption-wave'?120:85;
  if(['flight','hypersonic','hover','leap','glide','sky-lift','teleport','recall','phase-step'].includes(id)&&npcSystem?.signalDeferred)npcSystem.signalDeferred(id,witnessPosition,witnessRadius);
  else npcSystem?.signal(id,witnessPosition,witnessRadius);
  grace-=ability.cost;const missionResult=cityMissions?.usePower(id);
  cooldowns.set(id,performance.now()+ability.cooldown*1000);
  if(!flightAbilities.has(id))castingUntil=performance.now()+450;
  const near=(radius=55,count=1)=>nearbyBuildings(radius,count);
  const restoreNearby=(radius,count)=>near(radius,count).reduce((total,ob)=>total+Number(redeem(ob)),0);
  const strike=(radius=55,count=1)=>{let restored=0;for(const ob of near(radius,count)){beamTo(ob.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,ob.userData.heightMetres*.4,0)));restored+=Number(redeem(ob));}return restored;};
  const reportRestoration=count=>{
    if(!count)return;
    chain=advanceChain(chain,runTime);
    const reward=count*3+Math.min(10,(chain.count-1)*2);
    grace=Math.min(100,grace+reward);
    updateFactionProgress();
    feedback(`${count} BUILDING${count===1?'':'S'} RESTORED · ${chain.count}× CHAIN · +${reward} GRACE`);
  };
  const combatAffected=applyCombatAbility(id);
  switch(id) {
    case 'firebolt':case 'hellfire-nova':{
      for(const ob of near(COMBAT_EFFECTS[id].radius,id==='firebolt'?1:3)){
        const position=ob.getWorldPosition(new THREE.Vector3());position.y+=Math.max(3,(ob.userData.heightMetres||6)*.5);
        emergencyDirector?.startFire({position,buildingId:ob.userData.buildingId,source:'satan'});
      }
      ringAt(player.position,0xff4c28,id==='hellfire-nova'?38:15);break;
    }
    case 'shadow-lance':case 'abyss-chain':case 'ground-rupture':case 'soul-cage':case 'dread-roar':case 'life-drain':ringAt(player.position,0xff4c28,id==='hellfire-nova'?38:15);break;
    case 'infernal-armor':shieldUntil=performance.now()+8000;ringAt(player.position,0xd440ff,13);break;
    case 'blood-pact':graceSurgeUntil=performance.now()+10000;ringAt(player.position,0xff2456,14);break;
    case 'demon-frenzy':graceSurgeUntil=performance.now()+6000;phaseUntil=performance.now()+3000;ringAt(player.position,0xff983e,16);break;
    case 'infernal-blink':{const direction=forward.clone();const [x,z]=clearSpot(player.position.x+direction.x*28,player.position.z+direction.z*28);ringAt(player.position,0x9d36ff,8);player.position.x=x;player.position.z=z;player.position.y=groundAt(x,z)+flightHeight;velocity.set(0,0,0);ringAt(player.position,0x9d36ff,8);break;}
    case 'flight':if(flying)beamDown();else setFlight('takeoff');break;
    case 'hypersonic':setFlight('boost');break;
    case 'teleport':teleport();break;
    case 'portal':{ringAt(player.position,0x6b28a8,17);teleport();ringAt(player.position,0x8f43d2,17);feedback('ABYSSAL PORTAL · REALITY TORN');break;}
    case 'beam-down':beamDown();break;
    case 'dash':break;
    case 'hover':setFlight('hover');break;
    case 'leap':setFlight('leap');break;
    case 'glide':setFlight('glide');break;
    case 'sky-lift':setFlight('sky-lift');break;
    case 'skydive':beginDive(false);break;
    case 'phase-step':phaseUntil=performance.now()+2200;ringAt(player.position,0x8ddfff,9);break;
    case 'recall':player.position.copy(spawnPoint);setFlight('recall');ringAt(player.position);break;
    case 'time-step':timeScaleUntil=performance.now()+3500;ringAt(player.position,0x9afaff,14);break;
    case 'light-pulse':pulse(false);break;
    case 'divine-beam':reportRestoration(strike(110));ringAt(player.position,0xfff0bd,18);break;
    case 'chain-light':reportRestoration(strike(100,4));ringAt(player.position,0x9bdcff,24);break;
    case 'radiance-nova':reportRestoration(restoreNearby(56,8));ringAt(player.position,0xffe6af,58);cinematicLook?.impact(player.position);break;
    case 'shield':shieldUntil=performance.now()+6000;ringAt(player.position,0x9fefff,15);break;
    case 'heal':grace=Math.min(100,grace+45);{const blessed=npcSystem?.answerPrayer?.(player.position,85,prayerTarget?.npc?.id,'heal');ringAt(player.position,0xbaffd8,12);if(blessed){sinCityBalance.record('good',2);if(missionResult!==true&&missionResult!=='too-far')feedback(`PRAYER ANSWERED · ${blessed.name} RESTORED`);}else if(prayerTarget?.request.action==='talk'&&missionResult!==true&&missionResult!=='too-far')feedback(`THIS PRAYER NEEDS A CONVERSATION · TALK TO ${prayerTarget.npc.name.toUpperCase()}`);}break;
    case 'answer-prayer':{const blessed=npcSystem?.answerPrayer?.(player.position,110,prayerTarget?.npc?.id,'intercede');if(blessed){sinCityBalance.record('good',2);prayerTarget=null;prayerWaypoint.style.display='none';prayerCard.hidden=true;ringAt(blessed.position,0xffe8aa,14);feedback(`PRAYER ANSWERED · ${blessed.name} RESTORED`);}else feedback(prayerTarget?.request.action==='talk'?`THIS PRAYER NEEDS A CONVERSATION · TALK TO ${prayerTarget.npc.name.toUpperCase()}`:prayerTarget?'TOO FAR FROM THE PERSON WHO NEEDS HELP':'NO UNANSWERED REQUESTS · HELP REQUESTS APPEAR WHEN SOMEONE NEEDS YOU');break;}
    case 'soul-corruption':{const target=corruptionTarget;target.possessed=true;target.state='tempted';target.decision='approach';target.emotionUntil=performance.now()+9000;npcSystem?.population?.remember(target,'soul-corruption');npcSystem?.population?.influence(target,'satan',false,3.5);sinCityBalance.record('evil',3);ringAt(target.position,0xb22956,11);feedback(`SOUL CORRUPTED · ${target.name}`);break;}
    case 'ruin-lives':{const n=npcSystem?.ruinLives?.(player.position,75)||0;if(n)sinCityBalance.record('evil',Math.min(8,n*2));ringAt(player.position,0x8b1d38,32);feedback(n?`DESPAIR WAVE · ${n} LIVES DISRUPTED`:'NO CIVILIANS IN RANGE');break;}
    case 'cleanse':{const freed=exorciseNearby(45);if(freed)feedback(`CLEANSE · ${freed} FREED · GRACE RESTORED`);else reportRestoration(restoreNearby(45,1));break;}
    case 'reveal':revealUntil=performance.now()+6000;near(75,25).forEach(ob=>{for(const m of ob.children)if(m.material?.name?.endsWith('_walls')){m.material.emissive.set(0xff6666);m.material.emissiveIntensity=.3;setTimeout(()=>{m.material.emissiveIntensity=redeemedBuildings.has(ob.userData.buildingId)?.12:0;},6000);}});break;
    case 'sunrise':sunriseUntil=performance.now()+7000;cinematicLook?.setSunrise(true);ringAt(player.position,0xffda8b,40);break;
    case 'sanctuary':{sanctuaryUntil=performance.now()+7000;const count=protectNearbyResidents(22,7000);ringAt(player.position,0xc4ffee,22);feedback(`SANCTUARY · FASTER GRACE RECOVERY${count?' · '+count+' RESIDENTS PROTECTED':''}`);break;}
    case 'restore':{const ruin=nearbyRuins(60);if(ruin){game.rebuild(ruin);queueFootprintRefresh();feedback(`${buildingLabel(ruin)} REBUILT`);}else reportRestoration(restoreNearby(60,3));break;}
    case 'grace-surge':graceSurgeUntil=performance.now()+8000;ringAt(player.position,0xffdfa6,14);break;
    case 'shockwave':{const moved=pushNearbyThreats(40,9);if(moved)feedback(`SHOCKWAVE · ${moved} THREATS KNOCKED BACK`);}ringAt(player.position,0xffd18b,42);cinematicLook?.impact(player.position);break;
    case 'rain':rainEffect();break;
    case 'lightning':{electricCharge=Math.min(100,(typeof electricCharge==='undefined'?0:electricCharge)+((typeof devilMode!=='undefined'&&devilMode)?12:38));const count=2+Math.floor(electricCharge/25);if(typeof devilMode!=='undefined'&&devilMode){const targets=near(145,count);let fires=0;for(const ob of targets){const point=ob.getWorldPosition(new THREE.Vector3());point.y+=Number(ob.userData.heightMetres)||12;const started=emergencyDirector?.startFire({position:point,buildingId:ob.userData.buildingId,severity:'MODERATE',source:'satan'});if(started?.ok)fires++;}if(fires)npcSystem?.signal('hellfire',player.position,110,{actorIdentity:'Satan'});feedback(`HELLFIRE · ${fires} INCIDENT${fires===1?'':'S'} STARTED${targets.length>fires?' · SIMULATION CAP ACTIVE':''} · ${Math.round(electricCharge)}% CHARGE`);}else{const restored=strike(130,count);ringAt(player.position,0xaed8ff,24);cinematicLook?.impact(player.position);if(restored)reportRestoration(restored);else feedback(`LIGHTNING CHAIN · ${Math.round(electricCharge)}% STORM CHARGE`);}break;}
    case 'telekinesis':{const ob=near(40)[0];if(ob){const p=ob.getWorldPosition(new THREE.Vector3());beamTo(p,0x9bdcff);ringAt(p,0x9bdcff,16);const original=ob.position.y;ob.position.y+=5;refreshFootprints();setTimeout(()=>{ob.position.y=original;refreshFootprints();},900);}break;}
    case 'crumble':{const ob=lockedBuilding||near(55)[0];if(!ob){if(!combatAffected)feedback('No building in range');break;}const point=ob.getWorldPosition(new THREE.Vector3());game.destroy(ob,'crumble');cinematicLook?.impact(point);refreshFootprints();ringAt(point,0xffc38e,26);feedback(`${buildingLabel(ob)} CRUMBLED · debris falling`);lockedBuilding=null;break;}
    case 'rebuild':{const ob=nearbyRuins();if(ob){game.rebuild(ob);refreshFootprints();redeem(ob);feedback(`${buildingLabel(ob)} REBUILT`);lockedBuilding=null;}break;}
    case 'bless':{const count=protectNearbyResidents(45,6000);if(count)feedback(`BLESS · ${count} RESIDENTS PROTECTED`);else reportRestoration(restoreNearby(45,1));break;}
    case 'exorcise':{const freed=exorciseNearby(65);if(freed)feedback(`EXORCISE · ${freed} RESIDENTS FREED · GRACE RESTORED`);else reportRestoration(restoreNearby(65,5));break;}
    case 'stasis':stasisUntil=performance.now()+6000;ringAt(player.position,0x9fd9ff,25);break;
    case 'vortex':moveSouls('vortex',50);ringAt(player.position,0xaedaff,30);break;
    case 'repel':moveSouls('repel',40);ringAt(player.position,0xffb992,30);break;
    case 'attract':moveSouls('attract',55);ringAt(player.position,0xffe6b0,40);break;
    case 'slow-time':timeScaleUntil=performance.now()+7000;ringAt(player.position,0xb9d8ff,30);break;
    case 'redemption-wave':reportRestoration(restoreNearby(105,8));ringAt(player.position,0xffe7b1,105);cinematicLook?.impact(player.position);break;
    case 'heavenly-spear':{const ob=lockedBuilding||near(105)[0];if(!ob){if(!combatAffected)feedback('No building in range');break;}const point=ob.getWorldPosition(new THREE.Vector3());point.y+=Math.max(5,ob.userData.heightMetres*.55);beamTo(point,0xffe6a5);game.destroy(ob,'explode');refreshFootprints();cinematicLook?.impact(point);ringAt(point,0xffe6a5,34);ringAt(player.position,0xfff4ce,17);feedback(`${buildingLabel(ob)} · HEAVENLY SPEAR`);lockedBuilding=null;break;}
    case 'judgment-storm':{const targets=near(140,3);if(!targets.length){feedback('No buildings in range');break;}for(const ob of targets){const point=ob.getWorldPosition(new THREE.Vector3());point.y+=Math.max(5,ob.userData.heightMetres*.45);beamTo(point,0xb6dcff);game.destroy(ob,'crumble');ringAt(point,0xc4e6ff,24);}refreshFootprints();cinematicLook?.impact(player.position);ringAt(player.position,0xaed8ff,55);feedback(`JUDGMENT STORM · ${targets.length} IMPACTS`);break;}
    case 'singularity':moveSouls('vortex',85);timeScaleUntil=performance.now()+1800;ringAt(player.position,0x9bdcff,72);feedback('SINGULARITY · nearby lights pulled inward');break;
    case 'sonic-boom':{setFlight('surge');const direction=desired.lengthSq()?desired.clone().normalize():forward.clone();moveSafely(direction.x*22,direction.z*22,performance.now()<phaseUntil);velocity.addScaledVector(direction,24);const point=player.position.clone();cinematicLook?.impact(point);ringAt(point,0xbceaff,36);npcSystem?.signal('sonic-boom',point,110);feedback('SONIC BOOM · HYPERFLIGHT');break;}
  }
  if(typeof rivalAgent!=='undefined')rivalAgent?.receiveAbility(id,player.position,performance.now());
  graceLabel.textContent=Math.round(grace);
}

let wheelPage=0,wheelFocusId=selectedAbility;
const evilMiracles=[['Soul','soul-corruption','Soul Corruption',8,4],['World','ruin-lives','Ruin Lives',32,7],['Travel','portal','Portal Step',0,1],['Travel','flight','Wicked Flight',0,0],['Travel','hypersonic','Ruin Rush',12,2],['Travel','beam-down','Abyssal Impact',0,1],['World','crumble','Ruin',28,4],['World','lightning','Hellfire',24,3],['World','telekinesis','Soul Grip',18,3],['World','vortex','Demon Vortex',26,5],['World','singularity','Black Sun',36,9],['World','sonic-boom','Sonic Rupture',30,6],['World','repel','Terror Wave',12,2],['World','stasis','Soul Snare',22,7],['World','slow-time','Dead Time',24,8],['World','judgment-storm','Infernal Storm',48,10],['World','heavenly-spear','Abyss Spear',38,7]].map(([group,id,name,cost,cooldown])=>({group,id,name,cost,cooldown}));
evilMiracles.push(...DARK_ABILITIES);
const miraclePresets=(()=>{try{const saved=JSON.parse(localStorage.getItem('jc-miracle-presets')||'[]');return Array.from({length:4},(_,i)=>abilities.some(a=>a.id===saved[i])?saved[i]:['light-pulse','flight','teleport','heal'][i]);}catch{return ['light-pulse','flight','teleport','heal'];}})();let assigningPreset=-1;
function activeMiracles(){return typeof devilMode!=='undefined'&&devilMode?evilMiracles:abilities;}
function saveMiraclePresets(){try{localStorage.setItem(devilMode?'jc-satan-presets':'jc-miracle-presets',JSON.stringify(miraclePresets));}catch{}}
function restoreMiraclePresets(){
 const catalog=activeMiracles(),defaults=devilMode?['soul-corruption','flight','portal','lightning']:['light-pulse','flight','teleport','heal'];let saved=[];
 try{saved=JSON.parse(localStorage.getItem(devilMode?'jc-satan-presets':'jc-miracle-presets')||'[]');}catch{}
 miraclePresets.splice(0,4,...defaults.map((id,index)=>catalog.some(ability=>ability.id===saved?.[index])?saved[index]:id));assigningPreset=-1;
}
function refreshPresetLabels(){for(const [i,button] of [...hud.querySelectorAll('[data-action="preset"]')].entries()){const item=activeMiracles().find(a=>a.id===miraclePresets[i]);button.textContent=`${i+1} · ${item?.name||'EMPTY'}`;}}
function setActiveMiracle(id){selectedAbility=id;const item=activeMiracles().find(a=>a.id===id)||abilities.find(a=>a.id===id);hud.querySelector('#jcSelected').textContent=item?.name||id;}
function updateMouseModeLabel(){const label=hud.querySelector('#jcMouseMode');if(label)label.textContent=mouseControls.mode==='weapon'?'WEAPON MODE · LEFT FIRE · RIGHT TARGET':`ABILITY MODE · LAST PRESET ${mouseControls.mostRecentPresetIndex+1}`;hud.classList.toggle('jc-weapon-mode',mouseControls.mode==='weapon');weaponModeButton.textContent=mouseControls.mode==='weapon'?'ABILITY MODE':'WEAPON MODE';}
function activateAbilityPreset(index){
 if(assigningPreset===-2){assigningPreset=index;selectedGroup=activeMiracles()[0]?.group||'Travel';toggleWheel();feedback(`CHOOSE A ${devilMode?'DARK MIRACLE':'MIRACLE'} FOR PRESET ${index+1}`);return;}
 if(assigningPreset>=0){assigningPreset=index;selectedGroup=activeMiracles()[0]?.group||'Travel';toggleWheel();return;}
 const id=miraclePresets[index];if(activeMiracles().some(a=>a.id===id)){setActiveMiracle(id);cast(id);}else{assigningPreset=index;selectedGroup=activeMiracles()[0]?.group||'Travel';toggleWheel();feedback(`CHOOSE A ${devilMode?'DARK MIRACLE':'MIRACLE'} FOR PRESET ${index+1}`);}
}
function cyclePresetAbility(index,direction){
 const catalog=activeMiracles();if(!catalog.length)return;
 const current=catalog.findIndex(item=>item.id===miraclePresets[index]);const start=current<0?(direction>0?-1:0):current;const next=catalog[(start+direction+catalog.length)%catalog.length];
 miraclePresets[index]=next.id;saveMiraclePresets();setActiveMiracle(next.id);refreshPresetLabels();feedback(`PRESET ${index+1} · ${next.name.toUpperCase()}`);updateMouseModeLabel();
}
const mouseControls=createMouseGameplayControls({onModeChange:()=>{updateMouseModeLabel();feedback(mouseControls.mode==='weapon'?'WEAPON MODE · RIGHT CLICK TO TARGET · LEFT CLICK TO FIRE':'ABILITY MODE · LEFT/RIGHT CLICK USE PRESETS');},onPreset:index=>{activateAbilityPreset(index);updateMouseModeLabel();},onFire:fireSelectedWeapon,onTarget:cycleEnemyTarget,onAbilityStep:cyclePresetAbility});
updateMouseModeLabel();
function renderWheel(){
  const catalog=activeMiracles(),groups=[...new Set(catalog.map(ability=>ability.group))];
  if(!groups.includes(selectedGroup))selectedGroup=groups[0];
  hud.querySelector('.jc-groups').replaceChildren(...groups.map(group=>{
    const button=document.createElement('button');button.type='button';button.textContent=group.toUpperCase();button.setAttribute('role','tab');button.setAttribute('aria-selected',String(group===selectedGroup));button.setAttribute('aria-pressed',String(group===selectedGroup));
    button.onclick=()=>{selectedGroup=group;wheelPage=0;const first=catalog.find(ability=>ability.group===group);wheelFocusId=first?.id||selectedAbility;renderWheel();};return button;
  }));
  const page=abilityWheelPage(catalog,selectedGroup,wheelPage);
  wheelPage=page.page;
  if(!page.items.some(ability=>ability.id===wheelFocusId))wheelFocusId=page.items[0]?.id||selectedAbility;
  const ring=hud.querySelector('.jc-list'),center=ring.querySelector('.jc-wheel-core');
  ring.replaceChildren(center,...page.items.map((ability,index)=>{
    const angle=(-90+index*360/8)*Math.PI/180,x=50+Math.cos(angle)*34,y=50+Math.sin(angle)*34;
    const button=document.createElement('button');button.type='button';button.className='jc-wheel-slot';button.style.setProperty('--x',`${x}%`);button.style.setProperty('--y',`${y}%`);
    button.dataset.abilityId=ability.id;
    button.classList.toggle('selected',ability.id===wheelFocusId||ability.id===selectedAbility);button.setAttribute('aria-label',`${ability.name}, costs ${ability.cost} grace, ${ability.cooldown} second cooldown`);button.setAttribute('aria-pressed',String(ability.id===selectedAbility));
    const image=document.createElement('img');image.src=`./miracles/${abilityArt(ability.id)}.webp`;image.alt='';image.loading='lazy';
    const name=document.createElement('span');name.textContent=ability.name;
    const cost=document.createElement('small');cost.textContent=`${ability.cost} GRACE`;
    button.append(image,name,cost);button.addEventListener('mouseenter',()=>focusWheelAbility(ability));button.addEventListener('focus',()=>focusWheelAbility(ability));
    button.onclick=()=>{if(assigningPreset>=0){miraclePresets[assigningPreset]=ability.id;saveMiraclePresets();assigningPreset=-1;feedback(`${ability.name.toUpperCase()} SAVED TO PRESET`);}else setActiveMiracle(ability.id);wheelFocusId=ability.id;wheel.classList.remove('open');renderWheel();refreshPresetLabels();};return button;
  }));
  const focus=catalog.find(ability=>ability.id===wheelFocusId)||catalog.find(ability=>ability.id===selectedAbility);
  if(focus){hud.querySelector('#jcWheelFocus').textContent=focus.name.toUpperCase();hud.querySelector('#jcWheelCost').textContent=`${focus.cost} GRACE · ${focus.cooldown}s COOLDOWN`;
    center.querySelector('strong').textContent=`${page.page+1} / ${page.pageCount}`;}
  hud.querySelector('#jcWheelPrev').disabled=page.pageCount<2;hud.querySelector('#jcWheelNext').disabled=page.pageCount<2;
  const pager=direction=>{wheelPage=(page.page+direction+page.pageCount)%page.pageCount;const next=abilityWheelPage(catalog,selectedGroup,wheelPage);wheelFocusId=next.items[0]?.id||selectedAbility;renderWheel();};
  hud.querySelector('#jcWheelPrev').onclick=()=>pager(-1);hud.querySelector('#jcWheelNext').onclick=()=>pager(1);
}
function focusWheelAbility(ability){wheelFocusId=ability.id;const page=abilityWheelPage(activeMiracles(),selectedGroup,wheelPage);const button=[...hud.querySelectorAll('.jc-wheel-slot')].find(slot=>slot.getAttribute('aria-label').startsWith(ability.name+','));
  hud.querySelector('#jcWheelFocus').textContent=ability.name.toUpperCase();hud.querySelector('#jcWheelCost').textContent=`${ability.cost} GRACE · ${ability.cooldown}s COOLDOWN`;
  hud.querySelector('.jc-wheel-core strong').textContent=`${page.page+1} / ${page.pageCount}`;hud.querySelectorAll('.jc-wheel-slot').forEach(slot=>slot.classList.toggle('selected',slot===button));}

function installHoldWheel(){
  const panel=wheel.querySelector('.jc-wheel-panel'),caption=document.createElement('div'),cursor=document.createElement('i');
  caption.className='jc-hold-caption';caption.textContent='SLIDE TO CHOOSE · RELEASE TO EQUIP · CENTER TO CANCEL';
  cursor.className='jc-hold-cursor';cursor.setAttribute('aria-hidden','true');panel.append(caption,cursor);
  let center={x:0,y:0},navigationKey=null,navigationTimer=null;
  const clearNavigation=()=>{clearTimeout(navigationTimer);navigationTimer=null;navigationKey=null;};
  const clearFocus=()=>{wheelFocusId=null;wheel.querySelectorAll('.jc-wheel-slot').forEach(slot=>slot.classList.remove('selected'));hud.querySelector('#jcWheelFocus').textContent='SLIDE TO CHOOSE';hud.querySelector('#jcWheelCost').textContent='RELEASE IN CENTER TO CANCEL';};
  const canOpen=()=>playing&&!drivingCar&&!teleportAim&&!conversation.isOpen&&!settingsPanel.classList.contains('open')&&!weaponWheel.classList.contains('open')&&!game?.skyViewActive&&!game?.skyView?.active&&(wheel.classList.contains('open')===!!holdWheelGesture?.isOpen());
  holdWheelGesture=createHoldWheelGesture({canOpen,
    onOpen:point=>{
      toggleWheel(true);velocity.set(0,0,0);
      const width=window.innerWidth,height=window.innerHeight,size=Math.min(340,width-28,height-140),radius=size/2;
      center={x:Math.max(radius+14,Math.min(width-radius-14,point.x)),y:Math.max(radius+66,Math.min(height-radius-62,point.y))};
      wheel.style.setProperty('--hold-x',`${center.x}px`);wheel.style.setProperty('--hold-y',`${center.y}px`);wheel.style.setProperty('--hold-size',`${size}px`);
      wheel.style.setProperty('--hold-dx','0px');wheel.style.setProperty('--hold-dy','0px');wheel.classList.add('hold-open');clearFocus();
    },
    onMove:({dx,dy})=>{
      wheel.style.setProperty('--hold-dx',`${dx}px`);wheel.style.setProperty('--hold-dy',`${dy}px`);
      const control=document.elementFromPoint(center.x+dx,center.y+dy)?.closest('.jc-groups button,#jcWheelPrev,#jcWheelNext');
      if(control&&wheel.contains(control)){
        const key=control.id||control.textContent;
        if(key!==navigationKey){clearNavigation();navigationKey=key;if(!control.disabled)navigationTimer=setTimeout(()=>{if(holdWheelGesture.isOpen()&&control.isConnected){control.click();clearFocus();}},320);}
        clearFocus();return null;
      }
      clearNavigation();
      const page=abilityWheelPage(activeMiracles(),selectedGroup,wheelPage),slot=holdWheelSlot(dx,dy),ability=slot===null?null:page.items[slot];
      if(!ability){clearFocus();return null;}
      if(wheelFocusId!==ability.id)focusWheelAbility(ability);
      return ability.id;
    },
    onSelect:id=>{setActiveMiracle(id);wheelFocusId=id;renderWheel();feedback(`${activeMiracles().find(ability=>ability.id===id)?.name.toUpperCase()||id} EQUIPPED · CAST OR FLICK TO USE`);},
    onClose:()=>{clearNavigation();wheel.classList.remove('open','hold-open');}
  });
  game.renderer.domElement.style.touchAction='none';
  wheel.addEventListener('click',event=>{if(event.isTrusted&&wheel.classList.contains('hold-open')){event.preventDefault();event.stopImmediatePropagation();}},true);
}

let nextMinimapUpdate=0;
function updateStreetReadout(place){const label=hud.querySelector('#jcStreetReadout');if(!label||!player)return;const road=game.roads?.nearestRoad?.(player.position.x,player.position.z,95),district=game.districtAt?.(player.position.x,player.position.z);label.textContent=[district?.name,road?.name||'Off road',place].filter(Boolean).join(' · ');}
function updateMinimap(now){
  if(!player||now<nextMinimapUpdate)return;nextMinimapUpdate=now+160;

  const canvas=hud.querySelector('#jcMinimapCanvas'),ctx=canvas.getContext('2d'),size=canvas.width,center={x:player.position.x,z:player.position.z},halfRange=150,scale=size/(2*halfRange),heading=compassHeading(yaw);
  ctx.clearRect(0,0,size,size);ctx.save();ctx.beginPath();ctx.arc(size/2,size/2,size/2-2,0,Math.PI*2);ctx.clip();ctx.fillStyle='#101c24';ctx.fillRect(0,0,size,size);
  const centerPoint=minimapPoint(center,center,halfRange,size);
  ctx.strokeStyle='rgba(191,213,213,.08)';ctx.lineWidth=1;
  for(let offset=-120;offset<=120;offset+=30){const x=centerPoint.x+offset*scale,y=centerPoint.y+offset*scale;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,size);ctx.stroke();ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(size,y);ctx.stroke();}
  ctx.strokeStyle='rgba(225,193,123,.18)';ctx.lineWidth=3;for(let offset=-90;offset<=90;offset+=60){const x=centerPoint.x+offset*scale;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,size);ctx.stroke();const y=centerPoint.y+offset*scale;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(size,y);ctx.stroke();}
  updateStreetReadout(drawPlaces(ctx,placeFinder.index,center,size,halfRange));
  const padding=20/scale;
  const visibleBoxes=queryGridBounds(collisionCells,center.x-halfRange-padding,center.z-halfRange-padding,center.x+halfRange+padding,center.z+halfRange+padding,cellSize);
  for(const box of visibleBoxes){const ob=box.userData?.owner;if(!ob||game.chunks?.has(ob.userData.buildingId))continue;const mid={x:(box.min.x+box.max.x)/2,z:(box.min.z+box.max.z)/2},point=minimapPoint(mid,center,halfRange,size);if(point.x<-20||point.x>size+20||point.y<-20||point.y>size+20)continue;
    ctx.fillStyle=redeemedBuildings.has(ob.userData.buildingId)?'#b49758':'#71818a';const w=Math.max(2,(box.max.x-box.min.x)*scale),h=Math.max(2,(box.max.z-box.min.z)*scale);ctx.fillRect(point.x-w/2,point.y-h/2,w,h);}
  for(const soul of souls){if(!soul.visible||soul.userData.collected)continue;const point=minimapPoint(soul.position,center,halfRange,size);if(point.x<0||point.x>size||point.y<0||point.y>size)continue;ctx.fillStyle='#ffd57d';ctx.beginPath();ctx.arc(point.x,point.y,3,0,Math.PI*2);ctx.fill();}
  if(rivalAgent){const point=minimapPoint(rivalAgent.position,center,halfRange,size);if(point.x>=0&&point.x<=size&&point.y>=0&&point.y<=size){ctx.fillStyle=rivalAgent.opponentSide==='satan'?'#ff644f':'#fff1be';ctx.strokeStyle='#100c12';ctx.lineWidth=2;ctx.beginPath();ctx.arc(point.x,point.y,6,0,Math.PI*2);ctx.fill();ctx.stroke();}}
  for(const npc of npcSystem?.npcs||[]){if(!npc.sprite)continue;const point=minimapPoint(npc.position,center,halfRange,size);if(point.x<0||point.x>size||point.y<0||point.y>size)continue;ctx.fillStyle=npc.faction==='demon'?'#ff6c74':'#91ddeb';ctx.beginPath();ctx.arc(point.x,point.y,3,0,Math.PI*2);ctx.fill();}
  ctx.save();ctx.translate(size/2,size/2);ctx.rotate(yaw);ctx.fillStyle='#fff1b1';ctx.strokeStyle='#111820';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7,8);ctx.lineTo(0,5);ctx.lineTo(-7,8);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();ctx.restore();
  const cardinals=['N','NE','E','SE','S','SW','W','NW'],label=cardinals[Math.round(heading/45)%8];hud.querySelector('#jcHeadingReadout').textContent=`${label} ${String(heading).padStart(3,'0')}°`;hud.querySelector('#jcCompass b').style.transform=`rotate(${yaw}rad)`;
}

function setMode(play) {
  if(play&&!window.JC_PRELOAD_READY){startQueued=true;return;}
  if(player)playerGrounding?.update(player.position,terrainY,play&&!drivingCar);
  if (play && (!game || !player)) {
    startQueued = true;
    playReturn.textContent = 'LOADING JC...';
    return;
  }
  if (!play) {conversation.close({restoreFocus:false});miracleEffects?.clear();}
  playing = play;window.JC_WORLD_SCALE=1;
  if(player)cinematicLook?.update(0,performance.now(),player.position,velocity,false,false,play);
  npcSystem?.setVisible(play);
  window.JC_MAP_PLAYING = play;
  document.body.classList.toggle('jc-playing', play);
  if (game.controls) game.controls.enabled = !play;
  player.visible = play;
  souls.forEach(s => s.visible = play && !s.userData.collected);
  resetInput();
  wheel.classList.remove('open');
  velocity.set(0, 0, 0);
  if (play) {
    if(coarseDevice)gestureHint.textContent='LEFT STICK: MOVE | RIGHT STICK: LOOK | FLY: TAKE OFF';
    if(!cityMissions?.beginSession())feedback(coarseDevice?'Explore the Strip or start a rescue. MORE opens your powers.':'Explore the Strip or start a rescue. F flies. Q casts your selected miracle.');
    snapCameraBehindPlayer();
    window.dispatchEvent(new Event('jc:play-started'));
  } else {
    game.controls?.target?.copy(player.position);
    game.camera.position.copy(player.position).add(new THREE.Vector3(240, 400, 600));
    game.controls?.update?.();
  }
};
playReturn.onclick = () => openCharacterPicker();

const characterPicker=document.createElement('section');
characterPicker.id='jcCharacterPicker';characterPicker.hidden=true;characterPicker.setAttribute('role','dialog');characterPicker.setAttribute('aria-modal','true');characterPicker.setAttribute('aria-labelledby','jcCharacterPickerTitle');
characterPicker.innerHTML="<div class=\"jc-picker-card\"><span>CHOOSE YOUR SIDE</span><h2 id=\"jcCharacterPickerTitle\">WHO WILL YOU PLAY?</h2><p>Your choice sets your powers, missions, and look for this session.</p><div class=\"jc-picker-sides\"><button type=\"button\" data-player-side=\"jc\" aria-label=\"Choose JC: divine powers, protect the city\"><img src=\"/character-art/jc-picker-portrait-v2.webp\" alt=\"\" decoding=\"async\" fetchpriority=\"high\"><strong>JC</strong><small>Divine powers. Protect the city.</small></button><button type=\"button\" data-player-side=\"satan\" aria-label=\"Choose Satan: dark powers, tempt and corrupt\"><img src=\"/character-art/satan-picker-portrait-v3.webp\" alt=\"\" decoding=\"async\" fetchpriority=\"high\"><strong>SATAN</strong><small>Dark powers. Tempt and corrupt.</small></button></div></div>";
document.body.append(characterPicker);
const pickerStyle=document.createElement('style');pickerStyle.textContent=`
#jcCharacterPicker[hidden]{display:none!important}
#jcCharacterPicker{position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:20px;background:radial-gradient(ellipse at center,#111923ef,#05080cef);color:#fff;pointer-events:auto}
#jcCharacterPicker .jc-picker-card{width:min(980px,94vw);max-height:min(880px,94dvh);min-height:min(600px,82dvh);padding:clamp(18px,3vw,34px);border:1px solid #dfbf74;border-radius:16px;background:linear-gradient(145deg,#151b24f8,#080b10f8);box-shadow:0 24px 90px #000c,0 0 42px #e5bd5c16;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto minmax(0,1fr);gap:8px;text-align:center;overflow:auto}
#jcCharacterPicker .jc-picker-card>span{color:#f2d790;font-size:11px;font-weight:800;letter-spacing:.28em}
#jcCharacterPicker h2{margin:2px 0;font:900 clamp(32px,4vw,48px)/.98 Impact,Arial,sans-serif;letter-spacing:.025em;color:#fff;text-shadow:0 4px 22px #000}
#jcCharacterPicker p{margin:0 auto 7px;max-width:520px;color:#bcc5cf;font:14px/1.5 Arial,sans-serif}
#jcCharacterPicker .jc-picker-sides{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(10px,2vw,20px);min-height:0}
#jcCharacterPicker button{min-width:0;min-height:0;padding:12px 14px 16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;border-radius:12px;background:radial-gradient(ellipse at 50% 30%,#cba64b20,transparent 62%),linear-gradient(145deg,#292416,#11120f);border:1px solid #e3c57b;color:#fff;cursor:pointer;overflow:hidden;transition:transform .18s ease,border-color .18s ease,background .18s ease,box-shadow .18s ease}
#jcCharacterPicker button img{display:block;width:100%;height:min(48vh,430px);min-height:190px;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 16px 24px #edc66430)}
#jcCharacterPicker button:hover{transform:translateY(-3px);border-color:#fff0b1;box-shadow:0 14px 36px #0009,0 0 28px #e3c57b24}
#jcCharacterPicker button:focus-visible{outline:3px solid #fff0b1;outline-offset:3px}
#jcCharacterPicker button strong{font:900 clamp(23px,3vw,30px)/1 Impact,Arial,sans-serif;letter-spacing:.1em}
#jcCharacterPicker button small{max-width:100%;font:12px/1.35 Arial,sans-serif;color:#f0dca9}
#jcCharacterPicker button[data-player-side=jc]{background:radial-gradient(ellipse at 50% 30%,#f2cf7024,transparent 62%),linear-gradient(145deg,#292416,#11120f);border-color:#e3c57b}
#jcCharacterPicker button[data-player-side=jc] img{filter:drop-shadow(0 16px 24px #edc66438)}
#jcCharacterPicker button[data-player-side=satan]{background:radial-gradient(ellipse at 50% 30%,#f3443228,transparent 62%),linear-gradient(145deg,#35130f,#10090b);border-color:#ff653d}
#jcCharacterPicker button[data-player-side=satan] img{filter:drop-shadow(0 16px 25px #f13f303d)}
#jcCharacterPicker button[data-player-side=satan] small{color:#ffb19b}
@media(max-width:620px){#jcCharacterPicker{padding:8px}#jcCharacterPicker .jc-picker-card{width:min(560px,96vw);max-height:calc(100dvh - 16px);min-height:0;padding:14px clamp(10px,3vw,18px);grid-template-rows:auto auto auto minmax(0,1fr);gap:5px}#jcCharacterPicker .jc-picker-card>span{font-size:9px}#jcCharacterPicker h2{margin:2px 0;font-size:clamp(25px,7.4vw,36px)}#jcCharacterPicker p{margin:0 auto 4px;max-width:360px;font-size:12px}#jcCharacterPicker .jc-picker-sides{width:100%;gap:7px}#jcCharacterPicker button{padding:8px 6px 10px;gap:6px;border-radius:9px}#jcCharacterPicker button img{height:clamp(155px,27vh,235px);min-height:0}#jcCharacterPicker button strong{font-size:clamp(18px,5.5vw,24px)}#jcCharacterPicker button small{font-size:clamp(9px,2.8vw,11px)}}
@media(max-width:620px) and (max-height:650px){#jcCharacterPicker .jc-picker-card{padding:9px 12px;gap:3px}#jcCharacterPicker button img{height:clamp(112px,22vh,154px)}#jcCharacterPicker button{gap:4px;padding:6px 4px 7px}#jcCharacterPicker button small{font-size:9px}}
@media(max-width:340px){#jcCharacterPicker h2{font-size:25px}#jcCharacterPicker .jc-picker-sides{gap:5px}#jcCharacterPicker button img{height:clamp(125px,24vh,175px)}#jcCharacterPicker button small{font-size:9px}}
@media(prefers-reduced-motion:reduce){#jcCharacterPicker button{transition:none}}
`;document.head.append(pickerStyle);
function openCharacterPicker(){if(!window.JC_PLAYER_READY||!window.JC_PRELOAD_READY){startQueued=true;return;}characterPicker.hidden=false;characterPicker.querySelector('[data-player-side="jc"]').focus();}

function pollController(now){
 const pads=navigator.getGamepads?.();let pad=null;
 for(let i=0;i<(pads?.length||0);i++){if(pads[i]?.connected!==false&&pads[i]){pad=pads[i];break;}}
 const input=standardController.poll(pad&&!isN64Pad(pad)?pad:null);padAiming=false;padKeys.clear();
 if(!input.connected){conversation.updateController?.(input,now);return pad;}
 const p=input.pressed,h=input.held;
 if(!characterPicker.hidden){const buttons=characterPicker.querySelectorAll('[data-player-side]');if(p[14]||p[15]||input.menuX){const index=document.activeElement===buttons[0]?1:0;buttons[index].focus();}if(p[0])document.activeElement?.click();if(p[1])characterPicker.hidden=true;return pad;}
 if(!playing){if(p[0]||p[9])openCharacterPicker();return pad;}
 if(p[9]){conversation.close();weaponWheel.classList.remove('open');wheel.classList.remove('open');setSettingsOpen(!settingsPanel.classList.contains('open'));return pad;}
 if(p[1]&&(!drivingCar||conversation.isOpen||settingsPanel.classList.contains('open')||weaponWheel.classList.contains('open')||wheel.classList.contains('open'))){if(conversation.isOpen)conversation.close();else if(settingsPanel.classList.contains('open'))setSettingsOpen(false);else{weaponWheel.classList.remove('open');wheel.classList.remove('open');}return pad;}
 if(conversation.isOpen){conversation.updateController?.(input,now);return pad;}
 if(settingsPanel.classList.contains('open')){
  const items=[...settingsPanel.querySelectorAll('button,input,select')].filter(el=>!el.disabled&&el.offsetParent!==null);
  if(p[12]||p[13]||input.menuY){const index=items.indexOf(document.activeElement),step=p[12]||input.menuY<0?-1:1;items[(index+step+items.length)%items.length]?.focus();}
  if(p[0]&&document.activeElement?.tagName==='BUTTON')document.activeElement.click();
  if(document.activeElement?.tagName==='SELECT'&&(p[14]||p[15]||input.menuX)){const el=document.activeElement,step=p[14]||input.menuX<0?-1:1;el.selectedIndex=(el.selectedIndex+step+el.options.length)%el.options.length;el.dispatchEvent(new Event('change'));}return pad;
 }
 if(p[17]){skyButton.click();return pad;}
 if(game.skyViewActive)return pad;
 if(p[4]&&!drivingCar){wheel.classList.remove('open');refreshWeaponWheel();weaponWheel.classList.add('open');}
 if(p[5]&&!drivingCar){weaponWheel.classList.remove('open');if(!wheel.classList.contains('open'))toggleWheel();}
 if(weaponWheel.classList.contains('open')){
  const buttons=weaponWheel.querySelectorAll('[data-weapon-id]');let index=activeWeaponChoices().findIndex(([id])=>id===selectedWeapon);
  const step=p[15]||p[13]||input.menuX>0||input.menuY>0?1:p[14]||p[12]||input.menuX<0||input.menuY<0?-1:0;
  if(step){index=(index+step+buttons.length)%buttons.length;selectedWeapon=buttons[index].dataset.weaponId;weaponSelect.value=selectedWeapon;refreshWeaponWheel();}
  if(input.released[4]||p[0]||p[1])weaponWheel.classList.remove('open');return pad;
 }
 if(wheel.classList.contains('open')){
  if(p[6]||p[7]){const groups=[...new Set(activeMiracles().map(a=>a.group))];selectedGroup=groups[(groups.indexOf(selectedGroup)+(p[6]?-1:1)+groups.length)%groups.length];wheelPage=0;wheelFocusId=activeMiracles().find(a=>a.group===selectedGroup)?.id;renderWheel();}
  const page=abilityWheelPage(activeMiracles(),selectedGroup,wheelPage);
  if(p[14]||p[15]||input.menuX)wheel.querySelector(p[14]||input.menuX<0?'#jcWheelPrev':'#jcWheelNext').click();
  if(p[12]||p[13]||input.menuY){const index=page.items.findIndex(a=>a.id===wheelFocusId),step=p[12]||input.menuY<0?-1:1;wheelFocusId=page.items[(index+step+page.items.length)%page.items.length]?.id||selectedAbility;renderWheel();}
  if(input.released[5]||p[0]){setActiveMiracle(wheelFocusId);wheel.classList.remove('open');}return pad;
 }
 if(p[3])toggleCar();
 if(drivingCar){if(p[12])carPower('hover');if(p[14])carPower('shield');return pad;}
 padAiming=!!h[6];if(p[6]&&!flying)cycleEnemyTarget();
 if(h[7])fireSelectedWeapon();
 if(h[0])padKeys.add('Shift');
 if(p[2]&&!flying)dash();
 if(p[12])cast('flight');if(p[14])cast();if(p[15])callCar();if(p[13]){if(nearNpc)openNpcTalk();else pickups?.use();}
 if(flying){if(h[10])padKeys.add('Space');if(h[11])padKeys.add('Control');if(h[1]||h[2])padKeys.add('b');if(h[0])padKeys.add('FlightThrottle');}
 else if(p[11])cycleEnemyTarget();
 return pad;
}

function frameStep(now) {
  if(window.JC_RELEASE_PAUSED||document.hidden||!playing||!flying||drivingCar||conversation.isOpen||settingsPanel.classList.contains('open')||wheel.classList.contains('open')||weaponWheel.classList.contains('open')||game?.skyViewActive)game?.lightDash?.cancel('flight-interrupted');
  if(window.JC_RELEASE_PAUSED){window.JC_WORLD_SCALE=0;last=now;return;}
  playPendingHelpCallout();
  const pad=pollController(now);
  if (conversation.isOpen || settingsPanel.classList.contains('open')) {window.JC_WORLD_SCALE=0;last=now;return;}
  miracleEffects?.update(now);
  craterSystem?.update(now);
  const elapsed = Math.max(0, now - last);
  const dt = Math.min(.1, elapsed / 1000);
  last = now;
  aircraftRescue?.update(dt,player?.position);
  if (document.hidden) {window.JC_WORLD_SCALE=0;return;}
  if (!playing) {window.JC_WORLD_SCALE=1;return;}
  if(game.skyViewActive){cityMissions?.update(now,false);window.JC_WORLD_SCALE=0;return;}
  const paused=wheel.classList.contains('open')||weaponWheel.classList.contains('open');
  const controlHint=statusNodes.controlHint,padMode=pad?(isN64Pad(pad)?'n64':'standard'):'default';
  if(drivingCar){controlHint.dataset.padMode='driving';controlHint.textContent=standardController.state.connected?padDriveHint:driveHint;}
  else if(controlHint.dataset.padMode!==padMode){controlHint.dataset.padMode=padMode;controlHint.textContent=padMode==='standard'?controllerHint:padMode==='n64'?'N64 · Left stick move · C buttons look · A fly · B cast selected miracle · L miracles · Z target · Start call / enter car · Right-click casts selected miracle':'WASD move · Drag to look / aim · Right stick look / flight pitch · Right-click casts selected miracle · Shift super-run · Space dash / rise · Ctrl descend · F fly · Hold G speed up · V dive · B brake · K building target · L light target · T teleport · Q cast · Tab miracles · H call car · E enter/exit';}
  analog.x=stickAxis(touchStick.x,.12);analog.y=stickAxis(touchStick.y,.12);
  let lookX=stickAxis(touchLookStick.x,.12),lookY=stickAxis(touchLookStick.y,.12);
  if(pad){
    if(!paused){
      const n64=isN64Pad(pad);
      analog.x=THREE.MathUtils.clamp(analog.x+(n64?n64StickAxis(pad.axes[0]||0):standardController.state.move.x),-1,1);
      analog.y=THREE.MathUtils.clamp(analog.y+(n64?n64StickAxis(pad.axes[1]||0):standardController.state.move.y),-1,1);
      if(n64){const camera=readN64Camera(pad),blend=response(22,dt);n64Look.x+=(camera.x-n64Look.x)*blend;n64Look.y+=(camera.y-n64Look.y)*blend;lookX=THREE.MathUtils.clamp(lookX+n64Look.x,-1,1);lookY=THREE.MathUtils.clamp(lookY+n64Look.y,-1,1);}
      else {n64Look.x=n64Look.y=0;lookX=THREE.MathUtils.clamp(lookX+standardController.state.look.x,-1,1);lookY=THREE.MathUtils.clamp(lookY+standardController.state.look.y,-1,1);}
      const held=n64?[[7,'Shift']]:[];
      for(const [button,key] of held){if(pad.buttons[button]?.pressed)padKeys.add(key);else padKeys.delete(key);}
    }
    const actions=isN64Pad(pad)?[[1,'flight'],[0,selectedAbility],[6,'wheel'],[8,'target'],[9,'car']]:[];
    for(const [button,id] of actions){
      if(pad.buttons[button]?.pressed&&!gamepadButtons[button]){if(id==='wheel'||id==='pause')toggleWheel();else if(!paused){if(id==='target')cycleTarget();else if(id==='car')toggleCar();else if(id==='jump'){if(!flying)dash();}else if(id==='cast')cast();else cast(id);}}
    }
    if(isN64Pad(pad))gamepadButtons=pad.buttons.map(button=>button.pressed);
  }else{padKeys.clear();gamepadButtons=[];}
  if(wheel.classList.contains('open')||weaponWheel.classList.contains('open')){window.JC_WORLD_SCALE=0;velocity.set(0,0,0);return;}
  const worldScale=now<stasisUntil?0:now<timeScaleUntil?.22:1;window.JC_WORLD_SCALE=worldScale;const worldDt=dt*worldScale;worldClock+=worldDt*1000;
  if(padAiming){lookX*=.5;lookY*=.5;}
  const look=advanceLook(yaw,viewPitch,lookX,lookY,dt);
  yaw=look.yaw;viewPitch=look.pitch;
  if(runActive)runTime+=elapsed/1000;
  dashCooldown = Math.max(0, dashCooldown - dt);
  pulseCooldown = Math.max(0, pulseCooldown - dt);
  forward.set(Math.sin(yaw), 0, -Math.cos(yaw));
  setFlightForward(flightForward,yaw,viewPitch);
  right.set(Math.cos(yaw), 0, Math.sin(yaw));
  const travelForward=flying?flightForward:forward;
  desired.set(0, 0, 0);
  if (keys.has('w') || padKeys.has('w') || keys.has('ArrowUp')) desired.add(travelForward);
  if (keys.has('s') || padKeys.has('s') || keys.has('ArrowDown')) desired.sub(travelForward);
  if (keys.has('d') || padKeys.has('d') || keys.has('ArrowRight')) desired.add(right);
  if (keys.has('a') || padKeys.has('a') || keys.has('ArrowLeft')) desired.sub(right);
  desired.addScaledVector(travelForward,-analog.y).addScaledVector(right,analog.x);
  const riseHeld=keys.has('e')||keys.has('Space')||padKeys.has('Space');
  const dropHeld=keys.has('c')||keys.has('Control')||padKeys.has('Control');
  if(flying){if(riseHeld&&dropHeld)desired.y=0;else{if(riseHeld)desired.y+=1;if(dropHeld)desired.y-=1;}}else desired.y=0;
  if (desired.lengthSq()>1) desired.normalize();
  if(!runActive&&!runFinished&&(desired.lengthSq()>.02||flightHeight>0)){runActive=true;}
  const braking=keys.has('b')||padKeys.has('b');
  const sprint = !drivingCar && !flying && (keys.has('Shift')||padKeys.has('Shift')) && grace > 0 && desired.lengthSq() > 0;
  const throttleHeld=keys.has('g')||padKeys.has('FlightThrottle');
  const boost = !drivingCar && throttleHeld && flying && !braking && (!dropHeld||riseHeld);
  manualAirSpeed=flying?manualFlightSpeed(manualAirSpeed,{held:boost,braking,descending:dropHeld&&!riseHeld,limit:flightCruiseSpeed,dt}):12;
  grace = THREE.MathUtils.clamp(grace + (sprint ? -8 : now < graceSurgeUntil ? 24 : now < sanctuaryUntil ? 19 : now < shieldUntil ? 17 : 12) * dt, 0, 100);
  const manualFlightInput=desired.lengthSq()>.02||braking||throttleHeld||riseHeld||dropHeld;
  if(flying&&autopilotTarget){
    if(manualFlightInput){abortAutopilotLanding();autopilotTarget=null;window.JC_AUTOPILOT_TARGET_TILE=null;window.JC_AUTOPILOT_PREPARING=false;feedback('AUTOPILOT CANCELLED · MANUAL CONTROL');}
    else {
      const target=autopilotTarget,dx=target.x-player.position.x,dz=target.z-player.position.z,distance=Math.hypot(dx,dz);
      // Request the destination neighborhood while there is still room to fly.
      // Pause ordinary streaming during that request so it cannot replace the
      // destination load with an intermediate tile. The city overview stays
      // visible under the flight path while detailed geometry is prepared.
      if(distance<4200&&!target.preparation&&!target.ready){
        target.preparation='loading';window.JC_AUTOPILOT_PREPARING=true;window.JC_AUTOPILOT_TARGET_TILE=target.tile;
        const radius=autopilotStreamPolicy({destination:target.tile,altitude:flightHeight,constrained:coarseDevice||lowGraphics||game.lowGpu}).landingRadius;
        const timeoutId={value:0},started=performance.now();Promise.race([Promise.resolve(game.loadArea(target.tile,radius,false)),new Promise((_,reject)=>{timeoutId.value=setTimeout(()=>reject(Error('Destination load timed out. Choose the destination to retry.')),60000);})]).then(async()=>{
          if(!game.loaded.has(target.tile))throw Error(window.JC_TILE_LOAD_ERROR||`Destination tile ${target.tile} was not installed`);
          if(autopilotTarget!==target)return;
          if(!game.roads?.whenTileReady)throw Error('Destination roads are unavailable');
          await game.roads.whenTileReady(target.tile,{timeoutMs:Math.max(1,60000-(performance.now()-started))});
          if(autopilotTarget!==target)return;
          refreshFootprints();target.ready=true;
        }).catch(error=>{
          if(autopilotTarget===target){autopilotTarget=null;window.JC_AUTOPILOT_TARGET_TILE=null;desired.set(0,0,0);feedback(`AUTOPILOT STOPPED · ${target.label.toUpperCase()} DETAIL FAILED · ${error.message}`);}
        }).finally(()=>{
          clearTimeout(timeoutId.value);target.preparation='';
          if(autopilotTarget===target||!autopilotTarget?.preparation)window.JC_AUTOPILOT_PREPARING=false;
        });
      }
      if(distance<320&&!target.ready){
        desired.set(0,0,0);velocity.set(0,0,0);
        if(!target.holding){target.holding=true;feedback(`AUTOPILOT HOLD · RENDERING ${target.label.toUpperCase()}`);}
      }else if(distance<18&&target.ready){
        desired.set(0,0,0);velocity.set(0,0,0);
        if(!target.landingController){
          const controller=new AbortController();target.landingController=controller;window.JC_AUTOPILOT_PREPARING=true;
          feedback(`AUTOPILOT HOLD · CHECKING ${target.label.toUpperCase()} LANDING`);
          const landingBounds=game.sections.find(section=>section.id===target.tile)?.bounds;
          const inPreparedDistrict=(x,z)=>{
            if(!landingBounds)return false;
            const e=game.origin[0]+x,n=game.origin[1]-z;
            return e>landingBounds[0]+4&&e<landingBounds[2]-4&&n>landingBounds[1]+4&&n<landingBounds[3]-4;
          };
          findLandingSpotAsync({x:target.x,z:target.z,height:flightHeight,altitude:player.position.y,groundAt,isOpen:(x,z,radius)=>inPreparedDistrict(x,z)&&openSpace(x,z,radius),blockedAt,isRoadway:game.roads?.isRoadway,maxRadius:384},{signal:controller.signal}).then(landing=>{
            if(autopilotTarget!==target||controller.signal.aborted)return;
            target.landingController=null;const arrived=target.label;autopilotTarget=null;window.JC_AUTOPILOT_TARGET_TILE=null;window.JC_AUTOPILOT_PREPARING=false;desired.set(0,0,0);velocity.set(0,0,0);
            if(!landing)feedback(`AUTOPILOT STOPPED · NO CLEAR LANDING AT ${arrived.toUpperCase()} · FLY TO AN OPEN AREA`);
            else{
              player.position.x=landing.x;player.position.z=landing.z;
              flightHeight=Math.max(0,player.position.y-landing.ground);terrainY=landing.ground;lastGround=performance.now();setFlight('land');
              // Retain the geometry used to validate the descent until touchdown.
              window.JC_AUTOPILOT_TARGET_TILE=target.tile;window.JC_AUTOPILOT_LANDING=true;
              feedback(`AUTOPILOT ARRIVED · ${arrived.toUpperCase()} · AREA RENDERED · LANDING`);
            }
          }).catch(error=>{
            if(autopilotTarget!==target||controller.signal.aborted)return;
            target.landingController=null;autopilotTarget=null;window.JC_AUTOPILOT_TARGET_TILE=null;window.JC_AUTOPILOT_PREPARING=false;desired.set(0,0,0);velocity.set(0,0,0);
            feedback(`AUTOPILOT STOPPED · LANDING CHECK FAILED · ${error?.message||'RETRY'}`);
          });
        }
      }else if(distance>=18){const steer=autopilotSteering({x:player.position.x,z:player.position.z,target,speed:AUTOPILOT_HYPERSONIC_SPEED,dt});desired.set(steer.x*steer.throttle,0,steer.z*steer.throttle);const maxVelocity=Math.max(3,(distance-10)/Math.max(.001,dt)*.45);if(velocity.length()>maxVelocity)velocity.setLength(maxVelocity);yaw=Math.atan2(dx,-dz);}
    }
  }
  if(boost&&!autopilotTarget&&desired.lengthSq()<.01)desired.copy(flightForward);
  const inputStrength=Math.min(1,desired.length()),timeFactor=now<timeScaleUntil?1.5:1,autoHypersonic=!!(flying&&autopilotTarget),hypersonicBoost=autoHypersonic,speed=(diving?42:hypersonicBoost?AUTOPILOT_HYPERSONIC_SPEED:flying?flightCruiseSpeed:sprint?60:4.8)*timeFactor,activeSpeed=drivingCar?(desired.lengthSq()>.02?24:0):flying?flightSpeedForInput(inputStrength,hypersonicBoost,braking,diving?42:hypersonicBoost?AUTOPILOT_HYPERSONIC_SPEED:manualAirSpeed)*timeFactor:speed;
  window.JC_HYPERFLIGHT=hypersonicBoost||(flying&&velocity.length()>=343);
  if(autopilotTarget){const remaining=Math.hypot(autopilotTarget.x-player.position.x,autopilotTarget.z-player.position.z);const cap=desired.lengthSq()<.0001?0:Math.min(activeSpeed,Math.max(3,(remaining-10)/Math.max(dt,.001)*.35));if(activeSpeed>cap)desired.multiplyScalar(cap/Math.max(activeSpeed,.001));}
  if(game.lightDash?.charging){desired.set(0,0,0);velocity.set(0,0,0);}
  const flightTuning=flying?flightControlTuning({velocity,desired,boosting:hypersonicBoost||boost,braking,gliding:glide}):null;
  const steering=flightTuning?.rate??(braking?38:desired.lengthSq()<.01?24:32);
  if(!flying||drivingCar)desired.y=0;
  if(drivingCar){
    const padDrive=standardController.state.connected?standardController.state:null;
    const forwardKey=keys.has('w')||keys.has('ArrowUp'),reverseKey=keys.has('s')||keys.has('ArrowDown');
    driveInput.throttle=THREE.MathUtils.clamp((forwardKey?1:0)-(reverseKey?1:0)-(padDrive?stickAxis(touchStick.y,.12):analog.y)+(padDrive?padDrive.gas-padDrive.brake:0),-1,1);
    driveInput.steer=THREE.MathUtils.clamp(analog.x+(keys.has('d')||keys.has('ArrowRight')?1:0)-(keys.has('a')||keys.has('ArrowLeft')?1:0),-1,1);
    driveInput.brake=braking?1:padDrive&&padDrive.brake>.05&&divineDrive.speed>1?padDrive.brake:0;
    if(driveInput.brake>0&&driveInput.throttle<0)driveInput.throttle=0;
    driveInput.handbrake=keys.has('Space')||!!padDrive?.held[0]||!!padDrive?.held[2];
    driveInput.boost=keys.has('Shift')||keys.has('g')||!!padDrive?.held[1]||now<carBoostUntil;driveInput.divine=!devilMode;
    stepDivineDrive(divineDrive,driveInput,dt);carHeading=divineDrive.heading;
    velocity.set(divineDrive.vx,0,divineDrive.vz);
    const dx=velocity.x*dt,dz=velocity.z*dt,moved=moveSafely(dx,dz,false),requested=Math.hypot(dx,dz);
    // Feeding collision response back prevents a blocked car accumulating speed.
    if(requested>.001&&moved<requested*.92){const ratio=THREE.MathUtils.clamp(moved/requested,0,1);divineDrive.speed*=ratio*.55;divineDrive.vx=velocity.x;divineDrive.vz=velocity.z;}
    // Keep the last safe altitude under overhangs or above rooftops until the car drives clear.
    const carGround=groundAt(player.position.x,player.position.z),heightDelta=divineDrive.hoverHeight-flightHeight;
    if(Math.abs(heightDelta)>.0001){const samples=Math.max(1,Math.ceil(Math.abs(heightDelta)));for(let sample=1;sample<=samples;sample++){if(blockedAt(player.position.x,carGround+flightHeight+heightDelta*sample/samples,player.position.z,2.2)){divineDrive.hoverHeight=flightHeight;break;}}}
    flightHeight=divineDrive.hoverHeight;jcCar.userData.hoverHeight=flightHeight;flying=false;velocity.y=0;
    if(Math.abs(lookX)<.05&&!dragging){const delta=Math.atan2(Math.sin(carHeading-yaw),Math.cos(carHeading-yaw));yaw+=delta*response(2.8,dt);}
    desired.set(Math.sin(carHeading)*driveInput.throttle,0,-Math.cos(carHeading)*driveInput.throttle);
  }else{
    if(flying)alignFlightVelocity(velocity,desired,{diving,gliding:glide});
    accelerateVelocity(velocity,desired,braking?0:activeSpeed,steering,flightTuning?.acceleration??(braking?240:groundAcceleration(velocity,desired,activeSpeed,sprint)),dt);
    if(flying&&!autopilotTarget){
      if(braking||(dropHeld&&!riseHeld)){velocity.x=0;velocity.z=0;hypersonic=glide=diving=false;}
      if(riseHeld&&dropHeld){glide=diving=false;}
      if(braking)velocity.set(0,0,0);
      else if(dropHeld||riseHeld)velocity.y=manualFlightVerticalSpeed(flightHeight,{descending:dropHeld,rising:riseHeld});
      else{
        const pitchLimit=boost?Math.max(8,manualAirSpeed*.6):8;
        velocity.y=THREE.MathUtils.clamp(velocity.y,-pitchLimit,pitchLimit);
      }
    }
    moveSafely(velocity.x*dt,velocity.z*dt,now<phaseUntil);
  }
  const previousHeight=flightHeight;
  if (!drivingCar&&flying) {
    if (diving){flightHeight=Math.max(0,flightHeight-110*dt);velocity.y=0;}
    else if (glide&&!riseHeld&&!dropHeld){flightHeight=Math.max(2,flightHeight-2*dt);velocity.y=0;}
    else flightHeight=Math.max(0,flightHeight+velocity.y*dt);
  } else if (!drivingCar&&flightHeight>0){flightHeight=Math.max(0,flightHeight-(descending?6:28)*dt);velocity.y=0;}
  if(flying&&!diving&&flightHeight!==previousHeight){
    const change=flightHeight-previousHeight,steps=Math.ceil(Math.abs(change)/.8);
    for(let step=1;step<=steps;step++){
      const height=previousHeight+change*step/steps;
      if(blockedAt(player.position.x,terrainY+height,player.position.z)){
        flightHeight=previousHeight+change*(step-1)/steps;velocity.y=0;break;
      }
    }
  }else if(!drivingCar&&!diving&&flightHeight<previousHeight&&blockedAt(player.position.x,terrainY+flightHeight,player.position.z)){flightHeight=previousHeight;velocity.y=0;}
  if(diving&&flightHeight<=0){setFlight('impact');velocity.multiplyScalar(.28);resolveDiveImpact();}
  else if(!drivingCar&&shouldTouchDown(flying,previousHeight,flightHeight,velocity.y)){setFlight('touchdown');velocity.y=0;}
  if (flightHeight===0){
    if(window.JC_AUTOPILOT_LANDING)setFlight('touchdown');
    descending=0;
  }
  window.JC_FLIGHT_HEIGHT=flightHeight;window.JC_IN_FLIGHT=flying;
  if (flying || now - lastGround > 180) {
    const nextTerrain=groundAt(player.position.x,player.position.z);
    if(flying){
      flightHeight=flightHeightAboveTerrain(flightHeight,terrainY,nextTerrain);
      if(flightHeight===0){setFlight('touchdown');velocity.y=0;}
    }
    terrainY=nextTerrain;
    lastGround = now;
  }
  window.JC_FLIGHT_HEIGHT=flightHeight;window.JC_IN_FLIGHT=flying;
  contactShadow ||= createCharacterContact(game.scene);
  contactShadow.update(player,terrainY,flightHeight,playing);
  player.position.y=THREE.MathUtils.lerp(player.position.y,terrainY+flightHeight,Math.min(1,dt*(descending?14:8)));
  updateCarApproach(dt);
  const lateral=desired.dot(right);
  const horizontalSpeed=Math.hypot(velocity.x,velocity.z);
  if(jcCar){jcCar.visible=!drivingCar||playing;jcCar.position.set(drivingCar?player.position.x:jcCar.position.x,carApproach?jcCar.position.y:groundAt(drivingCar?player.position.x:jcCar.position.x,drivingCar?player.position.z:jcCar.position.z)+(jcCar.userData.hoverHeight||0)+(drivingCar&&horizontalSpeed>.2?Math.sin(now*.012)*.012:0),drivingCar?player.position.z:jcCar.position.z);if(drivingCar){jcCar.rotation.set(0,Math.PI/2-carHeading,Math.max(-.08,Math.min(.08,-divineDrive.steer*Math.min(.08,horizontalSpeed*.002))),'YXZ');const wheelSpeed=divineDrive.speed;for(const w of carWheels){w.tire.rotation.z-=wheelSpeed*dt/.37;if(w.front)w.root.rotation.y=THREE.MathUtils.clamp(-divineDrive.steer*.38,-.38,.38);}}}
  if(jcCar?.userData.divineParts){const halo=jcCar.userData.divineParts.children[0];halo.scale.setScalar(drivingCar&&divineDrive.shieldTime>0?2.4:drivingCar&&divineDrive.boosting?1.25:1);halo.material.emissiveIntensity=drivingCar&&divineDrive.shieldTime>0?5:drivingCar&&divineDrive.boosting?3.6:2.4;}
  const riseInput=flying&&(riseHeld&&!dropHeld||desired.y>.01&&horizontalSpeed<2);
  const dropInput=flying&&(dropHeld&&!riseHeld||desired.y<-.01&&horizontalSpeed<2);
  const flightPose=flightPoseForMotion({flying,height:flightHeight,descendingMode:descending>0,diving,braking,rising:riseInput,descending:dropInput,gliding:glide,lateral,boosting:boost,fast:horizontalSpeed>140,horizontalSpeed});
  if(!flying&&horizontalSpeed>.2)playerStepPhase=advanceGait(playerStepPhase,horizontalSpeed,dt,sprint);
  const locomotionPose=selectGroundPose(horizontalSpeed,playerStepPhase,sprint);
  const basePose=flightPose??locomotionPose;
  const pose=now<poseOverrideUntil?(weaponPoseStarted+400>now?weaponActionPose(weaponPoseId,now-weaponPoseStarted):poseOverride):(now<castingUntil?5:basePose);
  if (pose !== poseIndex) poseIndex=pose;
  portrait.rotation.y=Math.PI+yaw;
  portrait.position.y=velocity.lengthSq()>1&&!flying?Math.sin(now*.014)*.035:0;
  const airbornePose=flightPose!==null;
  portrait.userData.character.setPose(pose,playerStepPhase,horizontalSpeed,now,airbornePose);
  portrait.userData.character.setFlightMotion?.({flying:airbornePose,velocity,yaw,lateral,braking,diving,gliding:glide,dt});
  if(devilMode)portrait.rotation.y=Math.PI+yaw;
  updateSoulTakerRounds(now);updateWeaponProjectiles(now);
  soulPickupPoint.copy(player.position);soulPickupPoint.y+=1.6;
  for (const s of souls) {
    if (!s.visible) continue;
    if(now>stasisUntil) {s.rotation.y += worldDt * 1.6;s.position.y = s.userData.baseY + Math.sin(worldClock * .002 + s.position.z) * .25;}
    if (s.position.distanceToSquared(soulPickupPoint) < 3.4*3.4) collect(s);
  }
  if(worldDt>0&&now-lastNpcObservation>700){lastNpcObservation=now;observeNpcPlayer();}
  if(worldDt>0)guardedSimulation('npcs',()=>npcSystem?.update(worldDt,now));if(worldDt>0)guardedSimulation('rival',()=>rivalAgent?.update(worldDt,now));cityMissions?.update(now,playing);if(worldDt>0)fireSystem?.update(now);emergencyDirector?.update(worldDt,now,playing);pickups?.update(now,npcSystem?.npcs||[]);
  if(!actionDebug.hidden&&now>=nextActionDebugAt){nextActionDebugAt=now+250;actionDebug.textContent=JSON.stringify(emergencyDirector?.debugSnapshot?.()||{incidents:[],actions:[],actionStats:{active:0,aiRequestCount:0}},null,2);}
  if(now>=nextNpcQuery){nextNpcQuery=now+100;nearNpc=closestNpc();if(selectedPerson?.contactId){selectedPerson=npcSystem?.npcs.find(n=>String(n.contactId)===String(selectedPerson.contactId))||selectedPerson;}}
  if(now>=prayerHudRefresh){prayerHudRefresh=now+300;prayerTarget=npcSystem?.nearestPrayer?.(player.position)||null;if(prayerTarget){const target=prayerTarget.npc,request=prayerTarget.request,objective=prayerTarget.target||target,position=projectWaypoint(game.camera,objective.position.clone().add(new THREE.Vector3(0,2.2,0)),innerWidth,innerHeight,74,{element:prayerWaypoint});prayerWaypoint.style.display=playing&&!conversation.isOpen&&!position.hidden?'block':'none';prayerWaypoint.style.left=`${position.x}px`;prayerWaypoint.style.top=`${position.y}px`;prayerWaypoint.firstElementChild.style.transform=`rotate(${position.angle}rad)`;prayerWaypointText.textContent=`HELP · ${request.objective.toUpperCase()} · ${Math.round(prayerTarget.distance)} m`;prayerCard.hidden=!playing;prayerCard.querySelector('strong').textContent=`${target.name.toUpperCase()} · ${request.urgency===3?'URGENT':request.type==='comfort'?'NEEDS SOMEONE TO LISTEN':'NEEDS HELP'} · ${request.action==='talk'?'TALK TO THEM':'USE HEAL'}`;prayerCard.querySelector('p').textContent=`“${request.text}”`;prayerCard.querySelector('small').textContent=`${request.objective.toUpperCase()} · ${Math.round(prayerTarget.distance)} M AWAY · FOLLOW THE GOLD MARKER`;prayerListenButton.hidden=!(coarseDevice&&devilMode&&playing&&!conversation.isOpen);}else{prayerWaypoint.style.display='none';prayerCard.hidden=true;prayerListenButton.hidden=true;}}
  if(selectedPerson&&selectedPerson.position){if(!playing||conversation.isOpen)personMarker.classList.remove('visible');if(playing&&!conversation.isOpen&&now>=nextPersonMarkerAt){nextPersonMarkerAt=now+66;const d=selectedPerson.position.distanceTo(player.position),position=projectWaypoint(game.camera,personMarkerPoint.copy(selectedPerson.position).addScaledVector(personMarkerUp,2.1),innerWidth,innerHeight,74,{element:personMarker}),bearing=position.angle-Math.PI/2,dx=Math.cos(bearing),dy=Math.sin(bearing),arrow=Math.abs(dx)>Math.abs(dy)?dx<0?'\u25c0':'\u25b6':dy<0?'\u25b2':'\u25bc';personMarker.classList.toggle('visible',!position.hidden);personMarker.style.left=`${position.x}px`;personMarker.style.top=`${position.y}px`;personMarker.style.transform='translate(-50%,-50%)';setTextIfChanged(personMarker,`${position.edge?arrow:'\u2726'} ${selectedPerson.name} \u00b7 ${Math.round(d)} m`);}}else personMarker.classList.remove('visible');
  if(now>=nextStatusHud){nextStatusHud=now+100;
  npcTalkButton.classList.toggle('available',(coarseDevice||standardController.state.connected)&&!!nearNpc&&!talk.classList.contains('open'));setTextIfChanged(npcTalkButton,nearNpc?`${standardController.state.connected?'[D-PAD DOWN] ':''}TALK TO ${nearNpc.name.toUpperCase()}`:'TALK');const prayerReadout=prayerTarget?`HELP · ${prayerTarget.request.objective.toUpperCase()} · ${Math.round(prayerTarget.distance)} m · ${prayerTarget.request.action==='talk'?'TALK':'USE HEAL'}`:'',wantedStars=npcSystem?.wantedLevel?.()||0,policeReadout=wantedStars?`POLICE RESPONSE · ${'★'.repeat(wantedStars)}${'☆'.repeat(5-wantedStars)} · BREAK LINE OF SIGHT`:'',personReadout=nearNpc?`NEAR ${nearNpc.name.toUpperCase()} · ${(nearNpc.allegiance||nearNpc.faction).toUpperCase()}${nearNpc.prayerPending?' · PRAYER NEEDS AN ANSWER':''}${nearNpc.currentActivity?` · ${nearNpc.currentActivity.toUpperCase()}`:''} · ${standardController.state.connected?'D-PAD DOWN':'PRESS C'} TO TALK`:'';npcReadout.classList.toggle('wanted',wantedStars>0);npcReadout.style.borderLeftColor=wantedStars?'#fa6575':'';npcReadout.style.color=wantedStars?'#ffd2d6':'';npcReadout.textContent=talk.classList.contains('open')?npcReadout.textContent:(policeReadout||prayerReadout||personReadout||`${npcSystem?.npcs.length||0} ACTIVE NPCS · ROUTINES / HELP / SOCIAL / RESPONSES`);
  gatherButton.style.display=nearNpc&&!talk.classList.contains('open')?'block':'none';pistolButton.style.display=devilMode&&coarseDevice?'block':'none';pistolButton.textContent=`SOUL-TAKER · ${soulTakerAmmo}/8`;
  const equippedName=devilMode&&selectedWeapon==='sidearm'?'SOUL-TAKER .44':weaponChoices.find(([id])=>id===selectedWeapon)?.[1]||selectedWeapon;setTextIfChanged(loadoutStatus,formatGameLoadout({weapon:equippedName,ammo:devilMode&&selectedWeapon==='sidearm'?soulTakerAmmo:null,capacity:8,pack:pickups?.held()}));
  setTextIfChanged(graceLabel,Math.round(grace));setTextIfChanged(statusNodes.electric,`STORM ${Math.round(electricCharge)}%`);const cityState=sinCityBalance.read(),cityMeter=statusNodes.meter,cityBar=statusNodes.bar;if(cityMeter&&cityBar&&statusNodes.balance!==Math.round(cityState.value)){statusNodes.balance=Math.round(cityState.value);cityBar.style.width='100%';cityBar.style.background=`linear-gradient(90deg,#e64a42 0%,#e64a42 ${100-cityState.value}%,#d8c06d ${100-cityState.value}%,#d8c06d 100%)`;cityMeter.setAttribute('aria-valuenow',String(Math.round(cityState.value)));cityMeter.setAttribute('aria-label',`Sin City balance: ${Math.round(cityState.value)} percent good, ${Math.round(100-cityState.value)} percent evil`);statusNodes.balanceLabel.textContent=cityState.label;}
  setTextIfChanged(carReadout,`${Math.round(Math.abs(divineDrive.speed)*3.6)} KM/H · ${devilMode?'DEMON DRIVE':`DIVINE ${Math.round(divineDrive.charge*100)}% · ${divineDrive.shieldTime>0?`SHIELD ${Math.ceil(divineDrive.shieldTime)}s`:divineDrive.shieldCooldown>0?`SHIELD ${Math.ceil(divineDrive.shieldCooldown)}s`:divineDrive.hover?'HOVER · SHIELD READY':divineDrive.boosting?'BOOST · SHIELD READY':'SHIELD READY'}`}`);
  setTextIfChanged(stateLabel,drivingCar?(divineDrive.boosting?'DIVINE BOOST':divineDrive.hover?'DIVINE HOVER':'DRIVING'):teleportAim?'CHOOSE DESTINATION':flightLabelForMotion({flying,height:flightHeight,pose:flightPose,braking,boosting:boost}));
  }
  cinematicLook?.setSunrise(now<sunriseUntil);
  playerGrounding?.update(player.position,terrainY,playing&&!drivingCar);
  playerGroundLight?.update(player.position,terrainY,playing&&!drivingCar,!dayMode,now);
  cinematicLook?.update(dt,now,player.position,velocity,flying,boost,playing);
  game.lightDash?.update(now);
  const focus = cameraFocus();
  // Keep JC close in flight; walls still shorten the camera boom as before.
  const boom=cameraBoom();if(drivingCar)game.camera.position.lerp(boom,response(9,dt));else game.camera.position.copy(boom);
  game.camera.lookAt(focus);
  applyCharacterFrame(pose);
  if(realisticAvatar){
    const bank=flying?flightAttitude({velocity,yaw,lateral,braking,diving,gliding:glide}).bank:0;
    realisticAvatar.material.rotation=THREE.MathUtils.lerp(realisticAvatar.material.rotation,bank,response(8,dt));
  const spriteFoot=realisticAvatar.userData.footPivot;
  realisticAvatar.position.y=realisticAvatar.scale.y*(.5-(spriteFoot??(realisticAvatar.userData.footInset||0)))+(flying?Math.sin(now*.004)*.06:0);
  }
  if(weaponCombatActive(now)){weaponAim();if(devilPistols)devilPistols.visible=false;}else{weaponProps?.update(selectedWeapon,false,now);portrait.userData.character?.clearWeaponAim?.();}
  const targetFov=drivingCar?62+Math.min(5,Math.abs(divineDrive.speed)*.055)+(divineDrive.boosting?5:0):62;const nextFov=THREE.MathUtils.lerp(game.camera.fov,targetFov,response(4,dt));if(Math.abs(nextFov-game.camera.fov)>.01){game.camera.fov=nextFov;game.camera.updateProjectionMatrix();}
  game.controls?.target?.copy(focus);
  jcCar?.userData.spriteController?.update(game.camera);
  if(now>nextHud){
    nextHud=now+100;
    const soulState=afterlife.read();statusNodes.afterlife.textContent=`DEATHS ${soulState.deaths} · DEDUCTIONS ${soulState.deductions} · SOULS WAITING ${soulState.waitingHeaven+soulState.waitingHell} · HEAVEN ${soulState.admitted} · SAVED ${soulState.redeemed}${soulState.gateOpen?' · GATE OPEN':''}`;heavenGateVisual?.update(now,soulState.waitingHeaven+soulState.waitingHell);
    updateGazePerson(now);
    updateMinimap(now);
    feedbackLabel.style.opacity=now<feedbackUntil?'1':'0';
    const ability=activeMiracles().find(a=>a.id===selectedAbility),remaining=Math.max(0,((cooldowns.get(selectedAbility)||0)-now)/1000);
    statusNodes.abilityReady.textContent=!ability?'':remaining?`Recharging ${remaining.toFixed(1)}s`:grace<ability.cost?`Need ${ability.cost} grace`:`Ready · ${ability.cost} grace`;
    flightLabel.textContent=`${Math.round(velocity.length()*3.6)} km/h · ${Math.round(flightHeight)} m${flying&&velocity.length()>=1715?' · HYPERSONIC':''}${braking?' · BRAKING':''}`;
    updateFactionProgress();
    runLabel.textContent=devilMode?'':runFinished?`${runTime.toFixed(1)}s · ${chain.points} pts · Best ${personalBest.toFixed(1)}s`:`${runTime.toFixed(1)}s · ${chain.points} pts${personalBest?' · Best '+personalBest.toFixed(1)+'s':''}`;
    if(mouseControls.mode==='weapon'){
      currentWeaponLock();
      if(lockedEnemy){const point=lockedEnemy.position.clone().project(game.camera),meters=Math.round(lockedEnemy.position.distanceTo(player.position)),onScreen=point.z<1&&Math.abs(point.x)<.9&&Math.abs(point.y)<.8,bearing=Math.atan2(lockedEnemy.position.x-player.position.x,-(lockedEnemy.position.z-player.position.z)),delta=Math.atan2(Math.sin(bearing-yaw),Math.cos(bearing-yaw));targetLabel.style.left=onScreen?`${(point.x+1)*50}%`:'50%';targetLabel.style.top=onScreen?`${(1-point.y)*50}%`:'45%';targetLabel.innerHTML=`<b>${onScreen?'✕':Math.abs(delta)>2.4?'↶':delta>0?'→':'←'}</b>LOCKED · ${lockedEnemy.name.toUpperCase()} · ${meters} M`;}else targetLabel.textContent='';
    }else {
    const target=lockedSoul||nearestAvailableSoul(souls,player.position);
    if(target){
      const point=target.position.clone().project(game.camera),meters=Math.round(target.position.distanceTo(player.position));
      const onScreen=point.z<1&&Math.abs(point.x)<.9&&Math.abs(point.y)<.8;
      targetLabel.style.left=onScreen?`${(point.x+1)*50}%`:'50%';targetLabel.style.top=onScreen?`${(1-point.y)*50}%`:'45%';
      const bearing=Math.atan2(target.position.x-player.position.x,-(target.position.z-player.position.z));
      const delta=Math.atan2(Math.sin(bearing-yaw),Math.cos(bearing-yaw));
      targetLabel.innerHTML=`<b>${onScreen?'◇':Math.abs(delta)>2.4?'↶':delta>0?'→':'←'}</b>${lockedSoul?'TRACKED':'NEXT LIGHT'} · ${meters} m${meters<18?' · Q PULSE':''}`;
    }else targetLabel.textContent='';}
  }
  const tiles=game.tileRevision?.()??[...game.loaded.keys()].join(',');
  if(tiles!==lastTiles){lastTiles=tiles;queueFootprintRefresh();}
}
function frame(now){
  requestAnimationFrame(frame);
  const cpuStarted=performance.now();
  try{frameStep(now);}catch(error){
    console.error('JC runtime frame recovered',error);
    window.JC_RUNTIME_ERROR=error?.message||String(error);
    try{resetInput();teleportTarget=null;clearTeleportMarker();stabilizeAfterTeleport();feedback('3D recovered · gameplay continues');}catch{}
  }finally{runtimePerformance.record(now,performance.now()-cpuStarted);}
}

game = await studioReady;
lowGraphics ||= !!game.lowGpu||!!game.renderer.isCPURenderer;
game.prepareDetailInteractions=()=>{clearTimeout(footprintRefreshTimer);footprintRefreshTimer=0;refreshFootprints();};
let markGameplaySceneReady;
const gameplaySceneReady=new Promise(resolve=>{markGameplaySceneReady=resolve;});
const startupPreload=installStartupPreload(deviceDownload,mode=>preparePlayableScene(game,mode,gameplaySceneReady),{expectedTiles:game.sections.length});
await game.ready;
const statusNodes={controlHint:hud.querySelector('.jc-hint'),afterlife:hud.querySelector('#jcAfterlife'),abilityReady:hud.querySelector('#jcAbilityReady'),electric:hud.querySelector('#jcElectric'),meter:hud.querySelector('#sinCityMeter'),bar:hud.querySelector('#sinCityBar'),balanceLabel:hud.querySelector('#sinCityLabel'),balance:null};
let nextStatusHud=0,nextNpcQuery=0;
let nextPersonMarkerAt=0;
const personMarkerPoint=new THREE.Vector3(),personMarkerUp=new THREE.Vector3(0,1,0);
game.weaponStoneResources={geometry:new THREE.IcosahedronGeometry(.12,1),material:new THREE.MeshStandardMaterial({color:0x9b9384,roughness:.98,metalness:0})};
game.weaponImpacts=createWeaponImpacts(game.scene,{mobile:coarseDevice||lowGraphics});
game.weaponColliderCandidates=createShotBroadphase(()=>footprints,()=>collisionCells,cellSize);game.refreshWeaponColliders=queueFootprintRefresh;
const damageReadout=document.createElement('aside');damageReadout.id='jcDamageReadout';damageReadout.setAttribute('aria-live','polite');damageReadout.hidden=true;damageReadout.innerHTML='<strong></strong><span></span><progress max="100" value="100" aria-label="Target health remaining"></progress>';hud.append(damageReadout);
const damageTitle=damageReadout.querySelector('strong'),damageText=damageReadout.querySelector('span'),damageBar=damageReadout.querySelector('progress');let damageUntil=0;
let weaponHitTimer=0;
game.reportWeaponDamage=({label,damage,health,maxHealth,downed})=>{damageUntil=performance.now()+2200;damageReadout.hidden=false;damageTitle.textContent=`${String(label).toUpperCase()} · ${downed?'DOWNED / DESTROYED':'CONFIRMED HIT'}`;damageText.textContent=`−${Math.round(damage)} DAMAGE · ${Math.round(health)} / ${Math.round(maxHealth||100)} HP`;damageBar.max=maxHealth||100;damageBar.value=health;weaponReticle.classList.add('hit-confirmed');clearTimeout(weaponHitTimer);weaponHitTimer=setTimeout(()=>weaponReticle.classList.remove('hit-confirmed'),270);};
game.refreshWeaponDamageHud=now=>{if(!damageReadout.hidden&&now>damageUntil)damageReadout.hidden=true;};
style.textContent+='#jcDamageReadout{position:fixed;pointer-events:none;z-index:12;left:50%;top:calc(50% + 58px);transform:translateX(-50%);width:min(310px,80vw);padding:10px 12px;background:#12191eed;border:1px solid #ffcf87;border-radius:8px;text-align:center;color:#ffe5b5;font:700 12px/1.5 system-ui}#jcDamageReadout strong,#jcDamageReadout span{display:block}#jcDamageReadout progress{width:100%;height:8px;accent-color:#ffbf68}';
game.skyView ||= createSkyView(game);
const skyButton=document.createElement('button');skyButton.id='jcSkyView';skyButton.type='button';skyButton.textContent='SKY VIEW · M';skyButton.setAttribute('aria-label','Show the entire Las Vegas map');skyButton.setAttribute('aria-pressed','false');hud.append(skyButton);
const skyLegend=document.createElement('div');skyLegend.id='jcSkyLegend';skyLegend.textContent='N ↑ · LAS VEGAS · 35 × 35 KM · GOLD RING = YOU';skyLegend.hidden=true;hud.append(skyLegend);
const skyMarker=new THREE.Mesh(new THREE.RingGeometry(130,230,24),new THREE.MeshBasicMaterial({color:0xffdc79,side:THREE.DoubleSide,depthTest:false,depthWrite:false,fog:false,toneMapped:false}));skyMarker.rotation.x=-Math.PI/2;skyMarker.renderOrder=100;skyMarker.visible=false;game.scene.add(skyMarker);
style.textContent+='#jcSkyView{position:fixed;z-index:10050;top:calc(env(safe-area-inset-top) + 10px);left:50%;transform:translateX(-50%);min-height:44px;padding:10px 14px;background:#0d1823ed;border:1px solid #ffe08b;color:#ffe08b;border-radius:8px;font-weight:800;pointer-events:auto}#jcSkyLegend{position:fixed;bottom:calc(env(safe-area-inset-bottom) + 14px);left:50%;transform:translateX(-50%);padding:9px 12px;background:#0d1823ed;color:#ffe08b;text-align:center;max-width:calc(100vw - 24px);font:700 11px system-ui}.jc-sky-view #jcHud > :not(#jcSkyView):not(#jcSkyLegend){display:none!important}';
function toggleSkyView(){
 if(window.JC_RELEASE_PAUSED)return;
 if(!playing||(!game.skyView.active&&(wheel.classList.contains('open')||settingsPanel.classList.contains('open')||conversation.isOpen)))return;
 resetInput();
 if(game.skyView.active){game.skyView.exit();window.JC_WORLD_SCALE=1;last=performance.now();}
 else {
  game.skyView.enter();window.JC_WORLD_SCALE=0;skyMarker.position.set(player.position.x,Math.max(131,player.position.y)+10,player.position.z);
  skyLegend.textContent=game.fullWorldMode?'N ↑ · LAS VEGAS · 35 × 35 KM · GOLD RING = YOU · ENTIRE DETAILED WORLD':'N ↑ · LAS VEGAS · 35 × 35 KM · GOLD RING = YOU · RENDERING FULL CITY…';
  if(!game.fullWorldMode)void game.ensureWholeCity?.().then(()=>{if(game.skyView.active)skyLegend.textContent='N ↑ · LAS VEGAS · 35 × 35 KM · GOLD RING = YOU · FULL MAP READY';}).catch(error=>{if(game.skyView.active){skyLegend.textContent='FULL MAP LAYER UNAVAILABLE · RETURN TO GAME';console.warn('Sky map overview unavailable',error);}});
 }
 const active=game.skyView.active;skyMarker.visible=active;skyLegend.hidden=!active;document.body.classList.toggle('jc-sky-view',active);
 skyButton.textContent=active?'RETURN TO GAME · M':'SKY VIEW · M';skyButton.setAttribute('aria-pressed',String(active));
 skyButton.setAttribute('aria-label',active?'Return to third-person gameplay':'Show the entire Las Vegas map');
}
skyButton.onclick=toggleSkyView;
addEventListener('keydown',event=>{
 if(window.JC_RELEASE_PAUSED)return;
 if(event.target?.closest?.('input,textarea,select'))return;
 if((event.code==='KeyM'||game.skyView.active&&event.code==='Escape')&&!event.repeat){event.preventDefault();event.stopImmediatePropagation();toggleSkyView();}
 else if(game.skyView.active){event.preventDefault();event.stopImmediatePropagation();}
},true);
for(const type of ['pointerdown','pointermove','pointerup','click','wheel','touchstart','touchmove','touchend'])addEventListener(type,event=>{
 if(game.skyView.active&&!event.target?.closest?.('#jcSkyView')){event.preventDefault();event.stopImmediatePropagation();}
},{capture:true,passive:false});
const bootOverlay=document.getElementById('loading');
// Background tabs and embedded views can suspend animation frames entirely.
// Give painting a chance without making player initialization depend on it.
const bootYield=message=>new Promise(resolve=>{
 if(bootOverlay){bootOverlay.style.display='flex';bootOverlay.textContent=message;}
 let settled=false,frame;
 const finish=()=>{if(settled)return;settled=true;clearTimeout(timer);cancelAnimationFrame(frame);resolve();};
 const timer=setTimeout(finish,100);
 frame=requestAnimationFrame(()=>setTimeout(finish,0));
});
await bootYield('Las Vegas map loaded · preparing JC…');
if(coarseDevice&&game.controls)game.controls.enabled=false;
if(!game.loaded.has('C15_R14'))throw Error('The Strip has not loaded. Retry the 3D city.');
installVegasNight();
const imageLoader=new THREE.TextureLoader();
const generatedFacades=coarseDevice?await loadMobileFacades().catch(()=>[fallbackFacadeTexture()]):await Promise.all(Array.from({length:16},(_,i)=>loadTextureSafe(imageLoader, `./facades/vegas-cell-${String(i).padStart(2,'0')}.webp`, fallbackFacadeTexture)));
await bootYield('Painting nearby buildings…');
neutralTexture=generatedFacades[7]||generatedFacades[0];
cursedTextures=await loadPhotoFacades().catch(()=>generatedFacades.slice(0,9));
restoredTextures=coarseDevice?generatedFacades:generatedFacades.slice(9);
for(const texture of generatedFacades){
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.repeat.set(1,1);
  texture.anisotropy=Math.min(4,game.renderer.capabilities.getMaxAnisotropy());
}
  // Ability art loads the first time that miracle is used instead of blocking startup.

// Tile groups and wall materials are built asynchronously by the city loader.
function wallpaperStrip() {
  for (const [id, group] of game.loaded) {
    if (group.userData.jcThemeApplied) continue;
    let buildingIndex = 0;
    group.traverse(ob => {
      if (!ob.isMesh || (!ob.material?.name?.endsWith('_walls')&&!ob.userData.jcLandmarkDetail)) return;
      const ownerId = resolvedBuildingId(ob, `${id}:vegas-tower-${buildingIndex++}`);
      applyBuildingTheme(ob, ownerId, redeemedBuildings.has(ownerId));
    });
    group.userData.jcThemeApplied = true;
  }
}
setInterval(wallpaperStrip, 500);

// This anchor is the center of the map's actual C15_R14 Strip tile.
const strip = game.loaded.get('C15_R14');
if (!strip) {
  try {
    await game.loadArea('C15_R14', matchMedia('(pointer:coarse), (max-width:800px)').matches ? 0 : 1, false);
  } catch (error) {
    console.warn('C15_R14 stream failed; starting JC fallback play area', error);
  }
}
{
  wallpaperStrip();
  refreshFootprints();
  const [originEasting,originNorthing]=game.origin;
  const [x,z]=clearSpot(STRIP_START.easting-originEasting,originNorthing-STRIP_START.northing);
  player = new THREE.Group();
  player.userData.cpuPlayer=true;
  portrait = createCharacter3D({faction:'jc',player:true});
  window.JC_MASKED_POSE_STATUS={front:0,rear:0,total:134};
  const flightPoseReady=loadMaskedPoseSheets(installJcPoseSheet,{cell:coarseDevice||lowGraphics?192:384,kinds:['flight'],includeAuthored:false}).catch(error=>{console.warn('Flight sprite sheet unavailable; using the painted 3D flight pose.',error);});
  applyJcPaint();
  // Baked fabric maps on the articulated rig keep the avatar volumetric from every angle.
  portrait.visible = true;
  player.add(portrait);
  const realisticTexture = fallbackMiracleTexture();
  realisticTexture.colorSpace = THREE.SRGBColorSpace;
  jcRealisticTexture=realisticTexture;
  realisticTexture.userData.jcAspect=realisticTexture.image.width/realisticTexture.image.height;
  // The volume rig supplies all 39 poses without loading 39 full-resolution images.
  const realisticMaterial = new THREE.SpriteMaterial({map: realisticTexture, transparent:true, depthWrite:false, depthTest:true});
  realisticMaterial.alphaTest=.04;
  realisticAvatar = new THREE.Sprite(realisticMaterial);
  realisticAvatar.name = 'JC realistic player avatar';
  realisticAvatar.scale.set(2.42, 3.63, 1);
  realisticAvatar.position.set(0, 1.82, 0);
  realisticAvatar.renderOrder = 4;
  realisticAvatar.visible=false;
  player.add(realisticAvatar);
  // The masked likeness loads after the playable scene; the articulated 3D rig
  // remains as a fallback and continues to drive poses and world interactions.
  const cutoutLoader=new THREE.TextureLoader();
  Promise.all([
    cutoutLoader.loadAsync('./character-art/jc-masked-front-v1.webp'),
    cutoutLoader.loadAsync('./character-art/jc-masked-back-v1.webp')
  ]).then(([front,back])=>{
    for(const texture of [front,back]){texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;}
    jcCutoutFront=front;jcCutoutBack=back;applyCharacterFrame(poseIndex);
  }).catch(error=>console.warn('JC masked character unavailable; keeping 3D rig',error));
  weaponRig=new THREE.Group();player.add(weaponRig);
  weaponProps=createWeaponProps(weaponRig,{lightScene:game.scene});
  game.lightDash?.dispose();
  game.lightDash=createLightDash({
    scene:game.scene,
    getState:()=>({playing,flying,driving:drivingCar,paused:!!globalThis.JC_RELEASE_PAUSED,menuOpen:settingsPanel.classList.contains('open')||wheel.classList.contains('open')||weaponWheel.classList.contains('open'),conversationOpen:conversation.isOpen,skyView:game.skyViewActive}),
    getPosition:()=>player.position,
    getAim:()=>({cameraOrigin:game.camera.getWorldPosition(new THREE.Vector3()),cameraDirection:game.camera.getWorldDirection(new THREE.Vector3())}),
    groundAt,blockedAt,
    isReady:(x,z)=>{const id=sectionAtWorldPosition(x,z,game.origin,game.cityBounds);return game.loaded.get(id)?.visible===true&&game.roads?.isTileReady?.(id)===true;},
    raycast:(origin,direction,range)=>resolveBarrelImpact(new THREE.Vector3(origin.x,origin.y,origin.z),new THREE.Vector3(direction.x,direction.y,direction.z),range,false),
    onStart:()=>{abortAutopilotLanding();autopilotTarget=null;window.JC_AUTOPILOT_TARGET_TILE=null;window.JC_AUTOPILOT_PREPARING=false;hypersonic=glide=diving=false;velocity.set(0,0,0);showPose(13,110);feedback('LIGHT DASH ? WHITE BEAM LOCKED');},
    onArrive:point=>{player.position.copy(point);terrainY=groundAt(point.x,point.z);flightHeight=point.y-terrainY;lastGround=performance.now();flying=true;hypersonic=glide=diving=false;descending=0;velocity.set(0,0,0);window.JC_FLIGHT_HEIGHT=flightHeight;window.JC_IN_FLIGHT=flying;showPose(20,180);feedback('LIGHT DASH ? ARRIVED');}
  });

  devilPistols=createSoulTakerProps(player);
  terrainY=groundAt(x,z);
  player.position.set(x, terrainY, z);
  spawnPoint=player.position.clone();
  game.scene.add(player);
  const airportSection=game.sections.find(section=>section.id==='C17_R11');
  if(airportSection){
    const [west,south,east,north]=airportSection.bounds;
    const x=(west+east)/2-game.origin[0],z=game.origin[1]-(south+north)/2;
    const y=groundAt(x,z);
    const corridor=game.stripOnlyRelease?game.playableReleaseBounds:null;
    const worldBounds=corridor?[
      corridor.minE-game.origin[0],game.origin[1]-corridor.maxN,
      corridor.maxE-game.origin[0],game.origin[1]-corridor.minN,
    ]:undefined;
    airportWorld=createAirportWorld({scene:game.scene,x,z,y,origin:game.origin,worldBounds});
    refreshFootprints();
    aircraftRescue=createAircraftRescue({
      scene:game.scene,airport:{x,z,y:groundAt(x,z)},
      onStatus:text=>{if(text)feedback(text);},
    });
  }
  playerGrounding=createPlayerGrounding(game.scene,{softwareRenderer:!!game.renderer.isCPURenderer});
  playerGroundLight=createPlayerGroundLight(game.scene,{software:!!game.renderer.isCPURenderer,sampleGround:groundAt});
  {const [carX,carZ]=clearSpot(x+6,z+3);jcCar=createJCCar(game.scene,carX,carZ,groundAt(carX,carZ));}
  createSouls(x, z);
  await bootYield('Starting the living city…');
  fireSystem=createFireSystem(game.scene);pickups=createStreetPickups(game.scene,player,groundAt,clearSpot,{onCharge:amount=>{electricCharge=Math.min(100,electricCharge+amount);feedback(`LIGHTNING CHARGED · ${Math.round(electricCharge)}%`);},onHeal:amount=>{grace=Math.min(100,grace+amount);feedback(`FIRST AID · ${amount} HEALTH RESTORED`);},onUse:actor=>{if(actor&&typeof actor==='object')return;if(actor==='sidearm'){selectedWeapon='sidearm';weaponSelect.value='sidearm';fireSelectedWeapon();}else if(actor==='relic'){npcSystem?.signal('relic-activated',player.position,32);feedback('MIRACLE RELIC · WITNESSES GATHER');}else npcSystem?.signal('flare',player.position,70);},onNpcEvent:(npc,event)=>npcSystem?.signal(event.type,event.position,20,{actorIdentity:npc.name,item:event.item,influenceActor:false}),onPlayerEvent:event=>{npcSystem?.signal(event.type,event.position,42,{actorIdentity:devilMode?'Satan':'JC the Holy OG',item:event.item,influenceActor:false});if(event.type==='player-item-pickup')cityMissions?.pickupItem(event.item);else if(event.type==='player-item-use')cityMissions?.useItem(event.item,event.position);},onStatus:text=>feedback(text)});
  heavenGateVisual=createHeavenGateVisual(game.scene,groundAt);
  const crowdSize=lowGraphics?24:coarseDevice?36:['4k','hd'].includes(graphicsQuality)?420:260;
  npcSystem=createNpcSystem({count:game.renderer.isCPURenderer?80:game.lowGpu?160:coarseDevice?240:500,onPower:({id,source,target})=>{const color=id==='fire'?0xff5b24:id==='heal'?0x8fffba:0xa4dcff;ringAt(target.position,color,id==='repel'?10:4);if(source!==target)traceWeaponShot(source.position,target.position,performance.now(),color);},scene:game.scene,player,groundAt,canSee:visibleToNpc,isSafe:(x,z,r=2)=>!blockedAt(x,groundAt(x,z)+1.55,z,r),isRoadway:(x,z)=>game.roads?.isRoadway?.(x,z)||false,canRelocate:(x,z)=>{const e=game.origin[0]+x,n=game.origin[1]-z,b=game.cityBounds;if(e<b[0]||e>=b[2]||n<b[1]||n>=b[3])return false;const id=sectionAtWorldPosition(x,z,game.origin,b);return game.loaded.get(id)?.visible===true&&game.roads?.isTileReady?.(id)===true;},count:crowdSize,getInfluencer:()=>devilMode?'satan':'jesus',getCityBalance:()=>sinCityBalance.read().value,getScentSources:()=>fireSystem?.active()||[],camera:game.camera,vehicleAt:(x,z,r)=>game.traffic?.vehicleAt?.(x,z,r)||null,onVehicleHit:npc=>{pickups?.drop(npc.position);npcSystem?.signal('traffic-impact',npc.position,28);},onReport:text=>{npcReadout.textContent=text;},onHelpCallout:queueHelpCallout,onDeath:({victim,killer})=>{const death=afterlife.recordDeath({victim,killer});sinCityBalance.record('evil',death.deduction);feedback(`${victim.name.toUpperCase()} DIED · ${death.deduction} DEDUCTION POINTS`);}});
  emergencyDirector=createEmergencyDirector({fireSystem,npcs:npcSystem.npcs,getPlayerPosition:()=>player.position,getBuildings:()=>nearbyBuildings(240,16).map(ob=>({position:ob.getWorldPosition(new THREE.Vector3()),buildingId:ob.userData.buildingId})),onStatus:text=>{incidentStatus.textContent=text;incidentStatus.hidden=!text;incidentStatus.style.display=text?'block':'none';},onOutcome:event=>{if(event.source==='satan'&&event.result==='ignited'){sinCityBalance.record('evil',3);cityMissions?.fireStarted(event);}else if(event.result==='jc-rain-contained')sinCityBalance.record('good',3);else if(event.result==='fire-contained')sinCityBalance.record('good',1);},onHelpCallout:queueHelpCallout,onEvent:event=>{const position=new THREE.Vector3(event.position.x,event.position.y,event.position.z);if(event.type==='emergency-rescue'){sinCityBalance.record('good',2);npcSystem?.signal('npc-helped',position,55,{actorIdentity:event.actorIdentity||'Fire and EMS',influenceActor:false});}else npcSystem?.signal(event.source==='satan'?'hellfire':'building-fire',position,105,{actorIdentity:event.source==='satan'?'Satan':'uncontrolled fire',influenceActor:false});},canRespond:(npc,incident)=>!npc.missionHeld&&!npc.collapse});
  rivalAgent=createRivalAgent({scene:game.scene,player,groundAt,canMove:(x,z)=>!blockedAt(x,groundAt(x,z)+1.5,z,1.2),getPlayerSide:()=>devilMode?'satan':'jesus',onAttack:({side,position,target,ability,damage=9})=>{ringAt(target||position,side==='satan'?0xff592f:0xffefa8,ability==='hellfire-nova'?16:6);traceWeaponShot(position.clone().add(new THREE.Vector3(0,2,0)),target||player.position,performance.now(),side==='satan'?0xff592f:0xffefa8);if(target&&target.distanceTo(player.position)>(ability==='hellfire-nova'?16:ability==='pitchfork'?12:7)){feedback('RIVAL ATTACK EVADED');return;}if(performance.now()<shieldUntil||performance.now()<sanctuaryUntil||drivingCar&&!devilMode&&divineDrive.shieldTime>0){feedback('DIVINE SHIELD · ATTACK BLOCKED');return;}grace=Math.max(0,grace-damage);const dx=player.position.x-position.x,dz=player.position.z-position.z,len=Math.hypot(dx,dz)||1;velocity.x+=dx/len*5;velocity.z+=dz/len*5;sinCityBalance.record(side==='satan'?'evil':'good',1);npcSystem?.signal(side==='satan'?'dark-attack':'divine-intervention',position,55,{actorIdentity:side==='satan'?'Satan':'AI JC'});if(side==='jesus'){const target=npcSystem?.npcs?.filter(n=>n.faction==='civilian'&&!n.collapse&&n.position.distanceTo(position)<36).sort((a,b)=>a.position.distanceToSquared(position)-b.position.distanceToSquared(position))[0];if(target){target.health=Math.min(100,(target.health??100)+22);target.protected=true;target.state='awe';target.emotionUntil=performance.now()+3500;npcSystem?.population?.remember(target,'ai-jc-aid');npcSystem?.population?.influence(target,'jesus',true,1.8);sinCityBalance.record('good',1);}}},onStatus:text=>feedback(text)});
  addBackgroundMusic(document.body);
  cityMissions=createCityMissions({scene:game.scene,player,npcs:npcSystem.npcs,population:npcSystem.population,camera:game.camera,onReward:reward=>{grace=Math.min(100,grace+reward);sinCityBalance.record('good',4);},onSatanReward:reward=>{sinCityBalance.record('evil',4);},onStatus:feedback,onMissionAction:({powerId,itemId})=>{if(itemId)pickups?.use(itemId);else{setActiveMiracle(powerId);cast(powerId);}}});game.missions=cityMissions;
  window.addEventListener('jc:building-destroyed',event=>{const detail=event.detail;if(!playing||!detail)return;sinCityBalance.record(devilMode?'evil':'good',devilMode?5:1);const p=detail.position;const n=npcSystem?.collapseAt({position:p,heightMetres:detail.heightMetres},devilMode?'satan':'jesus');if(n)npcReadout.textContent=devilMode?'INFERNAL COLLAPSE · '+n+' CIVILIANS LOST':'MIRACLE RESCUE · '+n+' CIVILIANS FALLING TO SAFETY';});
  game.player=player;game.npcs=npcSystem;
  npcReadout.textContent=`${npcSystem.npcs.length} LIVING NPCS · MOVE CLOSE TO TALK`;
  const devilButton=document.createElement('button');devilButton.type='button';devilButton.id='jcDevilMode';devilButton.textContent='PLAY AS DEVIL';devilButton.setAttribute('aria-pressed','false');hud.querySelector('.jc-score').append(devilButton);
  let satanActionsReady;
  async function setPlayerFaction(asSatan){
    if(asSatan){
      satanSpritesReady ||= loadRigSpriteSheets('satan',(spec,frames)=>{satanRigFrames[spec.view]=frames;},{maxCell:coarseDevice||lowGraphics?128:256});
      await satanSpritesReady;
    }
    saveMiraclePresets();resetInput();weaponPoseStarted=-Infinity;weaponNextAt=0;cooldowns.clear();
    devilMode=Boolean(asSatan);
    if(devilMode&&!satanActionsReady){
      window.JC_SATAN_MASKED_POSE_STATUS={front:0,rear:0,total:134};
      satanActionsReady=loadMaskedPoseSheets((spec,frames)=>{
        for(const frame of frames)satanMaskedPoseFrames[spec.view][frame.index]=frame;
        window.JC_SATAN_MASKED_POSE_STATUS[spec.view]=satanMaskedPoseFrames[spec.view].filter(Boolean).length;
        if(devilMode)applyCharacterFrame(poseIndex);
      },{faction:'satan',cell:coarseDevice||lowGraphics?192:256}).catch(error=>{
        satanActionsReady=undefined;
        console.warn('Satan action sprites unavailable:',error);
      });
    }
    selectedWeapon=devilMode?'pitchfork':'sidearm';weaponSelect.value=selectedWeapon;lockedEnemy=null;game.pendingPitchforkStrike=null;for(const option of weaponSelect.options){option.disabled=devilMode?!['pitchfork','sidearm'].includes(option.value):option.value==='pitchfork';option.hidden=option.disabled;}
    resetDivineDrive(divineDrive,carHeading);divineDrive.divine=!devilMode;carBoostUntil=0;if(drivingCar){hud.classList.toggle('jc-demon-driving',devilMode);jcCar.userData.hoverHeight=0;flightHeight=0;}
    const oldPortrait=portrait;player.remove(oldPortrait);oldPortrait.userData.dispose?.();
    portrait=createCharacter3D({faction:devilMode?'satan':'jc',player:true});player.add(portrait);applyJcPaint();
    weaponProps?.dispose();weaponProps=createWeaponProps(weaponRig,{lightScene:game.scene});
    setFlight('land');velocity.set(0,0,0);playerStepPhase=0;applyPersonalCarTheme(jcCar,devilMode);cityMissions?.setMode(devilMode?'satan':'jesus');document.body.dataset.faction=devilMode?'satan':'jesus';if(devilPistols)devilPistols.visible=false;
    if(devilMode&&!evilMiracles.some(a=>a.id===selectedAbility))setActiveMiracle('portal');else if(!devilMode&&!abilities.some(a=>a.id===selectedAbility))setActiveMiracle('light-pulse');
    devilButton.textContent=devilMode?'PLAY AS JC':'PLAY AS DEVIL';devilButton.setAttribute('aria-pressed',String(devilMode));pistolButton.style.display=devilMode&&coarseDevice?'block':'none';
    restoreMiraclePresets();updateFactionProgress();poseIndex=0;refreshPresetLabels();applyCharacterFrame(poseIndex);snapCameraBehindPlayer();renderWheel();
  }
  characterPicker.querySelectorAll('[data-player-side]').forEach(button=>button.addEventListener('click',async()=>{
    const asSatan=button.dataset.playerSide==='satan';characterPicker.querySelectorAll('button').forEach(item=>item.disabled=true);
    try{await setPlayerFaction(asSatan);characterPicker.hidden=true;setMode(true);feedback(asSatan?'SATAN · TEMPTATION, DARK MIRACLES & PORTAL TRAVEL':'JC · DIVINE MIRACLES & CITY RESTORATION');}
    finally{characterPicker.querySelectorAll('button').forEach(item=>item.disabled=false);}
  }));
  devilButton.onclick=()=>setPlayerFaction(!devilMode);
  gatherButton.onclick=()=>{const npc=nearNpc||selectedPerson;if(!npc){feedback('MOVE NEAR A RESIDENT TO ASK FOR HELP');return;}if(pickups?.requestNpcGather(npc,'medkit',player.position))feedback(`${npc.name.toUpperCase()} IS LOOKING FOR FIRST AID`);else feedback(`${npc.name.toUpperCase()} DECLINED OR CANNOT FIND FIRST AID`);};
  npcReadout.style.cursor='pointer';npcReadout.setAttribute('role','button');npcReadout.tabIndex=0;npcReadout.onclick=()=>openNpcTalk();npcReadout.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openNpcTalk();}};
  hud.querySelector('#jcEditor').onclick = () => setMode(false);
  worldMapToggle.onclick=()=>{const open=worldMap.classList.toggle('open');worldMapToggle.setAttribute('aria-expanded',String(open));if(open){placeFinder.load();placeFinder.refresh();}};
  worldMap.addEventListener('click',async event=>{
    const button=event.target.closest('[data-city-tile]');if(!button||!player)return;
    const tile=button.dataset.cityTile,point=button.dataset.placeId!==undefined?placeFinder.index?.places[Number(button.dataset.placeId)]:CITY_TRAVEL_POINTS.find(item=>item.tile===tile),label=point?.label||tile;
    const section=game.sections.find(item=>item.id===tile);if(!section){feedback(`${label.toUpperCase()} IS OUTSIDE THE CITY DATA`);return;}
    const b=section.bounds,anchored=Number.isFinite(point?.easting)&&Number.isFinite(point?.northing)&&point.easting>=b[0]&&point.easting<=b[2]&&point.northing>=b[1]&&point.northing<=b[3];
    const x=(anchored?point.easting:(b[0]+b[2])/2)-game.origin[0],z=game.origin[1]-(anchored?point.northing:(b[1]+b[3])/2);
    abortAutopilotLanding();window.JC_AUTOPILOT_PREPARING=false;resetInput();hypersonic=false;diving=false;glide=false;velocity.set(0,0,0);if(!flying)setFlight('takeoff');flightHeight=Math.max(450,flightHeight);player.position.y=groundAt(player.position.x,player.position.z)+flightHeight;
    autopilotTarget={x,z,label,tile,ready:false,preparation:'',holding:false};window.JC_AUTOPILOT_TARGET_TILE=tile;
    worldMap.classList.remove('open');worldMapToggle.setAttribute('aria-expanded','false');feedback(`AUTOPILOT ENGAGED · ${label.toUpperCase()} · MOVE TO CANCEL`);
  });
  addEventListener('keydown', e => {
    if(window.JC_RELEASE_PAUSED)return;
    if(playing&&weaponWheel.classList.contains('open')){
      if(e.code==='Escape'&&!e.repeat){e.preventDefault();weaponWheel.classList.remove('open');resetInput();}
      return;
    }
    if(e.code==='Escape'&&!e.repeat&&playing&&!conversation.isOpen&&!wheel.classList.contains('open')){e.preventDefault();setSettingsOpen(!settingsPanel.classList.contains('open'));return;}
    if(settingsPanel.classList.contains('open'))return;
    if (conversation.isOpen || !playing || e.target.closest('input,select,textarea')) return;
    if(e.code==='F9'&&!e.repeat){actionDebug.hidden=!actionDebug.hidden;e.preventDefault();return;}
    if(e.code==='KeyH'&&!e.repeat){e.preventDefault();callCar();return;}
    if(e.code==='KeyO'&&!e.repeat){e.preventDefault();toggleHeavenGate();return;}
    if(e.code==='KeyU'&&!e.repeat){e.preventDefault();saveQueuedSoul();return;}
    if(e.code==='KeyJ'&&!e.repeat){e.preventDefault();pickups?.use();return;}
    if(e.code==='KeyP'&&!e.repeat){e.preventDefault();fireSoulTaker();return;}
    if(e.code==='KeyN'&&!e.repeat){e.preventDefault();gatherButton.click();return;}
    if(e.code==='KeyE'&&!e.repeat){e.preventDefault();toggleCar();return;}
    if(drivingCar&&!wheel.classList.contains('open')&&!weaponWheel.classList.contains('open')){const key=e.key.length===1?e.key.toLowerCase():e.key;if(['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Shift','b','g'].includes(key))keys.add(key);if(e.code==='Space'){keys.add('Space');e.preventDefault();}if(e.code==='KeyF'&&!e.repeat)carPower('hover');if(e.code==='KeyQ'&&!e.repeat)carPower('shield');if(e.code==='Tab'&&!e.repeat){e.preventDefault();toggleWheel();}return;}
    if(e.target.closest('button')&&!wheel.contains(e.target)&&(e.code==='Space'||e.code==='Enter'))return;
    if(wheel.classList.contains('open')){
      if(e.code==='Tab'||e.code==='Escape'){e.preventDefault();toggleWheel();return;}
      if(['ArrowRight','PageDown','ArrowLeft','PageUp'].includes(e.code)){e.preventDefault();wheel.querySelector(e.code==='ArrowRight'||e.code==='PageDown'?'#jcWheelNext':'#jcWheelPrev').click();return;}
      if(['ArrowUp','ArrowDown'].includes(e.code)){e.preventDefault();const page=abilityWheelPage(activeMiracles(),selectedGroup,wheelPage),index=page.items.findIndex(ability=>ability.id===wheelFocusId),step=e.code==='ArrowDown'?1:-1;wheelFocusId=page.items[(index+step+page.items.length)%page.items.length]?.id||selectedAbility;renderWheel();wheel.querySelector(`[data-ability-id="${wheelFocusId}"]`)?.focus();return;}
      return;
    }
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (['w','a','s','d','e','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Shift','b','g','c'].includes(key)) keys.add(key);
    if(e.code==='Space'||e.code.startsWith('Control')){keys.add(e.code==='Space'?'Space':'Control');e.preventDefault();}
    if(e.code==='KeyC'&&!e.repeat){e.preventDefault();if(conversation.isOpen)conversation.close();else openNpcTalk();return;}
    if(e.code==='KeyL'&&!e.repeat)cycleTarget();
    if(e.code==='KeyK'&&!e.repeat)cycleBuildingTarget();
    if (e.code === 'Space' && !e.repeat && !flying) dash();
    if (e.code === 'KeyQ' && !e.repeat) cast();
    if (e.code === 'KeyF' && !e.repeat) cast('flight');
    if (e.code === 'KeyG') keys.add('g');
    if (e.code === 'KeyY' && !e.repeat) {e.preventDefault();startLightDash();}
    if (e.code === 'KeyV' && !e.repeat) beginDive(true);
    if (e.code === 'KeyT' && !e.repeat) {cast(devilMode?'portal':'teleport');}
    if (e.code === 'KeyR' && !e.repeat) cast('beam-down');
    if (e.code === 'KeyZ' && !e.repeat) cast('light-pulse');
    if (e.code === 'KeyH' && !e.repeat) cast('shield');
    if (e.code === 'KeyX' && !e.repeat) cast('crumble');
    if (e.code === 'Comma' && !e.repeat) cast('rain');
    if (e.code === 'Digit0' && !e.repeat) cast('rebuild');
    if (e.code === 'Tab' && !e.repeat){e.preventDefault();toggleWheel();}
    if (e.code === 'Escape')wheel.classList.remove('open');
  });
  addEventListener('keyup', e => {keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);if(e.code==='Space')keys.delete('Space');if(e.code.startsWith('Control'))keys.delete('Control');});
  addEventListener('blur',()=>{standardController.suspend();resetInput();});
  document.addEventListener('visibilitychange',()=>{standardController.suspend();resetInput();last=performance.now();});
  installHoldWheel();
  game.renderer.domElement.addEventListener('pointerdown', e => {
    if(window.JC_RELEASE_PAUSED)return;
    if (!playing || settingsPanel.classList.contains('open') || conversation.isOpen || weaponWheel.classList.contains('open') || (wheel.classList.contains('open')&&!holdWheelGesture.isOpen())) return;
    if(teleportAim){e.preventDefault();chooseTeleportPoint(e.clientX,e.clientY);return;}
    if(e.button===1){e.preventDefault();if(!wheel.classList.contains('open'))mouseControls.handleButton(1);return;}
    if(e.button===2){e.preventDefault();if(!wheel.classList.contains('open'))mouseControls.handleButton(2);return;}
    if(e.button!==0)return;
    if(e.pointerType==='touch'||coarseDevice){e.preventDefault();if(holdWheelGesture.down(e))return;if(!touchGestureStart)touchGestureStart={points:new Map(),start:null,end:null,path:[],at:performance.now(),fingers:0};if(touchGestureStart.points.size<2){touchGestureStart.points.set(e.pointerId,{x:e.clientX,y:e.clientY,active:true});touchGestureStart.fingers=Math.max(touchGestureStart.fingers,touchGestureStart.points.size);touchGestureStart.start=gestureCenter(touchGestureStart.points);touchGestureStart.end=touchGestureStart.start;touchGestureStart.path=[{...touchGestureStart.start}];}game.renderer.domElement.setPointerCapture(e.pointerId);return;}
    dragging = true;lookPointer=e.pointerId;game.renderer.domElement.setPointerCapture(e.pointerId);pointerX = e.clientX;pointerY = e.clientY;
  });
  game.renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
  let tapStart=null;
  game.renderer.domElement.addEventListener('pointerdown',e=>{if(e.button===0&&e.pointerType!=='touch'&&!coarseDevice)tapStart={id:e.pointerId,x:e.clientX,y:e.clientY,button:e.button};});
  game.renderer.domElement.addEventListener('wheel',e=>{if(window.JC_RELEASE_PAUSED||!playing||wheel.classList.contains('open')||teleportAim)return;e.preventDefault();mouseControls.handleWheel(e.deltaY);},{passive:false});
  game.renderer.domElement.addEventListener('pointermove',e=>{if(holdWheelGesture.move(e))return;const p=touchGestureStart?.points.get(e.pointerId);if(p?.active){p.x=e.clientX;p.y=e.clientY;touchGestureStart.end=gestureCenter(touchGestureStart.points);const last=touchGestureStart.path.at(-1);if(Math.hypot(last.x-touchGestureStart.end.x,last.y-touchGestureStart.end.y)>7)touchGestureStart.path.push({...touchGestureStart.end});}});
  game.renderer.domElement.addEventListener('pointerup',e=>{
    if(window.JC_RELEASE_PAUSED){tapStart=null;return;}
    if(holdWheelGesture.up(e)){e.preventDefault();e.stopImmediatePropagation();return;}
    const p=touchGestureStart?.points.get(e.pointerId);if(p?.active){p.x=e.clientX;p.y=e.clientY;p.active=false;touchGestureStart.end=gestureCenter(touchGestureStart.points);const last=touchGestureStart.path.at(-1);if(Math.hypot(last.x-touchGestureStart.end.x,last.y-touchGestureStart.end.y)>3)touchGestureStart.path.push({...touchGestureStart.end});if([...touchGestureStart.points.values()].some(point=>point.active))return;const state=touchGestureStart;touchGestureStart=null;if(playing&&!teleportAim)applyScreenGesture({x:state.start.x,y:state.start.y,at:state.at,fingers:state.fingers,path:state.path},{clientX:state.end.x,clientY:state.end.y});return;}
    if(!tapStart||tapStart.id!==e.pointerId)return;
    const start=tapStart;tapStart=null;if(!playing||teleportAim||Math.hypot(e.clientX-start.x,e.clientY-start.y)>12)return;
    if(start.button===0){mouseControls.handleButton(0);return;}
    const npc=pickPerson(e.clientX,e.clientY);if(npc){selectedPerson=npc;openNpcTalk(npc);feedback(`${npc.name} ADDED TO PEOPLE`);return;}
    const building=pickBuilding(e.clientX,e.clientY);if(building){lockedBuilding=building;feedback(`BUILDING SELECTED · ${buildingLabel(building)}`);}
  },true);
  for (const type of ['pointercancel', 'lostpointercapture']) {
    game.renderer.domElement.addEventListener(type, event => {
      holdWheelGesture.interrupted(event);
      // The browser releases capture after pointerup. Keep the finished point
      // available to calculate the gesture while another finger is still down.
      if (touchGestureStart?.points.get(event.pointerId)?.active) touchGestureStart = null;
    });
  }
  for(const type of ['pointerup','pointercancel'])addEventListener(type,e=>{if(e.pointerId===lookPointer){dragging=false;lookPointer=null;}});
  addEventListener('pointermove', e => {
    if (!dragging || !playing || e.pointerId!==lookPointer) return;
    yaw += (e.clientX - pointerX) * (coarseDevice ? 0.0034 : 0.0025);
    viewPitch=THREE.MathUtils.clamp(viewPitch-(e.clientY-pointerY)*.0025,-.62,.62);
    pointerX = e.clientX;pointerY = e.clientY;
  });
  hud.querySelectorAll('[data-move]').forEach(button => {
    const key = button.dataset.move;
    button.addEventListener('pointerdown', e => {e.preventDefault();button.setPointerCapture(e.pointerId);touchMovePointers.set(e.pointerId,key);keys.add(key);});
    for (const type of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(type, e => {
      if(touchMovePointers.get(e.pointerId)!==key)return;
      touchMovePointers.delete(e.pointerId);
      if(![...touchMovePointers.values()].includes(key))keys.delete(key);
    });
  });
  const stick=hud.querySelector('#jcStick'),lookStick=hud.querySelector('#jcLookStick');
  for(const [element,state,isLook] of [[stick,touchStick,false],[lookStick,touchLookStick,true]]){
    const pointer=()=>isLook?lookStickPointer:stickPointer;
    let originX=0,originY=0,travel=1;
    const begin=e=>{
      if(pointer()!==null)return;
      e.preventDefault();
      element.setPointerCapture(e.pointerId);
      if(isLook)lookStickPointer=e.pointerId;else stickPointer=e.pointerId;
      originX=e.clientX;originY=e.clientY;
      travel=element.getBoundingClientRect().width*.30;
      state.x=state.y=0;
    };
    const move=e=>{
      if(e.pointerId!==pointer())return;
      touchSlideAxis(e.clientX-originX,e.clientY-originY,travel,state);
      element.querySelector('i').style.transform=`translate(${state.x*travel}px,${state.y*travel}px)`;
    };
    const end=e=>{if(e.pointerId!==pointer())return;if(isLook)lookStickPointer=null;else stickPointer=null;state.x=state.y=0;element.querySelector('i').style.transform='';};
    element.addEventListener('pointerdown',begin);element.addEventListener('pointermove',move);
    for(const type of ['pointerup','pointercancel','lostpointercapture'])element.addEventListener(type,end);
  }
  hud.querySelector('#jcRestart').onclick=()=>{resetRun();hud.querySelector('#jcRestart').blur();};
  hud.querySelector('[data-action="weapon-fire"]').onclick=()=>fireSelectedWeapon();
  hud.querySelector('[data-action="weapon-target"]').onclick=cycleEnemyTarget;
  hud.querySelector('[data-action="use-item"]').onclick=()=>pickups?.use();
  const openWeaponWheel=()=>{refreshWeaponWheel();weaponWheel.classList.add('open');resetInput();};
  openWeaponWheelButton.onclick=openWeaponWheel;mobileWeaponWheelButton.onclick=openWeaponWheel;
  weaponWheel.querySelector('[data-close-weapon-wheel]').onclick=()=>weaponWheel.classList.remove('open');
  weaponWheel.addEventListener('pointerdown',event=>{if(event.target===weaponWheel)weaponWheel.classList.remove('open');});
  weaponWheel.addEventListener('contextmenu',event=>event.preventDefault());

  hud.querySelector('[data-action="light-dash"]').onclick=startLightDash;
  hud.querySelector('[data-action="dive"]').onclick=()=>beginDive(true);
  hud.querySelector('[data-action="lock"]').onclick=cycleTarget;
  hud.querySelector('[data-action="fly"]').onclick=()=>cast('flight');
  hud.querySelector('[data-action="land"]').onclick=()=>cast('beam-down');
  hud.querySelector('[data-action="teleport"]').onclick=()=>{cast(devilMode?'portal':'teleport');};
  hud.querySelectorAll('[data-action="preset"]').forEach((button,index)=>button.onclick=()=>mouseControls.activatePreset(index));
  hud.querySelector('[data-action="edit-presets"]').onclick=()=>{assigningPreset=-2;feedback('TAP PRESET 1–4 TO SWAP ITS MIRACLE');};
  hud.querySelector('#jcCallCar').onclick=callCar;
  timeButton.onclick=()=>{dayMode=!dayMode;cinematicLook?.setDayMode(dayMode);setBuildingNightMode(!dayMode);timeButton.textContent=dayMode?'NIGHT':'DAY';timeButton.setAttribute('aria-label',dayMode?'Switch to night lighting':'Switch to day lighting');feedback(dayMode?'DAYLIGHT · CITY WINDOWS DIMMED':'NIGHTFALL · CITY LIGHTS ON');};
  hud.querySelector('[data-action="car"]').onclick=toggleCar;
  hud.querySelector('[data-action="heaven-gate"]').onclick=toggleHeavenGate;
  hud.querySelector('[data-action="save-soul"]').onclick=saveQueuedSoul;
  refreshPresetLabels();
  const moreButton=hud.querySelector('[data-action="more"]'),extras=hud.querySelector('.jc-extras');
  moreButton.onclick=()=>{const open=extras.classList.toggle('open');hud.querySelector('.jc-actions').classList.toggle('jc-actions-expanded',open);moreButton.setAttribute('aria-expanded',String(open));moreButton.textContent=open?'LESS':'MORE';};
  hud.querySelector('#jcWheelClose').onclick=()=>wheel.classList.remove('open');
  hud.querySelector('#jcOpenWheel').onclick=()=>toggleWheel();
  hud.querySelector('#jcCastQuick').onclick=()=>cast();
  wheel.addEventListener('contextmenu',event=>{const button=event.target.closest('[data-ability-id]');if(!button)return;event.preventDefault();const id=button.dataset.abilityId;setActiveMiracle(id);wheelFocusId=id;wheel.classList.remove('open');renderWheel();feedback(`${(activeMiracles().find(a=>a.id===id)?.name||id).toUpperCase()} SELECTED · Q CASTS OR ASSIGN TO A PRESET`);});
  wheel.addEventListener('pointerdown',event=>{if(event.target===wheel)wheel.classList.remove('open');});
  renderWheel();
  playReturn.textContent = 'LOADING CITY';
  markGameplaySceneReady();
  await startupPreload.whenReady;
  playReturn.disabled=false;playReturn.textContent='CHOOSE JC / SATAN';
  if(bootOverlay)bootOverlay.style.display='none';
  window.dispatchEvent(new Event('jc:device-download-ready'));
  window.JC_PLAYER_READY=true;placeFinder.load();window.dispatchEvent(new Event('jc:player-ready'));document.getElementById('jcRecovery')?.remove();
  const loadJcRig=()=>loadRigSpriteSheets('jc',(spec,frames)=>{
    jcRigFrames[spec.view]=frames;
    window.JC_RIG_READY=Object.values(jcRigFrames).every(view=>view.every(Boolean));
    if(!devilMode)applyCharacterFrame(poseIndex);
  },{maxCell:256,onError:message=>console.warn('JC rig sprites unavailable:',message)});
  const loadJcActions=()=>loadMaskedPoseSheets(installJcPoseSheet,{
    cell:384,kinds:['locomotion','actions','weapon','combat']
  });
  const waitForArt=delay=>new Promise(resolve=>setTimeout(resolve,delay));
  const loadOptionalArt=load=>Promise.resolve().then(load).catch(error=>console.warn('Character art unavailable:',error));
  // Decode one art group at a time on every device, yielding between groups.
  void waitForArt(coarseDevice?1200:250).then(async()=>{
    for(const load of [loadJcActions,loadCharacterFrames,loadJcRig]){
      await loadOptionalArt(load);
      await waitForArt(350);
    }
  });
  const release=installReleaseExperience({game,isPlaying:()=>playing,
    openSettings:()=>setSettingsOpen(true),
    pauseInput:()=>{standardController.suspend();resetInput();velocity.set(0,0,0);last=performance.now();},
    setTime:value=>{dayMode=!!value;cinematicLook?.setDayMode(dayMode);setBuildingNightMode(!dayMode);timeButton.textContent=dayMode?'NIGHT':'DAY';timeButton.setAttribute('aria-label',dayMode?'Switch to night lighting':'Switch to day lighting');},
    capture:()=>({version:1,faction:devilMode?'satan':'jc',position:{x:player.position.x,y:player.position.y,z:player.position.z},grace,day:dayMode,ability:selectedAbility,lights:souls.flatMap((s,i)=>s.userData.collected?[i]:[]),runTime,flying,heading:yaw}),
    restore:async saved=>{
      await setPlayerFaction(saved.faction==='satan');
      const section=game.sections.find(s=>{const e=game.origin[0]+saved.position.x,n=game.origin[1]-saved.position.z;return e>=s.bounds[0]&&e<s.bounds[2]&&n>=s.bounds[1]&&n<s.bounds[3];});
      if(section)await game.loadArea(section.id,0,false);
      refreshFootprints();const [sx,sz]=clearSpot(saved.position.x,saved.position.z);terrainY=groundAt(sx,sz);
      player.position.set(sx,saved.flying?Math.max(terrainY+3,saved.position.y):terrainY,sz);flightHeight=Math.max(0,player.position.y-terrainY);flying=saved.flying&&flightHeight>0;descending=0;abortAutopilotLanding();autopilotTarget=null;carApproach=null;window.JC_AUTOPILOT_TARGET_TILE=null;window.JC_AUTOPILOT_PREPARING=false;
      hud.classList.toggle('jc-flight-controls',flying);hud.querySelector('[data-action="fly"]').textContent=flying?'LAND':'FLY';
      grace=saved.grace;yaw=saved.heading;hypersonic=glide=diving=false;velocity.set(0,0,0);
      for(let i=0;i<souls.length;i++){souls[i].userData.collected=saved.lights.includes(i);souls[i].visible=!souls[i].userData.collected;}
      redeemed=saved.lights.length;runTime=saved.runTime;runFinished=redeemed===8;runActive=redeemed>0&&!runFinished;updateFactionProgress();
      if(activeMiracles().some(a=>a.id===saved.ability))setActiveMiracle(saved.ability);
      dayMode=saved.day;cinematicLook?.setDayMode(dayMode);setBuildingNightMode(!dayMode);timeButton.textContent=dayMode?'NIGHT':'DAY';
      characterPicker.hidden=true;setMode(true);snapCameraBehindPlayer();
    }});
  const continued=new URLSearchParams(location.search).get('continue')==='1'&&await release.continue();
  if(!continued){if(startQueued||new URLSearchParams(location.search).get('play')==='1')openCharacterPicker();else setMode(false);}
  requestAnimationFrame(frame);
}
