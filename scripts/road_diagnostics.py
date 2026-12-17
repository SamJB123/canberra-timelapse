from geo import *
from collections import Counter
def rows(name='ROAD_EDGES_METRO'):
 f='EDGE_LIFECYLE_STAGE' if name.startswith('ROAD_EDGES') else 'CL_LIFECYLE_STAGE'
 for a,g in read(name):
  if a[f] not in ('OPERATIONAL','CONSTRUCTED'):continue
  for q in g['paths']:
   if len(q)>1:yield a,LineString(local(q))
def inspect(name):
 r=list(rows(name))
 ends=Counter()
 for _,l in r:ends.update([l.coords[0],l.coords[-1]])
 print(name,len(r),Counter(ends.values()),sum(len(l.coords) for _,l in r),sum(l.length for _,l in r),flush=True)
 return r
if __name__=='__main__':
 r=inspect('ROAD_EDGES_METRO')
 c=inspect('ROAD_CENTRELINES')
 e=np.array([l for a,l in r])
 p=np.array(list(shp.polygonize(e).geoms))
 print('polygons',len(p),shp.area(p).sum(),sorted(shp.area(p))[-10:],flush=True)
 lengths=np.array([l.length for a,l in c])
 points=shp.line_interpolate_point([l for a,l in c],.5,normalized=True)
 ii,jj=shp.STRtree(p).query(points,predicate='within')
 print('centres inside polygons',len(ii),'of',len(c),lengths[ii].sum()/lengths.sum(),flush=True)
 print(Counter(a['HIERARCHY'] for a,l in c)-Counter(c[i][0]['HIERARCHY'] for i in ii),flush=True)
