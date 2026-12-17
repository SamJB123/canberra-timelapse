"""Local OSM landmark control points used to check dimensions and placement."""
from geo import *
import osmium
features=[]
f=osmium.FileProcessor(str(RAW/'Canberra.osm.pbf')).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.NODE | osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('name','man_made','historic'))
for t in f:
 name=t.tags.get('name','')
 if not name and t.tags.get('man_made')!='flagpole':continue
 try:
  if t.is_way():
   xy=np.array(project(*np.array([[p.lon,p.lat] for p in t.nodes]).T)).T
   s=Polygon(xy) if len(xy)>3 and np.allclose(xy[0],xy[-1]) else LineString(xy)
   x,z=s.centroid.coords[0];a=s.bounds
  else: x,z=project(t.location.lon,t.location.lat);a=()
 except Exception:continue
 if name=='' and np.hypot(x-151,z-1282)>450:continue
 kind=next((t.tags[k] for k in ['building','man_made','tourism','amenity','historic','highway','leisure','place','natural'] if k in t.tags),'')
 features.append(f'{name} {kind} {x:.1f} {z:.1f} {tuple(map(round,a))} {t.tags.get("height","")} {t.tags.get("start_date","")}')
(STAGE/'osm.txt').write_text('\n'.join(sorted(features)))
