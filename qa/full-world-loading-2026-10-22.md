# Entire-world loading

The startup path now requires every section in the 1,225-section manifest before enabling character selection and Play. A compact overview, a cached download, or partial geometry cannot satisfy this gate.

The resident world batches the original source meshes by section and compatible material. It preserves all 535,375 source features and 13,908,841 source triangles. A source feature does not establish a distinct physical building or property. Nearby editable objects use the existing interaction layer; resident geometry remains attached when that nearby layer moves. Matching resident batches are hidden where complete interactive geometry is already present, avoiding duplicate surfaces.

Workers decode and combine geometry with cooperative fallback when worker infrastructure is unavailable. Interrupted loads keep attached sections and retry missing sections. Actual geometry/allocation errors remain errors. Source counts, section IDs and scene parent attachments are checked before readiness.

Missing individual aerial images use geographically projected coordinates into one shared overview image. Available individual aerials retain their source UVs. This avoids repeating the entire overview on every tile or allocating duplicate overview images.

Verification:

- Independently decoded all 1,225 shipped compressed GLBs and compared transformed triangle coordinates and winding against the new batches: 535,375 source features and 13,908,841 triangles retained. A source feature does not necessarily represent a separate physical building or property.
- Checked real source bounds, geographic imagery coordinates, complete scene attachment, movement retention, failure/retry, startup UI gating, low-GPU visibility, watchdog progress, and sky-view/settings behavior.
- Production build resolved four browser entry points and 161 dependency links.
- A real Edge WebGL 2 session on Intel UHD completed all 1,225 sections, retained 535,375 source features and 13,908,841 triangles in 3,175 batches, and enabled the startup gate only after completion. Geometry residency was 852,394,674 bytes; observed JS heap was approximately 1.12 GB. Rendering health reported no errors and the recovery overlay remained absent.
- The bounded cooperative decoder performs many small primitive operations per scheduled turn and reports actual decode work separately from attached-tile count. On the shipped C15_R14 test tile, timer scheduling work dropped from 611 yields to 9 while decoded buffers stayed byte-identical, with 616 source features and 35,148 triangles retained. Startup shows the active download/decode/attach phase, elapsed time and tile count; its watchdog leaves the gate's retry and reload guidance visible.
- The unrelated existing low-gpu test still contains a stale crowd-count assertion; it was left unchanged. Full-world LOD coverage passes in its own focused test.

The separate [real-world accuracy audit](real-world-accuracy-2026-10-22.md) distinguishes historical-source consistency from surveyed or present-day accuracy. It records a measured grounding mismatch during the resident-to-interactive handoff; original resident elevations remain unchanged because the available terrain is inferred.

This verifies complete source geometry coverage. It does not establish superiority to GTA 6 or a frame-rate guarantee on every device.
