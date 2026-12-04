# Swarm audit checkpoint

The requested target is 1,000 flaws. This checkpoint confirms and fixes 28 defects.
This is a count of independently reproduced behavioral defects, not changed lines,
assertions, missing features, or a claim of 1,000 completed repairs.

## Confirmed repairs

1. Released hypersonic throttle retained excessive steering drift.
2. Low-FPS timestep clamps slowed player movement and acceleration.
3. Rejected damage still displayed hits and counted affected targets.
4. Multiple pointers on one movement control released each other.
5. Invalid quality preferences bypassed device fallback.
6. 250–999 ms frames were excluded from adaptive resolution.
7. Very slow devices could never collect the adaptation sample threshold.
8. Nonfinite viewport/DPR inputs produced invalid render dimensions.
9. FPS monitoring overcounted the baseline frame.
10. Invalid suppression strength increased heat or corrupted state.
11. Nonfinite fire durations prevented expiry.
12. Unsupported actions overflowed bounded action history.
13. Dead NPCs could witness, respond to, or become trapped in fires.
14. Emergency disposal leaked trapped occupants and responder reservations.
15. Tile-worker message decode errors stalled instead of recovering.
16. Failed decoder initialization poisoned subsequent retries.
17. Storage-estimate failures blocked supported city download preflight.
18. Offline audio range reads copied entire songs into memory.
19. Invalid lifecycle combat targets could receive attacks.
20. Duplicate target references could receive repeated damage.
21. Stale locks could inject absent targets.
22. Compound colliders failed muzzle-origin cover checks.
23. Non-unit rays produced incorrect broadphase queries.
24. Sprite I/O could block character selection indefinitely.
25. Sprite installation failures leaked decoded textures.
26. Disposed ground attachments prevented sharp texture rebinding on revisits.
27. A stalled terrain photograph blocked subsequent photos.
28. Terrain skirts descended to sea level rather than below local terrain.

## Measured changes

Flight release steering retained about 2,135.74 m/s of unwanted forward
motion after two seconds before the repair, versus 0.138 m/s afterward.
Eight-second travel distance varied less than 0.36 percent at 15–120 FPS.
The backdrop helper took 1,000.51 ms for 10,000 settled updates before
optimization versus 3.05 ms afterward with one loaded tile. These are
automated/helper measurements, not physical-device FPS results.

## Verification

The broad scan before final build ran 276 test files, with 232 passing and 44 failing.
The failures remain recorded below. Several use obsolete source regexes, missing
VM dependencies or unpacked build-output assumptions. They are not counted as
fixed gameplay defects. Focused regression suites cover each repair category.

No physical old-phone FPS/thermal measurement, comparative GTA 6 enjoyment
study, or full live browser playthrough was performed in this checkpoint.

## Broad-scan failures still requiring classification

- ability-intensity.mjs
- authored-landmarks.mjs
- building-art-library.mjs
- building-uniqueness.mjs
- car-hover-arrival.mjs
- character-aspect-quality.mjs
- character-selection-visuals.mjs
- city-photo-elevations.mjs
- control-upgrade.mjs
- emergency-production-assets.mjs
- game-mechanics.mjs
- holy-car-luxor.mjs
- home-frontage.mjs
- home-proxy-frontage.mjs
- jc-real-life-avatar.mjs
- landmark-surfaces.mjs
- landmark-visuals.mjs
- low-gpu.mjs
- luxor-variants.mjs
- mobile-weapon-controls.mjs
- neighborhood-home-styles.mjs
- night-window-runtime.mjs
- no-generic-building-skins.mjs
- npc-player-response.mjs
- overview-terrain.mjs
- packaged-aerials.mjs
- paused-render-budget.mjs
- permanent-city.mjs
- persistent-aerial-browser.mjs
- physical-building-materials.mjs
- pose-action-wiring.mjs
- production-minification.mjs
- satan-controls.mjs
- skin-distance-parity.mjs
- strip-always-lit.mjs
- strip-business-fictionalization.mjs
- strip-naip-tile-continuity.mjs
- super-speed.mjs
- vegas-authentic-coverage.mjs
- weapon-360-frames.mjs
- weapon-lock-wiring.mjs
- weapon-pose-fixes.mjs
- weapon-wheel-keyboard.mjs
- world-preload.mjs
