"""Derive yard space from county parcels, source roofs, mapped roads and pools."""
import json,pathlib,argparse,shutil
from shapely.geometry import Polygon,GeometryCollection,LineString,Point
from shapely import make_valid
from shapely.ops import unary_union,nearest_points
parser=argparse.ArgumentParser();parser.add_argument('--tile',default='C09_R14');parser.add_argument('--source',type=pathlib.Path);args=parser.parse_args()
root=pathlib.Path(__file__).resolve().parents[1];tile=args.tile
source=root/'source-imagery'/('county-parcels-'+tile+'.json')
if args.source:shutil.copyfile(args.source,source)
data=json.loads(source.read_text(encoding='utf8'))
raw=json.loads((root/'source-imagery'/('yard-buildings-'+tile+'.json')).read_text(encoding='utf8'))
buildings=[]
for b in raw['buildings']:
 geom=unary_union([make_valid(Polygon(t)) for t in b['triangles']])
 if not geom.is_empty:buildings.append({**b,'geom':geom,'area':geom.area,'center':geom.centroid})
roads=json.loads((root/'data'/'roads'/(tile+'.json')).read_text(encoding='utf8'))
lines=[LineString(r['points']) for r in roads if len(r['points'])>1]
road=unary_union(lines);ox,oy=666449.782,4001061.814
pools=[]
amenity_tiles=json.loads((root/'data/district-details/manifest.json').read_text(encoding='utf8'))['tiles']
amenities=json.loads((root/'data'/'district-details'/(tile+'.json')).read_text(encoding='utf8')) if tile in amenity_tiles else []
for f in amenities:
 if f['kind']=='pool' and len(f['p'])>3:
  convert=lambda ring:[(x+ox,oy-z) for x,z in ring]
  pools.append(make_valid(Polygon(convert(f['p']),[convert(h) for h in f.get('holes',[])])))
obstacles=unary_union([b['geom'].buffer(.3) for b in buildings]+[p.buffer(.3) for p in pools])
features=[];lots=[]
for f in data['features']:
 # County Label_Class marks explicit commercial, condo units, streets, common
 # areas and easements. Generic ground parcels still need the geometry checks.
 if f['attributes'].get('Label_Class') not in {701,702,703,704,811,812}:continue
 lot=GeometryCollection()
 for ring in f['geometry']['rings']:lot=lot.symmetric_difference(make_valid(Polygon(ring)))
 if lot.geom_type!='Polygon' or not 180<=lot.area<=2000:continue
 candidates=[b for b in buildings if b['height']<=11 and 55<=b['area']<=400 and lot.contains(b['center']) and lot.intersection(b['geom']).area>=b['area']*.9]
 if len(candidates)!=1:continue
 house=candidates[0]['geom'];center=house.centroid;entry=nearest_points(center,road)[1];dx,dz=entry.x-center.x,entry.y-center.y;distance=(dx*dx+dz*dz)**.5
 if not 5<=distance<=65:continue
 dx/=distance;dz/=distance;px,pz=-dz,dx;cx,cz=center.x,center.y;span=500
 front=Polygon([(cx+px*span,cz+pz*span),(cx-px*span,cz-pz*span),(cx-px*span+dx*span,cz-pz*span+dz*span),(cx+px*span+dx*span,cz+pz*span+dz*span)])
 open_space=lot.buffer(-.2).difference(obstacles)
 pieces=[('frontyard',open_space.intersection(front)),('backyard',open_space.difference(front))]
 if any(g.area<10 for _,g in pieces):continue
 parcel_id=str(f['attributes']['OID'])
 for kind,g in pieces:
  polygons=[g] if g.geom_type=='Polygon' else [p for p in g.geoms if p.geom_type=='Polygon']
  for p in polygons:
   if p.area<3:continue
   convert=lambda ring:[[round(x-ox,2),round(oy-y,2)] for x,y in ring.coords]
   rounded=make_valid(Polygon(convert(p.exterior),[convert(r) for r in p.interiors]))
   valid=[rounded] if rounded.geom_type=='Polygon' else [q for q in rounded.geoms if q.geom_type=='Polygon']
   for q in valid:
    if q.area<3:continue
    features.append({'kind':kind,'parcel':parcel_id,'building':candidates[0]['id'],'outer':list(q.exterior.coords),'holes':[list(r.coords) for r in q.interiors]})
 lots.append(parcel_id)
if not features:raise SystemExit('No eligible yard polygons; no tile output written.')
out=root/'data'/'parcel-yards';out.mkdir(exist_ok=True)
(out/(tile+'.json')).write_text(json.dumps(features,separators=(',',':')),encoding='utf8')
records={p.stem:json.loads(p.read_text(encoding='utf8')) for p in sorted(out.glob('C??_R??.json'))}
parcels_by_tile={key:len(set(f['parcel'] for f in rows)) for key,rows in records.items()}
manifest={'schema':1,'source':'Clark County AssessorMapv2 parcel outlines; NGA 2014 building roofs; mapped county road centerlines','url':data['url'],'tiles':list(records),'parcels':len(set(f['parcel'] for rows in records.values() for f in rows)),'parcelsByTile':parcels_by_tile,'yardPolygons':sum(map(len,records.values())),'representation':'Real parcel boundaries and source roof footprints; explicit commercial and non-ground parcel classes excluded. Front/back assignment follows nearest mapped road, not a surveyed entrance; generic parcel classes do not establish residential use.'}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf8')
print(json.dumps(manifest),flush=True)
