"""Compile terrain, land cover, tree locations, historic changes and water."""
from geo import *
from surface import sample_global
from math import floor
from scipy.ndimage import maximum_filter,median_filter
import osmium
from collections import Counter

def height():
 terrain=np.load(STAGE/'elevation.npy',mmap_mode='r')
 # Central 12.3 km @ 6 m, region @ 24 m. Values in decimetres.
 medium=np.rint(terrain[::4,::4]*10).astype('<u2')
 near=np.rint(terrain[3072:5121,3072:5121]*10).astype('<u2')
 far=sample_global(['demW.tif','dem.tif','north148.tif','north149.tif'],1025,120)
 assert far.min()>0
 send('terrain.bin.gz',delta(np.rint(far*2))+delta(medium))
 send('centre.bin.gz',delta(near))
def woodness(a):
 form=a['formation']; comm=a['vegCommunity'];cover=a['canopyCover']
 if 'FOREST' in form:return 228
 if 'WOODLAND' in form:return 135
 if 'GRASSLAND' in form:return 15
 if 'wetland' in comm.lower():return 94
 if 'Open Space' in comm:return 84
 if 'pine' in comm.lower() or 'plantation' in comm.lower():return 185
 if 'planting' in comm:return 165
 if 'Water' in comm:return 4
 return 30
def cover():
 n=3072;step=16
 height=np.load(STAGE/'elevation.npy',mmap_mode='r')
 s=np.load(STAGE/'settlement.npz')
 # R = canopy, G = neighbourhood observation/bracket, B = land use, A = irradiance.
 wood=np.full((n,n),42,'u1')
 use=np.zeros_like(wood)
 for a,g in read('Vegetation_Map_2026'):
  c=a['vegCommunity'] or ''
  k=82 if 'Urban Open Space' in c else 165 if 'Urban and developed' in c else 224 if 'plantation' in c.lower() else 0
  p=poly(g)
  raster_poly(wood,p,woodness(a),step,-EXTENT,-EXTENT)
  raster_poly(use,p,k,step,-EXTENT,-EXTENT)
 # Built-up extent from a second observation set, with no parcel-level precision implied.
 over=cv2.resize(np.uint8(s['wsf']>0),(n,n),interpolation=cv2.INTER_NEAREST)
 over=cv2.dilate(over,np.ones((3,3),'u1'))
 use[(use==0)&(over!=0)&(wood<80)]=165
 # Landmarks and sporting infrastructure are not built into this colour texture.
 age=cv2.resize(s['year'],(n,n),interpolation=cv2.INTER_LINEAR)
 # Urban parkland and house gardens. Keep reserves intact.
 wood=np.uint8(cv2.GaussianBlur(wood,(5,5),.82))
 use=cv2.GaussianBlur(use,(3,3),.7)
 a=cv2.resize(height,(n,n),interpolation=cv2.INTER_AREA)
 # Slopes, loose horizon occlusion and directional shade. Light from the NW.
 dz,dx=np.gradient(a,step)
 light=(.735+.57*dx+.46*dz)/np.sqrt(1+dx*dx+dz*dz)
 occlusion=np.zeros_like(a)
 for radius in [2,6,15,32,64]:
  g=cv2.blur(a,(radius*2+1,radius*2+1))
  occlusion=np.maximum(occlusion,(g-a)/(radius*step))
 shade=np.uint8(np.clip(170+(light-.735)*182-occlusion*190,22,255))
 # Quantise to enhance spatial compression.
 pack=np.stack([(wood//8)*8,np.uint8((age-1800).clip(0,255)),use//8*8,shade//3*3],axis=-1)
 send('ecology.bin.gz',cv2.resize(pack,(1024,1024),interpolation=cv2.INTER_AREA).tobytes())
 send('ecology-hd.bin.gz',pack.transpose(2,0,1).copy().tobytes())
 np.save(STAGE/'cover.npy',pack)
 cv2.imwrite(str(STAGE/'landuse.jpg'),cv2.resize(np.stack([use,wood,shade],axis=-1),(850,850)))
def environs():
 # Deliberately skip duplication of historic wetlands and smaller private ponds.
 epoch={399:1974,608:1987,610:1987,613:1994,897:1915,1008:1993,1010:1999,1133:2013,1173:2011,400:1997}
 from shapely.geometry.polygon import orient
 def coords(r):return np.round(np.asarray(r.coords)[:-1],1).tolist()
 dst=[]; past=[]
 for a,p in load_water():
  name=a['WATER_BODY_NAME'];typ=a['WATER_BODY_TYPE'];uid=a['OBJECTID']
  if uid in (572,399,608) or typ=='SWAMP' or p.area<3500:continue
  if uid==897:continue
  if uid==1360:epoch[uid]=1964
  if uid==1133:epoch[uid]=1915
  if name=='MOLONGLO RIVER' or uid in (439,1028):continue # continuous 4 m pages in reaches.py
  if typ=='RIVER' and name and 'MURRUMBIDGEE' in name:
   past.append(p);continue
  if typ=='RIVER' and not name:continue
  yr=epoch.get(uid, 0 if typ in ['RIVER','CREEK'] else 1988)
  for q in polygons(shp.segmentize(p.simplify(4.),65)):
   if q.area>1800:dst.append([yr,coords(q.exterior),*[coords(h) for h in q.interiors if Polygon(h).area>3500]])
 for q in polygons(shp.segmentize(shp.union_all(past).intersection(box(-24200,-24000,24200,24000)).simplify(6.),48)):
  if q.area>1400:dst.append([0,coords(q.exterior),*[coords(h) for h in q.interiors if Polygon(h).area>7000]])
 # Join the lake outlet to the Murrumbidgee. This short unsurveyed
 # downstream stretch uses current OSM geometry as a proxy in all years.
 f=osmium.FileProcessor(str(RAW/'Canberra.osm.pbf')).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('waterway'))
 for way in f:
  if way.id!=582763797:continue
  xy=np.array(project(*np.array([[p.lon,p.lat] for p in way.nodes]).T)).T
  outflow=LineString(np.vstack([[-5658,12322],xy])).simplify(1.9).buffer(3.7,quad_segs=3)
  for q in polygons(shp.segmentize(outflow,16)):
   dst.append([0,coords(q.exterior),*[coords(h) for h in q.interiors]])
  break
 send('water.json.gz',json.dumps(dst,separators=(',',':')).encode())
def plants():
 trees=[]
 for a,g in read('Mature_Trees_2020_Centre_Points'):
  h=a['crownHeight'];area=a['canopyArea']
  if h is None or area is None or h<3 or h>60:continue
  x,z=g['x']-E,N-g['y']
  trees.append([round(x*2),round(z*2),round(h*4),min(255,round(math.sqrt(area/math.pi)*8))])
 trees=np.array(sorted(trees,key=lambda p:(p[1]//400,p[0])),'i2')
 (STAGE/'legacy-trees.bin.gz').write_bytes(gzip.compress(trees[:,:2].tobytes()+trees[:,2:].astype('u1').tobytes(),mtime=0))
 print('trees',len(trees))
def extras():
 # Runways, rail and ovals from the December 2026 local OSM extract. Kept
 # distinct from ACT administrative data. Simplify to an aerial representation.
 out=[]
 years=np.load(STAGE/'settlement.npz')['year']
 def pack(kind,year,width,xy):
  if year==0:
   x,z=xy.mean(axis=0)
   year=min(2026,max(1926,round(years[round(z/24)+1024,round(x/24)+1024])+3))
   if math.hypot(x-151,z-1282)<450:year=max(year,1988)
   if kind=='parking' and math.hypot(x-590,z+1602)<600:year=max(year,1961)
  out.append([kind,year,width,np.round(xy,1).tolist()])
 f=osmium.FileProcessor(str(RAW/'Canberra.osm.pbf')).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('railway','leisure','aeroway','sport','landuse','amenity'))
 for way in f:
  t=way.tags
  rail=t.get('railway');rail='light_rail' if rail=='tram' else rail; air=t.get('aeroway'); typ=t.get('leisure')
  if rail not in ('rail','light_rail') and air not in ('runway','taxiway','apron') and typ not in ('pitch','track','stadium') and t.get('amenity')!='parking' and t.get('landuse')!='vineyard':continue
  try:xy=np.array(project(*np.array([[p.lon,p.lat] for p in way.nodes]).T)).T
  except Exception:continue
  if len(xy)<2:continue
  line=LineString(xy)
  x,z=line.centroid.coords[0]
  if abs(x)>15000 or z < -17000 or z>20400:continue
  if rail in ('rail','light_rail'):
   if rail=='light_rail' and z>-1680:continue
   pack('tram' if rail=='light_rail' else 'rail',2019.30 if rail=='light_rail' else 1914,3.1,np.array(line.simplify(.5).coords))
  elif air in ('runway','taxiway') and not line.is_closed:
   if np.hypot(x-6800,z-1200)<2700:pack(air,1940 if air=='runway' else 1998,45 if air=='runway' else 18,np.array(line.simplify(.8).coords))
  elif line.is_ring:
   p=Polygon(xy)
   if p.area<1400:continue
   if air:pack('apron',1998,0,xy)
   elif typ in ('pitch','stadium','track'):pack('pitch',0,0,np.array(p.simplify(.9).exterior.coords))
   elif t.get('amenity')=='parking' and p.area>4000:pack('parking',0,0,np.array(p.simplify(1.8).exterior.coords))
 send('extras.json.gz',json.dumps(out,separators=(',',':')).encode())
 print(Counter(a[0] for a in out))
if __name__=='__main__':
 import sys
 for op in sys.argv[1:] or ['height','cover','environs','extras']:globals()[op]()
