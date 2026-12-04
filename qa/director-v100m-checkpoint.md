# JC director checkpoint — 2026-11-14

Requested design targets (not measured quality scores): fun 100, flight 90,
combat 95, NPC intelligence 95, chaos 75, realism 85, mission unpredictability 90,
performance priority 100. Preserve the current architecture and assets.

This checkpoint implements Priority 1 loading/download reliability:

- Download preflight reads file metadata instead of assembling segmented assets.
- Preflight yields in bounded batches and can be paused before downloading.
- Online application code is requested before any offline storage access.
- Offline code remains available on network failure or unsuccessful HTTP response.
- Unavailable storage no longer blocks online code or uncached asset requests.
- Manifest revisions must be 64 lowercase hexadecimal characters.
- A successful completed download clears obsolete error state.

Observed automated evidence:

- A 3-MiB segmented download preflight performs zero payload reads.
- Online service-worker code route performs zero storage reads.
- Real UI handler pauses during preflight and re-enables resume without downloading.
- Checksum validation, corrupt-file repair, bounded concurrency, quota errors,
  OPFS storage, segmented storage and offline routing pass.
- Production build validates 7,139 asset sizes/hashes and all 1,225 detailed tiles.
- Flight-state, landing-control, input-latency, city-road-coverage, unavailable
  storage, frame-work and render lifecycle regression checks pass.

Limits: these checks are not desktop/mobile FPS measurements, a complete download
on an iPhone, or validation of all director systems. No gameplay quality score is
assigned. The full specification remains the long-term direction. Next priorities
remain observable street completeness, device download reliability, flight/camera
playtesting, then combat reactions and persistent consequences.

## Next control checkpoint

Reproduced before fixing: simultaneous ascent/descent produced -24 m/s at
100 m clearance and cleared lateral velocity. A neutral-direction throttle hold
was not treated as manual input during autopilot.

Fixed: opposing vertical inputs hold altitude, preserve horizontal steering and
cancel dive/glide; only an exclusive descent resets throttle. Throttle and all
explicit vertical commands take over autopilot, cancel pending landing work, and
apply held forward thrust in the same frame. Braking remains immediate.

Verified: actual movement and autopilot code paths, both character rigs, and
existing 30/60/120 Hz flight simulation tests. Simulation rates are test inputs,
not measured device frame rates.

Visual playtest exposed a CPU fallback defect: each NPC displayed the complete
identity atlas. The Canvas renderer now reproduces the per-instance atlas UV
selection used by the GPU shader. Regression coverage renders two distinct
instances, verifies each samples its own 100×100 cell in a 400×400 atlas, and
checks source UVs, shared texture state and triangle budgets remain unchanged.
Browser control checks observed opposing altitude inputs hold at 6 m and braking
return the HUD to 0 km/h. These observations are not latency or FPS measurements.
The visual recheck also exposed opaque white backing on alpha-tested NPC
materials in CPU mode. Software rendering now preserves their image alpha
instead of filling a solid quad; the regression test uses the real alphaTest
material configuration and asserts zero opaque backing fills.

## Screenshot flight posture checkpoint

The submitted screenshot showed a broad flight arm spread and the CRUISE HUD
label. Source inspection confirmed JC's fast-flight pose explicitly forced a
shoulder-height T-pose, while the label used altitude below/above 9 m to choose
HOVER/CRUISE. Neither reflected the requested relaxed hover / streamlined flight.

JC now has relaxed hover/ascent arms and a narrow, straight-arm forward reach
in fast flight. Existing bank, glide and brake poses remain distinct. The HUD
labels the selected motion pose: hover at any altitude, cruise at low altitude,
and explicit ascent/descent/strafe/glide/dive states. Rig geometry, movement-label,
30/60/120 Hz simulation, weapon aiming and pose wiring checks pass. This is not
a claim about the speed or active controls at the moment of the screenshot.

## Pause and focus rendering checkpoint

Investigation of the live-browser slowdown found a reproducible inefficiency:
release pause/blur stopped player simulation but the city renderer continued at
its normal cadence, including reflections and other visual updates.

The city loop now uses a 250 ms rendering interval while release-paused or
unfocused, skips visual/capture updates while suspended, overrides stale world
scale, and resumes immediately when the frame interval changes. Photo mode keeps
normal camera/render cadence with frozen city effects. Timing samples explicitly
identify paused/photo frames so intentional throttling is visible in reports.

Actual render-loop tests over synthetic one-second callback sequences observed
63 active render calls versus 4 paused calls, zero paused visual updates, 63 photo
render calls, and immediate resume. These are invocation counts under controlled
inputs, not device FPS. This removes unnecessary background load; it does not
establish the sole cause of the prior browser freeze or verify every hardware
profile.
Cloud preview UI validation passed: pause menu opens, photo mode enters/exits,
resume returns to gameplay, and flight/throttle/brake remain usable after resume.
The HUD reported 0 km/h at 6 m after braking. The earlier connected-browser freeze
has not been retested on that device; no active-play FPS improvement is claimed.

## CPU street continuity checkpoint

A real Canvas-renderer regression scene reproduced the road tearing: an
underlying terrain triangle painted over a long road crossing the same screen
pixel, despite sitting below the road in world coordinates. Sorting by mean
triangle depth cannot reproduce a depth buffer for intersecting ground layers.

The CPU renderer now paints terrain before pavement and retains actors/buildings
above those ground layers. Persistent streets and streamed roadway cells share
that rule. Geometry, collision data and frame budgets are unchanged. Tests cover
the overlapping terrain/road pixel, both persistent and streamed road tags, and
an actor standing on the road. The reproduction still visits exactly three road/
terrain triangles. Existing CPU budget, texture, NPC atlas, actor and world-view
checks pass. This fixes software painter-order holes; it does not establish that
all GPU tile-streaming defects or all software occlusion limitations are solved.
The preview diagnostics exposed a second overlap: permanent fallback street
triangles could paint above detailed mapped asphalt. Four explicit software
layers now keep terrain below fallback streets, detailed pavement above both,
and people/buildings above all ground surfaces. The regression scene includes a
near fallback triangle crossing a detailed road and verifies detailed pavement
wins that pixel. Live diagnostics still show strict rendering-budget limits, so
this checkpoint does not claim complete nearby/distant detail coverage.
