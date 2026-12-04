# JC The Holy OG

Play: https://jc-the-holy-og.ill5299.chatgpt.site/map?play=1

## Restore and build

The source modules, build scripts and tests are in this repository. Large game assets are restored from the public release using the checked SHA-256 asset manifest; credentials are not needed.

```sh
npm run hydrate
npm run build
npm run verify:assets
```

For local preview, run `npm ci`, then `npm run dev`. The preview serves `dist/client`; use `/map?play=1` to play. NPC dialogue needs the published Worker endpoint and is not simulated by the static local preview.

## Windows desktop launcher

Run `SETUP-ELECTRON.cmd` once, then `LAUNCH-GAME.cmd` to open the current published game in its own desktop window. To build a Windows installer, run `npm run desktop:pack`; the installer is written to `release/`.

`npm run hydrate` downloads missing or changed assets with four parallel requests and verifies each checksum before saving. Existing matching files are reused. If the hosted assets no longer match this checkout, the command reports a checksum error rather than overwriting them.

Production publishing uses Sites and the project ID in `.openai/hosting.json`. API credentials stay in hosted secrets, outside source control. The published game and repository must use the same asset manifest.

## Gameplay checks

```sh
node tests/gameplay-regressions.mjs
node tests/flight-state.mjs
node tests/control-upgrade.mjs
node tests/npc-motion.mjs
node tests/performance-guardrails.mjs
node scripts/validate-dialogue.mjs
node scripts/validate-worker.mjs
```

Checks cover flight, teleport selection, blocked casts, cooldowns, bounded effects, NPC movement and dialogue request cancellation. Device FPS and visual quality still require testing on real hardware.

## Mapped streets and destination identities

Road centerlines: [Clark County GISMO Streets](https://maps.clarkcountynv.gov/arcgis/rest/services/GISMO/scl_halo/MapServer/3), retrieved 2026-09-30. The packaged network contains 90,153 non-rail road records clipped into 1,225 section files, of which 1,095 contain roads. Widths, markings and sidewalks are gameplay approximations; centerlines do not supply surveyed bridge elevations. Runtime roads stream with available terrain sections, with three batched surfaces at most per section.

Mapped pavement and sidewalks: [Clark County GISMO Pavement, pwPavement](https://maps.clarkcountynv.gov/arcgis/rest/services/GISMO/Pavement/MapServer/2) and [pwConcrete](https://maps.clarkcountynv.gov/arcgis/rest/services/GISMO/Pavement/MapServer/1). Exact recorded pavement footprints and domain-coded sidewalk widths are clipped to the playable grid and streamed per section. Available aerial tiles are texture-mapped onto the street surfaces, with measured pavement and sidewalk boundaries laid over the centerline fallback where inventoried. The latest pavement export contains 25,059 source records in 633 tiles; the sidewalk inventory represents 31,184 mapped sidewalk features in 554 tiles. Elsewhere the centerline-based road shape and width remain a fallback. County records are reference data and do not guarantee current or survey-grade conditions. Palos Verdes St pavement sections use the county's recorded 18–23 ft widths rather than the former generic local-road width.

Destination source records: [Clark County HotelConvTour](https://maps.clarkcountynv.gov/arcgis/rest/services/GISMO/PointOfInterest/MapServer/3). 131 records are associated only where the county point lies within a 2014 source roof footprint; 111 records remain unmatched. Source names, addresses and record dates remain in the packaged metadata. Runtime venue labels are intentionally fictionalized by `vegas-resort-profiles.js`; they do not identify current businesses. Architectural colors, replacement models and textures are game art, not surveyed replicas.

World coverage means all 1,225 sections and 535,375 source features are available. Multiple source features can belong to one physical building or property. The 2014 geometry, imagery snapshots and later authored additions do not establish a complete reconstruction of present-day Las Vegas. See [the real-world accuracy audit](qa/real-world-accuracy-2026-10-22.md) for verified coordinate consistency, documented artistic changes and remaining survey/currentness limits.

To refresh these explicit snapshots, run `python scripts/fetch-city-geodata.py`, `python scripts/prepare-city-roads.py`, and `python scripts/prepare-city-identities.py`, then review the changes and rebuild the asset checksums. The fetch script caches download batches under `/tmp/jc-road-download`; remove that cache when requesting a newer snapshot.

## Permanent-city migration (unpublished)

The optional Google Maps viewer and loader are removed from this revision. The
Download Entire City panel displays package bytes and available storage before a
player starts it. Downloads remain sequential, preserve completed files on pause,
and recheck SHA-256 against the actual cached bytes on resume. The saved manifest,
entry routes, static modules and music route aliases are served by the service
worker; music byte ranges support offline seeking.

`node scripts/verify-city-package.mjs <absolute-temporary-cache-directory>` exercises
all actual build bytes, interruption/resume, a network-disabled verification pass,
and corruption repair using a Node disk-cache adapter. It is not browser Cache
Storage, a complete browser download, or an offline WebGL render test. The existing
gameplay suite also runs without a GPU. Browser download, offline reload and
rendering remain required before publishing this migration.

Current geometry metadata identifies an NGA Las Vegas 2014 LiDAR-derived scene;
terrain is inferred from building bases. Streets remain the documented county
snapshot. Do not label this existing world as an Overture/OSM/USGS rebuild. A
completed open-data import, asset provenance review and compatible vertical datum
are still needed. Overture buildings use ODbL-1.0 and source attribution; USGS
3DEP is public domain. See https://docs.overturemaps.org/attribution/ and
https://www.usgs.gov/3d-elevation-program . These licenses do not establish the
provenance or license of the older scene or independently supplied texture art.

## World edition 1.2

Play prepares all 1,225 source sections before character selection. Each prepared tile retains every original source triangle, position, normal, UV and color; the release baking command checks every geometry array byte for byte. The full resident layer stays attached as nearby editable tiles move with the player. Camera frustum culling avoids drawing geometry outside the view.

Display & Controls offers Complete world and Compact city explicitly. High detail and Ultra keep their requested scene resolution through the HDR pipeline; Balanced and lower settings retain smaller targets. Full-world textures use mipmaps and bounded anisotropic filtering.

Regenerate the prepared geometry after source changes with `node scripts/bake-release-world.mjs`. The prepared-world index records source and output SHA-256 checksums and the real feature, triangle and section counts.
