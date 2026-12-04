"""Check cross-tile surface coverage against the original downloaded OSM geometry."""
import json,pathlib,collections
from shapely.geometry import Polygon,box
from shapely import make_valid
from shapely.ops import unary_union
from pyproj import Transformer
root=pathlib.Path(__file__).resolve().parents[1];groups=collections.defaultdict(list)
manifest=json.loads((root/'data/district-details/manifest.json').read_text());ox,oy=manifest['origin']
for tile in manifest['tiles']:
 for f in json.loads((root/'data/district-details'/(tile+'.json')).read_text()):
  if 'sourceId' not in f:continue
  ring=lambda r:[(x+ox,oy-z) for x,z in r]
  p=Polygon(ring(f['p']),[ring(h) for h in f.get('holes',[])]);assert p.is_valid
  groups[f['sourceId']].append(p)
project=Transformer.from_crs(4326,32611,always_xy=True);extent=box(648949.782,3983561.814,683949.782,4018561.814);checked=0
raw=json.loads((root/'source-imagery/osm-district-details.json').read_text())
for item in raw['elements']:
 key=f"osm-{item['type']}-{item['id']}";parts=groups.get(key)
 if not parts or len(parts)<2:continue
 expected=make_valid(Polygon([project.transform(p['lon'],p['lat']) for p in item['geometry']])).intersection(extent)
 actual=unary_union(parts);error=actual.symmetric_difference(expected).area
 assert error<expected.length*.02+.5,(key,'missing or excess surface',error)
 # Shared tile boundaries may touch, but water/golf area must not be doubled.
 assert sum(p.area for p in parts)-actual.area<.02,(key,'overlapping fragments')
 checked+=1
assert checked>100,'cross-tile coverage check must include actual spanning features'
print('Verified complete non-overlapping coverage for',checked,'mapped surfaces split across tile boundaries.')
