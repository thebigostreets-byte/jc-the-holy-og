# Building skin correction, v225

Source base: live Site v224, commit 924ca3ad415e4dfeb93340e665ab3be29259f492.

- Detailed and distant meshes now resolve the same deterministic building facade recipe. Distant walls use a bounded shared atlas and preserve two draw calls per tile.
- Home style groups use four distinct windowed facade images rather than bare wall material crops. Each existing two-kilometre district chooses three or four styles. Large low-rise footprints and very small accessory structures are excluded from the inferred-home rule.
- Wynn/Encore, Mandalay/Delano, Trump, and Signature mappings use the existing bronze/glass image instead of unrelated limestone or blue glass. Missing property assets fall back to a neutral material without modulo reassignment to another facade.
- Two roof material families accompany homes. Distant day/night lighting follows the game's time setting. Completed detailed tiles hide their proxies immediately.
- Impostor captures preserve instanced landmark detail geometry, transforms, and colors. Texture-failure theme logic no longer references an out-of-scope variable.
- Hardware exposing fewer than 12 vertex attributes retains simplified colored proxies for compatibility; normal devices use the texture atlas.

## Asset provenance

facades/residential-atlas-v1.webp: original generic facade atlas generated with the built-in image generation tool and converted to WebP. Four equal panels: sandy stucco/sliding windows, cream block/ranch windows, brick/white-framed windows, desert stone/dark-framed windows. Orthographic daylight, two stories and two bays per panel; no labels or logos. Inspected for complete windows and panel layout. Seamless tiling is not claimed.

## Limits

Facades are authored game art, not scanned photographs of each real property. Districts remain a deterministic grid, not surveyed neighborhood boundaries. The county identity table maps individual source footprints and does not prove membership of every tower in a multi-building property. Geometry remains the source's 2014 snapshot. The new texture assignment does not repair those geometry/data limits.
