# Characters, weapons and effects

Nearby residents now retain the photographic directional idle/walk atlases instead of switching to primitive body parts. JC retains the 110 photographic front/rear action and weapon poses introduced at checkpoint 339. Character simulation, gait, hit detection and identities remain independent of the visual meshes.

All eight weapon models now keep physical geometry by default. Steel and gold use actual Standard PBR shaders, respond to the live scene reflection probe, and have bevelled slide/blade/guard edges. Cutout art remains an explicit optional presentation. Grip and muzzle coordinates, fixed weapon scale and aim/recoil math are unchanged.

Miracle rings and open volume beams use animated filament shaders and softened edges. Impact particles have round soft falloff and lifetime fading. Existing fixed pools and mobile budgets are preserved.

Validation: actual WebGL shader compilation and rendered preview, eight-weapon muzzle/aim tests, character pose tests, NPC batch/motion tests, impact stress/lifetime tests and dedicated effect pool lifecycle checks. These are browser game improvements, not a claim of comparison with an unreleased commercial game or ray-traced rendering. Character visuals remain directional photographic sprites.
