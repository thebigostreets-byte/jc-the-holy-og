#!/usr/bin/env python3
"""Extract mapped OpenStreetMap boarding points in the existing JC corridor.

Requires GDAL Python bindings; supply a Nevada OSM PBF from Geofabrik and a
manifest containing the unchanged EPSG:32611 map boundary.
"""

import argparse
import json
import math
from pathlib import Path
from osgeo import gdal, ogr, osr

CUT_MIN_COL, CUT_MAX_COL = 12, 19
CUT_MIN_ROW, CUT_MAX_ROW = 9, 20


def spatial_reference(epsg):
    ref = osr.SpatialReference()
    ref.ImportFromEPSG(epsg)
    ref.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    return ref


def extract(pbf, boundary):
    west, south, east, north = boundary
    origin_x, origin_n = (west + east) / 2, (south + north) / 2
    source = ogr.Open(str(pbf))
    if source is None:
        raise SystemExit(f'Cannot read {pbf}')
    projected, geographic = spatial_reference(32611), spatial_reference(4326)
    to_geo = osr.CoordinateTransformation(projected, geographic)
    to_utm = osr.CoordinateTransformation(geographic, projected)
    corridor_corners = [to_geo.TransformPoint(west + col * 1000, south + row * 1000)
                        for col in (CUT_MIN_COL, CUT_MAX_COL + 1)
                        for row in (CUT_MIN_ROW, CUT_MAX_ROW + 1)]
    longitudes, latitudes, _ = zip(*corridor_corners)
    layer = source.GetLayerByName('points')
    layer.SetSpatialFilterRect(min(longitudes) - .001, min(latitudes) - .001,
                               max(longitudes) + .001, max(latitudes) + .001)
    layer.SetAttributeFilter('''highway = 'bus_stop' OR
      (other_tags LIKE '%"public_transport"=>"platform"%' AND other_tags LIKE '%"bus"=>"yes"%')''')
    by_tile = {}
    for feature in layer:
        geometry = feature.GetGeometryRef()
        if geometry is None:
            continue
        easting, northing, _ = to_utm.TransformPoint(geometry.GetX(), geometry.GetY())
        column = math.floor((easting - west) / 1000)
        row = math.floor((northing - south) / 1000)
        if not (CUT_MIN_COL <= column <= CUT_MAX_COL and CUT_MIN_ROW <= row <= CUT_MAX_ROW):
            continue
        tags = feature.GetField('other_tags') or ''
        if '"public_transport"=>"stop_position"' in tags:
            continue
        identifier = str(feature.GetField('osm_id'))
        has_shelter = '"shelter"=>"yes"' in tags
        has_bench = '"bench"=>"yes"' in tags
        tile = f'C{column:02}_R{row:02}'
        by_tile.setdefault(tile, []).append([
            round(easting - origin_x, 2), round(origin_n - northing, 2),
            identifier, has_shelter, has_bench,
        ])
    return {tile: sorted(rows, key=lambda stop: int(stop[2])) for tile, rows in sorted(by_tile.items())}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('pbf', type=Path)
    parser.add_argument('manifest', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--snapshot', required=True,
                        help='Avoid assigning the download date as an OSM feature date')
    args = parser.parse_args()
    gdal.UseExceptions()
    boundary = json.loads(args.manifest.read_text())['manifest']['boundsEPSG32611']
    tiles = extract(args.pbf, boundary)
    if not tiles:
        raise SystemExit('No geographically valid OSM boarding points found')
    payload = {
        'version': 1,
        'source': 'https://download.geofabrik.de/north-america/us/nevada.html',
        'snapshot': args.snapshot,
        'attribution': '© OpenStreetMap contributors',
        'license': 'ODbL-1.0',
        'licenseUrl': 'https://www.openstreetmap.org/copyright',
        'coordinates': 'EPSG:32611 metres relative to map origin, +x east and +z south',
        'fields': ['x', 'z', 'osmNodeId', 'shelter', 'bench'],
        'tiles': tiles,
    }
    args.output.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(f'{sum(map(len, tiles.values()))} stops across {len(tiles)} corridor tiles')


if __name__ == '__main__':
    main()
