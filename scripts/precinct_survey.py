"""Inspect public OSM detail in existing data around landmark precincts."""
from geo import *
import osmium
from collections import Counter
def rows():
 f=osmium.FileProcessor(str(RAW/'Canberra.osm.pbf')).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
 for t in f:
  tags=dict(t.tags)
  if not any(k in tags for k in ('landuse','natural','leisure','man_made','amenity','building','building:part','historic','barrier','highway','landcover','garden:type','water','place','surface','tourism')):continue
  try:raw=t.nodes[0]; x,z=project(raw.lon,raw.lat)
  except Exception:continue
  if not (-1800<x<3810 and -3140<z<2410):continue
  try:xy=np.array(project(*np.array([[p.lon,p.lat] for p in t.nodes]).T)).T
  except Exception:continue
  if len(xy)<2:continue
  yield t.id,xy,tags
def localspace(points,x,z,yaw=37.26):
 a=math.radians(yaw)
 c,s=math.cos(a),math.sin(a)
 return (points-[x,z])@np.array([[c,-s],[s,c]])
if __name__=='__main__':
 for x,z,r,name in [(629,654,295,'old'),(144,1290,355,'new'),(2444,-1729,322,'memorial'),(1740,250,129,'bells')]:
  ctr=Counter();records=[]
  for id,pts,tags in rows():
   arr=localspace(pts,x,z)
   if np.hypot(*arr.mean(axis=0))>r:continue
   kind='/'.join(tags[k] for k in ('landuse','natural','leisure','building','building:part','amenity','highway','barrier','man_made','water','surface') if k in tags)
   ctr[kind]+=1
   records.append([kind,tags.get('name',''),[round(k,1) for k in [*arr.min(axis=0),*arr.max(axis=0)]],id])
  print(name,ctr.most_common(12))
  writejson(STAGE/(name+'-plans.json'),records)
