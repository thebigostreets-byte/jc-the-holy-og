# JC visual upgrade — 2026-10-19

Scope: main JC The Holy OG site, existing public audience and gameplay.

Implemented:
- Double-buffered live cube reflections; expose only complete six-face captures, never sample the texture currently being rendered.
- Shared, measured-CPU-cost capture scheduling for scene probes and entrance mirrors; one auxiliary scene capture per frame, delayed 1.5 seconds at setup.
- Fixed real point-light pools anchored to authored neon doorway fittings (low GPU 1, other mobile 2, desktop 4); inverse-square decay, zero shadow maps; daylight, destruction, visibility and distance gating.
- Six-sided neon tubes in the existing merged fitting draw.
- Preserve authored stone, glass, bronze and neon surface recipes from the generic casino polish pass. Keep live reflections for pane roughness-map materials.
- Device-aware 256/512px physical material and individual photographic facade crops. Constrained crops use 25% of the corresponding desktop texels. No added image downloads.

Validation:
- Production build passed; 4 browser entry points and 156 dependency links resolved.
- SHA-256 verified all 3,559 public assets. All 18 changed source/build module copies match the generated device manifest.
- Existing behavioral suites passed: live scene reflections, architectural glass, building mirror facades, render lifecycle, performance guardrails, real Strip GLB mobile startup (616 buildings), generated resort detail, near/far skin parity (1,794 real buildings), gameplay regressions, physical building materials, runtime night windows, photoreal asset budget, HD quality, resort neon identities, resort geometry, cinematic look fallback, cache routing, Worker routes.
- New behavioral suites passed: neon-lighting, visual-capture-budget, facade-texture-budget.
- Existing mobile cadence expectation was stale against unchanged HEAD behavior (33ms, not 24ms). The test now executes the actual assignment for desktop/mobile/low-GPU inputs.
- New modules total 1,708 gzip bytes. The starting C15_R14 tile is 401,879 compressed bytes; no city tile or image asset was added.

Limits:
No browser/GPU preview capability is available in this session. Automated tests exercise Three.js objects, camera math, scheduling and mocked renderer state; they do not demonstrate actual GPU appearance, frame rate, phone load time or superiority to GTA 6. The user's overall visual goal remains unproven. Point-light pools omit shadows to bound their rendering cost.
