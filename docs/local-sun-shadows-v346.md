# Local sunlight shadows

Balanced and HD graphics now use a real sun depth map around the active street view. Building overhangs, columns, rooflines and tower geometry cast onto PBR building and terrain receivers. A fixed set of at most 72 nearby meshes participates in the shadow pass; city proxy batches and distant meshes do not.

Balanced uses a 1024-square shadow texture and HD a 2048-square texture. The 270-meter orthographic shadow region follows the view target. Geometry changes, movement and sunlight changes refresh the map; an unchanged view reuses it. Mobile, performance and CPU profiles retain their lighter rendering path.

This is depth-tested shadow rendering from the scene geometry. It complements the existing actual-scene reflection probe and photographic character grounding.
