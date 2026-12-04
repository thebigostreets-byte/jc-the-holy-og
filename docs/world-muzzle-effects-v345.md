# Muzzle effects for photographic poses

The equipped 3D weapon rig is hidden when JC uses a photographic weapon pose. Its attached muzzle flash was hidden with it. Shot traces now trigger a separate world-space flare and rising smoke puff from the reported muzzle position, so photographic poses retain the firing effect. Both effects are camera-facing, depth-tested and share preallocated textures and finite pools.

Mobile uses eight flare/smoke pairs and desktop twelve. The flare expires after 70 ms and smoke after 650 ms on the game clock. Repeated firing reuses slots, adds no lights or scene objects, and disposes resources with the impact system. Damage, aim, recoil and shot occlusion are unchanged.
