"""Clip county road centerlines to the game's 1 km section grid."""
import json,math,collections,gzip
from datetime import datetime,timezone
from pathlib import Path
root=Path(__file__).resolve().parents[1];base=[648949.782,3983561.814];size=1000
rows=json.load(open('/tmp/jc-roads-raw.json'));tiles=collections.defaultdict(list);accepted=set();skipped=collections.Counter()
def clip(a,b,box):
 dx=b[0]-a[0];dy=b[1]-a[1];lo=0;hi=1
 for p,q in [(-dx,a[0]-box[0]),(dx,box[2]-a[0]),(-dy,a[1]-box[1]),(dy,box[3]-a[1])]:
  if abs(p)<1e-10:
   if q<0:return None
  elif p<0:lo=max(lo,q/p)
  else:hi=min(hi,q/p)
  if lo>hi:return None
 return [[round(a[0]+lo*dx,2),round(a[1]+lo*dy,2)],[round(a[0]+hi*dx,2),round(a[1]+hi*dy,2)]]
for r in rows:
 a=r['attributes'];kind=a['STRCLASS']
 if kind=='RAILROAD':skipped[kind]+=1;continue
 for points in r.get('geometry',{}).get('paths',[]):
  if len(points)<2:continue
  minx=min(p[0] for p in points);maxx=max(p[0] for p in points);miny=min(p[1] for p in points);maxy=max(p[1] for p in points)
  for c in range(max(0,math.floor((minx-base[0])/size)),min(34,math.floor((maxx-base[0])/size))+1):
   for row in range(max(0,math.floor((miny-base[1])/size)),min(34,math.floor((maxy-base[1])/size))+1):
    box=[base[0]+c*size,base[1]+row*size,base[0]+(c+1)*size,base[1]+(row+1)*size];paths=[];current=[]
    for p,q in zip(points,points[1:]):
     segment=clip(p,q,box)
     if segment and math.dist(*segment)>.05:
      if current and math.dist(current[-1],segment[0])<.03:current.append(segment[1])
      else:
       if current:paths.append(current)
       current=segment
     elif current:paths.append(current);current=[]
    if current:paths.append(current)
    for path in paths:tiles[f'C{c:02}_R{row:02}'].append({'id':a['OBJECTID'],'name':a['STREET'],'kind':kind,'points':path});accepted.add(a['OBJECTID'])
out=root/'data/roads';out.mkdir(parents=True,exist_ok=True)
for c in range(35):
 for r in range(35):
  key=f'C{c:02}_R{r:02}';(out/(key+'.json')).write_text(json.dumps(tiles[key],separators=(',',':')))
skipped['outside_or_degenerate_after_projection']=len(rows)-len(accepted)-skipped['RAILROAD']
for path in out.glob('*.json'):path.with_suffix('.json.gz').write_bytes(gzip.compress(path.read_bytes(),compresslevel=9,mtime=0))
manifest={'source':'https://maps.clarkcountynv.gov/arcgis/rest/services/GISMO/scl_halo/MapServer/3','retrieved':datetime.now(timezone.utc).date().isoformat(),'crs':'EPSG:32611','queriedRecords':len(rows),'roadRecords':len(accepted),'excluded':dict(skipped),'tilesWithRoads':sum(bool(x) for x in tiles.values()),'totalTiles':1225,'note':'Mapped centerlines; pavement widths, markings and sidewalks are gameplay approximations. No surveyed bridge decks or lane counts. Roads stream with available terrain sections.'}
(root/'data/road-network.json').write_text(json.dumps(manifest,indent=2)+'\n');print(manifest)
