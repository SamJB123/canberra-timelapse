"""ACT public tree crowns and registered urban plantings in the study area."""
from act import *
from concurrent.futures import ThreadPoolExecutor
def trees(name):
 f='Tree_Assets' if name=='plantings' else 'Mature_Trees_2020_Centre_Points'
 url=ACT+'ACTGOV_'+f+'/FeatureServer/0/query'
 fields='NATIVE_OR_EXOTIC,GENUS' if name=='plantings' else 'crownHeight,canopyArea'
 params={'f':'json','geometry':','.join(map(str,BBOX)),'geometryType':'esriGeometryEnvelope','inSR':7855,'outSR':7855,'spatialRel':'esriSpatialRelIntersects','where':'1=1','outFields':fields+',OBJECTID','geometryPrecision':1,'orderByFields':'OBJECTID','resultType':'standard','resultRecordCount':16000}
 s=session();n=0
 dest=RAW/(name+'.json.gz')
 if dest.exists():return
 while True:
  params['resultOffset']=n
  part=RAW/(name+str(n)+'.part.gz')
  if not part.exists():
   r=s.get(url,params=params,timeout=100);r.raise_for_status()
   j=r.json()
   if not 'features'in j:raise ValueError(str(j)[:110])
   part.write_bytes(gzip.compress(r.content,compresslevel=3))
  else:j=json.loads(gzip.decompress(part.read_bytes()))
  n+=len(j['features'])
  print(name,n,flush=True)
  if not j['features'] or not j.get('exceededTransferLimit'):break
  time.sleep(.3)
 with gzip.open(RAW/(name+'.tmp'),'wt',compresslevel=4) as out:
  for part in sorted(RAW.glob(name+'*.part.gz'),key=lambda p:int(p.name[len(name):].split('.')[0])):
   for v in json.loads(gzip.decompress(part.read_bytes()))['features']:out.write(json.dumps(v,separators=(',',':'))+'\n')
 (RAW/(name+'.tmp')).replace(dest)
if __name__=='__main__':
 with ThreadPoolExecutor(2) as pool:list(pool.map(trees,['plantings','crowns']))
