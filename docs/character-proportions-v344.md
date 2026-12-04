# Sprite proportions and desktop clarity

NPC planes now retain the pixel aspect of each atlas cell. The old fixed 1.55 by 3.25 plane compressed the square idle cells to less than half their intended width. Walk cells use their actual 1230 by 1278 atlas ratio. This changes appearance only; navigation, character foot contact and hit detection remain unchanged.

Desktop starts with the balanced quality profile, which permits 2048-pixel textures and 8x anisotropy. Mobile and known low-memory devices retain the performance profile. Saved preferences and explicit query-string choices take priority. Adaptive render resolution remains enabled. The clearer profile is a rendering setting, not a claim of a particular frame rate or commercial-game benchmark.
