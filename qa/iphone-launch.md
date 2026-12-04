# Phone launch checkpoint

## Corrected behavior

- Phone Play selects nearby streaming even when an older session saved all detailed city sections.
- Nearby mode completes after the actual starting tile, gameplay, road readiness and shader preparation. The citywide overview continues asynchronously and enables itself when ready.
- Touch devices choose performance graphics when no URL quality choice is supplied, including when an older desktop session saved 4K.
- Graphics recovery retries with performance settings and nearby streaming, removing the explicit full-world request.
- The compact flight HUD shows its actual G-key throttle button. The previous CSS only restored a nonexistent boost-action button, leaving touch players without acceleration.
- Touch labels omit desktop shortcuts. Phone HUD respects cutouts, credits remain available through the expanded HUD, and landscape power controls sit above the action buttons.
- The flight speed readout sits above the expanded flight buttons.

## Verification

Automated phone-launch tests cover stale all-world/4K preferences, explicit quality/full-world requests, reduced-graphics recovery and a permanently pending skyline that must not block nearby gameplay.

Passed startup-preload, city-startup, webgl2-startup, release-quality, flight-paint-speed, flight-landing-control, flight-tuning, device-startup-routing, startup-progress-ui, release-experience, mobile-startup, render-lifecycle, top-ten-checkpoint and ten-bug-regressions.

The reflection fixture now explicitly uses zero movement cooldown for its rapid movement-refresh scenario. Production reflection timing is unchanged. Its six-face capture and renderer-state checks pass.

Browser QA uses the production assets in Chrome and a 390-by-844 iframe. Character selection, JC entry, FLY, held RISE, held HOLD TO SPEED UP and BRAKE were exercised. The previously absent acceleration button is present. The observed state changes through ASCENDING, ACCELERATING and HOVER. This verifies the touch control path and responsive layout, not physical Safari performance.

## Remaining verification

Physical iPhone Safari startup, thermal behavior, memory pressure, GPU flight artwork and sustained 30 FPS remain unverified. The cloud browser uses the compatibility renderer, so its frame rate is not an iPhone benchmark.

## Hypersonic and startup follow-up

The default held-throttle cap is now 2,400 m/s (8,640 km/h). The existing front/rear flight atlases load before character selection. Other pose atlases remain deferred.

Reflection and traffic GPU preparation now reject after 30 seconds if asynchronous shader compilation never completes. The recovery overlay offers the same game's CPU compatibility renderer. A never-resolving reflection compiler was tested to time out and then retry successfully.

The reported loading stall on the user's phone and computer was not reproduced in the cloud browser. The prior live release and the updated preview both reached character selection. These changes address confirmed unbounded waits, while the exact device-specific cause remains unverified. The updated preview also entered gameplay and ascended to 15 m.
