# Real-life comparison and local realism pass

Reference checked: Bellagio exterior and fountain basin, alongside MGM's Bellagio media gallery and Caesars' Paris property facts.

- https://flyovertheworld.com/en/united-states/las-vegas/bellagio.html
- https://newsroom.mgmresorts.com/media-gallery?cat=2837
- https://newsroom.caesars.com/Property-Fact-Sheets/Paris-Las-Vegas/

## Changes

| Observed difference | Implemented correction |
| --- | --- |
| Dark presentation obscured stone colors | Desktop shortcut starts in daylight; warm direct sun, cooler sky fill and restrained reflections |
| Generated texture repeats were too small | Five facade bays cover 18 m; three floors cover 10.5 m, giving plausible 3.6 m bays and 3.5 m floors |
| The gameplay material pass could replace exported roof imagery | Blender surfaces retain their maps; roofs remain non-emissive in day and night |
| Stone and window glass had the same finish | Pane interiors use lower roughness; stone remains matte; no metal treatment on masonry |
| Windows glowed too uniformly | A deterministic room-occupancy mask limits warm night light to some pane interiors |
| Distant windows could stay in night mode | The daylight startup now synchronizes the existing proxy lighting control |

## Verified

The Blender export retains 616 building identities and collision records, and 35,148 total triangles including the original ground. Maximum coordinate difference is 0.0000305 m. Production build, module graph, offline asset hashes and material tests pass. The browser loaded the daylight scene and reported zero shader failures.

## Remaining differences

This is a realism improvement, not a surveyed digital twin. The source geometry is simplified and based on an older city snapshot. Bellagio crown details, exact window counts, roofs, ornamental facades, landscaping, traffic density and modern construction differ from the reference. Existing fictional replacement landmarks retain game architecture and names. The facade texture contains painted reflections, which cannot match every camera angle. A full match needs individually modeled landmark geometry and additional contemporary source imagery.

The full Blender city file remains unchanged. These improvements apply to the exported central Strip model and the game's lighting/material handling. The local desktop shortcut opens this build. Hosting publication remains blocked by archive upload failures.
