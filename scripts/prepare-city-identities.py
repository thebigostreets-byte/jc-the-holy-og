"""Match county POIs to 2014 roof footprints; preserve unmatched records separately."""
import json,gzip,struct,math
from pathlib import Path
root=Path(__file__).resolve().parents[1]
points=json.load(open('/tmp/jc-poi-raw.json'))['features']
sections=json.loads((root/'city-manifest.json').read_text())['manifest']['sections']
matched={};unmatched=[]
def acc(g,b,start,index):
 a=g['accessors'][index];v=g['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC3':3}[a['type']];fmt={5126:'f',5125:'I',5123:'H'}[a['componentType']];sz=struct.calcsize(fmt)*n;off=start+v.get('byteOffset',0)+a.get('byteOffset',0)
 return [struct.unpack_from('<'+fmt*n,b,off+i*v.get('byteStride',sz)) for i in range(a['count'])]
def inside(x,z,a,b,c):
 def cross(p,q):return (q[0]-p[0])*(z-p[2])-(q[2]-p[2])*(x-p[0])
 s=[cross(a,b),cross(b,c),cross(c,a)];return min(s)>=-.01 or max(s)<=.01
for section in sections:
 lo=section['bounds'];candidates=[p for p in points if lo[0]<=p['geometry']['x']<=lo[2] and lo[1]<=p['geometry']['y']<=lo[3]]
 path=root/(section['uri']+'.gz')
 if not candidates or not path.exists():continue
 b=gzip.decompress(path.read_bytes());n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);start=28+n
 for poi in candidates:
  px=poi['geometry']['x']-lo[0];pz=lo[1]-poi['geometry']['y'];hits=[]
  for node in g['nodes']:
   e=node.get('extras',{});box=e.get('collider');t=node.get('translation',[0,0,0]);x=px-t[0];z=pz-t[2]
   if not box or not(box['min'][0]<=x<=box['max'][0] and box['min'][2]<=z<=box['max'][2]):continue
   for prim in g['meshes'][node['mesh']]['primitives']:
    if not g['materials'][prim['material']]['name'].endswith('_roof'):continue
    pos=acc(g,b,start,prim['attributes']['POSITION']);indices=[x[0] for x in acc(g,b,start,prim['indices'])]
    if any(inside(x,z,*[pos[k] for k in indices[i:i+3]]) for i in range(0,len(indices),3)):
     area=(box['max'][0]-box['min'][0])*(box['max'][2]-box['min'][2]);hits.append((area,e['buildingId']));break
  if hits:
   bid=min(hits)[1];a=poi['attributes'];record={'name':a.get('FacName') or a.get('Name'),'address':a.get('Address'),'category':a.get('FacFeature'),'sourceId':a['OBJECTID'],'sourceUpdated':a.get('Update_'),'match':'point inside source roof footprint','tile':section['id']}
   # Primary destination beats a meeting-facility label on the same footprint.
   if bid not in matched or 'Meeting' in matched[bid].get('category',''):matched[bid]=record
used={x['sourceId'] for x in matched.values()}
for p in points:
 if p['attributes']['OBJECTID'] not in used:unmatched.append({'name':p['attributes']['FacName'],'sourceId':p['attributes']['OBJECTID']})
out={'source':'https://maps.clarkcountynv.gov/arcgis/rest/services/GISMO/PointOfInterest/MapServer/3','retrieved':'2026-09-30','note':'County POI names may reflect older records. Geometry is a 2014 snapshot. Only footprint-contained matches are applied. Facade art remains generated.','buildings':matched,'unmatched':unmatched}
(root/'data').mkdir(exist_ok=True);(root/'data/building-identities.json').write_text(json.dumps(out,separators=(',',':')))
print('Matched',len(matched),'Unmatched',len(unmatched));print([x['name'] for x in matched.values()][:30])
