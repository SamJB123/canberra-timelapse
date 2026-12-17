"""Extract paths for the central tram animation and selected footbridges."""
from geo import *
import osmium
f=osmium.FileProcessor(str(RAW/'Canberra.osm.pbf')).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('railway','bridge','construction'))
tram=[]
for t in f:
 wheel=t.tags.get('railway') in ('light_rail','tram')
 if not wheel and not t.tags.get('bridge'): continue
 try:
  a=np.array(project(*np.array([[p.lon,p.lat] for p in t.nodes]).T)).T
  l=LineString(a)
  x,z=l.centroid.coords[0]
 except Exception:continue
 if wheel and z>-3700 and z<-1700:
  tram.append(np.round(a,1).tolist())
  print('TRAM',t.tags.get('name'),round(l.length),np.rint(a[[0,-1]]).astype(int).tolist())
 if np.hypot(x-1740,z-244)<270 or np.hypot(x+7560,z+1350)<220 or np.hypot(x-409,z+386)<200 or np.hypot(x-1664,z-562)<158:
  print('BRIDGE',t.tags.get('name'),t.tags.get('highway'),round(l.length),np.rint(a[[0,-1]]).astype(int).tolist(),list(map(round,l.bounds)))
writejson(STAGE/'tram.json',tram)
