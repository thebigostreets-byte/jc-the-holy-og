"""Import mapped Las Vegas amenities from OpenStreetMap into streamed tile files."""
import json, pathlib, urllib.request, urllib.parse, datetime, sys
from pyproj import Transformer
from shapely import make_valid
from shapely.geometry import Polygon,box

root = pathlib.Path(__file__).resolve().parents[1]
query = '''[out:json][timeout:180];(
nwr[amenity=fuel](35.99,-115.36,36.30,-114.98);
way[leisure=swimming_pool](35.99,-115.36,36.30,-114.98);
way[leisure=golf_course](35.99,-115.36,36.30,-114.98);
way[golf](35.99,-115.36,36.30,-114.98);
nwr[shop=mall](35.99,-115.36,36.30,-114.98);
nwr[amenity=school](35.99,-115.36,36.30,-114.98);
nwr[amenity=college](35.99,-115.36,36.30,-114.98);
nwr[amenity=university](35.99,-115.36,36.30,-114.98);
nwr[place~"suburb|neighbourhood|quarter|borough"](35.99,-115.36,36.30,-114.98);
nwr[amenity=place_of_worship](35.99,-115.36,36.30,-114.98);
nwr[building=church](35.99,-115.36,36.30,-114.98);
nwr[place_of_worship=church](35.99,-115.36,36.30,-114.98);
nwr[amenity=police](35.99,-115.36,36.30,-114.98);
nwr[police=station](35.99,-115.36,36.30,-114.98);
nwr[amenity=hospital](35.99,-115.36,36.30,-114.98);
nwr[healthcare=hospital](35.99,-115.36,36.30,-114.98);
nwr[building=hospital](35.99,-115.36,36.30,-114.98);
);out center geom;'''
if '--fuel-only' in sys.argv:
    query='[out:json][timeout:30];nwr[amenity=fuel](35.99,-115.36,36.30,-114.98);out center geom;'
cache=root/'source-imagery'/('osm-fuel-details.json' if '--fuel-only' in sys.argv else 'osm-district-details.json')
if '--refresh' in sys.argv or not cache.exists():
    print('Requesting mapped features...',flush=True)
    request=urllib.request.Request('https://overpass-api.de/api/interpreter?'+urllib.parse.urlencode({'data':query}),headers={'User-Agent':'JC-City-Map/1.0 (geographic game detail import)'})
    with urllib.request.urlopen(request,timeout=60) as response:
        data=json.load(response)
    if data.get('remark'): raise RuntimeError(data['remark'])
    cache.write_text(json.dumps(data),encoding='utf8')
else: data=json.loads(cache.read_text(encoding='utf8'))
project=Transformer.from_crs(4326,32611,always_xy=True)
west,south,east,north=648949.782,3983561.814,683949.782,4018561.814
ox,oy=(west+east)/2,(south+north)/2
tiles={}; counts={}; seen=set(); surface_kinds={'pool','fairway','green','tee','bunker','water_hazard','lateral_water_hazard','rough','driving_range'}
for item in data['elements']:
    identity=(item.get('type'),item.get('id'))
    if identity in seen: continue
    seen.add(identity)
    tags=item.get('tags',{}); raw=item.get('geometry',[])
    if raw: points=[project.transform(p['lon'],p['lat']) for p in raw]
    else:
        p=item.get('center',item)
        if 'lon' not in p: continue
        points=[project.transform(p['lon'],p['lat'])]
    x=sum(p[0] for p in points)/len(points); y=sum(p[1] for p in points)/len(points)
    religion=str(tags.get('religion','')).lower()
    denomination=tags.get('denomination','')
    church=(tags.get('building')=='church' or tags.get('place_of_worship')=='church' or (tags.get('amenity')=='place_of_worship' and (religion=='christian' or religion.startswith('christian:') or (not religion and (denomination or 'church' in str(tags.get('name','')).lower())))))
    kind='fuel' if tags.get('amenity')=='fuel' else 'church' if church else 'school' if tags.get('amenity')=='school' else 'college' if tags.get('amenity') in {'college','university'} else 'police' if tags.get('amenity')=='police' or tags.get('police')=='station' else 'hospital' if tags.get('amenity')=='hospital' or tags.get('healthcare')=='hospital' or tags.get('building')=='hospital' else 'pool' if tags.get('leisure')=='swimming_pool' else 'course' if tags.get('leisure')=='golf_course' else tags.get('golf') or ('shopping' if tags.get('shop')=='mall' else 'neighborhood')
    geometry=None
    if kind in surface_kinds and len(points)>3 and points[0]==points[-1]:
        geometry=make_valid(Polygon(points)).intersection(box(west,south,east,north))
        if geometry.is_empty or geometry.area<.05:continue
    elif not (west<=x<east and south<=y<north):continue
    col=int((x-west)//1000)
    # Tile row numbering follows the source manifest's south-to-north grid.
    row=int((y-south)//1000)
    tile=f'C{col:02}_R{row:02}'
    feature={'id':f"osm-{item['type']}-{item['id']}",'kind':kind,'name':tags.get('name') or tags.get('brand') or tags.get('operator') or '', 'p':[[round(a-ox,2),round(oy-b,2)] for a,b in points]}
    if tags.get('addr:street'): feature['address']=' '.join(filter(None,[tags.get('addr:housenumber'),tags.get('addr:street')]))
    counts[kind]=counts.get(kind,0)+1
    if geometry is not None:
        minx,miny,maxx,maxy=geometry.bounds
        for c in range(max(0,int((minx-west)//1000)),min(34,int((maxx-west)//1000))+1):
            for r in range(max(0,int((miny-south)//1000)),min(34,int((maxy-south)//1000))+1):
                section=f'C{c:02}_R{r:02}';clip=geometry.intersection(box(west+c*1000,south+r*1000,west+(c+1)*1000,south+(r+1)*1000))
                polygons=[clip] if clip.geom_type=='Polygon' else [p for p in getattr(clip,'geoms',[]) if p.geom_type=='Polygon']
                for i,p in enumerate(polygons):
                    if p.area<.05:continue
                    convert=lambda ring:[[round(a-ox,2),round(oy-b,2)] for a,b in ring.coords]
                    rounded=make_valid(Polygon(convert(p.exterior),[convert(h) for h in p.interiors]))
                    pieces=[rounded] if rounded.geom_type=='Polygon' else [q for q in getattr(rounded,'geoms',[]) if q.geom_type=='Polygon']
                    for j,q in enumerate(pieces):
                        if q.area<.05:continue
                        fragment={**feature,'id':feature['id']+'@'+section+':'+str(i)+':'+str(j),'sourceId':feature['id'],'p':list(q.exterior.coords),'holes':[list(h.coords) for h in q.interiors]}
                        tiles.setdefault(section,[]).append(fragment)
    else:tiles.setdefault(tile,[]).append(feature)
out=root/'data'/('district-fuel-only' if '--fuel-only' in sys.argv else 'district-details'); out.mkdir(exist_ok=True)
for tile,features in tiles.items(): (out/(tile+'.json')).write_text(json.dumps(features,separators=(',',':')),encoding='utf8')
for path in out.glob('C??_R??.json'):
    if path.stem not in tiles:path.unlink()
manifest={'source':'OpenStreetMap contributors','license':'ODbL-1.0','url':'https://www.openstreetmap.org/copyright','fetched':data.get('osm3s',{}).get('timestamp_osm_base'), 'projection':'EPSG:32611','origin':[ox,oy],'tiles':sorted(tiles),'counts':counts,'fragments':sum(map(len,tiles.values())),'surfacePolicy':'Mapped polygons are clipped into every intersecting city tile; holes are retained.'}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf8')
print(json.dumps(manifest),flush=True)
