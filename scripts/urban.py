"""Convert ACT roads & Overture polygons into small, independently readable tiles.
Retain provenance of inferred dimensions and dates. See docs/SOURCES.md."""
from geo import *
from locations import buildings
from collections import defaultdict,Counter
import pyarrow.parquet as pq
import math,sys
D=3072
FORMAT=2
TILES=PUBLIC/'tiles';TILES.mkdir(parents=True,exist_ok=True)
# Named models replace footprints, so their construction stages do not intersect.
special=[
(324,648,50),(151,1282,286),(629,654,93),(2444,-1729,82),(-2204,-2383,31),(1740,250,19),
(-140,-397,153),(1191,290,47),(1284,468,84),(633,3,65),(796,227,46),
(1023,383,50),(1647,-957,17),(1756,-380,12),(225,105,26),(3724,396,27),
(-4087,465,35),(-4830,-1060,46),(-10550,2454,29),(-4927,21444,22),
(570,-1950,56),(715,-1928,56),(135,300,85),(1056,632,78),
(817,-664,34),(2385,2584,30),(717,940,59),(-97,-1513,51),
(1893,1705,31),(-10390,2281,17),(-10522,2422,9),(-10624,2465,7),(-10562,2479,13),(-10539,2475,13),
(2498,-1801,16),(1589,-985,11),(-548,-963,20)
]
def tile(x,z):
 i=int(math.floor((x+D/2)/D));j=int(math.floor((z+D/2)/D))
 return i,j
def namestring(tag):
 return tag.get('primary','') if tag else ''
def vector_weight(a):
 return a&255
# Boundary streets listed in the ACT Heritage Register. These are group
# constraints for the historic cores, not certified parcel-level dates.
braddon=Polygon([(1219,-2286),(1497,-2410),(1593,-2200),(1314,-2073)])
reid=Polygon([(1426,-1825),(2005,-2107),(2197,-1560),(1863,-1093),(1368,-1465),(1573,-1703)])
def polygon_set():
 a,g=buildings()
 # WGS84 -> projected local metres at import. Keep the data layers address-free.
 b=pq.read_table(RAW/'building_parts.parquet')
 aNames=[namestring(x) for x in a['names'].to_pylist()]
 partIdx={k:i for i,k in enumerate(a['id'].to_pylist())}
 bParent=np.array([partIdx.get(k,-1) for k in b['building_id'].to_pylist()])
 # Only substitute fully usable part models. Avoid dropping complex footprints.
 parts=shp.transform(shp.from_wkb(b['geometry'].to_numpy()),project,interleaved=False)
 sub=np.zeros(len(g),bool)
 by=defaultdict(list)
 for i,j in enumerate(bParent):
  if j>=0:by[j].append(i)
 useful=[]
 for j,v in by.items():
  if len(v)>1:
   try:
    area=shp.union_all(parts[v]).area
    if .78*g[j].area < area < 1.45*g[j].area and any(b['height'][i].as_py() for i in v):
     useful+=v;sub[j]=True
   except Exception:continue
 use=np.int32(useful)
 selected=bParent[use]
 # Keep modern ACT infill outlines where no corresponding building is mapped.
 tree=shp.STRtree(g)
 plus=[]
 for attr,q in read('BUILDING_FOOTPRINTS'):
  if attr['CURRENT_LIFECYCLE_STAGE'] in ('PROPOSED','RETIRED'):continue
  for p in polygons(poly(q)):
   if p.area<24: continue
   if tree.query(p,predicate='intersects').size==0:plus.append(p)
 print(len(plus),'ACT gap fills',len(use),'parts',flush=True)
 old=len(g);cnt=old+len(use)
 g=np.concatenate([g,parts[use],np.array(plus,dtype=object)])
 n=len(g)
 names=aNames+[aNames[i] for i in selected]+['']*len(plus)
 classes=np.array(a['class'].to_pylist(),object)
 classes=np.r_[classes,classes[selected],np.full(len(plus),None,object)]
 def numeric(field):
  return np.nan_to_num(np.r_[a[field].to_numpy(),b[field].to_numpy()[use],np.zeros(len(plus))],nan=0)
 reported=numeric('height')
 floors=numeric('num_floors')
 base=numeric('min_height')
 def textfield(s):
  return np.r_[np.array(a[s].to_pylist(),object),np.array(b[s].to_pylist(),object)[use],np.full(len(plus),None,object)]
 roofForm=textfield('roof_shape');roofColour=textfield('roof_color');wallColour=textfield('facade_color')
 roofMat=textfield('roof_material');cladding=textfield('facade_material');roofHeight=numeric('roof_height')
 pitched=np.isin(roofForm,['gabled','hipped','pyramidal','half-hipped'])
 subtype=np.r_[a['subtype'].to_numpy(),a['subtype'].to_numpy()[selected],np.full(len(plus),None,object)]
 underground=np.r_[a['is_underground'].to_numpy(),b['is_underground'].to_numpy()[use],np.zeros(len(plus),bool)]
 centres=shp.centroid(g)
 for i,j in enumerate(selected):centres[old+i]=centres[j]
 x,z=shp.get_x(centres),shp.get_y(centres)
 area=shp.area(g)
 settlements=np.load(STAGE/'settlement.npz')
 ix=np.round((x+EXTENT)/24).astype('i4').clip(0,2048)
 iz=np.round((z+EXTENT)/24).astype('i4').clip(0,2048)
 sampled=settlements['year'][iz,ix]
 after=settlements['chosen'][iz,ix]
 suburb=settlements['sub'][iz,ix]
 # Limit to Canberra rather than floating buildings across the border.
 divisions=shp.union_all([poly(q).buffer(0) for _,q in read('DIVISIONS')])
 keep=shp.contains_xy(divisions.buffer(110),x,z)
 # Duntroon and military college; Stromlo campus; peri-urban rural areas.
 keep|=((x>3100)&(x<4640)&(z>-600)&(z<1320))| (np.hypot(x+10400,z-2420)<790)
 keep|=((x<-3800)&(x>-16000)&(z>300)&(z<21500))
 keep|=((x<3200)&(x>-10500)&(z<-6000)&(z>-16850))
 for x0,z0,r in special:keep&=((x-x0)**2+(z-z0)**2>r*r)
 lake=next(p for a,p in load_water() if a['OBJECTID']==572)
 keep&=~shp.contains_xy(lake,x,z)
 keep[:old]&=~sub
 keep&=((area>=11)&(~underground)&(area<145000))
 # Remove near-exact duplicates by location and area.
 rng=np.random.default_rng(3342)
 dwell=np.isin(classes,['house','detached','residential','terrace','semidetached_house'])
 tall=np.isin(classes,['apartments','commercial','retail','government','hotel','office'])
 small=(area<60)|np.isin(classes,['garage','carport','shed','roof','shelter'])
 shape=pitched|((roofForm==None)&(area>50)&(area<430)&(~tall)&(floors<=2)&((reported<=8.3)|(reported==0)))
 source=np.where(reported>1.8,1,np.where(floors>0,2,0))
 h=np.where(reported>1.8,reported,np.where(floors>0,floors*3.25,np.where(small,2.85,np.where(tall,14.,np.where(area>950,8.5,4.65)))))
 # ML estimates frequently capture only a podium. Prefer storeys for such conflicts.
 mismatch=(floors>=3)&(h<2.4*floors)
 h[mismatch]=floors[mismatch]*3.12
 source[mismatch]=2
 h=np.maximum(h,base+1.0).clip(1.8,220)
 years=sampled+rng.uniform(-1.15,1.15,n)
 years=np.where((h>13)&(years<1960),1962+rng.uniform(0,50,n),years)
 years=np.where(((h>25)|(floors>7))&(years<1980),1972+rng.uniform(0,51,n),years)
 years=np.where((x>2450)&(x<4050)&(z<0)&(z>-760),np.maximum(years,1958),years)
 years=np.where(np.hypot(x+10400,z-2420)<600,1924+rng.random(n)*70,years)
 # In the heritage areas, prefer the evidence for the main phases of
 # house building over a city-wide neighbourhood interpolation. Do not
 # apply the window to taller replacement blocks, garages or outbuildings.
 housing=(area>=71)&(area<540)&(h<=9.8)&(~tall)&(~small)
 for block,start,span in ((braddon,1921.5,6.3),(reid,1926.4,2.2)):
  sel=shp.contains_xy(block,x,z)&housing
  variation=(np.sin(.011*x[sel]+.014*z[sel])+1)*.43+(np.cos(.045*x[sel])+.99)*.07
  years[sel]=start+variation*span
 # Later apartment stock on Kingston Foreshore and in the renewal corridors.
 years=np.where((x>1750)&(x<2760)&(z>1520)&(z<2100)&(h>7),np.maximum(years,2003+rng.random(n)*19),years)
 # Duffy: an area of rebuilding after the fire. Area-level change only.
 burn=(x<-7400)&(x>-8900)&(z>3870)&(z<5460)&(x+.42*z < -6080)
 # Flag only residential proxies, never claim individual addresses.
 burn&=(area<800)&(years<2002)
 dd=np.where(burn,1,0)
 overrides={'Lovett Tower':1973,'High Society':2020,'Wayfarer':2017,'Grand Central Towers':2020,'Royal Australian Mint':1965,'National Portrait Gallery':2008,'National Convention Centre':1989,'Canberra Airport Terminal Building':2013,'Canberra Centre':1989,'Canberra Museum and Gallery':1998,'Anzac Park West':1966,'Australian War Memorial Administration Building':1988,'Customs House':1986,'Stromlo Leisure Centre':2020,'Royal Canberra Golf Club':1962,'Canberra Glassworks':1915,'Edmund Barton Building':1974}
 yr=np.clip(years,1830,2026.8)
 for i,name in enumerate(names):
  if name in overrides:yr[i]=overrides[name]
 # Civic Square is still open in the 1951 frame. The south building
 # appears on the 1958 flight. The adjacent law precinct came later.
 inner=np.hypot(x-590,z+1602)<266
 yr[inner]=np.maximum(yr[inner],1961.6)
 dates={'ACT Legislative Assembly':1959,'Legislative Assembly for the Australian Capital Territory':1994.28,
   'Reserve Bank of Australia':1965,'Law Courts of the Australian Capital Territory':1963,
   'City Police Station':1968,'Canberra Theatre Centre':1965,'Constitution Place':2021,
   'Constitution Place - ACT Government':2020.9,'One City Hill':2026.8,'Allara House':1988,'Customs House':1988,
   'Canberra Olympic Pool':1955,'Meriton Suits':2023,'Highgate':2018,'Crowne Plaza':1988}
 for i,name in enumerate(names):
  if name in dates and math.hypot(x[i]-590,z[i]+1602)<788:yr[i]=dates[name]
  if name=='Canberra Nara Centre':keep[i]=False
 # The age attribute is always an estimate unless replaced by a featured model.
 finish=defaultdict(bytearray)
 def rgb(s):
  if s and len(s)==7 and s.startswith('#'):
   try:return bytes.fromhex(s[1:])
   except ValueError:pass
  return bytes(3)
 design=Counter()
 dest=defaultdict(bytearray); stat=Counter(); nameMap={'' :0}
 skipped=set();codes=Counter();packed=set()
 g=shp.simplify(g,.39,preserve_topology=True)
 counts=Counter()
 for ix in np.flatnonzero(keep):
  k=(round(x[ix]),round(z[ix]),round(area[ix]))
  if ix<old:
   if k in skipped:continue
   skipped.add(k)
  for p in polygons(g[ix]):
   if not p.is_valid:p=p.buffer(0)
   if p.geom_type!='Polygon' or p.area<8:continue
   i,j=tile(x[ix],z[ix])
   # Decimetre coordinates, per-tile origin. Preserve courtyard holes.
   pts=[p.exterior]+[q for q in p.interiors if Polygon(q).area>40]
   rings=[np.rint((np.asarray(q.coords)[:-1,:2]-[i*D,j*D])*10).astype('<i2') for q in pts]
   if len(rings[0])<3:continue
   # Some public records (including sheds in Belconnen) are coincident.
   # Do not draw the same outline twice at different estimated dates.
   key=(i,j,round(base[ix]*10),tuple(r.tobytes() for r in rings))
   if key in packed:continue
   packed.add(key)
   name=names[ix]
   nid=nameMap.setdefault(name,len(nameMap))
   typ=(int(shape[ix]) | int(source[ix])<<1 | int(after[ix])<<3 | int(ix>=cnt)<<4 | int(dd[ix])<<5 | int(tall[ix] or h[ix]>12)<<6 | int(old<=ix<cnt)<<7)
   dest[i,j]+=struct.pack('<HHHHBB',round(yr[ix]*10),round(h[ix]*10),round(base[ix]*10),nid,typ,len(rings))
   for r in rings:dest[i,j]+=struct.pack('<H',len(r))+r.tobytes()
   rs={'gabled':2,'hipped':1,'half-hipped':1,'pyramidal':3,'flat':4,'skillion':5,'round':6}.get(roofForm[ix],0)
   rs+=8*int(roofMat[ix]=='roof_tiles')+16*int(roofMat[ix]=='metal')
   usage=(1 if dwell[ix] else 2 if small[ix] else 3 if classes[ix]=='apartments' else 4 if subtype[ix]=='industrial' else 5 if subtype[ix]=='commercial' else 6 if subtype[ix]=='education' else 7 if tall[ix] else 0)
   details=usage+8*int(cladding[ix]=='brick')+16*int(cladding[ix]=='glass')
   finish[i,j]+=struct.pack('<BBBB',rs,details,int(min(255,max(0,floors[ix]))),int(min(255,max(0,round(roofHeight[ix]*10)))))+rgb(roofColour[ix])+rgb(wallColour[ix])
   design['roofShape']+=int(bool(rs&7));design['roofColour']+=int(bool(roofColour[ix]));design['wallColour']+=int(bool(wallColour[ix]))
   design['pitched']+=int(typ&1 and not typ&64)
   stat['total']+=1;stat['act' if ix>=cnt else 'part' if ix>=old else 'overture']+=1
   stat[['estimated','heightField','floors'][source[ix]]]+=1
   if after[ix]:stat['wsf']+=1
   counts[i,j]+=1
 print(stat,design)
 (STAGE/'houses').mkdir(exist_ok=True)
 for (i,j),v in finish.items():(STAGE/f'houses/{i}_{j}.bin').write_bytes(v)
 writejson('data/evidence/materials.json',dict(design))
 writejson('data/evidence/building-summary.json',dict(stat))
 return {k:bytes(v) for k,v in dest.items()},list(nameMap.keys()),counts
ROAD_DATES={
'COMMONWEALTH AVENUE':1963.84,'KINGS AVENUE':1962.21,'CONSTITUTION AVENUE':1927,'LONDON CIRCUIT':1927,
'STATE CIRCLE':1927,'CAPITAL CIRCLE':1987,'VERNON CIRCLE':1961.75,'NORTHBOURNE AVENUE':1928,
'PARKES WAY':1963,'ANZAC PARADE':1965,'LADY DENMAN DRIVE':1964,'BOWEN DRIVE':1964,'MORSHEAD DRIVE':1964,
'TUGGERANONG PARKWAY':1976,'BELCONNEN WAY':1968,'YARRA GLEN':1967,'HINDMARSH DRIVE':1968,
'BARTON HIGHWAY':1935,'FEDERAL HIGHWAY':1931,'CANBERRA AVENUE':1926,'COTTER ROAD':1914,
'ADELAIDE AVENUE':1957,'MAJURA PARKWAY':2016,'MELROSE DRIVE':1967,'KINGSFORD SMITH DRIVE':1973,
'GINNINDERRA DRIVE':1970,'BARRY DRIVE':1960,'GUNGAHLIN DRIVE':1998,'HORSE PARK DRIVE':2004,
'JOHN GORTON DRIVE':2013,'DRAKEFORD DRIVE':1976,'WILLIAM HOVELL DRIVE':1979,'ATHLLON DRIVE':1976,
'MONARO HIGHWAY':1980,'PIALLIGO AVENUE':1950,'MUGGA WAY':1929,'KING EDWARD TERRACE':1927,
'KING GEORGE TERRACE':1927,'NATIONAL CIRCUIT':1927,'FLYNN DRIVE':1964,'MOLONGLO DRIVE':2014,
'PARKES PLACE WEST':1927,'PARKES PLACE EAST':1927,'FAIRBAIRN AVENUE':1941,'BRISBANE AVENUE':1927,
'KINGS PARK':1964,'CLUNIES ROSS STREET':1950,'MARCUS CLARKE STREET':1927,'COOYONG STREET':1930,
'CITY WALK':1970,'BUNDA STREET':1931,'HOBART PLACE':1960,'MELBOURNE AVENUE':1927,'PARKES PLACE':1927,
}
def roads(collector=None):
 d=np.load(STAGE/'settlement.npz')
 year=d['year']
 water=next(p for a,p in load_water() if a['OBJECTID']==572)
 bridge=water.buffer(5)
 shp.prepare(bridge)
 # Capital Circle passes beneath Federation Mall (OSM 4367652). Do not
 # drape the carriageway on the lawn above its tunnel.
 a=math.radians(37.26);cs,sn=math.cos(a),math.sin(a)
 under=Polygon([(143.6+u*cs-v*sn,1290.7+u*sn+v*cs) for u,v in [(-79,-373),(86,-373),(86,-297),(-79,-297)]])
 widths=json.loads((STAGE/'widths.json').read_text())
 result=defaultdict(bytearray);n=0
 for a,q in read('ROAD_CENTRELINES'):
  if a['CL_LIFECYLE_STAGE'] not in ('OPERATIONAL','CONSTRUCTED'):continue
  name=a['ROAD_NAME'] or ''
  rank=a['HIERARCHY'] or ''
  typ=3 if rank=='HIGHWAYS' else 2 if 'ARTERIAL' in rank else 1 if 'DISTRIBUTOR' in rank else 0
  width=[6.7,8.3,10.5,11.5][typ]
  if name in ['COMMONWEALTH AVENUE','KINGS AVENUE','NORTHBOURNE AVENUE','ANZAC PARADE']:width=12.4
  if name in ['KING GEORGE TERRACE','KING EDWARD TERRACE']:width=10
  width=widths.get(str(a['OBJECTID']),width)
  for path in q['paths']:
   l=LineString(local(path)).simplify(.066)
   if l.length<1.2:continue
   pts=[l]
   if name=='CAPITAL CIRCLE' and under.intersects(l):
    pts=list(shp.get_parts(l.difference(under)))
   if name in ('COMMONWEALTH AVENUE','KINGS AVENUE') and bridge.intersects(l):
    pieces=l.difference(bridge)
    pts=[pieces] if pieces.geom_type=='LineString' else list(pieces.geoms)
   for line in pts:
    if line.is_empty or line.length<1.2:continue
    x,z=line.centroid.coords[0]
    if abs(x)>18900 or abs(z)>23200:continue
    t0=year[round(z/24)+1024,round(x/24)+1024]
    yr=ROAD_DATES.get(name,min(2026,max(1912,t0-1.8)))
    if name=='COMMONWEALTH AVENUE' and abs(z+389)>435:yr=1926
    if name=='FEDERATION MALL':yr=1987.75
    if name in ('QUEEN VICTORIA TERRACE','PARLIAMENT SQUARE') and np.hypot(x-629,z-654)<224:yr=1927
    if name=='KINGS AVENUE' and x<1410:yr=1927
    # 1951 and May 1958 photographs show a green uninterrupted centre,
    # bounded by the outer hexagon, before the inner traffic circle.
    if math.hypot(x-590,z+1601)<266 and name not in ('LONDON CIRCUIT','VERNON CIRCLE'):yr=max(yr,1961.75)
    if name in ('ALINGA STREET','EAST ROW','WEST ROW') and 475<x<795:yr=1927
    if name in ('BATMAN STREET','DONALDSON STREET','CURRONG STREET NORTH','DOONKUNA STREET','ELIMATTA STREET') and braddon.distance(Point(x,z))<49:yr=1923.
    if name in ('ELIMATTA STREET','GOOREEN STREET','DIRRAWAN GARDENS','GEERILONG GARDENS','ALLAMBEE STREET','BOOROONDARA STREET','EUREE STREET','DOONKUNA STREET','CORANDERRK STREET','CURRONG STREET SOUTH') and reid.distance(Point(x,z))<98:yr=1926.35
    if name=='NORTHBOURNE AVENUE' and z<-4750:yr=1947
    if name=='GUNGAHLIN DRIVE' and z>-8400:yr=2008
    if name=='JOHN GORTON DRIVE' and -1200<z<2600:yr=max(2018,yr)
    if name=='TUGGERANONG PARKWAY' and z<3000:yr=1981
    if name=='LADY DENMAN DRIVE' and x<-4350 and -10<z<475:continue
    # Keep long rural paths inside their local tile's signed range.
    splits=max(1,int(math.ceil(line.length/2450)))
    if splits>1:
     from shapely.ops import substring
     vs=[substring(line,k/splits,(k+1)/splits,normalized=True) for k in range(splits)]
    else:vs=[line]
    for v in vs:
     i,j=tile(*v.centroid.coords[0]);data=np.rint((np.asarray(v.coords)-[i*D,j*D])*10).astype('<i2')
     if collector is not None:collector.append((v,name,yr,typ,width,a['OBJECTID']))
     result[i,j]+=struct.pack('<HBBH',int(yr*10),typ,int(width*10),len(data))+data.tobytes();n+=1
 print('Road sections',n)
 return result
def run():
 polys,names,counts=polygon_set();lines=roads()
 total=0;tiles=[]
 for i,j in sorted(set(polys)|set(lines)):
  pts=polys.get((i,j),b'');paths=lines.get((i,j),b'')
  array=struct.pack('<IIII',FORMAT,len(pts),len(paths),counts[i,j])+pts+paths
  b=gzip.compress(array,compresslevel=6,mtime=0)
  (TILES/f'{i}_{j}.gz').write_bytes(b)
  tiles.append([i,j,len(b),counts[i,j]])
  total+=len(b)
 writejson(PUBLIC/'tiles.json',dict(size=D,tiles=tiles,names=names))
 print('Tiles',len(tiles),'bytes',total)
if __name__=='__main__':run()
