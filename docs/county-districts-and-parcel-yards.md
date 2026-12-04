County districts and parcel yard chunk
=====================================

District lookup uses Clark County GISMO's SCLPLACE community polygons, clipped to
the game's 35 km extent. It includes 14 county communities. The street readout
resolves the player's actual polygon; it does not pick the nearest district
center. Navigation combines an interior point for each district with 89 mapped
OpenStreetMap neighborhood destinations. Facade style variants remain artistic
assignments and are not surveyed records of neighborhood architecture.

Sources:
- https://maps.clarkcountynv.gov/arcgis/rest/services/GISMO/sclplace_p_TAB_CACv2/MapServer/0
- https://maps.clarkcountynv.gov/arcgis/rest/services/GISMO/AssessorMapv2/MapServer/1
- NGA 2014 building roof footprints already supplied with the city.
- Existing county road centerlines and OpenStreetMap pools.

Yard coverage currently includes four geographic chunks:

| Tile | County community at tile center | Parcels |
| --- | --- | ---: |
| C01_R15 | Summerlin South | 373 |
| C09_R14 | Spring Valley | 510 |
| C15_R24 | City of North Las Vegas | 744 |
| C25_R05 | City of Henderson | 520 |

These contain 2,147 parcels and 4,357 yard polygons. Eligibility requires a lot of 180–2,000 square metres, one low building
with a 55–400 square metre footprint, substantial containment within the parcel,
and a nearby mapped road. County parcel classes explicitly identified as
commercial, road, common area, easement, or condo unit are excluded. Remaining
generic ground-parcel classes still do not establish residential land use.
Front and back are assigned by the
nearest road, not a surveyed doorway. Building and mapped pool footprints are
removed from yard space. Historical buildings and current parcels can differ;
ambiguous matches are omitted.

Yard meshes retain the existing ground aerial texture and projected UVs. They
add no invented fences, lawns, or pools. Two shared draw batches cover the pilot
and follow sampled terrain. Boundary, land-use, entrance, and appearance accuracy
outside these chunks is not established by this work.

Validation:
- node tests/district-boundaries.mjs
- node tests/parcel-yards.mjs
- py scripts/validate-parcel-yards.py
- py scripts/validate-parcel-yards.py --tile C01_R15
- py scripts/validate-parcel-yards.py --tile C15_R24
- py scripts/validate-parcel-yards.py --tile C25_R05

The county boundary tests include five geographic anchors: Bellagio, Fremont
Street, Downtown Summerlin, Spring Valley, and Water Street. Parcel validation
checks containment within county lots, no roof intersection, and disjoint front
and back areas. Rendering checks source texture reuse, UV projection, terrain
height and bounded draw batches. Browser appearance remains a separate check.
