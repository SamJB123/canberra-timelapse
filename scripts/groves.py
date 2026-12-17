"""Grow staged groves from the canopy survey, street register and a repeatable
terrain model. A planted age, individual prehistoric tree or colour is indicative."""
from geo import *
from scipy.spatial import cKDTree
from collections import Counter
from urban import special
D=3072;OUT=PUBLIC/'groves';OUT.mkdir(exist_ok=True)
RNG=np.random.default_rng(9143)
def records():
 cache=STAGE/'tree-positions.npz'
 if not cache.exists():
  crown=np.array([[g['x']-E,N-g['y'],a['crownHeight'],a['canopyArea']] for a,g in read('crowns')],dtype='f4')
  asset=np.array([[g['x']-E,N-g['y'],2 if a['GENUS'] in ('Pinus','Cupressus','Cedrus') else 1 if a['NATIVE_OR_EXOTIC']=='EXOTIC' else 0] for a,g in read('plantings')],dtype='f4')
  print('read',len(crown),len(asset))
  crown=crown[np.isfinite(crown).all(axis=1)&(crown[:,2]>2)&(crown[:,2]<68)&(crown[:,3]>2)]
  asset=asset[np.isfinite(asset).all(axis=1)]
  dist,idx=cKDTree(asset[:,:2]).query(crown[:,:2])
  species=np.where(dist<9,asset[idx,2],0)
  d,_=cKDTree(crown[:,:2]).query(asset[:,:2])
  asset=asset[d>6]
  np.savez(cache,crown=crown,species=species,asset=asset)
 pack=np.load(cache)
 a=pack['crown'];b=pack['asset']
 return [np.r_[a[:,0],b[:,0]],np.r_[a[:,1],b[:,1]],np.r_[a[:,2],RNG.uniform(4.5,12,len(b))],np.r_[np.clip(np.sqrt(a[:,3]/np.pi),2,16),RNG.uniform(1.8,4.6,len(b))],np.r_[pack['species'],b[:,2]]]
def build(x,z,h,r,s,native=False,riparian=False):
 mask=(abs(x)<23040)&(abs(z)<23040)
 x=x[mask];z=z[mask];r=r[mask];h=h[mask];s=s[mask]
 n=len(x);rand=RNG.random(n)
 j=np.int32(np.clip((z+EXTENT)/16,0,3071));i=np.int32(np.clip((x+EXTENT)/16,0,3071))
 cover=veget[j,i]
 urban=cover[:,2]>95
 yr=cover[:,1].astype('i4')+1800
 y=ground[np.rint(z/6+4096).astype('i4'),np.rint(x/6+4096).astype('i4')]
 lac=(abs(x)<6140)&(abs(z)<3068)
 sd=np.full(n,-10000.)
 sd[lac]=lakeDistance[np.rint(z[lac]/4+768).astype('i4'),np.rint(x[lac]/4+1536).astype('i4')]
 if native:
  plant=np.zeros(n)
  clear=np.where((y<615)&(rand>.28),1824+RNG.random(n)*60,yr-RNG.random(n)*6)
  clear=np.where((y>610)&(~urban),2400,clear)
  if riparian:
   # Continuous riverine woodland outside the works corridor. Replace
   # interpretive crowns gradually as survey records come into view.
   clear=np.where(rand<.14,1850+rand*320,1961+RNG.random(n)*23.)
   clear=np.where(urban,np.minimum(clear,np.maximum(1835,yr-3-rand*4)),clear)
   clear=np.where((x>2360)&(z>1250)&(x<3560)&(z<3030),np.minimum(clear,1917+rand*37),clear)
  # Clear the bed and banks ahead of the cut moving from west to east.
  clearing=1959.55+np.clip((x+4400)/6500,0,1)*.92+.23*np.sin(.004*z)+RNG.random(n)*.52
  clear=np.where(sd>-63,np.minimum(clear,clearing),clear)
  # Only procedural woodland predates settlement. Keep isolated hill stands
  # where the survey is sparse. In forest, replace them gradually as modern
  # crown centres become available. Never cut the outline of a future park
  # or road into the early landscape.
  forest=(sd<-65)&(cover[:,0]>117)&(~urban)&(not riparian)
  clear=np.where(forest,np.where(rand<.36,2400,1975+rand*43),clear)
  clear=np.where(np.hypot(x-590,z+1602)<112,np.minimum(clear,1921.),clear)
  clear=np.maximum(clear,1824)
  # A treatment of the grassy woodland and riverine vegetation.
  keep=np.ones(n,bool)
  # Test against the former bed, never the future shoreline.
  p,cells=river_samples(x,z)
  keep[p]&=cells[:,5]<-12
  works=(cells[:,4]>=-60)|(abs(cells[:,1]-cells[:,0])>5)|(cells[:,6]>-28)
  clear[p[works]]=np.minimum(clear[p[works]],clearing[p[works]])
 else:
  plant=yr-2+RNG.random(n)*9
  forest=((cover[:,0]>123)|(y>607))&(s==0)&(~urban)
  plant=np.where(forest,1950+rand*49,plant)
  plant=np.where((sd>-119)&(sd<0),1964+RNG.random(n)*5.4,plant)
  plant=np.where((s==2)&(x<-6100)&(z>0),1920+rand*36,plant)
  clear=np.full(n,2400)
  keep=sd<-1
  p,cells=river_samples(x,z)
  keep[p]&=(cells[:,4]<-2)&((cells[:,7]<128)|(cells[:,6]<-3))
  changed=(abs(cells[:,1]-cells[:,0])>4)|(cells[:,5]>-20)
  plant[p[changed]]=np.maximum(1964,plant[p[changed]])
  keep&=(np.hypot(x-590,z+1602)>111)
  keep&=(np.hypot(x-151,z-1282)>195)
  keep&=(np.hypot(x-629,z-654)>79)
  plant=np.where((np.hypot(x-151,z-1282)<302),1987,plant)
  # Arboretum plantings
  plant=np.where((np.hypot(x+5150,z+860)<815),2006+rand*7,plant)
  # Weston’s streets and the heritage precincts. Dates are broad group
  # estimates and can never pull these mapped crowns into the earlier era.
  from urban import braddon,reid
  in_reid=shp.contains_xy(reid,x,z)
  in_braddon=shp.contains_xy(braddon,x,z)
  plant=np.where(in_reid,1926.1+rand*7,plant)
  plant=np.where(in_braddon,1923.1+rand*9,plant)
  keep&=~((np.abs((x-875)*.606-(z+1476)*.796)<43)&(np.abs((x-875)*.796+(z+1476)*.606)<11))
  plant=np.minimum(plant,2024.)
 # No trees through featured roofs. Preserve grassy woodland until clearing.
 for ix,(a,b,r0) in enumerate(special):
  r0={0:57,1:207,2:84,3:77,6:136,9:61,20:65,21:65,22:86,23:78}.get(ix,r0)
  x0=(x-a);z0=(z-b)
  near=(np.abs(x0)<r0+6)&(np.abs(z0)<r0+6)&(x0*x0+z0*z0<(r0+2)**2)
  if native:
   first=[1925,1913,1923,1936,1972,1960,1940,1972,1973,1963,1969,1980,1841,1859,1927,1830,1830,2006,1911,1835,1925,1925,1922,1946,1958,1913,1925,1929,1913,1920,1924,1920,1920,1920,1938,1841,1824][ix]
   clear[near]=np.minimum(clear[near],first)
  else:keep&=~near
 # Do not put generated woodland over rivers, reservoirs or future lakes.
 watery=channels[np.rint(z/6+4096).astype('i4'),np.rint(x/6+4096).astype('i4')]
 keep&=watery!=1
 if native:
  for k,by in ((2,1973),(3,1972),(4,1985)):
   clear[watery==k]=np.minimum(clear[watery==k],by)
  for i,top in [(399,-9520),(608,10500)]:
   u=np.int32(np.rint((x+6032)/4));v=np.int32(np.rint((z-top)/4))
   in_bounds=(u>=0)&(v>=0)&(u<768)&(v<1024)
   keep[in_bounds]&=districts[i][v[in_bounds],u[in_bounds]]<52
 else:keep&=watery==0
 # Keep the interpreted Duntroon track and approach clear of tree trunks.
 if native:
  a=math.radians(58.47)
  p=(x-3724.4)*math.cos(a)+(z-396.2)*math.sin(a)
  q=-(x-3724.4)*math.sin(a)+(z-396.2)*math.cos(a)
  drive=((p>-145)&(p<-49)&(abs(q-(p+132)*.37-8)<5))|((p>-4)&(p<72)&(abs(q-12)<5))
  clear[drive]=np.minimum(clear[drive],1827.)
 # The flood photograph in ACT Heritage fig. 6 shows open pasture at the
 # trestle. Taper early clearing out into the banks instead of a hard disc.
 if native:
  d=np.hypot((x-2653)*1.1,z-1144)
  bare=d<142+rand*142
  clear[bare]=np.minimum(clear[bare],1895+rand[bare]*24)
  for cx,cz in [(423,-681),(107,-241),(1297,-167)]:
   near=np.hypot(x-cx,z-cz)<35+26*rand
   clear[near]=np.minimum(clear[near],1906+9*rand[near])
 # Clear the Molonglo bridge works, while retaining riverbank vegetation.
 a=math.radians(-47.55)
 abut=(x+7560)*math.cos(a)+(z+1369.5)*math.sin(a)
 lateral=-(x+7560)*math.sin(a)+(z+1369.5)*math.cos(a)
 active=(abs(abut)<113)&(abs(lateral)<23)
 # Follow the curved approaches. Do not remove any pre-works trees
 # until the corridor was cleared for construction.
 ix=np.flatnonzero((abs(abut)<1200)&(abs(lateral)<470))
 candidates=shp.points(abut[ix],lateral[ix])
 for path in json.loads(Path('src/models/approaches.json').read_text()):
  active[ix]|=shp.distance(candidates,LineString(path['points']))<7.75+.5*r[ix]
 clear[active]=np.minimum(clear[active],2024)
 keep&=~((x>1690)&(x<1730)&(z>236)&(z<275)&(~np.asarray(native)))
 # Upper-level High Court approach and Gallery viaduct. Do not send
 # trunks or canopies through the deck, the cascade, or the ramp.
 a=math.radians(37.26);u=(x-1190.5)*math.cos(a)+(z-289.6)*math.sin(a);v=-(x-1190.5)*math.sin(a)+(z-289.6)*math.cos(a)
 fore=((u>-36-r*.31)&(u<17+r*.44)&(v>13)&(v<99+r*.37))|((u>-15.6-r*.25)&(u<15.45+r*.44)&(v>=99)&(v<182))|((u>14)&(u<136)&(abs(v-87.84)<4.5+r*.36))
 if native:clear[fore]=np.minimum(clear[fore],1976.)
 else:
  keep&=~fore
  # Contemporary trees beside the ramp post-date the initial works.
  bank=(u>-64)&(u<110)&(v>-42)&(v<208)
  plant[bank]=np.maximum(plant[bank],1979+rand[bank]*6)
 # Forecourt and approach on the land axis.
 vx=(x-2444)*.796+(z+1729)*.606;vz=-(x-2444)*.606+(z+1729)*.796
 lawn=(abs(vx)<32)&(vz>42)&(vz<1250)
 if native:
  clear[lawn]=np.minimum(clear[lawn],1964)
  forecourt=(abs(vx)<44)&(vz>44)&(vz<145)
  clear[forecourt]=np.minimum(clear[forecourt],1940)
 else: keep&=~lawn
 # The beds and central lawns between Parliament and the lake remain open.
 u=(x-629)*.796+(z-654)*.606;v=-(x-629)*.606+(z-654)*.796
 grass=((abs(u)<36)&(v<-57)&(v>-290))|((abs(u)<74)&(v<-55)&(v>-105))
 if native:clear[grass]=np.minimum(clear[grass],1924)
 else:
  keep&=~grass
  plant=np.where((abs(u)<205)&(v<-61)&(v>-235),np.minimum(plant,1928+6*rand),plant)
  plant=np.where((np.hypot(x-1740,z-250)<94),np.maximum(plant,1966),plant)
  keep&=~((abs((x-1654)*.410+(z-611)*.912)<23)&(np.hypot(x-1654,z-611)<196))
  # Scanned crowns and the street register are exclusively modern layers.
  # No undated point may be encoded as an always-present tree (byte 0).
  plant=np.clip(plant,1913,2024)
  plant=np.where((sd>-80)&(sd<0),np.maximum(1964,plant),plant)
 scar=(np.hypot((x+10230)*.75,z-3150)<2160)&(x<-7530)
 # Colour index 0..3 native, 4-6 planted broadleafs, 7 conifer.
 species=np.where(s==0,(rand*4).astype(int),np.where(s==1,4+(rand*3).astype(int),7))
 attr=species+8*scar.astype(int)+16*int(native)
 return np.column_stack([x,z,h,r,plant,clear,attr])[keep]
def natural():
 xx,zz=np.meshgrid(np.arange(-19500,19500,18),np.arange(-19500,21000,18))
 x=xx.ravel()+RNG.random(xx.size)*18;z=zz.ravel()+RNG.random(xx.size)*18
 y=ground[np.rint(z/6+4096).astype('i4'),np.rint(x/6+4096).astype('i4')]
 # Low alluvial grasslands and denser hills. A field of broad clusters, with
 # damp creek lines constrained by the reconstructed river separately.
 c=.5+.19*np.sin(.004*x+.009*z)+.16*np.cos(.011*x-.003*z)+.14*np.sin(.007*x+.002*z)+.07*np.sin(.08*x)
 p=np.clip((y-565)/123,.01,.85)*.73*(c+.4)+.20*smooth(.49,.94,c)+.022
 sel=(RNG.random(len(x))<p)&(np.hypot(x,z)<21600)
 x=x[sel];z=z[sel];h=RNG.uniform(9,24,len(x));r=h*RNG.uniform(.28,.61,len(x))
 return build(x,z,h,r,np.zeros(len(x)),True)
def river_samples(x,z):
 i=np.floor(x/256).astype('i4');j=np.floor(z/256).astype('i4')
 idx=page[j+128,i+128]
 p=np.flatnonzero(idx>=0)
 u=np.rint(.25*x[p]).astype('i4')-i[p]*64
 v=np.rint(.25*z[p]).astype('i4')-j[p]*64
 return p,river_tiles[idx[p],:,v,u]
def river():
 # Jitter a regular grid, weighted by distance to the same shoreline as
 # the shader. This lets both sides of a meander retain patches of grass.
 low=coords.min(axis=0);high=coords.max(axis=0)
 mask=np.zeros(tuple(64*(high-low+1)[::-1]),'u1')
 for (i,j),tile in zip(coords-low,river_tiles):
  mask[j*64:j*64+64,i*64:i*64+64]=(tile[5,:64,:64]>=0)
 dist=cv2.distanceTransform(1-mask,cv2.DIST_L2,5)
 z,x=np.where((dist<16.25)&(dist>=1.))
 d=dist[z,x]*4
 x=(x+low[0]*64+RNG.random(len(x))-.5)*4.
 z=(z+low[1]*64+RNG.random(len(x))-.5)*4.
 clump=.81+.21*np.sin(x*.021-z*.04)+.18*np.cos(x*.059+z*.012)
 prob=(.13*np.exp(-d/15)+.012)*clump
 sel=RNG.random(len(x))<prob
 h=RNG.uniform(8,24,sel.sum())
 return build(x[sel],z[sel],h,h*RNG.uniform(.25,.50,len(h)),np.zeros(len(h)),True,True)
def acton1958():
 # Grouped canopies in the May 1958 frames, broadly digitised from the
 # adjusted mosaic. These pre-lake plants have an estimated lifetime.
 # Do not pass through the present-day water-mask rejection.
 points=[]
 r=np.random.default_rng(5011)
 for u,v,n in [(566,185,12),(527,243,9),(497,266,6),(475,298,15),(387,299,5),(291,327,14),(238,350,10),(243,400,22),(283,469,14),(358,478,8),(420,481,7),(247,243,14),(232,277,9),(507,386,13),(518,433,8),(244,193,10),(214,132,12),(194,140,6),(655,128,3),(649,165,4)]:
  for i in range(n):
   x,z=np.array([-2420,-1700])+np.array([u,v])*(1760/740)+r.normal(0,[9,18])
   if (x+1175)**2/100**2+(z+1115)**2/174**2<1 and x>-1154:continue
   if -1080<x<-742 and -1365<z<-1250:continue
   h=r.uniform(11,24)
   points.append([x,z,h,h*r.uniform(.24,.46),r.uniform(1913,1935),1960+r.random(),r.integers(0,7)])
 # Small groups inside the rail are visible on the 1958 frame.
 for x,z,n in [(-925,-1247,3),(-857,-1231,2),(-862,-1038,4)]:
  for k in range(n):
   points.append([x+r.normal(0,5),z+r.normal(0,6),r.uniform(10,16),r.uniform(4,6),1924+r.random()*6,1960.03,1])
 return np.array(points)
def city_hill():
 # The ACT tree register still records six groups of pines and the radial
 # pattern of cypresses. Check the centre against 1951 frame 5197 and
 # 1958 frame 5043. The planting geometry represents groups, not proof
 # of individual ages. The six groups of pines were replaced in 2019.
 points=[]
 r=np.random.default_rng(1951)
 for a,g in read('plantings'):
  x,z=g['x']-E,N-g['y']
  d=math.hypot(x-590,z+1602)
  if d>=111:continue
  if a['GENUS']=='Pinus':
   points.append([x,z,r.uniform(14.1,19.4),r.uniform(3.5,5.2),1921+r.random()*4,2019,7])
   points.append([x,z,r.uniform(12,16),r.uniform(3.5,4.5),2019,2400,7])
  elif a['GENUS']=='Cupressus':
   points.append([x,z,r.uniform(7.1,11.9),r.uniform(1.32,1.94),1922+r.random()*5 if d<78 else 1953+r.random()*3,2400,7])
  else:points.append([x,z,8+r.random()*3,3.65,1964,2400,5])
 return np.array(points)
def compile_groups(entries):
 data=np.vstack(entries)
 RNG.shuffle(data)
 # Put larger crowns at the front of a progressive buffer for distant views.
 score=data[:,2]*.041+RNG.random(len(data))*.94
 ids=np.int32(np.floor((data[:,:2]+D/2)/D))
 k=ids[:,0]+20*ids[:,1]
 order=np.lexsort((-score,k))
 start=np.r_[0,np.where(np.diff(k[order])!=0)[0]+1,len(k)]
 total=0;manifest=[]
 for a,b in zip(start,start[1:]):
  idx=order[a:b]
  i,j=ids[idx[0]]
  v=data[idx]
  assert (v[v[:,6]<16,4]>=1913).all()
  assert (v[v[:,6]>=16,5]>=1824).all()
  xz=(np.rint((v[:,:2]-[i*D,j*D])*4)).astype('<i2')
  hr=np.rint(v[:,2:4]*[4,8]).clip(1,255).astype('u1')
  ages=np.rint((v[:,4:6]-1800)).clip(0,255).astype('u1')
  raw=xz.tobytes()+hr.tobytes()+ages.tobytes()+v[:,6].astype('u1').tobytes()
  raw=gzip.compress(raw,6,mtime=0)
  total+=len(raw)
  (OUT/f'{i}_{j}.gz').write_bytes(raw)
  manifest.append([int(i),int(j),int(b-a)])
 print('groves',len(data),len(manifest),total)
 writejson(PUBLIC/'groves.json',manifest)
if __name__=='__main__':
 channels=np.zeros((8193,8193),'u1')
 for a,p in load_water():
  if a['OBJECTID'] in (439,572,1028) or a['WATER_BODY_NAME']=='MOLONGLO RIVER' or p.area<2400:continue
  raster_poly(channels,p,1 if a['WATER_BODY_TYPE'] in ['RIVER','CREEK'] else {399:3,608:4}.get(a['OBJECTID'],2),6,-EXTENT,-EXTENT)
 districts={i:np.load(STAGE/f'creek-{i}.npy') for i in (399,608)}
 veget=np.load(STAGE/'cover.npy',mmap_mode='r')
 ground=np.load(STAGE/'elevation.npy',mmap_mode='r')
 lakeDistance=np.load(STAGE/'lake.npz')['sd']
 atlas=np.load(STAGE/'reach-pages.npz')
 river_tiles=atlas['fields'];coords=atlas['keys']
 page=np.full((256,256),-1,dtype='i4')
 for k,(i,j) in enumerate(coords):page[j+128,i+128]=k
 compile_groups([natural(),river(),build(*records()),acton1958(),city_hill()])
