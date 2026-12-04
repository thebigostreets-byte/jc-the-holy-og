# Recovered authored landmarks

Source: Luxor_3D_Trinity_Pack_v1.zip (2026-10-04), las_vegas_strat_worldforge.glb (2026-10-06), HELL_STRIP_BATCH_01_FINAL_MODELS.zip (2026-09-11).

The three Luxor exports originally assigned every triangle to stone. Six material sections were restored by connected-component geometry classification, keeping vertex/normal/UV buffers, exact triangle tuples and original material definitions unchanged. Basin and trim assignments are inferred; these are not recovered original face labels.

All packs are geometric proxies with PBR colors or vertex colors, without photographic texture images. STRAT is 364.5 metres tall in its native file. Luxor and STRAT use Z-up; casino pack uses Y-up. Runtime converts to Y-up and attaches meshes to existing NGA/county identity anchors. Uniform scale preserves authored proportions; source height is used where it exceeds the model's native height. Luxor aligns its pyramid centre/height rather than scaling the whole complex to the small peak footprint.

Imported models stream with their city tile. Failed loads retain the existing source geometry. All imported meshes use the same selection, destruction, rebuild, collision and disposal lifecycle as their GIS anchor. MGM keeps the 666 name, red tint and demon monument.

## Material pass 250

Recovered models now use shared, bounded material photographs rather than only solid PBR colors. Luxor uses dark panel glass and stone; Strat uses concrete shafts, silver metal and pod/hotel glass; Mandalay uses bronze glass; Excalibur retains castle roof paint with stone walls; New York–New York uses several streetfront facade styles; 666 retains red glass. These finishes are art directions, not surveyed property skins. They reuse the existing photographic/physical library and do not add texture downloads. Geometry, anchor placement, collider bounds and triangle counts are preserved. Metric triangle-local UV projection handles slope length, and Strat shaft/pod geometry uses circumference projection with angle unwrapping. Existing window masks supply night emission, explicitly dimmed by the game's daytime switch. No real-browser visual QA was available for this pass; geometry/material and actual day/night-branch regression checks passed.
