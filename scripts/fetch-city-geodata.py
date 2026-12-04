import json,urllib.request,urllib.parse,concurrent.futures,time,os,collections
base='https://maps.clarkcountynv.gov/arcgis/rest/services/'
def query(path,p):
 url=base+path+'/query?'+urllib.parse.urlencode({'f':'json',**p})
 for attempt in range(3):
  try:
   d=json.load(urllib.request.urlopen(url,timeout=50))
   if 'error' in d:raise RuntimeError(str(d['error']))
   return d
  except Exception:
   if attempt==2:raise
   time.sleep(1)
ids_result=query('GISMO/scl_halo/MapServer/3',{'where':'1=1','geometry':'648949.782,3983561.814,683949.782,4018561.814','geometryType':'esriGeometryEnvelope','inSR':32611,'spatialRel':'esriSpatialRelIntersects','returnIdsOnly':'true'})
json.dump(ids_result,open('/tmp/road-ids.json','w'))
ids=sorted(json.load(open('/tmp/road-ids.json'))['objectIds']);batches=[ids[i:i+700] for i in range(0,len(ids),700)]
os.makedirs('/tmp/jc-road-download',exist_ok=True)
def batch(pair):
 i,chunk=pair;p='/tmp/jc-road-download/'+str(i)+'.json'
 if os.path.exists(p):return json.load(open(p))
 d=query('GISMO/scl_halo/MapServer/3',{'objectIds':','.join(map(str,chunk)),'outFields':'OBJECTID,STREET,STRCLASS,FDPHANTOM','returnGeometry':'true','outSR':32611,'geometryPrecision':2})
 if d.get('exceededTransferLimit'):raise RuntimeError('Incomplete batch')
 assert len(d['features'])==len(chunk),(len(d['features']),len(chunk))
 json.dump(d['features'],open(p,'w'));return d['features']
features=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
 for i,rows in enumerate(ex.map(batch,enumerate(batches))):
  features+=rows
  if i%20==0:print('Downloaded',len(features),flush=True)
assert len(features)==len(ids)
json.dump(features,open('/tmp/jc-roads-raw.json','w'))
print('Classes',collections.Counter(x['attributes']['STRCLASS'] for x in features),flush=True)
poi=query('GISMO/PointOfInterest/MapServer/3',{'where':'1=1','geometry':'648949.782,3983561.814,683949.782,4018561.814','geometryType':'esriGeometryEnvelope','inSR':32611,'spatialRel':'esriSpatialRelIntersects','outFields':'OBJECTID,FacName,Name,Address,FacFeature,Update_','returnGeometry':'true','outSR':32611})
assert not poi.get('exceededTransferLimit');json.dump(poi,open('/tmp/jc-poi-raw.json','w'));print('POIs',len(poi['features']),flush=True)
