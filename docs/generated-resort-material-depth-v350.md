AI generated resort construction surfaces
========================================

The previous transparent resort cutout sheet was not read by any game module.
This checkpoint instead uses six flat facade material photographs on the actual
3D resort geometry. It preserves the physical tower silhouettes, parallax,
canopies, pillars, entrance glass transmission and camera-correct reflections.

Runtime API
-----------

`requestGeneratedResortDetail(material, profile)` schedules a shared atlas load
after 1.2 seconds. It returns a Promise resolving to a boolean and handles image
failure internally, leaving the existing facade visible. The builder should set
`material.userData.metricScale = [12,16]` before emitting geometry UVs. Existing
already-merged geometry is never rewritten by the async material replacement.
Three four-metre bays and four four-metre floors fit one 12×16 metre tile.

Import the helper from `generated-resort-detail.js` in the resort builder and
request it only for opaque tower facade materials. The helper refuses materials
marked `architecturalGlass`, and does not alter emissive color or intensity.
For the pink resort, request the actual pink main-wall material as well.

Material maps
-------------

Each atlas cell produces one albedo photograph. A conservative connected-region
segmentation identifies dark rectangular pane regions and rejects long mortar
lines, small noise, large connected cladding and regions crossing the tile edge.
The authored 3-bay ×4-floor layout restricts this search to pane interiors, so
black stone and dark spandrels cannot connect all twelve windows together.
Recognized panes receive lower roughness and a shallow 28-millimetre construction
recess normal at their edges. Flat pane centers remain flat. Color changes in
stone never become fake relief. Occupied pane masks are deterministic, eroded at
their borders and black outside recognized panes; resort neon stays separate.

This segmentation is a material heuristic, not inferred 3D geometry or a trained
AI depth model. Bright reflected sky, black stone and unusual window shapes may
be rejected. A rejected region retains its family roughness and emits no light.
The generated photograph itself must be inspected to verify truly orthographic
windows, consistent floors and repeat-safe edges. Normal maps supply only local
material response; they cannot create deep window recess geometry or fix models.

Budgets and failure behavior
---------------------------

The six families share all textures across resort instances. Desktop uses 384px
albedo and 192px material masks; mobile/low-memory uses 256px and 128px. Including
mips, RGBA texture storage is approximately 8.3MB and 3.7MB respectively. No extra
meshes, lights, full-screen passes or draw calls are added. Each family yields
before the next is processed. Disposed materials skip both late fetch initiation
and late application. Missing assets preserve existing facade maps.

`node tests/generated-resort-detail.mjs` verifies conservative pane selection,
stone/pane roughness, joint-only normals, non-emitting borders and mortar,
determinism, preservation of true architectural glass, and disposal behavior.
Actual generated-image segmentation and rendered visual quality require browser
inspection in addition to these tests.
