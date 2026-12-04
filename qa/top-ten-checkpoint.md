# Ten-bug checkpoint after v492

Ten new regression cases failed against v492 and pass after these changes.
Priority reflects loading/control failures first, then physical simulation and mission correctness; no numerical fun or device-performance score is inferred.

| Case | Reproduced defect | Correction |
| --- | --- | --- |
| 01 | Connecting a controller with R2 at 30% immediately applied vehicle throttle. | Reconnect blocks partial trigger pressure until release. |
| 02 | Keyboard/touch resets left gamepad fire and movement held across settings, dialogue, blur and pause. | Explicit controller suspension clears state and requires held buttons/sticks to return to neutral. Weapon-wheel release behavior is preserved. |
| 03 | Module-worker construction denial prevented large city JSON from loading. | A construction failure uses the existing local parser; malformed data still fails. |
| 04 | An action interrupted earlier in an update still executed from the update's stale snapshot. | Check authoritative active membership before each queued executor step. |
| 05 | Fifth and subsequent triage missions used a three-state index against a four-mission rotation and could request healing of a healthy patient. | Initialize injury from the mission's required power or item. |
| 06 | A dead/collapsed mission target could receive a reward and health reset before the next update invalidated the objective. | Validate targets at action, item and event completion boundaries and release invalid objectives immediately. |
| 07 | A finger dragged 40 px away and back was treated as a tap/hold. | Reject short returning paths that left the tap tolerance; retain intentional circle and directional gestures. |
| 08 | Landing candidates on lower terrain checked only the old height above ground, missing obstacles in the upper descent path. | Check to the player's absolute altitude, reject sites above it, and preserve that altitude when moving to the landing site. |
| 09 | An incapacitated on-scene responder kept suppressing fire, and failed work retained task reservations. | Check responder availability before physical work; release failed/interrupted work and travel assignments. |
| 10 | A lone firefighter contained a fire but never rescued its trapped occupant because no separate EMS unit existed. | After containment an available responder takes the rescue task if no viable EMS unit owns it. |

Validation: `node tests/top-ten-checkpoint.mjs` recorded 0/10 passing before fixes and 10/10 after. Related controller, gesture, wheel, flight, mission, action-lifecycle, city JSON/real Brotli worker, emergency and previous ten-bug tests pass. The final run passed 23 test suites in two independent groups (0.884 s and 3.348 s; automated test runtime, not gameplay FPS). The production build verifies 7,139 asset hashes, 197 dependency links across five entry points, minification and generated offline assets.

Test maintenance: the existing Satan mission DOM mock lacked standard document/element methods and textContent used by current waypoint layout; these are supplied without changing assertions. The flight-state source assertion now includes absolute landing altitude. The settings lifecycle test verifies the new controller suspension call.

Limits: controlled controller and pointer events are automated reproductions, not tests on physical DualSense hardware or an iPhone. No device FPS benchmark, complete-city device download, or claim that these are the only remaining defects is made.
