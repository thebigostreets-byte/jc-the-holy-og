Mapped district detail chunk
============================

The importer downloads OpenStreetMap contributors' fuel stations, shopping malls,
neighborhood names, pools and golf features within the shipped city extent.
The source response is cached under source-imagery for reproducibility. Tile files
use the source city's EPSG:32611 frame and south-to-north row numbering.

Pools and golf surfaces use mapped outlines. Fuel station pumps, support columns,
canopies, sign dimensions and heights are illustrative equipment centered on the
mapped station, not surveyed architecture. Existing building geometry is retained.
These features are only as complete and current as the source mapping. Residential
parcel boundaries and yard layouts are not inferred by this chunk.

Source: https://www.openstreetmap.org/copyright (ODbL 1.0).
The generated manifest records the source timestamp and feature counts. Do not
publish this chunk until that manifest exists and its tiles are packaged.

Validation: node tests/mapped-district-details.mjs checks real Three.js geometry
coordinates, terrain placement and absent-terrain behavior. Browser appearance
and source coverage require separate inspection before claiming completion.

Cross-tile coverage now clips mapped pools and golf surfaces into each city tile
they intersect, retaining polygon holes. The current dataset contains 9,110
source features represented by 9,546 records in 616 tiles. Features intersecting
the city edge are retained even when their center lies outside the city.
`py scripts/validate-district-fragments.py` verifies the complete, non-overlapping
coverage of 385 surfaces split across tiles against the original OSM geometry.
Water holes are excluded from triangulation, and larger surfaces subdivide for
terrain sampling. Ground colors remain illustrative material choices.
