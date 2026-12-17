"""Exposed faces from surveyed and interpreted Parliament House parts.
Overlapping nested parts are solids, not independent hollow boxes. Construct
the exterior of their union at each vertical interval. This removes internal
walls and the duplicate chamber façades previously visible during building.
"""
from geo import *
from collections import Counter,defaultdict
import pyarrow.parquet as pq
b=pq.read_table(RAW/'building_parts.parquet')
g=shp.transform(shp.from_wkb(b['geometry'].to_numpy()),project,interleaved=False)
k=np.where(shp.distance(g,Point(144,1291))<205)[0]
u=37.26*math.pi/180;v,w=math.cos(u),math.sin(u)
parts=[]
mirrored=0
for i in k:
 r=b.slice(int(i),1).to_pylist()[0]
 q=shp.get_parts(g[i])[0]
 xy=lambda ring:np.round((np.asarray(ring.coords)-[143.6,1290.7])@[[v,-w],[w,v]],2)
 if r['roof_shape']=='skillion' or r['roof_color']=='#9BAD60':continue
 pts=xy(q.exterior)
 if any(z<-114 and abs(x)<37 for x,z in pts):continue
 ht=r['height'] or 11.2
 lo=r['min_height'] if r['min_height'] is not None else -1.25
 if lo>=ht:continue
 colour=lambda key,d:int((r[key] or d).lstrip('#'),16)
 roof=colour('roof_color','#d4cebb');wall=colour('facade_color','#c8c0ae')
 ring=[pts]+[xy(z) for z in q.interiors]
 parts.append((Polygon(ring[0],ring[1:]),lo,ht,roof,wall))
 # Estimate missing western volumes by the opposite wing, retaining ends.
 if np.min(pts[:,0])>41 and max(abs(pts[:,1]))<145 and any(x>70 and abs(z)<106 for x,z in pts):
  mirror=[a*[-1,1] for a in ring]
  parts.append((Polygon(mirror[0],mirror[1:]),lo,ht,roof,wall));mirrored+=1
parts.sort(key=lambda obj:(obj[2],obj[0].area))
shape=np.array([shp.set_precision(p.buffer(0),.01) for p,*_ in parts])
bottom,top,roof,wall=map(np.array,zip(*[row[1:] for row in parts]))
floors=np.unique(np.r_[bottom,top])
exteriors=defaultdict(list)
counts=Counter()
roofs=[]
for i,h in enumerate(top):
 cover=np.flatnonzero(((top>h)&(bottom<=h))|((top==h)&(np.arange(len(top))<i)))
 visible=shape[i]
 if len(cover):
  mask=shp.union_all(shape[cover])
  visible=shp.difference(visible,mask)
 for a in polygons(visible):
  if a.area<.004:continue
  edges=[np.round(np.array(path.coords),2).tolist() for path in [a.exterior,*a.interiors]]
  roofs.append([edges,float(h),int(roof[i])])
for y0,y1 in zip(floors[:-1],floors[1:]):
 selected=np.flatnonzero((bottom<=y0)&(top>=y1))
 if not len(selected):continue
 output=shp.union_all(shape[selected],grid_size=.01)
 seg=[]
 for p in polygons(output):
  for boundary in [p.exterior,*p.interiors]:
   xy=np.round(np.array(boundary.coords),2)
   seg.extend((tuple(a),tuple(z)) for a,z in zip(xy,xy[1:]) if np.linalg.norm(a-z)>.01)
 if not seg:continue
 tree=shp.STRtree(shp.boundary(shape[selected]))
 ids=tree.query_nearest(shp.points(np.mean(seg,axis=1)),all_matches=True)
 match=np.full(len(seg),len(parts))
 np.minimum.at(match,ids[0],selected[ids[1]])
 for (a,z),j in zip(seg,match):
  key=(*min(a,z),*max(a,z),int(wall[j]))
  lows=exteriors[key]
  if lows and lows[-1][1]==y0:lows[-1][1]=y1
  else:lows.append([y0,y1])
walls=[[float(x),float(z),float(a),float(b),float(lo),float(hi),colour] for (x,z,a,b,colour),spans in exteriors.items() for lo,hi in spans]
Path('src/models/chambers.json').write_text(json.dumps(dict(roofs=roofs,walls=walls),separators=(',',':')))
stats=dict(observed=len(parts)-mirrored,mirrored=mirrored,exteriorRoofFaces=len(roofs),wallPanels=len(walls),bands=len(floors)-1)
writejson('data/evidence/parliament.json',stats)
print(stats)
