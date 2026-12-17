"""Streets, linework and public space, packed per neighbourhood."""
from paving import *
from collections import defaultdict
from scipy.spatial import cKDTree
from concurrent.futures import ThreadPoolExecutor
import math,struct
from shapely.ops import substring
DECOR=PUBLIC/'kerbs';DECOR.mkdir(exist_ok=True)
SIG,NIGHT=10,11
def split_line(l):
 n=math.ceil(l.length/1400)
 return [l] if n<2 else [substring(l,i/n,(i+1)/n,normalized=True) for i in range(n)]
def pack():
 p=Pavement()
 layers=defaultdict(bytearray); lamps=defaultdict(bytearray)
 years=np.load(STAGE/'settlement.npz')['year']
 y0=lambda x,z:float(years[int(np.clip(round(z/24)+1024,0,2048)),int(np.clip(round(x/24)+1024,0,2048))])
 summary=Counter()
 def line(kind,flag,width,age,l):
  if l.length<.3:return
  for v in split_line(l):
   if v.geom_type!='LineString':continue
   x,z=v.centroid.coords[0]
   if max(abs(x),abs(z))>=23100:continue
   i,j=key=tile(x,z)
   xy=np.rint((np.asarray(v.coords)[:,:2]-[D*i,D*j])*10)
   if np.max(np.abs(xy))>=32767:continue
   assert age>=1900 and 0<=flag<256
   layers[key]+=struct.pack('<BBHHH',kind,flag,int(np.clip(round(width*100),0,6000)),int(np.clip(round(age*10),19000,20264)),len(xy))
   layers[key]+=xy.astype('<i2').tobytes()
   summary[kind]+=1
 # Count junctions on the actual network, so an ordinary segment boundary
 # never interrupts paint or introduces a transverse line.
 ends=np.stack((shp.get_coordinates(shp.get_point(p.lines,0)),shp.get_coordinates(shp.get_point(p.lines,-1))),1)
 key=lambda a:tuple(np.rint(a*4).astype('int32'))
 # Merge coincident multi-carriageway nodes under survey tolerance and
 # include shared turning pockets immediately beside a signal.
 points=ends.reshape(-1,2)
 neighbours=cKDTree(points).query_ball_point(points,1.35,return_length=True).reshape(-1,2)
 junction=neighbours>=3
 signals=np.asarray([[g['x']-E,N-g['y']] for a,g in read('Traffic_Signal_Site_Assets') if a['FIXED_SIGNAL']=='FIXED SIGNAL'])
 is_signal=cKDTree(signals).query(ends.reshape(-1,2))[0].reshape(-1,2)<24
 sigs=0
 for k,(l,age,r,wd,(lanes,oneway,tunnel)) in enumerate(zip(p.lines,p.ages,p.ranks,p.widths,p.lanes)):
  if tunnel or (not r and (not oneway or lanes<2)):continue
  start,end=tuple(junction[k])
  signal=bool(np.any(is_signal[k]))
  length=l.length
  if wd<4.35 or length<6.8:continue
  if signal and (length<34 or np.all(is_signal[k])):continue
  if signal:start|=bool(is_signal[k,0]);end|=bool(is_signal[k,1])
  direction=int(oneway)
  # Skip short turn arcs where an inferred straight lane split would
  # overpaint a turning pocket or pedestrian crossing.
  c=shp.get_coordinates(shp.segmentize(l,4))
  sides=np.diff(c,axis=0);sides/=np.maximum(.0001,np.linalg.norm(sides,axis=1)[:,None])
  if length<62 and (np.linalg.norm(c[-1]-c[0])<length*.932 or np.any(np.sum(sides[:-1]*sides[1:],axis=1)<.72)):continue
  if start and end and length<26:continue
  # Preserve left-hand running. The side of an unsurveyed arrow cannot
  # be inferred reliably from centreline digitising order, so omit it.
  bits=min(5,lanes)+8*direction+16*start+32*end+64*int(r>=2)+128*int(signal)
  if signal:sigs+=1
  line(1,bits,wd,age,l)
 for age,width,l in p.access:line(2,0,width,age,l)
 # Restrict inferred ages to developed areas. Close to the basins and the
 # old settlement, the separate historical chronology takes precedence.
 def date(x,z):
  t0=max(1950,y0(x,z)+3)
  if np.hypot(x-144,z-1290)<450:t0=max(1988,t0)
  if -4860<x<3370 and -1230<z<1070:t0=max(1965,t0)
  if np.hypot(x+140,z+397)<266:t0=max(2001,t0)
  if np.hypot(x-590,z+1602)<800:t0=max(1962,t0)
  if -6290<x<-2590 and -9980<z<-5150:t0=max(1974,t0)
  if -6120<x<-2700 and 10120<z<14480:t0=max(1987,t0)
  return min(2026,round(t0,1))
 for a,g in read('Community_Path_Assets'):
  if a['OPERATIONAL_STATE']!='ACTIVE':continue
  for v in g['paths']:
   if len(v)<2:continue
   l=LineString(local(v)).simplify(.095)
   x,z=l.centroid.coords[0]
   if -1160<x<3080 and -2700<z<2110:continue # handled in precincts
   width=min(6,max(.95,a['AVERAGE_WIDTH'] or 1.5))
   line(3,int(a['PATH_SURFACE']=='ASPHALT'),width,date(x,z),l)
 for a,g in read('Pavement_Assets'):
  if a['OPERATIONAL_STATE']!='ACTIVE' or a['ASSET_SUB_TYPE'] not in ('SHOP/BUILDING PAVEMENT','FOOTPATH','SLAB'):continue
  for v in polygons(poly(g).buffer(0)):
   if v.area<10 or v.length>1395 or len(v.interiors)>0:continue
   x,z=v.centroid.coords[0]
   if np.hypot(x-144,z-1290)<280:continue
   line(4,int(a['PAVEMENT_MATERIAL']=='BRICK'),0,date(x,z),LineString(v.exterior).simplify(.11))
 for a,g in read('On_Road_Cycle_Lane_Assets'):
  if a['OPERATIONAL_STATE']!='ACTIVE':continue
  for v in g['paths']:
   if len(v)<2:continue
   l=LineString(local(v)).simplify(.093)
   x,z=l.centroid.coords[0]
   green=a['ASSET_SUB_TYPE']=='GREEN PAVEMENT PAINT'
   line(5,int(green),np.clip(a['WIDTH'] or 1.42,.8,2.6),max(2013 if green else 1999,date(x,z)),l)
 # Asset data gives column height and outreach. Direction estimated from
 # the closest centreline. Preserve deliberate darkness of the two decks.
 poles=[(g['x']-E,N-g['y'],a) for a,g in read('Streetlight_Column_Assets') if a['OPERATIONAL_STATE']=='ACTIVE']
 xy=np.array([q[:2] for q in poles])
 distance,match=p.near.query(xy)
 for (x,z,a),d,k in zip(poles,distance,p.owner[match]):
  if d>19.2 or abs(x)>17300 or abs(z)>19300:continue
  if np.hypot(x-144,z-1290)<230 or np.hypot(x-403,z+389)<165 or np.hypot(x-1654,z-612)<144:continue
  # The old crossing is low and narrow. Keep schematic columns off
  # its deck and out of the river/works beneath the new spans.
  if np.hypot(x+7560,z+1369.5)<121:continue
  i,j=owner=tile(x,z)
  h=float(np.clip(a['COLUMN_HEIGHT'] or 7.8,3.2,16.6))
  arm=float(np.clip(a['OUTREACH_ARM_LENGTH'] or 0,0,5.5))
  if h>15 and arm==0:continue
  t=max(date(x,z),p.ages[k])
  line0=p.lines[k]
  q=line0.interpolate(line0.project(Point(x,z)))
  theta=math.atan2(q.y-z,q.x-x)
  pair=a['OUTREACH_ARM_COUNT']==2 or a['LAMP_COUNT']==2
  lamps[owner]+=struct.pack('<hhHBBbB',round((x-i*D)*10),round((z-j*D)*10),round(t*10),round(h*10),round(arm*10),round(theta*127/np.pi),int(pair))
 first=json.loads((STAGE/'roads/index.json').read_text())
 keys={(i,j) for i,j,_ in first}|set(layers)|set(lamps)
 def save(key):
  i,j=key;path=STAGE/f'roads/{i}_{j}.bin'
  pavement=path.read_bytes() if path.exists() else bytes()
  cuts=layers[key];lights=lamps[key]
  p=gzip.compress(struct.pack('<II',1,len(pavement))+pavement,compresslevel=6,mtime=0)
  q=gzip.compress(struct.pack('<III',1,len(cuts),len(lights))+cuts+lights,compresslevel=6,mtime=0)
  (DEST/f'{i}_{j}.gz').write_bytes(p)
  (DECOR/f'{i}_{j}.gz').write_bytes(q)
  return [i,j,len(p),len(q)]
 with ThreadPoolExecutor(4) as pool:sizes=list(pool.map(save,sorted(keys)))
 writejson(PUBLIC/'streets.json',sizes)
 lengths=np.sum(sizes,axis=0)[2:]
 counts=dict(paint=summary[1],approaches=sigs,service=summary[2],paths=summary[3],pavement=summary[4],cycling=summary[5],lights=sum(len(v)//10 for v in lamps.values()),bytes=list(map(int,lengths)))
 writejson('data/evidence/streetscape.json',counts)
 print(counts)
if __name__=='__main__':pack()
