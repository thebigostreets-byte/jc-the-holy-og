# Bellagio–Paris visual pass — verification record

## Source and release state

Base: repository HEAD `6fae482c21e54668fab4ea1292e96f6382491172` (saved v309).
Live production at task start: v306, `24e573f3b19864667c2d7c32f9fb59ae65bc6cd9`.
The v306-to-HEAD changes were inspected before editing. This pass retains HEAD's weapon, possession, conversation and animation systems.
Production is intentionally unchanged: the user's publishing condition requires runtime testing, and the supported preview browser is unavailable in this managed environment.

## Implemented

- Bellagio/Paris facade glass and stone use a shared photo-derived roughness classifier in detailed and distant rendering. This is an approximation, not scanned PBR data.
- Hero facade windows use the existing emission mask and stop emitting in day mode; a failed mask no longer lights the whole wall.
- Eiffel Tower legs now follow seven connected tapered segments per leg and meet the existing lattice rings. The existing 128-instance ceiling remains enforced.
- The shared corridor tile's road clearcoat now uses the existing roughness and normal maps, including textures arriving after tile creation. Asphalt is nonmetallic.
- Bellagio water uses one deterministic 64×64 linear normal map (16 KiB before mipmaps), animated offsets, water IOR and opaque rendering. Existing water geometry, jet animation and gameplay collision are retained.
- Changed runtime entry/import URLs use a new cache revision. `map.html.gz` is regenerated from the same HTML. This does not purge anyone's browser storage.

## Verified

- `npm run build`: passed. Four browser entry points / 109 dependency links resolve.
- All 107 `tests/*.mjs` scripts: passed in 26.58 seconds on Linux / Node 24.19.0. This duration is test execution time, not gameplay performance.
- New benchmark tests: source anchor metadata, connected tower segments, instance ceiling, finite transforms, collision metadata preservation, near/far material classifier agreement, day/night and missing-mask behavior, periodic normal texture encoding, public asset inclusion, compressed HTML equivalence.
- Three existing tests were updated for the intentionally revised shader cache keys and reduced benchmark emission expression; their other checks remain in place.
- `git diff --check`: passed.
- Changed runtime files match `dist/client` byte-for-byte. Weapon props, character poses, NPC implementation and conversation files are unchanged from base HEAD.

## Unverified and remaining defects

- No desktop/mobile gameplay run, GPU shader compilation, screenshot comparison, FPS, frame-time, GPU-memory or device thermal measurement. There is no supported preview browser available; no substitute browser was installed.
- The supplied 1536×864 Vegas reference was inspected as an art-direction target. No generated artwork is presented as an updated game screenshot.
- The actual named GIS footprints are 23.22 m (Bellagio) and 19.58 m (Paris): low-rise components. Complete resort towers, roof architecture and every component's identity still require verified footprint matching and modeling.
- Distant buildings retain simplified proxy silhouettes; no full photorealistic reconstruction is claimed.
- Reflections use the existing environment map. There are no newly implemented scene-captured road reflections.
- NPC appearance was not rebuilt in this visual pass.

## Required release check

On a supported browser, run the saved build at the corridor in day/night on desktop and mobile; verify GPU shader logs, load completion, weapons, movement, collisions, fountain animation and LOD transitions. Capture a comparable view and measure frame time before deploying this saved version.
