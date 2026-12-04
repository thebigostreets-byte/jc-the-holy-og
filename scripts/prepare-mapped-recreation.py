"""Clip packaged OSM park and optional OSM court footprints to existing city tiles.

Create the optional projected courts GeoPackage from the dated Geofabrik Nevada
extract using:

    ogr2ogr -f GPKG -spat -115.5 35.8 -114.8 36.45 -t_srs EPSG:32611 \
      -where "leisure='pitch' AND (sport='basketball' OR sport LIKE 'basketball;%' OR sport LIKE '%;basketball' OR sport LIKE '%;basketball;%')" \
      -select osm_id,osm_way_id,name -nln courts courts.gpkg nevada.osm.pbf multipolygons
"""
import argparse
import json
import math
from pathlib import Path

from osgeo import ogr

ogr.UseExceptions()

WORLD_WEST = -17500
WORLD_NORTH = -17500
TILE_SIZE = 1000
TILE_COUNT = 35


def polygon_parts(geometry):
    """Yield polygon components from an intersection or a repaired geometry."""
    if geometry.GetGeometryName() == "POLYGON":
        yield geometry
    elif geometry.GetGeometryName() in {"MULTIPOLYGON", "GEOMETRYCOLLECTION"}:
        for child in geometry:
            yield from polygon_parts(child)


def load_park_geometry(path):
    for index, row in enumerate(json.loads(path.read_text())):
        if row.get("kind") != "park":
            continue
        for coordinates in row.get("polygons", []):
            polygon = ogr.CreateGeometryFromJson(json.dumps({
                "type": "Polygon", "coordinates": coordinates,
            }))
            if polygon and not polygon.IsEmpty():
                yield "park", f"park-{index}", row["label"], polygon


def load_court_geometry(path):
    """Read projected OSM basketball pitch polygons in EPSG:32611."""
    source = ogr.Open(str(path))
    if not source:
        raise ValueError(f"Cannot open projected court extract {path}")
    for feature in source.GetLayer():
        geometry = feature.GetGeometryRef()
        if not geometry or geometry.IsEmpty():
            continue
        world_geometry = geometry.Clone()
        for polygon in polygon_parts(world_geometry):
            for ring in polygon:
                for index in range(ring.GetPointCount()):
                    easting, northing, _ = ring.GetPoint(index)
                    ring.SetPoint_2D(index, easting - 666449.782, 4001061.814 - northing)
        relation_id = feature.GetField("osm_id")
        way_id = feature.GetField("osm_way_id")
        if not (relation_id or way_id):
            raise ValueError("Basketball court has no OpenStreetMap source ID")
        source_id = f"osm-relation-{relation_id}" if relation_id else f"osm-way-{way_id}"
        yield "basketball", source_id, feature.GetField("name") or "", world_geometry


def city_tile(col, row):
    west = WORLD_WEST + col * TILE_SIZE
    east = west + TILE_SIZE
    south = TILE_COUNT * TILE_SIZE + WORLD_NORTH - row * TILE_SIZE
    north = south - TILE_SIZE
    return ogr.CreateGeometryFromWkt(
        f"POLYGON (({west} {north}, {east} {north}, {east} {south}, "
        f"{west} {south}, {west} {north}))"
    )


def add_geometry(tiles, feature):
    kind, source_id, label, geometry = feature
    if not geometry.IsValid():
        geometry = geometry.MakeValid()
    left, right, top, bottom = geometry.GetEnvelope()
    min_col = max(0, math.floor((left - WORLD_WEST) / TILE_SIZE))
    max_col = min(TILE_COUNT - 1, math.floor((right - WORLD_WEST) / TILE_SIZE))
    min_row = max(0, math.floor((WORLD_NORTH + TILE_COUNT * TILE_SIZE - bottom) / TILE_SIZE))
    max_row = min(TILE_COUNT - 1, math.floor((WORLD_NORTH + TILE_COUNT * TILE_SIZE - top) / TILE_SIZE))
    for col in range(min_col, max_col + 1):
        for row in range(min_row, max_row + 1):
            clipped = geometry.Intersection(city_tile(col, row))
            if not clipped or clipped.IsEmpty():
                continue
            polygons = []
            for polygon in polygon_parts(clipped):
                if polygon.GetArea() < 0.1:
                    continue
                polygons.append([
                    [[round(ring.GetX(i), 3), round(ring.GetY(i), 3)]
                     for i in range(ring.GetPointCount())]
                    for ring in polygon
                ])
            if polygons:
                tiles.setdefault(f"C{col:02}_R{row:02}", []).append({
                    "kind": kind, "sourceId": source_id, "name": label, "polygons": polygons,
                })


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("park_source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--courts", type=Path)
    parser.add_argument("--court-source-version", help="Dated Geofabrik extract filename")
    args = parser.parse_args()
    if bool(args.courts) != bool(args.court_source_version):
        parser.error("--courts and --court-source-version must be supplied together")

    # Invalid input rings are repaired below. Avoid GEOS chatter on the source.
    tiles = {}
    for feature in load_park_geometry(args.park_source):
        add_geometry(tiles, feature)
    if args.courts:
        for feature in load_court_geometry(args.courts):
            add_geometry(tiles, feature)
    document = {
        "source": "OpenStreetMap contributors",
        "license": "ODbL-1.0",
        "attribution": "https://www.openstreetmap.org/copyright",
        "parkSource": "data/vegas-places.json",
        "courtSource": args.court_source_version,
        "crs": "EPSG:32611",
        "coordinates": "World-relative [x,z] in metres with z increasing south",
        "tiles": tiles,
    }
    args.output.write_text(json.dumps(document, separators=(",", ":"), sort_keys=True) + "\n")


if __name__ == "__main__":
    main()
