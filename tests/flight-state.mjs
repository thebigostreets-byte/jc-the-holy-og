import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {transitionFlight,shouldTouchDown} from '../jc-flight-state.js';
import {flightPoseForMotion,flightSpeedForInput} from '../jc-character-pose.js';
import {CITY_TRAVEL_POINTS} from '../city-play-zones.js';

let flight=transitionFlight({},'takeoff');
assert.deepEqual([flight.flying,flight.height,flight.hypersonic,flight.glide,flight.diving,flight.descending],[true,6,false,false,false,0]);
flight=transitionFlight({...flight,glide:true},'boost');
assert.deepEqual([flight.flying,flight.height,flight.hypersonic,flight.glide,flight.diving],[true,18,true,false,false]);
flight=transitionFlight(flight,'boost');
assert.equal(flight.hypersonic,false,'boost toggles back to cruise');
flight=transitionFlight(flight,'glide');
assert.equal(flight.glide,true);
flight=transitionFlight(flight,'leap');
assert.deepEqual([flight.glide,flight.diving,flight.descending,flight.height],[false,false,0,32]);
flight=transitionFlight(flight,'dive');
assert.deepEqual([flight.diving,flight.glide,flight.hypersonic,flight.descending],[true,false,false,2]);
flight=transitionFlight(flight,'impact');
assert.deepEqual([flight.flying,flight.diving,flight.height,flight.descending],[false,false,0,0]);
flight=transitionFlight(transitionFlight({},'takeoff'),'land');
assert.deepEqual([flight.flying,flight.hypersonic,flight.glide,flight.diving,flight.descending],[false,false,false,false,1]);
flight=transitionFlight(transitionFlight({},'takeoff'),'touchdown');
assert.deepEqual([flight.flying,flight.height,flight.descending],[false,0,0]);
flight=transitionFlight({...flight,height:12,glide:true,hypersonic:true,diving:true},'recall');
assert.deepEqual([flight.flying,flight.hypersonic,flight.glide,flight.diving,flight.height,flight.descending],[false,false,false,false,0,0]);

const source=readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8');
assert.match(source,/case 'flight':if\(flying\)beamDown\(\);else setFlight\('takeoff'\)/);
assert.match(source,/if\(riseHeld\)desired\.y\+=1;if\(dropHeld\)desired\.y-=1/,'opposite vertical inputs cancel cleanly');
assert.match(source,/flightHeight=Math\.max\(0,flightHeight\+velocity\.y\*dt\)/,'flight altitude follows smoothed vertical velocity without an artificial ceiling');
assert.match(source,/else if\(!drivingCar&&shouldTouchDown\(flying,previousHeight,flightHeight,velocity.y\)\)/,'touchdown requires actual ground contact');
assert.match(source,/if\(!flightAbilities\.has\(id\)\)\{weaponPoseStarted=-Infinity;showPose/,'miracle casts clear stale weapon poses before applying the selected action pose');
console.log('PASS: flight mode transitions, clean takeoff/landing, glide/dive/boost switching, touchdown, recall reset and live pose priority');

assert.equal(shouldTouchDown(true,120,119,-20),false,'descending at altitude stays in flight');
assert.equal(shouldTouchDown(true,1,0,-20),true,'ground contact lands');
assert.equal(transitionFlight({...flight,flying:true,height:120},'hover').height,120,'hover preserves airborne altitude');
assert.equal(transitionFlight({...flight,flying:true,hypersonic:true,height:120},'surge').hypersonic,true,'Sonic Boom never toggles boost off');
assert.equal(transitionFlight({flying:true,height:900000},'sky-lift').height,900028,'sky lift has no arbitrary altitude ceiling');
assert(CITY_TRAVEL_POINTS.some(point=>point.tile==='C17_R11'&&/Airport/.test(point.label)),'the active airport approach is an autopilot destination');
assert.equal(flightSpeedForInput(.25,false),18.75,'air throttle is proportional to gentle analog stick input');
assert.ok(Math.abs(flightSpeedForInput(.03,true)-252)<1e-9,'boost retains a controllable minimum throttle');
assert.equal(flightSpeedForInput(1,true,true),0,'air braking cuts thrust');
assert.equal(flightPoseForMotion({flying:true,height:80}),14,'steady flight returns the hover/cruise pose');
assert.equal(flightPoseForMotion({flying:true,height:6,horizontalSpeed:0}),14,'first takeoff holds the upright hover pose');
assert.equal(flightPoseForMotion({flying:true,height:6,lateral:1,horizontalSpeed:10}),16,'slow sideways input selects the right strafe pose');
assert.equal(flightPoseForMotion({flying:true,height:6,braking:true,horizontalSpeed:10}),21,'airbrake has its dedicated pose even after velocity reaches zero');
assert.equal(flightPoseForMotion({flying:true,height:6,gliding:true,horizontalSpeed:10}),17,'explicit glide keeps its dedicated pose at low speed');
assert.equal(flightPoseForMotion({flying:true,height:6,horizontalSpeed:30}),20,'the forward pose engages once the player builds flight speed');
assert.equal(flightPoseForMotion({flying:true,height:6,lateral:1,horizontalSpeed:30}),16,'directional flight pose engages after speed builds');
assert.equal(flightPoseForMotion({flying:true,height:80,horizontalSpeed:95}),20,'fast forward flight uses the streamlined pose');
assert.equal(flightPoseForMotion({flying:true,height:20,horizontalSpeed:12}),14,'low-speed movement keeps the hover pose until cruise speed builds');
assert.equal(flightPoseForMotion({flying:true,height:80,lateral:-1,horizontalSpeed:30}),15,'left bank selects the left-turn pose after momentum builds');
assert.equal(flightPoseForMotion({flying:true,height:80,lateral:1,horizontalSpeed:30}),16,'right bank selects the right-turn pose after momentum builds');
assert.equal(flightPoseForMotion({flying:false,height:40,descendingMode:true}),22,'controlled landing holds the descent pose');
assert.equal(flightPoseForMotion({flying:false,height:0}),null,'the flight pose exits at ground contact');
assert.match(source,/flightPoseForMotion\(\{flying,height:flightHeight/,'grounded descent keeps its matching pose until touchdown');
assert.match(source,/if\(action==='takeoff'\)\{poseOverride=14/,'F takeoff starts in the upright hover pose');
assert.match(source,/action==='touchdown'\)\{poseOverride=21/,'touchdown gets a brief impact-absorption pose');
assert.match(source,/flightSpeedForInput\(inputStrength,hypersonicBoost,braking/,'flight throttle and air brakes use analog strength, including autopilot boost');
assert.match(source,/flightCruiseSpeed\s*=\s*2400,\s*autopilotTarget\s*=\s*null/,'flight speed is selectable and autopilot state is explicit');
assert.match(source,/if\(flying&&autopilotTarget\)/,'a selected map destination becomes an airborne autopilot route');
assert.match(source,/findLandingSpotAsync\(\{x:target\.x,z:target\.z,height:flightHeight,altitude:player\.position\.y,groundAt/,'autopilot checks the destination for a physically clear landing site');
assert.match(source,/if\(!landing\)feedback\(`AUTOPILOT STOPPED[^`]*NO CLEAR LANDING/,'autopilot refuses to land when no clear site exists');
assert.match(source,/player\.position\.x=landing\.x;player\.position\.z=landing\.z;[\s\S]{0,250}setFlight\('land'\)/,'autopilot enters a controlled landing only after finding a valid landing site');
console.log('PASS: analog air throttle, boost floor, air brake, ascent, directional, descent, landing and touchdown poses.');

const maneuvers=[
 [{horizontalSpeed:0},14],[{lateral:-1,horizontalSpeed:0},15],[{lateral:1,horizontalSpeed:0},16],
 [{gliding:true,horizontalSpeed:0},17],[{rising:true},18],[{diving:true},19],
 [{horizontalSpeed:75},20],[{braking:true,horizontalSpeed:0},21],[{descending:true},22]
];
for(const [controls,index] of maneuvers)assert.equal(flightPoseForMotion({flying:true,height:40,...controls}),index,`maneuver ${index} is reachable`);
assert.equal(flightPoseForMotion({flying:true,height:40,braking:true,rising:true,descending:true,diving:true}),21,'brake overrides stale simultaneous controls');
assert.equal(flightPoseForMotion({flying:true,height:6,boosting:true,horizontalSpeed:2}),14,'throttle hold does not force a fast flight posture at standstill');
console.log('PASS all nine flight maneuvers are reachable including zero-speed airbrake, strafe and glide');
