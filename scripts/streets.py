"""Measure cross-sections of road centrelines against available ACT road edges.
Estimate spans without treating the width of a junction as the road width.
Extract other bridge deck geometries from OSM and match the ACT asset register.
"""
from geo import *
from urban import ROAD_DATES
from collections import Counter
import osmium
def widths():
 a=[]
 for attr,g in read('ROAD_EDGES_METRO'):
  if attr['EDGE_LIFECYLE_STAGE'] not in ['OPERATIONAL','CONSTRUCTED'] or attr['SEALED']!='YES':continue
  for p in g['paths']:
   if len(p)>1:a.append(LineString(local(p)))
 tree=shp.STRtree(a)
 measured={}
 counts=Counter()
 for attr,g in read('ROAD_CENTRELINES'):
  if attr['CL_LIFECYLE_STAGE'] not in ['OPERATIONAL','CONSTRUCTED']:continue
  k=str(attr['OBJECTID'])
  p=g['paths'][0][0]
  if not (-18900<p[0]-E<15500 and -20500<N-p[1]<22500): continue
  name=attr['ROAD_NAME'] or ''
  widths=[]
  for p in g['paths']:
   if len(p)<2:continue
   l=LineString(local(p))
   if l.length<8:continue
   for f in [.27,.5,.73]:
    d=f*l.length
    pts=np.array([l.interpolate(d+v).coords[0] for v in [-1,0,1]])
    v=pts[2]-pts[0];u=np.array([v[1],-v[0]])/max(.001,np.linalg.norm(v))
    cross=LineString([pts[1]-u*15,pts[1]+u*15])
    xy=[]
    for i in tree.query(cross,predicate='intersects'):
     xy+=shp.get_coordinates(a[i].intersection(cross)).tolist()
    if len(xy)<2:continue
    off=(np.asarray(xy)-pts[1])@u
    pos=off[off>1.4];neg=-off[off<-1.4]
    if not len(pos) or not len(neg):continue
    aa=pos.min();bb=neg.min()
    if max(aa,bb)>min(aa,bb)*1.72 or aa+bb>22:continue
    widths.append(aa+bb)
  if widths and np.ptp(widths)<=4.5:
   measured[k]=round(float(np.median(widths)),1)
   counts[name]+=1
 writejson(STAGE/'widths.json',measured)
 print('measured',len(measured),counts.most_common(10))
def bridges():
 g=[];a=[]
 for item,p in read('Bridge_Assets'):
  g.append(Point(p['x']-E,N-p['y'])); a.append(item)
 tree=shp.STRtree(g)
 f=osmium.FileProcessor(str(RAW/'Canberra.osm.pbf')).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('bridge'))
 d=np.load(STAGE/'settlement.npz')
 years=d['year']
 out=[]
 for t in f:
  kind=t.tags.get('highway')
  if kind not in ['trunk','motorway','primary','secondary','tertiary','residential','service','unclassified','motorway_link','trunk_link','secondary_link','primary_link','cycleway','footway','path'] or t.tags.get('bridge') in ('no','proposed'):continue
  try:xy=np.array(project(*np.array([[p.lon,p.lat] for p in t.nodes]).T)).T
  except Exception:continue
  if len(xy)<2:continue
  l=LineString(xy).simplify(.25)
  x,z=l.centroid.coords[0]; name=t.tags.get('name','').upper()
  if not (-15500<x<12600 and -17900<z<21300) or l.length<7:continue
  if x>8400 and z>2000: continue
  if np.hypot(x-403,z+389)<180 or np.hypot(x-1654,z-562)<175 or np.hypot(x-1817,z-254)<50 or np.hypot(x+4577,z-247)<190:continue
  if t.id==51801463 or (math.hypot(x-1200,z-405)<50 and name==''):continue
  i=tree.nearest(l.centroid)
  d=g[i].distance(l.centroid)
  half=a[i]['STRUCTURE_WIDTH']
  walking=kind in ('cycleway','footway','path')
  try:lanes=int(t.tags.get('lanes') or 2)
  except:lanes=2
  measured=bool(d<12 and half and (half<5.5 if walking else 4<half<6+lanes*4.25))
  width=half if measured else (3.1 if walking else 2.47+3.4*lanes)
  age=ROAD_DATES.get(name,years[round(z/24)+1024,round(x/24)+1024])
  age=max(1958,age)
  if name=='COPPINS CROSSING ROAD':age=1970
  if name=='GUNGAHLIN DRIVE':age=2008
  if name=='TUGGERANONG PARKWAY':age=1976
  tag=t.tags.get('start_date','')[:4]
  if tag.isdigit():age=int(tag)
  # The Acton flats photograph has no footbridges over the future
  # channel. Defer the current decks until the new creek and approaches.
  if -1195<x<-955 and -1575<z<-1290:age=max(1964,age)
  if walking and -4420<x<2575 and -2240<z<1700 and not tag.isdigit():age=max(1965,age)
  pts=shp.segmentize(l,9)
  out.append([round(float(age),1),round(width,1),int(walking),int(measured),np.round(np.array(pts.coords),1).tolist()])
 send('decks.json.gz',json.dumps(out,separators=(',',':')).encode())
 print('decks',len(out),'with matching width',sum(item[3] for item in out))
 writejson('data/evidence/road-summary.json',dict(crossSections=len(json.loads((STAGE/'widths.json').read_text())),bridges=len(out),widthMatches=sum(item[3] for item in out)))
if __name__=='__main__':
 widths()
 bridges()

