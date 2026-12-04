# JC gameplay review — 2026-10-16

Benchmark: a demanding GTA-style play session, emphasizing responsive movement, predictable vehicle controls, readable combat and useful world consequences. This is a qualitative comparison, not a GTA benchmark run.

## Observed baseline

Controlled installed Edge browser, 960×640, local release build. Keyboard/mouse play covered walking, super-sprint, dragging the camera, flight, landing, weapon targeting/hits, miracle selection, day/night and summoning a car. Startup took 28.4 seconds. The first 500 animation-frame gaps had a median of 33.3 ms and 95th percentile of 266.5 ms, including startup: this is not a steady-state GPU benchmark.

After sprint release, the player traveled approximately another 36 metres between the sprint and camera checkpoints. Walking acceleration was also limiting deceleration from super-sprint. A car summon correctly showed an arrival-in-progress notice; that initial pass did not establish successful driving.

## Improvements

- Ground stopping, reversing and dropping from sprint to walking now use stronger deceleration. Full-speed release stops within 9 metres and settles within one second at 30/60/120 Hz in simulation. Walking acceleration and flight handling are preserved.
- Escape dismisses the weapon wheel without opening settings beneath it. Gameplay shortcuts are blocked while that picker is open.
- Updated the older ability-test harness with the existing driving and mission-range state it was missing; all 44 ability handlers execute successfully.

## Comparison and remaining gaps

| Area | Finding |
| --- | --- |
| Movement | Supernatural traversal offers variety; stopping needed the correction above. |
| Driving | Handling, reverse braking, drift, hover, shields and safe exits have executable coverage. Browser driving verification is recorded separately. |
| Combat | Rod hit feedback worked in browser. Weapon collision/projectile tests pass. Menu behavior needed correction. |
| Missions | Rescue destination and range gating have tests. This pass does not establish a complete campaign or mission variety comparable to GTA. |
| Police | NPC gunfire can trigger NPC pursuit. A GTA-style player wanted-level/escalation loop was not established. |
| Presentation | Crowded HUD and image-based characters remain visible limitations. This is not AAA visual parity. |
| Performance | Startup stalls remain a priority. No claim of a stable 60 FPS or performance fix in this release. |

Validation includes build/module graph, ground braking, weapon-picker keyboard behavior, control/collision checks, vehicle integration, combat, missions, NPC pursuit and ability regressions. Browser retries during a local rebuild saw mismatched module exports; publication must use the completed, verified build only.

Final browser follow-up confirmed Escape leaves both settings and the weapon picker closed, the summoned car arrives, and E enters the car with driving active. The automation process then terminated with a native out-of-memory error before completing acceleration/braking, exit and mission screenshots. Those remaining interactions have executable logic coverage, but are not claimed as completed browser playtests. This machine-level failure does not establish a game memory leak; further long-session profiling is needed.
