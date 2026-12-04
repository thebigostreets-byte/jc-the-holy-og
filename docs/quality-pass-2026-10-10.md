# Quality pass — release candidate, not a certified release

Baseline: live Site version 304; recovered HEAD e852323fc0c5f0a8ee381bbbbd463b48b6826d7c. Public audience preserved.

Implemented: finite 90-second mobile preload recovery; cadence-aware adaptive resolution with a 3-second observation window; bounded one-second render samples (900 maximum) exposed by window.JC_RELEASE_METRICS.snapshot(), reset with .reset(). Samples include FPS, DPR, render calls, triangles, textures, geometries, heap where supported, detailed tiles, buildings and debris. The snapshot is runtime evidence only when captured from actual gameplay.

Validation: build passes; four browser module graphs, 105 dependency links verified. 101 test files exercised; 98 initially passed. Three existing fixture expectations were stale: duplicate photo module cache from mismatched query version, Strip daytime skyline emission, proxy shader visibility lift, and paused simulation no longer advancing a debris tick. Updated fixtures now pass, along with new cadence/preload/metrics tests and relevant gameplay/performance regressions.

Unverified: desktop/mobile WebGL playtest, actual performance and 15-minute memory stability, visual comparisons, natural complete JC/Satan animation, accurate photoreal facade geometry, vehicle/NPC behavior in the browser. JC still uses image-based animation. Environment reflections approximate a sky rather than capture surrounding buildings. No claim of photorealism or AAA completion.

Publication held: user explicitly requires a passing build and actual desktop/mobile/visual verification. Supported browser QA is unavailable in this environment. Keep version 304 live until acceptance is evidenced.

Acceptance: all ten end-to-end checks remain unverified; unit tests cannot substitute for them. Next work must resolve the browser QA capability, compare the Strip slice to the reference, and repair observed visual/gameplay failures before publication.
