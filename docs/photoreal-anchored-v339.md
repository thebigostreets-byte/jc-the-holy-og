Photoreal facade update, anchored buildings, persistent Strip

The built-in image tool generated a neutral orthographic hotel facade of limestone piers, bronze mullions and reflective blue-gray windows, without perspective, signage or sky. Project asset: facades/photoreal-hotel-v339.jpg. The shared near/far material library applies it at 24 x 32 metre repeat scale to ordinary towers, preserving named landmark art and homes.

Source footprints sample the triangulated terrain at the center and corners, retain horizontal GIS placement and collider offsets, receive bounded vertical correction and foundation skirts, and retain a transform anchor across gameplay. Roofs are never treated as terrain.

The eight source Strip core tiles have priority even in the 12-tile CPU budget. Skyline models use source-derived elevation instead of zero. A fallback hands off only to visible replacement geometry; merely having a tile or hidden building in memory is insufficient.

JC photographic sprites are enabled for all 55 poses in both front and rear views. The eight existing transparent atlases supply walking, running, flight, miracles and weapons. A 3D fallback covers images still loading; Satan keeps his own model. Sprite padding is removed from the foot pivot and the hidden 3D aim rig keeps combat origins consistent without drawing duplicate weapons.
