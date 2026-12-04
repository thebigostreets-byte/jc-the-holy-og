## 2026-10-27 full-Strip photographic material and coverage checkpoint

- Expanded authored source-aligned sites from17 to34 through Sahara/STRAT; corrected Bellagio/Cosmopolitan massing. Complete hyper-photorealism is not claimed; scope and outstanding requirements are in docs/strip-photoreal-status.json.
- Added 9.1537km continuous sourced boulevard with metric paving/curbs/lane joins, seven generated photographic textures, dielectric glazing and2,548 curved alpha-fronds. Texture prompts/provenance: assets/strip-photoreal-v1/asset-manifest.json.
- Bounded authored sun shadows (actual district26,456 shadow triangles across22 batches); fixed removed-caster invalidation and a reproduced capture-cooldown scheduling bug.
- GPU shader isolation and static full-district/road captures pass. Full production-engine camera observation remained too slow before the final capture-budget fix; production performance is unverified and remains active work. Static asphalt scale, lake/terrain contact and simplified details also remain.
- Production build and affected geometry/material/coverage/terrain/shadow/startup/checkpoint tests pass. Compressed portrait delivery frees~6.08MB without removing source originals. User requested publishing this checkpoint ASAP.

## 2026-10-26 authored Las Vegas release

- Continued interrupted rebuild in isolated E:/Codex/jc-vegas-publish-20261026; C: was full. Site identity and public audience are preserved.
- 17 named authored resort exteriors plus a Strip streetscape group replace mapped source/proxy geometry consistently at startup and through streaming, low GPU selection, and overview tile restoration. Models are approximate authored architecture, not surveyed reconstructions.
- Added spatially indexed solid volumes for rotated wings, podiums, curved towers, Luxor and Sphere; original invisible footprint walls no longer block traversal.
- Physical facade detail hides beyond 1.4 km on low GPU/mobile or 2.4 km on desktop; silhouettes remain. Shared geometry/material resources dispose once.
- Restored missing release menu/checkpoint assets to publication manifest. Production build validates five browser entry graphs, 3,590 asset sizes/hashes, gzip parity and minification.
- Focused collision, coverage, source LOD, overview restoration, city startup/preload, checkpoint, release quality and render lifecycle tests pass. Existing low-gpu crowd-budget source regex remains stale (expects72/120 while inherited runtime uses24/36); no full-suite pass is claimed.
- Browser QA reaches WebGL2 and playable city without runtime/HTTP errors. Valid aerial and street screenshots are in E:/Codex/jc-vegas-qa-20261026. Terrain imagery remains blurred at street scale; rendering/animation remain below AAA fidelity.

## 2026-10-18 mission and inventory-control expansion

- Added a fourth rotating JC rescue: collect a street FIRST AID kit, return to the marked injured resident, and use the kit within 18 m to finish the rescue. The objective uses the existing pickup inventory, rescue memory, reward and waypoint systems.
- Added a mobile MORE / USE ITEM control alongside keyboard J so touch players can complete inventory-based missions.
- The current build also includes sixteen distinct civilian/authority/angel/demon sprite identities in the bounded two-batch NPC renderer.
- Fixed release pruning so allowlisted asset directories retain their contents; added a regression fixture proving stale files are still removed. The rebuilt package retains the parking and master-material asset trees.
- Mission, pickup, mobile action, NPC identity/variety, gameplay regression and production build checks passed. A full 183-file sweep also found stale/source-dependent harness failures and an unavailable optional canvas package; gameplay-related failures are not represented as resolved. Browser playtesting remains outstanding.

## 2026-10-16 GTA-style witness and police chase playtest

- Simulated a witnessed assault, officer dispatch, player movement during pursuit, line-of-sight break, last-known-location search, cooldown escape and actor isolation. The test caught and fixed generic crime-scene tasks overriding police pursuit targets.
- Fatal violence now requires a living nearby witness to create a wanted response; a surviving victim can report a nonfatal assault. An isolated fatal attack no longer reports itself.
- Two-star incidents dispatch two nearby officers and hand off to closer responders as the player moves. The wanted response still caps at five stars, and the existing pursuit search and cooldown remain covered.
- Automated gameplay scenario and existing pursuit/law tests pass. A live controller playtest is not available in this environment. Realistic rigged human assets still await Fal reauthentication; current NPCs remain photoreal sprite atlases.
## 2026-10-16 witnessed crime and police pursuit

- Player assaults on civilian/authority NPCs now create a five-tier wanted response when the victim or another nearby person can witness the attack. Weapon use and repeated violence raise the level; the HUD shows police response stars.
- Nearby officers pursue while they can see JC, then search the last reported location. Breaking sight starts the cooldown; after the search expires, officers return to their normal activities. Other NPC actors do not trigger the player's wanted state.
- Added focused witnessed-crime, pursuit, witness-loss, cooldown and actor-isolation tests. All 21 NPC/law tests and the site build passed.
- NPC bodies are still photoreal directional sprite planes rather than true 3D human meshes. Fal character generation was unavailable because its connector requires reauthentication, so no 3D model claim is made. A live controller playtest remains outstanding.
## 2026-10-16 city surfaces and Strip facade completion

- Residential driveways now use the same building-use classifier as home-skin assignment, so all streamed buildings classified as residential are eligible rather than only homes that received one specific generated facade variant.
- Road centerline surfacing currently covers 1,095 of 1,225 city sections with 102,466 mapped paths. Parking data contains 2,874 lots across 510 sections and 199 garage footprints; surfaces follow streamed terrain sections.
- The first two southern Strip core sections, C15_R11 and C15_R12, now receive a dedicated asphalt finish. The existing Bellagio/Paris benchmark treatment remains on C15_R14.
- A new six-cell 3-by-2 facade atlas preserves the existing slot order: blue glass, classic limestone, Luxor pyramid, Parisian limestone, white-and-blue tower, and burgundy glass. The images are generated architectural skins for mapped footprints, not surveyed photos of the specific properties.
- Version 357 driveway coverage and version 358 southern Strip pavement deployed successfully.

## 2026-10-12 full-city section building skins

- The compact whole-city layer now skins all 32,998 representative buildings with a shared photographic surface atlas and transparent building cutouts derived from the supplied gold-lit resort reference. Low-rise homes, apartments, shops, towers and rooftops receive deterministic atlas selections.
- Four perpendicular facade cut planes share one InstancedMesh batch; 3D proxy boxes remain underneath. Detailed nearby sections still stream and hide both overview layers together. This adds two shared WebP textures and one bounded scene batch, not 32,998 scene objects.
- The full test suite, atlas alpha/package check and module build passed. Browser rendering and device frame performance were not measured in this environment.

## 2026-10-08 gameplay consequence and cast-feel pass

- The persistent Sin City hope/corruption balance now influences discretionary civilian routines: kind residents socialize more in hopeful periods, while less courageous residents seek home during severe corruption. Work shifts and immediate danger or miracle reactions retain priority; middle balance leaves normal profile-driven routines intact.
- Soul Corruption and Ruin Lives now validate a nearby civilian before consuming Grace or starting cooldowns. Valid casts retain their existing costs and effects; a miss is free and reports what the player needs to do.
- Added behavioral coverage for mood-driven routines, unchanged work and danger priorities, failed target-dependent casts, and successful cost/cooldown behavior. Rebuilt the deployable client and Worker; the full test and validation suite passed.
- Device-level input feel, frame rate, and WebGL visuals still require testing on target hardware.

## 2026-09-30 Beam Down impact

- Recovered the pushed road/identity source commit 36812e05 after workspace maintenance. That update had not yet been published; the live version remained 173.
- Beam Down now resolves immediately instead of entering the slow normal landing path. Reuses pooled beams with 1.35 m white core / 2 m golden shell and 180/300 ms lifetimes.
- Added actual local terrain and pavement mesh deformation: 12 m crater radius, 3.2 m maximum depth, UV-preserving adaptive subdivision and scorched vertex colors. Ground sampling follows the same depression, including already-cached samplers.
- Road JSON is now gzip-compressed for delivery. Aerial JPEGs are pre-sized to the existing 1024 px desktop renderer limit at quality 86; 1668 px originals remain in source-imagery. This keeps expanded publication under 256 MiB.
- Craters persist for the session and across tile reloads; oldest damage restores after four impacts on mobile or eight on desktop. Reloading the whole game resets them. No disk-persistent world destruction claim.
- Nearby souls repel, civilians treat the impact as dangerous, and up to two nearby buildings crumble. Existing impact sparks and shockwave rings are reused within current limits.
- Tested immediate landing from 250 m, finite deformed geometry, actual depth, photo UVs, grounding, bounded crater history/restoration, streamed-road cleanup, NPC reaction and all 43 power handlers. No device FPS or live WebGL visual verification.

## 2026-09-30 mapped paving and building identities

- Replaced five hand-positioned road strips with county centerline paving. Downloaded 91,396 records; 90,153 non-rail records contribute 102,466 clipped paths across 1,095 of the 1,225 map sections. Exclusions: 147 rail records, 1,096 outside/degenerate after projection/clipping.
- Runtime roads load alongside available building/terrain sections and unload with them. Three merged meshes at most per section: asphalt, sidewalks, center markings. Shared photographic aggregate texture; no per-road lights or individual pavement meshes.
- Added exact triangle sampling of the loaded inferred terrain grid. Player/NPC ground sampling and road paving use terrain surfaces instead of nearby building foundations where available.
- County hotel/convention/tourism points matched inside actual source roof triangles: 131 building names/addresses applied, 111 records left unmatched. Names may be historical; source update dates are visible in the building selector. Do not describe these as current verified businesses or every real-world building identified.
- Added stable per-building color/spacing signatures and landmark-specific generated palettes. Saved building paint still takes precedence. Existing source geometry is not reconstructed into surveyed landmark architecture.
- Roads are centerline-based approximations, not surveyed pavement boundaries or grade-separated bridge decks. Road data covers the full map but runtime detail remains limited to available streamed terrain sections.
- Verified road clipping, all numeric geometry, triangle elevations, winding, late-download disposal, real 616-building parsing, materials, gameplay and performance guards. Browser visual/GPU verification remains unavailable.

## 2026-09-30 physical building surfaces

- Added shared 512 px photographic material cells for painted stucco, concrete, brick, sandstone, roofing aggregate, and painted metal. Runtime atlas: facades/physical-materials-v1.webp (543 KB).
- Built-in image generation prompt: square 3-by-2 atlas, top row off-white painted stucco / gray poured concrete / red-brown brick, bottom row sandstone / dark roof aggregate / blue-gray painted metal; orthographic albedo closeups, neutral diffuse light, no labels, borders or objects. Generated texture appearance is fictional, not a survey of actual property finishes.
- Assign walls by building height and stable building ID. Windowed facades remain on all medium/tall buildings and most small buildings; paint and architectural textures use metre-based projection, including diagonal walls.
- Preserve aerial roof colors and UVs. Desktop adds shared aggregate bump detail using a separate metre-based UV channel; mobile omits this extra shading work.
- Gameplay theme no longer overwrites physical building materials or saved paint. Redemption retains the material and uses a subtle warm emissive effect.
- Tested deterministic assignments, fallback texture counts, diagonal scale, saved paint/reset, redemption, real 616-building mobile/desktop fixture, material isolation, impostor captures, performance guardrails and all 43 ability handlers.
- Atlas inspected directly. Browser/GPU visual playtesting and device FPS remain unverified.

## 2026-09-30 predictive streaming

- Added velocity-based tile look-ahead with a 120 m/s prediction clamp. One speculative request warms the next tile before crossing its boundary.
- Raw decoded prefetch data is bounded to 8 MB / 2 entries on mobile and 24 MB / 4 entries on desktop, consumed on demand, and shared with pending demand requests. Folder changes reject stale cache results.
- Data Saver and slow 2G connections skip speculative downloads. Live city mesh counts remain unchanged.
- Building image captures defer when frame time exceeds 22 ms, while existing captures and original meshes remain usable.
- Tests cover direction prediction, memory caps, eviction, duplicate requests, retries, stale results and frame-budget gating. No measured device-FPS improvement is claimed.

## 2026-09-30 function and repository audit

- Peaceful miracles produce awe rather than fear; dangerous miracles trigger civilians fleeing and authorities responding. NPCs retain the latest event for dialogue context.
- NPC movement now samples terrain under its feet, slides along obstructions and replans blocked routes during active reactions. Blocked characters use stationary poses.
- Slow Time and Stasis affect NPC movement and debris physics. Opening the power wheel or chat pauses debris. Player movement remains independent.
- Every one of the 43 cast handlers is exercised with a valid target in the behavioral regression harness; conversation cancellation, quota reporting, movement, flight, camera, and effect cleanup checks pass.
- GitHub reproduction uses complete text source plus a checksum manifest and asset hydration command. The local preview points at the production client directory. This closes the previously missing source module gap without committing credentials.
- Real-device FPS and browser visual verification remain unmeasured.

## 2026-09-30 gameplay repair

- Fixed DROP ending flight before ground contact, hover resetting airborne altitude, and Sonic Boom toggling boost off.
- Fixed teleport selection null state and mobile/keyboard destination confirmation.
- Failed targeted casts keep grace and cooldowns; REBUILD finds collapsed buildings.
- Added a shared transient-effect manager with mobile caps: 18 rings, 8 beams, 6 sprites; rain uses one instanced draw call. Effects expire by elapsed time and clear on restart/editor exit.
- New powers use existing verified art assets instead of requesting missing image URLs.
- Behavior tests cover teleport selection, failed casts, cooldowns, capped destruction, effect cleanup, and flight state. Existing controls, camera, poses, NPC, mobile asset, and Worker checks passed. iPhone FPS remains unmeasured.

# JC durable checkpoint

## September 28: runtime and load pressure

- Started from the deployed v156 source `a8494c29f66fe892083189dbcec2ef58dd755ef3`.
- Miracle textures now load on first use, are resized to 512 px, and use an eight-texture LRU cap. Startup no longer waits on all 39 miracle images. Shared gameplay textures are bounded to 512 px; map GLB textures to 1024 desktop / 512 mobile.
- GLB attribute decoding now copies contiguous accessor blocks instead of running a DataView call per vertex component. On local `C15_R14` (3.59 MB, 3,074 accessors, 632,020 components), the decoder measured 2.7 ms versus 17.6 ms for the former component loop (6.4× for accessor decoding alone). Full tile parsing/texture decode still has separate costs.
- JC caches terrain height queries on an 8 m grid with a 512-entry LRU, and checks nearby collision cells instead of scanning all loaded buildings for fallback height or clear landing tests. Destroyed buildings leave the collision grid.
- Tile streaming evicts obsolete tiles as replacements arrive, limiting a nine-tile region to at most ten loaded tiles during replacement. The building chooser builds its large option list only when focused.
- Distant building impostors use 8 × 192 px atlases on desktop and 4 × 128 px on mobile, reducing color and depth target allocation. Frame adaptation now lowers detail below ~45 FPS and raises it only above ~57 FPS.
- Regression coverage: real 616-building / 1,223-mesh mobile startup fixture, GLB packed/strided decoding, bounded height cache, destruction collision removal, near tile-edge collision, camera/gait, building atlas, lightweight gameplay, dialogue and worker checks.
- Browser WebGL visual playtest is still unavailable in this environment; source checks and fixture tests do not prove that every device runs glitch-free. Recheck on target phone/desktop after deployment.

## September 28: walking and fixed rear camera

- Recovered v155 source (9298d7bccabdd2b81ac1778ab900b954b8372b8b) after workspace maintenance removed unfinished edits.
- Runtime atlas is WebP with alpha to stay within the host's expanded deployment size limit; the original PNG remains in source.
- Inspected old walk frames 23–30: same leg remained forward throughout. Replaced locomotion with transparent rear-view sheet at character-art/jc-rear-walk-v1.png, recovered from the generated image already saved in the conversation.
- Built-in image generation prompt: realistic man with shoulder-length brown hair, white hoodie/joggers/high-top shoes; transparent 4×2 atlas; fixed full back view; eight sequential left-contact, passing, right-contact and passing phases; opposing arm swing; no extra limbs, floor or labels. Runtime crops and aligns cells in rear-walk.js. Original sheet preserved.
- Walk and sprint use this rear-facing cycle at bounded cadences. Sprint currently accelerates the walking cycle; it is not a newly authored distinct running animation. Idle uses a close-foot rear frame. Flight/miracle art remains unchanged and lacks matching rear views.
- Camera stays 9 units behind heading, 5.3 units above player origin, FOV 62. No velocity look-ahead, vertical orbit, follow lag or flight zoom changes. Horizontal drag/right stick steers heading. Walls may shorten camera distance.
- Disabled editor OrbitControls updates during play so editor damping cannot alter the fixed gameplay camera.
- Build, gait/camera regression checks at 20–120 FPS, and lightweight rendering/movement/chat/power smoke checks passed. Artwork inspected; live WebGL visual playtest remains unverified because the available browser could not initialize WebGL. Do not claim a fully rigged or photorealistic character.

Production baseline before the walking update: v155, source 9298d7bccabdd2b81ac1778ab900b954b8372b8b.

## Current request

Upgrade the main JC site toward photoreal visuals while keeping startup and play practical: real mirrors, neon, 3D buildings and skins. “Better than GTA 6” is the user's quality target, not a verified comparison. Preserve gameplay and the existing public audience.

## 2026-10-09 — mouse presets and weapon mode
- Left and right click activate presets 1 and 2 in ability mode. The scroll wheel cycles the ability mapped to the most recently activated preset; middle click toggles weapon mode.
- In weapon mode, right click locks the nearest opposing faction NPC and advances to the next nearest on each repeat. A projected HUD marker shows the locked target; left click fires at it. JC uses a collected sidearm; Satan uses the Soul-Taker .44.
- Preserved touch gestures, gamepad, keyboard, teleport aiming, and drag-to-look. Added helper and pickup-selection regression tests.
- Build and unit tests pass; live browser/WebGL playtest remains unverified.

## 2026-10-09 — low-device frame stability
- Enforced the profile's resolution ceiling after renderer startup and across adaptive scaling, preventing high-DPI displays from undoing the pixel budget.
- Connected the device-selected render interval to the city renderer, skipped rendering while the tab is hidden, and reset the pacing clock on return.
- Cancelled stale GLB parsing after route changes, fixed same-tile retries after a cancelled prefetch, throttled nearest-prayer scans with immediate invalidation, and reused the NPC combat matrix helper.
- Added frame pacing, pixel-budget, streaming-cancellation, and prayer-cache regressions. Automated suites pass; device-specific live profiling remains unverified.

## Buildings

- building-impostors.js captures eight compass views and one roof view from each eligible building's current geometry/materials.
- Full geometry remains near the camera, during intermediate overhead flight angles, in the editor, after material/transform changes, and during destruction.
- Budget: six 128px-per-view atlases on mobile; twelve 256px-per-view atlases on desktop. One capture per frame.
- Existing generated facade images are reused. These are not newly photographed or measured landmark facades.
- buildingViews=off in the URL disables the cache for comparison.
- window.studio.buildingViews.stats() exposes capture readiness and approximate color-texture memory.

## Still unfinished

- JC is image-based; current animation images are not nine matched directional views for every action.
- Realistic rigged JC generation was not submitted: connected Fal account rejected upload due to balance_exhausted (403). Do not retry or switch accounts to bypass this.
- Local browser download failed (truncated archive from CDN). Do not claim visual verification based solely on unit tests or deployment success.
- NPC backend: previous session found OpenAI keys exhausted and no Groq key. No working AI dialogue claim until a provider succeeds live.

## Work preservation

Keep changes in the Sites source repository. Scratch can be pruned; recover the checkout through Sites. Never embed credentials in this file or source.

## 2026-09-28 — rear pose and photographic facade pass
- Added rear running sheet (8 frames) and rear flight sheet (9 states); separate run frames are no longer overwritten by walking. Existing pose assets retained. Flight source rectangles account for generated nonuniform row spacing.
- Shared four photographic facade textures across loaded source building geometry; nine-angle distant impostors retain near geometry/collision/destruction. Generated facade appearance is not a surveyed facade reconstruction.
- Start with one Strip tile; stream neighbors after initial readiness. Removed disposable WebGL preflight context; actual renderer initialization decides graphics support. City fetches retry once with bounded timeouts; optional textures time out to existing fallback.
- Fixed rear camera and wall protection verified by existing rear-camera test. Control, GLB fixture (616 buildings/1,223 meshes), impostor, lightweight gameplay and Worker tests passed.
- Full GPU visual verification remains unavailable in the test browser; WebGL-unavailable fallback remains necessary. No zero-error or full-city photorealism certification.

## 2026-10-10 — Strip-first startup (release candidate v306)
- Removed the automatic 1,225-tile download from game readiness. The first playable scene now waits for C15_R14 only; nearby detail continues streaming. The editor offers an explicit whole-city tile cache action.
- Preserved full-city cache progress and failure recovery for the explicit action.
- Build and 101 test files pass, including the real 616-building Strip GLB fixture, module graph and startup regression. Browser GPU/device playtest remains unverified in this environment; no visual photorealism claim.

## 2026-10-15 ? photographic surfaces and occupied night windows
- Strip photo facades now emit through window masks only after dark; explicit zero glow is respected. Removed all-day whole-facade emission.
- Authored resort windows use brighter nighttime interiors with varied warm/neutral lamps; masonry and metal fittings remain non-emissive. Existing Luxor and skyline lights preserved.
- Shared resort surface maps resolve at 512px on desktop, retain 256px low-memory mode, and use correct metric normal relief.
- Runtime lighting, mask generation, resort geometry/neon, glass, anchoring, and cache regression checks passed. Browser verification and publication results are recorded in the release handoff.
- This improves photographic materials and lighting; it does not certify full-city photorealism.

## 2026-10-19 — reflection integrity, real neon spill, device surface budgets
- Live city reflections alternate two cube targets and publish only after all six faces finish. The current scene never samples the cube target being written. Materials restore their prior environment when they leave the reflective set or the system is disposed.
- Camera-correct entrance mirrors and cube probes share one additional scene-render slot per frame. Capture CPU cost sets a bounded cooldown; captures wait 1.5 seconds after setup to prioritize first city frames. This is CPU scheduling, not a GPU frame-time guarantee.
- Real inverse-square neon lights follow the authored doorway fittings. Fixed pools: one on low-GPU, two on other mobile, four on desktop. No shadow maps; hidden, destroyed, distant and daylight sources turn off. Six-sided tubes remain merged into each resort's existing neon draw.
- Authored glass/stone/bronze/neon material recipes bypass generic casino polishing. Pane roughness-map surfaces retain live scene reflections after their detail atlas loads.
- Shared physical crops and individual facade crops now follow the same 256px constrained-device / 512px desktop selection. Affected constrained crops have one quarter the texels. No new image downloads.
- Behavioral tests cover capture swaps/no feedback, state restoration, capture scheduling, actual resort light source transforms, day/night/destruction/distance, material preservation, texture crop sizes, existing real-GLB near/far skin parity and mobile parsing.
- The old performance guardrail expected a 24ms mobile cadence while the checked-in renderer already uses 33ms. Replaced the stale string expectation with execution of the actual cadence assignment for desktop, mobile and low-GPU inputs.
- Live GPU rendering, target-device loading/FPS and visual comparison remain unverified in this environment. No “photoreal” or “better than GTA 6” certification.

## 2026-11-12 — Chunk 1 candidate: loading recovery and CPU startup
- Shared photographic image lifecycle bounds active requests to two on constrained devices and four on desktop, retries one image error, evicts rejected promises, detaches expired handlers, and disposes partially allocated textures. Existing 5/8-second total deadlines include queue waiting so an offline backlog cannot multiply startup delays. Material pixels, facade grids, geometry and controls remain unchanged.
- CPU/Canvas2D traffic skips GPU shader preparation that previously blocked startup with `renderer.getViewport is not a function`; traffic simulation remains active.
- Restored the missing local preview asset middleware. Updated three stale test fixtures/wiring checks to use the current parser and flight-control dependencies.
- Production build passes: 7,136 asset hashes, five entry points, 195 dependency links. 28 of 33 focused suites pass. All six wider failures also reproduce in an untouched checkout of the base commit; they remain unresolved, not waived. Full evidence is in `.openai/chunk-1-validation.json`.
- Browser reached character selection and JC gameplay in CPU fallback, but rendered city geometry remains incomplete. GPU quality, physical-device FPS and high-speed flight remain unverified.
- RELEASE BLOCKED: save this candidate, do not deploy. Next chunk must resolve city visibility and residency/shard/cache release checks before publication. This is not an AAA release certification.

## 2026-11-12 — Chunk 2: compact HUD and rendering budgets
- Default HUD is compact on desktop and phone. INFO + opens secondary information; Escape first closes that view. Radar, Grace, selected power, a short mission prompt and contextual controls remain accessible. Phone actions retain both joysticks.
- At 1363x936, the selected information-panel rectangles totalled 49,624 px² compact versus 195,025 px² expanded (74.6% reduction); this is not a measure of the entire HUD or an FPS result. A 390x844 phone iframe showed no horizontal document overflow and its information toggle worked.
- CPU rendering schedules scene roots fairly, rejects offscreen meshes before drawing admission, bounds terrain preparation, and preserves source terrain/collision buffers while sampling a coarse grid at actual source heights. Fixed global drawing limits remain.
- Detailed proxies now respect 12/32/90 constrained/mobile/desktop residency limits; whole-city LOD remains. Corrected the viewpoint's source road ID from absent 81745 to present 81720; its exact coordinate is unchanged.
- All 35 selected regression files and Worker routing/dialogue validators passed. Production build verifies 7,136 asset hashes and five entry graphs. Shard tests use deterministic transport fixtures, not live provider requests.
- The original STRAT OSM audit JSON was missing. The geometry regression now explicitly checks the size and centroid envelope recorded in existing source comments; it does not claim independent survey verification.
- GPU visual quality, physical-device FPS and complete high-speed city traversal remain unverified. CPU mode is coarse fallback rendering, not photoreal rendering.
- Native saved-version/deployment results determine publication status; do not infer publication from this source report.

## 2026-11-12 — Chunk 3: flight streaming can replace obsolete work
- Flight retargets an active load only after leaving its pinned area. The existing serialized pipeline cancels obsolete transport, rejects stale decoding/attachment, and keeps prior geometry until the new district attaches. Superseded cancellation no longer overwrites status. Existing retry backoff, duplicate protection, full-world mode, autopilot and landing preparation remain.
- CPU/software paths skip GPU shader preparation; real GPU paths retain four-child batches against scene lights. A 616-child fixture uses 154 GPU compile/yield calls and zero CPU calls/yields. This is a deterministic work-count comparison, not a device FPS measurement.
- Actual streamingTick/loadArea integration verifies a deliberately unresolved old request is aborted before the new district completes, with no stale parse or duplicate load and safe geometry replacement.
- All 40 selected suites, the production build (7,136 asset hashes and five entry graphs) and Worker routing/dialogue validators pass. Legacy crash-recovery fixture now supplies current real lighting/work-budget dependencies.
- Managed Chrome CPU playtest observed takeoff, HYPERFLIGHT, travel from a 35 m to about 1,167 m mission distance, braking to 0 km/h, and C15_R15 loaded with one detailed tile / 439 editable features. The compact HUD remains.
- CPU geometry and flight-pose rendering remain rough. GPU quality, physical Android/Safari FPS and a complete uninterrupted hypersonic route are not certified. Native deployment status determines publication.

## Chunk 4 — 2026-11-13 — reject visibly defective JC reference atlases

- Reviewed all four v5 atlas images: clipped silhouettes, neighboring limbs and backdrop contamination are already present in source pixels. Added explicit runtime rejection metadata and a pre-image-load validation gate; retained all source images.
- Existing photographic rear animation sheets, masked front sheets and articulated fallback now remain in control. Satan loading is unchanged.
- 46/46 selected suites passed, including new rejection/fallback/normal-faction loader checks; build verified 7,136 asset hashes and five entry graphs/195 links; Worker checks passed. Two old asset checks now target the live files/identity roster.
- Browser QA on rebuilt production bytes verified JC takeoff/boost/braking input and a complete flight silhouette with compact HUD. Evidence: `.openai/evidence/chunk4-flight-cpu.jpg`. Four rejected image loads avoid 2,639,892 source bytes in the loader fixture. No FPS claim.
- CPU city geometry remains visibly rough/incomplete; cache-put abort fallback was observed. GPU, Android/Safari and full-route performance remain unverified. Native deployment result determines publication.

## Chunk 5 — 2026-11-13 — CPU city draw scheduling and ground depth

- Reproduced source-index roof-batch starvation with a test that fails on v458. CPU now inspects instance bounds fairly (12,000 max/frame), retains nearby references while scanning larger batches, and schedules visible nearby instances across scene roots. Dense mesh submissions cap at 256 triangles; overall 6,000 triangles/1,200 drawn instances are unchanged.
- Kept sprites submitted at geometry exhaustion, corrected painter sorting to linear camera depth, and retained render-order hints. Source scene matrices/terrain buffers/collision logic are unchanged.
- 47/47 selected suites pass. Production build verifies 7,136 asset hashes and five browser entry graphs/195 links. Worker route/origin/forwarding fixtures pass.
- Reviewed final built bytes in managed Chrome CPU mode at 6 m hover. Nearby block walls now appear in place of the baseline roof streaks, with JC and compact HUD visible. Paired screenshots/raw single-frame stats are in `.openai/evidence/chunk5-*`. Plain materials, incomplete distant detail and painter artifacts remain. Brief black transition immediately after entering play settled without reload; duration and physical-device/GPU FPS are unverified.
- See `.openai/chunk-5-validation.json` for tests and limitations. Native publication status determines deployed release.

## Chunk 8 — demanded tile preempts speculative download

- Objective: let the current/landing district take priority even when already queued for prefetch.
- Root cause: enqueue's existing-entry branch promoted warm requests to demand but returned before the preemption used for newly requested demand.
- Implementation: shared preemptSpeculation runs for both promotion and insertion, skips cancelled and already-started demand entries, retains transport concurrency limits and deduplication.
- Files: predictive-streaming.js; tests/buffer-demand-priority.mjs.
- Validation: demand promotion regression blocks one speculative transport, queues the landing tile, then demands it; the old signal aborts immediately, landing uses one transport and all pending/active/queued counters settle to zero. Predictive-streaming and actual flight/loadArea retarget tests passed.
- Performance: demonstrated elimination of the unrelated transport dependency in the deterministic scheduler fixture. No device FPS or network latency benchmark claimed.
- Status: code and focused checks complete; production build and deployment tracked by release tools.
- Next priority: measure actual flight frame spikes and visible district coverage in browser/device play.

## 2026-12-03 — Airport movement-area map detail

- Added OpenStreetMap-mapped taxiway centerline paths and apron polygons to the existing airport tile `C17_R11` only. The tile remains the same 1 km section inside the unchanged 35 × 35 km source map and 96-section playable release.
- Prepared data contains 35 clipped taxiway paths and 3 apron polygons from the dated Nevada Geofabrik extract, projected to EPSG:32611. Each source OSM ID is retained. Mapped widths are used when present; otherwise a clearly documented 23 m visual width estimate is applied.
- Taxiway asphalt, center stripes and apron surfaces follow the shipped airport terrain sampler, and geometry clips to both the C17_R11 tile bounds and the active playable corridor. Taxiway/apron ground sampling follows the same terrain surface.
- Files: `airport-world.js`, `data/airport-movement-area-v1.js`, `scripts/prepare-airport-movement.mjs`, `scripts/public-assets.json`, `tests/airport-movement-area.mjs`.
- Validation: the focused airport movement-area test passes, including OSM ID retention, render mesh presence, terrain sampling, and exact tile/corridor clipping. Production build passes with all five browser entry-point graphs, 218 dependency links and 8,037 offline asset checks.
- Limits: this update covers mapped movement-area features in one tile, not the complete airport, current terminal building footprints, all taxiway signs, surveyed pavement widths, or independently verified airside access boundaries.
