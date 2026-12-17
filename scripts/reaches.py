"""The Molonglo from the ACT boundary to the Murrumbidgee.

ACTmapi river polygons provide the present-day banks. The 1958 registered
photographs constrain centre lines in the drowned reach. Widths, works, water
levels and the change in the head of the pool during filling are estimated.
"""
from geo import *
import osmium
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
from lake import old_river, FSL

def lines():
 f=osmium.FileProcessor(str(RAW/'Canberra.osm.pbf')).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('waterway'))
 ways={}
 for w in f:
  if w.tags.get('waterway')!='river':continue
  if w.tags.get('name') not in ['Molonglo River','Murrumbidgee River','Queanbeyan River']:continue
  ways[w.id]=np.array(project(*np.array([[n.lon,n.lat] for n in w.nodes]).T)).T
 def join(*ids):
  v=[ways[i] for i in ids]
  for a,b in zip(v,v[1:]):assert np.linalg.norm(a[-1]-b[0])<1
  return LineString(np.vstack([v[0]]+[p[1:] for p in v[1:]]))
 lo=join(247764088,184906464,247764315,462525802,247557167,487084095,358278578,608223993,358279342,247557046,153111376)
 hi=join(31539624,791209723,791209722,72860859,358330815,360493054,5071213,358505727)
 return [lo,LineString(np.array(hi.coords)[::-1])]
def densify(line,step=2):
 return shp.get_coordinates(shp.line_interpolate_point(line,np.arange(0,line.length,step)))
def profile():
 elev=np.load(STAGE/'elevation.npy',mmap_mode='r')
 for k,l in enumerate(lines()):
  pts=densify(l)
  if k:pts=pts[:np.argmax(pts[:,0]>17788)]
  h=grid(elev,*pts.T)
  print('WEST' if not k else 'EAST')
  for i in range(0,len(pts),250):
   q=np.quantile(h[i:i+250],[.1,.5,.9])
   print(i*2,*np.rint(pts[i]).astype(int),*q.round(1))


# Read-offs on the independent reach_survey mosaic. Each triple is
# (column, row, estimated half-width in metres), with grids expressed by
# (x0, z0, metres/pixel). The bars at the Pialligo bend matter at low water.
EAST=[
 (2600,550,2.,[
  (57,216,18),(62,205,18),(74,190,17),(89,181,18),(111,170,16),(129,163,17),
  (151,150,18),(172,143,20),(191,134,19),(217,113,19),(239,96,15),(259,83,14),
  (275,75,15),(295,69,15),(314,67,15),(339,73,14),(360,82,14),(378,100,15),(392,119,12),
  (402,136,13),(411,155,14),(414,176,15),(420,190,13),(432,198,10),(451,213,12),
  (491,217,14),(504,219,12),(527,225,10),(547,225,11),(571,228,12),(590,238,13),
  (601,255,12),(606,281,11),(616,305,13),(638,319,12),(659,328,13),(686,335,11),
  (707,334,13),(729,330,14),(747,325,13),(765,317,13),(783,305,12),(803,289,12),
  (819,271,11),(833,251,10),(842,225,11),(850,185,12),(852,155,11),(860,134,14),
  (870,116,13),(882,105,14),(904,95,15)]),
 (4080,570,2.5,[
  (148,80,14),(170,77,12),(191,76,12),(205,74,10),(224,77,10),(247,90,10),
  (269,105,10),(282,121,9),(292,143,9),(292,166,8),(286,177,10),(277,201,9),
  (266,239,11),(251,260,10),(235,282,9),(224,306,9),(223,327,10),(227,347,10),
  (235,369,9),(248,393,11),(266,413,11),(285,437,10),(299,452,10),(321,469,9),
  (343,484,11),(363,503,14),(374,520,16),(380,541,17),(380,558,15),(371,580,15),
  (356,602,15)]),
 (4660,2010,2.5,[(108,53,13),(89,81,14),(74,103,14),(69,124,15),(67,148,14),
  (74,169,12),(87,189,10),(106,208,11),(131,225,10),(154,231,11),(177,232,11),
  (196,236,10),(220,239,12),(252,246,14),(287,258,16),(330,274,17),(362,283,16),
  (395,286,14),(424,288,15),(449,299,14),(471,315,15),(487,332,16),(495,350,15)]),
 (5620,2600,2.,[(146,168,15),(156,195,16),(166,224,16),(178,248,16),(191,277,16),(202,300,15),(213,325,16)])
]
WEST=[(-5250,-150,2.6,[(241.15,143.85,18),(232,160,17),(220,187,15),(211,216,14),
 (205,243,13),(202,273,12),(204,304,14),(209,337,13),(215,361,13),(213,387,14),
 (207,422,15),(203,456,16),(201,474,14),(190,501,14),(171,530,13),(154,551,14)])]

CREEK=[(1700,850,2.35,[(283,299,7),(286,313,7),(289,331,6),(293,349,6),(302,365,6),(317,385,6),(338,400,5),(359,405,5)]),
 (2400,1350,2.8,[(55,163,5),(80,159,5),(95,163,5),(112,176,5),(131,187,5),(150,188,5),
 (173,183,5),(194,190,5),(204,204,5),(210,230,5),(218,251,5),(234,263,5),(258,257,4),
 (277,256,4),(293,250,5),(309,252,5),(325,264,4),(328,277,4),(318,297,4),
 (313,310,4),(319,332,4),(322,348,4),(322,377,4),(326,398,4),(324,423,4),
 (325,450,4),(323,476,4),(321,506,4),(322,535,4)]),
 (3020,2490,2.,[(145,207,4.5),(148,229,4.4),(145,249,4.5),(142,269,4),(142,298,4.5),(144,320,4.3),(144,343,4.4)])]
def trace(which):
 rows=[WEST,EAST,CREEK][which]
 a=np.vstack([np.c_[np.array(p)[:,:2]*s+[x,z],np.array(p)[:,2]] for x,z,s,p in rows])
 core=old_river()
 if which<2:a[0,:2]=core[-1 if which else 0]
 # Match the central curve's incoming tangent, rather than introducing
 # an angular joint at the boundary of two aerial runs.
 prev=core[-7 if which else 6] if which<2 else a[0,:2]+[0,-8]
 a=np.vstack([np.r_[prev,a[0,2]],a])
 s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(a[:,:2],axis=0),axis=1))]
 m=np.arange(s[1],s[-1],1.25)
 xy=CubicSpline(s,a[:,:2])(m)
 assert LineString(xy).is_simple
 return xy,PchipInterpolator(s,a[:,2])(m)

STEP=4
N=64
SIZE=N*STEP
PAD=4
def segment_tree(shape):
 seg=[]
 for p in polygons(shape):
  for ring in [p.exterior,*p.interiors]:
   pts=np.asarray(ring.coords)
   seg.append(np.stack([pts[:-1],pts[1:]],axis=1))
 return shp.STRtree(shp.linestrings(np.concatenate(seg)))
def distances(poly,tree,coords):
 _,d=tree.query_nearest(shp.points(coords),return_distance=True,all_matches=False)
 return np.where(shp.contains_xy(poly,*coords.T),d,-d)
def terrain(elev,x,z):
 coarse=grid(elev[::4,::4],x,z)
 return coarse+(grid(elev,x,z)-coarse)*smooth(6144,5744,np.maximum(abs(x),abs(z)))

# The ACT contours are rounded over flat water. Estimate a monotone profile
# using the lower centre of each 150 m reach. Constrain the approaches using
# the old valley stage. Do not carry the level of the lake past the dam.
def grade(elev,pts,which):
 from scipy.optimize import isotonic_regression
 ys=grid(elev,*pts.T)
 m=np.arange(len(pts))*2
 alt=np.array([np.percentile(ys[i:i+75],38) for i in range(0,len(ys),75)])
 alt=isotonic_regression(alt,increasing=bool(which)).x
 h=gaussian_filter1d(np.interp(m,m[::75]+74,alt),70,mode='nearest')
 if which==2:
  return PchipInterpolator([1400,1550,1680,1810,2070,2320,2590,2790,3060,3510,4100,4800,5600,6400,7100,8000,9000,10000],
   [552.23,552.25,552.63,553.22,554.03,554.84,555.37,555.93,557.23,558.44,560.3,562.18,564.02,566.16,568.14,571.65,575.82,580.08])(pts[:,1])
 if which:
  target=PchipInterpolator([0,92,620,2050,3480,4640,5610,6330,7400],[553,553.1,553.4,554.1,554.74,555.33,555.95,556.66,557.35])(np.minimum(m,7400))
  h=target+(h-target)*smooth(5920,7750,m)
  return np.maximum.accumulate(h)
 target=np.interp(m,[0,72,720,1250,1720,2350],[539.2,539.18,538.98,538.46,538.22,538.12])
 h=target+(h-target)*smooth(1310,2630,m)
 return np.minimum.accumulate(h)

class Reach:
 def __init__(self,shape,which,line,elev):
  self.east=which
  self.poly=shape.buffer(.5).buffer(-.5).simplify(.19)
  self.edges=segment_tree(self.poly)
  shp.prepare(self.poly)
  pts=densify(line)[:15120 if which else None]
  self.line=cKDTree(pts)
  self.alt=grade(elev,pts,which)
  xy,self.width=trace(which)
  self.old=cKDTree(xy)
  self.preview=xy
  # Broad, sparse support in 256 m map pages. A border on every side
  # gives neighbouring tiles identical distance samples and derivatives.
  p=shp.union_all([self.poly,LineString(xy)]).buffer(145)
  x0,z0,x1,z1=p.bounds
  self.tiles=[]
  for j in range(math.floor(z0/SIZE),math.ceil(z1/SIZE)):
   for i in range(math.floor(x0/SIZE),math.ceil(x1/SIZE)):
    if p.intersects(box(i*SIZE,j*SIZE,(i+1)*SIZE,(j+1)*SIZE)):self.tiles.append((i,j))
 def apply(self,x,z,t,surface):
  xy=np.c_[x.ravel(),z.ravel()]
  dist,idx=self.line.query(xy)
  pos=idx.reshape(x.shape)*2.
  level=self.alt[idx].reshape(x.shape)
  # A small low-pass on the along-channel level across islands removes
  # spurious staircases at nearest-segment divides.
  blur=lambda v,r:cv2.GaussianBlur(v,(0,0),r)
  level=blur(level,1.18)
  sd=distances(self.poly,self.edges,xy).reshape(x.shape)
  if self.east==2:
   level=np.interp(z,np.arange(1400,10300,2),self.alt)
   # Some mapped upper reaches are less than one sample across.
   # Retain one narrow, connected filament at the 4 m grid resolution.
   sd=blur(sd,.39)+1.24*smooth(2600,2910,z)
  else:sd=blur(sd,.68)
  d,j=self.old.query(xy)
  # Restore small bar formations using georeferenced noise scaled in metres,
  # as on the pre-lake reach. Taper out where the banks have not moved.
  wiggle=1.16*np.sin(x*.061+z*.073)+1.27*np.sin(x*.123-z*.034)+.55*np.sin(x*.37+z*.079)
  historic=(self.width[j]-d).reshape(x.shape)+wiggle
  # Keep the narrow upper channels legible without replacing their ACT outline.
  shared=sd+wiggle*.45
  if self.east==2:
   along=(z-1575)*.8+(x-2392)*.6
   beyond=smooth(3020,3140,z)
   extension=smooth(3020,3130,z)
  elif self.east:
   along=(x-2734.1)*.306-(z-983.5)*.952
   along=np.where(x>2850,np.maximum(along,x-2850),along)
   beyond=smooth(5660,5910,pos)
   extension=smooth(5650,5900,pos)
  else:
   along=(z-224)*.839-(x+4623)*.545
   along=np.where(x<-4750,np.maximum(along,-4750-x),along)
   beyond=smooth(740,1080,pos)
   extension=smooth(1,8,(z-247)*.839-(x+4577)*.545)
   extension=np.where(near_gate(x,z),extension,1.)
  old=historic+(shared-historic)*beyond
  new=old if self.east else shared
  # Across the final overlap preserve the photographed low-water channel
  # until the works begin. In the modern state the published polygon takes
  # precedence. The two centrelines differ by several metres here.
  if self.east:
   retained=(np.maximum(3.48,self.width[j]*.77)-d).reshape(x.shape)
   old=np.maximum(old,retained)
  start=smooth(-24,15,along)
  influence=np.maximum(sd,old)
  # No rectangular cut at the page limit. Keep the surveyed terrain where
  # it does not need to follow a cut or a reconstructed channel.
  inband=smooth(-68,-14,influence)
  active=smooth(-55,-34,influence)
  prev=t['pre'];post=t['post']
  original=surface+prev
  current=surface+post
  # Blend a shallow channel with a damp berm and natural shelf. Do not
  # imprint the present head of the pool on the surrounding floodplain.
  channel=level+np.clip(-old*.209,-1.65,2.65)+.29*np.sin(x*.052-z*.091)*smooth(-4,-18,old)
  weight=inband*start
  broad=(1-beyond)*smooth(-115,-35,sd) if self.east else 0.
  weight=np.maximum(weight,broad*start)
  pre=original+(channel-original)*weight
  t['pre']=pre-surface
  if self.east:
   # As water rises above the pre-lake banks it occupies the mapped shelf.
   # The reconstructed channel is left open throughout the dry months.
   depth=np.maximum(.36,np.minimum(1.77,(FSL-level)*.47))
   shelf=FSL-np.clip((sd-.15)*.109,-2.37,depth)
   shelf=np.where(old>0,np.minimum(shelf,level-1.04),shelf)
   mod=shelf+(channel-shelf)*beyond
   near=smooth(-14,20,along)
   join=((x>2260)&(x<2480)&(z>1490)&(z<1690)) if self.east==2 else ((x>2590)&(x<2820)&(z>858)&(z<1100))
   # The ACT lake polygon and ACT upper river meet along an administrative
   # cross-section. Their *union* is the wet edge there.
   overlap=np.where(join,smooth(7,24,np.maximum(t['shore'],sd)+26)*smooth(45,12,abs(along)),0.)
   held=np.maximum(inband*near,overlap)
   if self.weld is not None:
    coast=np.where(join,distances(self.weld[0],self.weld[1],xy).reshape(x.shape),sd) if np.any(join) else sd
   else:coast=sd
   new_edge=np.where(join,coast,np.maximum(t['shore'],sd))
   # On the transition cross-section keep the buried low-flow channel
   # below the lowest access level, including during the earthworks.
   seam=FSL-np.clip(new_edge*.105,-2.55,depth)
   seam=np.minimum(seam,level+np.clip(-np.maximum(old,t['banks'])*.22,-1.36,4.3))
   mod=mod+(seam-mod)*overlap
   t['post']=current+(mod-current)*held-surface
   t['shore']=new_edge
   # Keep a separate access surface for this upstream reach. Start with
   # local bank height, rising with the river so the pool cannot climb
   # upstream ahead of its supply level.
   access=np.minimum(FSL,np.maximum(level+.03,surface+t['post']))
   in_pool=(new_edge>=0)&((sd>=0)|join)&(t['first']>10)
   t['first']=np.where(in_pool&(extension<1)&(level<=FSL),access-LEVEL,t['first'])
   wet=extension if self.east==2 else np.where((pos>4870)&(along>0),extension,0.)
  else:
   gate=near_gate(x,z)
   beyond_wall=(z-247)*.839-(x+4577)*.545
   # The downstream apron is lower than the forebay. Never hydraulically
   # connect the reservoir across the dam wall once the gates are shut.
   held=inband*np.where(gate,smooth(3,12,beyond_wall),1.)
   mod=level+np.clip(-shared*.21,-1.54,2.48)
   t['post']=current+(mod-current)*held-surface
   wet=extension
   new=np.where(gate&(beyond_wall<1.),-22.,new)
  t['banks']=np.maximum(t['banks'],old)
  t['divert']=np.maximum(t['divert'],new)
  t['fixed']=np.maximum(t['fixed'],wet*active)
  # Always populate the stage on both sides of a wet vertex. Avoid the
  # centimetre-scale gap that appears when a sentinel is interpolated.
  t['level']=np.where((influence>-38)&((start>.04)|(t['level']<-190)),level-LEVEL,t['level'])

def near_gate(x,z):return (x+4577)**2+(z-247)**2<305**2


def core():
 b=(STAGE/'lake-core.bin').read_bytes()
 dim=(1537,3073);n=np.prod(dim)
 assert len(b)==n*11
 def layer(offset,dtype):
  a=np.frombuffer(b,dtype=dtype,count=n,offset=offset*n).reshape(dim)
  return a.cumsum(axis=1,dtype=np.int16) if dtype=='<i2' else a
 rise=layer(4,'<i2')
 low=np.maximum(layer(6,'u1'),layer(7,'u1'))
 return dict(pre=layer(0,'<i2')*.05,post=layer(2,'<i2')*.05,
  first=np.where(rise,(rise-1)*.01-12,22),
  level=np.where(low,(low.astype('f4')-1.)/12.-12,-200),
  shore=layer(8,'i1')*.25,banks=layer(9,'i1')*.125,
  divert=layer(10,'i1')*.125)

def hydrograph():
 elev=np.load(STAGE/'elevation.npy',mmap_mode='r')
 w=load_water()
 reservoir=next(p for a,p in w if a['OBJECTID']==572)
 reaches=[]
 for k,l in enumerate([*lines(),LineString([(3200,1400),(3200,10300)])]):
  if k==2:p=shp.union_all([p for a,p in w if a['OBJECTID'] in (439,1028)])
  else:p=shp.union_all([p for a,p in w if a['WATER_BODY_NAME']=='MOLONGLO RIVER' and bool(p.centroid.x>0)==bool(k)])
  if not k:
   # Join the 16 m gap between survey cut-lines at the mouth following
   # the last OSM centreline. Neither data set models the other bank there.
   q=LineString(np.array(l.coords)[-4:])
   p=shp.union_all([p,q.buffer(6.3)])
  r=Reach(p,k,l,elev)
  if k:
   weld=p.union(reservoir).buffer(.09).buffer(-.09)
   shp.prepare(weld)
   r.weld=weld,segment_tree(weld)
  reaches.append(r)
 print('endpoints',[(len(s.tiles),s.alt[0],s.alt[-1]) for s in reaches],flush=True)
 central=core()
 tiles=set((x,z) for x in range(-24,24) for z in range(-12,12))
 for s in reaches:tiles.update(s.tiles)
 coords=np.arange(-PAD,N+1+PAD)*STEP
 xx,zz=np.meshgrid(coords,coords)
 bundle={}
 pieces=[]
 for i,j in sorted(tiles):
  x=xx+i*SIZE;z=zz+j*SIZE
  t={name:np.full(x.shape,initial,'f8') for name,initial in zip(
   ('pre','post','first','level','shore','banks','divert','fixed'),(0.,0.,22.,-200.,-31.75,-16.,-16.,0.))}
  v=(abs(x)<=6144)&(abs(z)<=3072)
  if np.any(v):
   u=(z[v]//4+768,x[v]//4+1536)
   for name,a in central.items():t[name][v]=a[u]
  for s in reaches:
   if (i,j) in s.tiles:s.apply(x,z,t,terrain(elev,x,z))
  # Unify the two ends after the masks have been welded. A bed cannot
  # protrude above the flow because two adjacent reaches used different
  # bank heights. Give the moving, low-flow diversion the same guard.
  wet=t['level']>-190
  if wet.any():
   invert=LEVEL+t['level']-terrain(elev,x,z)
   for key,band in [('pre','banks'),('post','divert')]:
    bank=t[band]
    lows=invert-np.clip(.28+bank*.19,-1.72,1.18)
    t[key]=np.where(wet&(bank>-6),np.minimum(t[key],lows),t[key])
  f=np.s_[PAD:-PAD,PAD:-PAD]
  pre,post,first,stage,shore,banks,divert,fixed=[a[f] for a in t.values()]
  if min(shore.max(),0.)<-31 and max(banks.max(),divert.max())<-15.92 and max(abs(pre).max(),abs(post).max())<.0249:continue
  codes=[]
  for a,scale in zip([pre,post,first,stage],[20,20,100,20]):
   codes.append(np.rint(a*scale).clip(-32500,32500).astype('<i2'))
  for a,scale in zip([shore,banks,divert,fixed],[4,8,8,255]):
   codes.append(np.rint(a*scale).clip(0 if scale==255 else -128,255 if scale==255 else 127).astype('u1' if scale==255 else 'i1'))
  bundle[i,j]=np.stack(codes).astype('<i2')
  chunks=[delta(a) for a in codes[:4]]+[a.tobytes() for a in codes[4:]]
  pieces.append(struct.pack('<hh',i,j)+b''.join(chunks))
 diffs=np.zeros(8,dtype=int)
 for (i,j),v in bundle.items():
  for deltaIndex,axis in [((1,0),2),((0,1),1)]:
   other=bundle.get((i+deltaIndex[0],j+deltaIndex[1]))
   if other is None:continue
   diffs=np.maximum(diffs,abs(v.take(-1,axis)-other.take(0,axis)).max(axis=1))
 print('pages',len(bundle),'largest adjacent disagreements',diffs,flush=True)
 np.savez(STAGE/'reach-pages.npz',keys=np.array(list(bundle)),fields=np.stack(list(bundle.values())))
 # Preserve a trace record, not the original photographic pixels.
 record=dict(source='ACTmapi 1958 flight, runs 6–8. ACT water body polygons and OpenStreetMap river centrelines outside the reconstructed reach.',
  spacing=STEP,tileWidthMetres=SIZE,pages=len(pieces),edgeErrors=diffs.tolist(),endpoints=[dict(
   lengthMetres=round(LineString(s.preview).length),start=np.round(s.preview[0],1).tolist(),end=np.round(s.preview[-1],1).tolist(),centreline=np.rint(s.preview[::16]).astype(int).tolist()) for s in reaches])
 writejson('data/evidence/molonglo-reaches.json',record)
 if np.any(diffs>1):
  for (i,j),v in bundle.items():
   if (i+1,j) in bundle and np.any(abs(v[:,:,-1]-bundle[i+1,j][:,:,0])>1):print('x',i,j,abs(v[:,:,-1]-bundle[i+1,j][:,:,0]).max(axis=1))
   if (i,j+1) in bundle and np.any(abs(v[:,-1,:]-bundle[i,j+1][:,0,:])>1):print('z',i,j,abs(v[:,-1,:]-bundle[i,j+1][:,0,:]).max(axis=1))
  raise ValueError('Inconsistent page guards')
 send('valley.bin.gz',struct.pack('<IIII',4,N,STEP,len(pieces))+b''.join(pieces))
if __name__=='__main__':hydrograph()

