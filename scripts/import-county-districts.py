"""Build true community boundaries in the game's EPSG:32611 coordinate frame."""
import json,pathlib,shutil,argparse
from shapely import make_valid
from shapely.geometry import Polygon,GeometryCollection,box
from shapely.ops import unary_union
root=pathlib.Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser();parser.add_argument('--source',type=pathlib.Path);args=parser.parse_args()
source=root/'source-imagery'/'clark-county-communities.json'
if args.source:shutil.copyfile(args.source,source)
if not source.exists():raise SystemExit('Supply the county query response with --source PATH.')
data=json.loads(source.read_text(encoding='utf8'));groups={}
extent=box(648949.782,3983561.814,683949.782,4018561.814)
for feature in data['features']:
 geom=GeometryCollection()
 for ring in feature['geometry']['rings']:
  polygon=make_valid(Polygon(ring))
  geom=geom.symmetric_difference(polygon)
 name=feature['attributes']['NAME']
 groups.setdefault(name,[]).append(make_valid(geom).intersection(extent))
ox,oy=666449.782,4001061.814
point=lambda p:[round(p[0]-ox,2),round(oy-p[1],2)]
districts=[]
for name,geometries in sorted(groups.items()):
 geom=make_valid(unary_union(geometries)).simplify(.25,preserve_topology=True)
 if geom.is_empty:continue
 polygons=[geom] if geom.geom_type=='Polygon' else [g for g in geom.geoms if g.geom_type=='Polygon']
 parts=[]
 for p in polygons:
  if p.area<1:continue
  outer=[point(c) for c in p.exterior.coords];holes=[[point(c) for c in ring.coords] for ring in p.interiors]
  parts.append({'outer':outer,'holes':holes,'bounds':[min(c[0] for c in outer),min(c[1] for c in outer),max(c[0] for c in outer),max(c[1] for c in outer)]})
 if parts:
  center=geom.representative_point();districts.append({'name':name,'center':point(center.coords[0]),'parts':parts})
output={'schema':1,'source':'Clark County GISMO community boundaries','url':'https://maps.clarkcountynv.gov/arcgis/rest/services/GISMO/sclplace_p_TAB_CACv2/MapServer/0','projection':'EPSG:32611','origin':[ox,oy],'districts':districts}
(root/'data'/'district-boundaries.json').write_text(json.dumps(output,separators=(',',':')),encoding='utf8')
destinations=[{'id':'county:'+d['name'],'name':d['name'],'x':d['center'][0],'z':d['center'][1],'inMapBounds':True,'kind':'community'} for d in districts]
for tile in sorted((root/'data'/'district-details').glob('C*.json')):
 for feature in json.loads(tile.read_text(encoding='utf8')):
  if feature['kind']!='neighborhood' or not feature['name']:continue
  points=feature['p'];x=sum(p[0] for p in points)/len(points);z=sum(p[1] for p in points)/len(points)
  destinations.append({'id':feature['id'],'name':feature['name'],'x':round(x,2),'z':round(z,2),'inMapBounds':True,'kind':'neighborhood'})
(root/'data'/'district-destinations.json').write_text(json.dumps(destinations,separators=(',',':')),encoding='utf8')
print('Imported',len(districts),'county communities:',', '.join(d['name'] for d in districts))
