"""Assemble actual carriageway polygons. Work in local projected metres.
The input is two independent ACT line datasets. Node their measured edges,
seed the bounded faces using centrelines, constrain gaps at missing edges by
local width, preserve medians, and keep the surveyed curvature at junctions.
An overlap halo makes each clipped piece independent of streaming order.
"""
from geo import *
from collections import defaultdict,Counter
from scipy.spatial import cKDTree
from road_diagnostics import rows
from urban import roads, D, tile
import pickle, sys, time
from concurrent.futures import ThreadPoolExecutor
DEST=PUBLIC/'streets'
DEST.mkdir(exist_ok=True)
name=STAGE/'street-network.pickle'
def network(force=False):
 if name.exists() and not force:
  return pickle.loads(name.read_bytes())
 from street_source import combine
 (lines,labels,ages,ranks,widths,ids),lanes,access=combine()
 edges=np.array([l for a,l in rows() if l.length>.11])
 edges=shp.simplify(edges,.065)
 # Clean small digitising errors without erasing skinny median strips.
 edges=shp.set_precision(edges,.04)
 data=dict(lines=lines,labels=labels,ages=ages,ranks=ranks,widths=widths,ids=ids,edges=edges,lanes=lanes,access=access)
 name.write_bytes(pickle.dumps(data,protocol=5))
 return data

def bounded_faces(edges,lines,widths,window):
 # Limit the search in open, unmapped areas. Extra width accommodates
 # flared intersections, parking bays, lane changes and terminal bulbs.
 halo=window.buffer(28,join_style='mitre')
 centre=shp.intersection(lines,halo)
 wide=shp.union_all(shp.buffer(centre,widths*.55+7.8,quad_segs=5),grid_size=.035)
 if not len(edges):return shp.union_all(shp.buffer(centre,widths*.5)).intersection(window)
 wall=shp.clip_by_rect(edges,*halo.bounds)
 wall=shp.get_parts(np.r_[wall,shp.get_parts(wide.boundary)])
 wall=wall[shp.get_dimensions(wall)==1]
 noded=shp.union_all(wall,grid_size=.04)
 faces=shp.get_parts(shp.polygonize(shp.get_parts(noded)))
 faces=faces[(shp.area(faces)>.025)&shp.intersects(faces,window)]
 faces=faces[shp.contains(wide,shp.point_on_surface(faces))]
 if len(faces):
  # Select the side containing travel lanes. A slight inward test avoids
  # transferring an incidental touch to an entire neighbouring island.
  fi,ci=shp.STRtree(centre).query(faces,predicate='intersects')
  contact=shp.length(shp.intersection(faces[fi],centre[ci]))
  amount=np.bincount(fi,contact*widths[ci],minlength=len(faces))
  a=shp.area(faces)
  hit=faces[(amount>.075*a)&((a>2100)|(amount>.275*a))]
  surface=shp.union_all(hit,grid_size=.025).buffer(0)
  # Where an outward search gets all the way through to the outer
  # envelope without touching a surveyed edge, revert to measured width.
  if not surface.is_empty:
   leaks=shp.intersection(surface.boundary,wide.boundary.buffer(.09))
   if not leaks.is_empty:
    trim=leaks.simplify(.12).buffer(8.15,quad_segs=5)
    core=shp.union_all(shp.buffer(centre,widths*.49,quad_segs=8),grid_size=.025)
    surface=shp.difference(surface,trim.difference(core),grid_size=.025).buffer(0)
 else:surface=Polygon()
 # A thin core along unrepresented runs makes the connected centre graph
 # a lower bound on the visible network, including isolated map gaps.
 uncovered=shp.difference(centre,surface,grid_size=.025)
 miss=~shp.is_empty(uncovered)
 if miss.any():
  fill=shp.buffer(uncovered[miss],widths[miss]*.475,quad_segs=8)
  surface=shp.union_all([surface,*fill],grid_size=.025)
 # Round only very small artefacts introduced by the planar overlay.
 surface=surface.buffer(.24,quad_segs=2).buffer(-.24,quad_segs=2)
 # The Memorial roundabout straddles a grid boundary. The inferred
 # approach width bites into its northern edge, although the two ACT
 # kerb arcs form an unbroken loop. Use that loop on both sides of the
 # seam, including the short strip of road just outside it.
 hub=Point(2284.76,-1520.41)
 if window.distance(hub)<20:
  arcs=edges[shp.dwithin(edges,hub,19.35)]
  [island]=[p for p in shp.get_parts(shp.polygonize(arcs)) if p.contains(hub)]
  assert 1000<island.area<1040
  surface=surface.union(island.buffer(1.2)).difference(island)
 return shp.intersection(surface,window,grid_size=.025)

class Pavement:
 def __init__(self,force=False):
  self.__dict__.update(network(force))
  self.lt=shp.STRtree(self.lines)
  self.et=shp.STRtree(self.edges)
  pts,idx=shp.get_coordinates(shp.segmentize(self.lines,3.),return_index=True)
  self.near=cKDTree(pts)
  self.owner=idx
 def part(self,x,z,n=768):
  win=box(x,z,x+n,z+n)
  region=box(x-39,z-39,x+n+39,z+n+39)
  ri=self.lt.query(region)
  wi=self.et.query(region)
  if not len(ri):return None
  pavement=bounded_faces(self.edges[wi],self.lines[ri],self.widths[ri],win)
  return pavement
 def preview(self,x,z,n=768,key='test',res=1200):
  g=self.part(x,z,n)
  win=box(x,z,x+n,z+n);s=res/n
  img=np.full((res,res,3),[79,85,70],np.uint8)
  for p in polygons(g):
   rings=[np.rint((np.array(r.coords)-[x,z])*s).astype('int32') for r in [p.exterior,*p.interiors]]
   cv2.fillPoly(img,rings,(173,181,180))
  for tree,c in [(self.et,(130,236,160)),(self.lt,(155,87,70))]:
   for l in tree.geometries[tree.query(win)]:
    cv2.polylines(img,[np.int32(np.rint((np.asarray(l.coords)-[x,z])*s))],False,c,1,cv2.LINE_AA)
  cv2.imwrite(str(STAGE/f'road-{key}.png'),img)
if __name__=='__main__' and '--preview' in sys.argv:
 a=Pavement('--refresh' in sys.argv)
 for x,z,n,key in [(275,-1920,650,'civic'),(125,128,740,'king'),(-5220,-5900,680,'bel'),(-2250,2350,810,'sub'),(-2990,-2900,1300,'artery')]:
  a.preview(x,z,n,key)


def triangles(p,block):
 # A constrained Delaunay mesh avoids sliver fans across long bends.
 # Quantise once, before triangulation, so adjacent faces share vertices.
 p=shp.set_precision(shp.simplify(p,.105),.1)
 p=shp.segmentize(p,14.)
 p=shp.set_precision(p,.1)
 for q in polygons(p):
  if q.area<.85:continue
  rings=[q.exterior,*q.interiors]
  verts=np.vstack([np.asarray(r.coords)[:-1] for r in rings])
  sizes=[len(r.coords)-1 for r in rings]
  m=len(verts)
  if m<3:continue
  faces=shp.constrained_delaunay_triangles(q)
  corners=shp.get_coordinates(faces).reshape(-1,4,2)[:,:3].reshape(-1,2)
  v=np.rint((verts-block)*10).astype('<i2')
  k=np.rint((corners-block)*10).astype('<i2')
  lookup=np.argsort(v.view('i4').ravel())
  vk=v.view('i4').ravel()[lookup]
  j=lookup[np.searchsorted(vk,k.view('i4').ravel())]
  if j.size==0:continue
  yield sizes,v,j.astype('<u2'),verts

def submesh(r,block,win):
 x,z=win
 try:
  surf=r.part(x,z)
 except shp.errors.GEOSException:
  # Retry pathological near-coincident endpoints on a coarser tolerance.
  region=box(x-39,z-39,x+807,z+807)
  ri=r.lt.query(region);wi=r.et.query(region)
  surf=bounded_faces(shp.set_precision(r.edges[wi],.1),shp.set_precision(r.lines[ri],.1),r.widths[ri],box(x,z,x+768,z+768))
 if surf is None or surf.is_empty:return bytearray(),[0]*7
 parts=[part for p in polygons(surf) if p.area>.4 for part in triangles(p,block)]
 if not parts:return bytearray(),[0]*7
 coords=np.vstack([p[-1] for p in parts])
 # Search the full width of each crossing, including its flared corner.
 # Otherwise a newer side road cuts a triangular notch in an older through
 # road as their different ages interpolate across one large triangle.
 ds,match=r.near.query(coords,k=23)
 ix=r.owner[match]
 nearest=r.ages[ix[:,0]]
 years=np.min(np.where(ds<=np.minimum(15.5,r.widths[ix]*.82+2.3),r.ages[ix],9999),axis=1)
 years=np.minimum(years,nearest)
 area=0
 out=bytearray()
 first=0;num=0
 for sizes,v,j,a in parts:
  m=len(v)
  out+=struct.pack('<HHH',len(sizes),m,len(j)//3)
  out+=np.asarray(sizes,'<u2').tobytes()
  stamps=np.rint(years[first:first+m]*10)
  out+=np.column_stack((v,stamps)).astype('<i2').tobytes()
  out+=j.tobytes()
  xy=v[j].astype('float64').reshape(-1,3,2)
  d=xy[:,1:]-xy[:,:1]
  area+=np.abs(d[:,0,0]*d[:,1,1]-d[:,1,0]*d[:,0,1]).sum()*.005
  first+=m;num+=len(j)//3
 # Independent samples from the centre graph, with endpoints on a cell
 # boundary attributed to exactly one cell. Include dead ends and elbows.
 xx,zz=r.near.data[r.sampletree.get((x,z),[])].T
 bad=0
 if len(xx):bad=int(np.count_nonzero(~shp.contains_xy(surf.buffer(.14),xx,zz)))
 return out,[len(parts),len(coords),num,area,surf.area,len(xx),bad]

def meshes(pav):
 keys=set()
 by=defaultdict(list)
 for k,(x,z) in enumerate(np.floor(pav.near.data/768).astype(int)):
  by[(int(x)*768,int(z)*768)].append(k)
  keys.add(((int(x)+2)//4,(int(z)+2)//4))
 pav.sampletree=by
 for i,j in sorted(keys):
  yield i,j
def process(pav,key):
 i,j=key;block=np.array([i*D,j*D])
 wins=[tuple(block+[x*768,z*768]) for x in range(-2,2) for z in range(-2,2)]
 out=bytearray()
 stats=np.zeros(7)
 for win in wins:
  body,info=submesh(pav,block,win)
  out+=body;stats+=info
 stage=STAGE/'roads';stage.mkdir(exist_ok=True)
 (stage/f'{i}_{j}.bin').write_bytes(out)
 return [i,j,len(out)],stats
def generate():
 t=time.time();p=Pavement('--refresh' in sys.argv)
 keys=list(meshes(p))
 total=np.zeros(7);size=0;manifest=[]
 with ThreadPoolExecutor(7) as pool:
  for k,(rec,stats) in enumerate(pool.map(lambda key:process(p,key),keys)):
   total+=stats;size+=rec[2];manifest.append(rec)
   if k%15==0:print('Cells',k,'/',len(keys),'MB',round(size/1e6,1),'s',round(time.time()-t,1),flush=True)
 print(total,flush=True)
 summary=dict(zip(['polygons','vertices','triangles','meshedArea','polygonArea','witnesses','outside'],map(float,total)))
 summary.update(act=int((p.ids>0).sum()),osm=int((p.ids<0).sum()),edges=len(p.edges),access=len(p.access))
 writejson('data/evidence/paving.json',summary)
 writejson(STAGE/'roads/index.json',manifest)
if __name__=='__main__' and '--preview' not in sys.argv:generate()

