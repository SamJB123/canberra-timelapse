"""Secondary surface detail for the central precincts, in projected metres.
OSM geometries describe contemporary alignments, not archival path locations.
Inferred planting and paving dates are suppressed in dated-only mode.
"""
from precinct_survey import rows,localspace
from geo import *
from collections import Counter
def compile_detail():
 lake=np.load(STAGE/'lake.npz')
 shore=lake['sd']
 river=lake['river_distance']
 years=np.load(STAGE/'settlement.npz')['year']
 extra=[]
 stats=Counter()
 for i,p,t in rows():
  line=LineString(p)
  x,z=line.centroid.coords[0]
  if not (-1160<x<3080 and -2700<z<2110):continue
  if t.get('bridge') or t.get('tunnel') or t.get('indoor') or t.get('covered') or t.get('level') not in [None,'0'] or t.get('construction'):continue
  kind=None
  width=0
  closed=line.is_ring
  if t.get('highway') in ('footway','path','cycleway','pedestrian','steps'):
   kind='walk'
   if t.get('area')!='yes' or not closed:
    width=3 if t.get('highway')=='cycleway' else (4.4 if t.get('highway')=='pedestrian' else 1.86)
    try:width=float(t.get('width',width))
    except:pass
    width=max(1.18,min(width,9))
    if t.get('surface') in ('asphalt','gravel','ground','dirt'):kind='path'
  elif closed and (t.get('landuse')=='grass' or t.get('landcover')=='grass' or t.get('leisure')=='green'):kind='lawn'
  elif closed and t.get('natural')=='water' and t.get('water') in ['pond','reflecting_pool','fountain'] and Polygon(p).area<3600:kind='pond'
  elif closed and t.get('leisure')=='garden':kind='bed'
  elif t.get('barrier')=='hedge':
   kind='hedge';width=1.14
  elif closed and t.get('natural')=='beach':kind='sand'
  if not kind or line.length<2:continue
  if not width and (not closed or not 2<Polygon(p).area<72000):continue
  distance=lambda a,b:math.hypot(x-a,z-b)
  age=max(1945,min(2026,round(years[1024+round(z/24),1024+round(x/24)]+4)))
  u,v=localspace(np.array([[x,z]]),629,654)[0]
  if abs(u)<234 and -321<v<104:
   age=1927 if kind=='lawn' else 1934 if kind in ['hedge','bed'] else 1948
   if -316<v<-245 and abs(u)<63:age=1980
   if abs(u)<85 and -54<v<57:continue
  if distance(144,1290)<341:
   age=1988
   if distance(144,1290)<221:continue
  if distance(1740,250)<134:age=1970
  if distance(2444,-1729)<224:age=2004 if kind=='lawn' else 1971
  if distance(-140,-397)<198:age=2001
  if distance(1647,-957)<63:age=1880 if kind=='lawn' else 1934
  if distance(694,-2272)<246 and kind in ('walk','path'):age=2019
  if distance(633,3)<125:age=1968
  if distance(1191,290)<97:age=1980
  if distance(1284,468)<120:age=1982
  if distance(1755,-380)<55:age=1964
  if t.get('highway')=='cycleway':age=max(1974,age)
  if t.get('start_date','')[:4].isdigit():age=int(t['start_date'][:4])
  # Keep contemporary shoreline paths out of the old floodplain. Test the
  # entire way, since its midpoint may be nowhere near a lake-side end.
  samples=np.array(shp.segmentize(line,12).coords)
  ix=np.clip(np.rint(samples[:,0]/4+1536).astype('i'),0,3072)
  iz=np.clip(np.rint(samples[:,1]/4+768).astype('i'),0,1536)
  if np.any(shore[iz,ix]>-75) or np.any(river[iz,ix]<38) or kind=='sand': age=max(age,1965)
  if np.min(np.hypot(samples[:,0]-144,samples[:,1]-1290))<302: age=max(age,1988)
  if np.min(np.hypot(samples[:,0]-2444,samples[:,1]+1729))<184:
   age=max(age,2004 if kind=='lawn' else 1971)
   # The court, colonnades and water are modelled in their own phases.
   if distance(2444,-1729)<65:continue
  if not (1824<=age<=2026):continue
  result=line.simplify(.23,preserve_topology=True)
  xy=np.array(result.coords)
  if not width:xy=xy[:-1]
  if len(xy)<(2 if width else 3):continue
  extra.append([kind,age,round(width,2),np.round(xy,1).tolist()])
  stats[kind]+=1
 send('precincts.json.gz',json.dumps(extra,separators=(',',':')).encode())
 writejson('data/evidence/precincts.json',dict(stats))
 print(stats)
if __name__=='__main__':compile_detail()
