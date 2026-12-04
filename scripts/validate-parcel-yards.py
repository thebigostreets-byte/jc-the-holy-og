import json,pathlib
from shapely.geometry import Polygon
from shapely.ops import unary_union
from shapely import make_valid
import argparse
parser=argparse.ArgumentParser();parser.add_argument('--tile',default='C09_R14');args=parser.parse_args()
root=pathlib.Path(__file__).resolve().parents[1];tile=args.tile;ox,oy=666449.782,4001061.814
read=lambda p:json.loads((root/p).read_text(encoding='utf8'))
parcels={str(next(iter(f['attributes'].values()))):make_valid(Polygon(f['geometry']['rings'][0],f['geometry']['rings'][1:])) for f in read(pathlib.Path('source-imagery')/('county-parcels-'+tile+'.json'))['features']}
classes={str(f['attributes']['OID']):f['attributes'].get('Label_Class') for f in read(pathlib.Path('source-imagery')/('county-parcels-'+tile+'.json'))['features']}
roofs=unary_union([make_valid(Polygon(t)) for b in read(pathlib.Path('source-imagery')/('yard-buildings-'+tile+'.json'))['buildings'] for t in b['triangles']])
amenities=read(pathlib.Path('data/district-details')/(tile+'.json')) if tile in read(pathlib.Path('data/district-details/manifest.json'))['tiles'] else []
to_world=lambda ring:[(x+ox,oy-z) for x,z in ring]
pools=unary_union([make_valid(Polygon(to_world(f['p']),[to_world(h) for h in f.get('holes',[])])) for f in amenities if f['kind']=='pool' and len(f['p'])>3])
groups={};features=read(pathlib.Path('data/parcel-yards')/(tile+'.json'))
for f in features:
 assert classes[f['parcel']] in {701,702,703,704,811,812},('excluded parcel class used as a yard',f['parcel'])
 convert=lambda ring:[(x+ox,oy-z) for x,z in ring]
 p=Polygon(convert(f['outer']),[convert(r) for r in f['holes']]);assert p.is_valid and p.area>2
 assert p.difference(parcels[f['parcel']]).area<.02,('outside parcel',f['parcel'])
 assert p.intersection(roofs).area<.02,('yard overlaps building',f['parcel'])
 assert p.intersection(pools).area<.02,('yard overlaps mapped pool',f['parcel'])
 groups.setdefault(f['parcel'],{}).setdefault(f['kind'],[]).append(p)
for parcel,kinds in groups.items():
 assert set(kinds)=={'frontyard','backyard'},('missing yard side',parcel)
 assert unary_union(kinds['frontyard']).intersection(unary_union(kinds['backyard'])).area<.02,('overlapping yards',parcel)
print('Verified',len(features),'yard polygons for',len(groups),'parcels stay within county lots, exclude source roofs, and keep front and back areas separate.')
