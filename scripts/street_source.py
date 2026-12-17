"""Cross-check the ACT road graph against separately mapped OSM links."""
from geo import *
from scipy.spatial import cKDTree
from urban import ROAD_DATES,roads
import osmium
from collections import Counter
from shapely.ops import substring
from shapely.geometry import MultiLineString
import pickle

def traffic():
 cache=STAGE/'motorways.pickle'
 if cache.exists():return pickle.loads(cache.read_bytes())
 rows=[]
 tags={'residential','living_street','unclassified','motorway','trunk','primary','secondary','tertiary','motorway_link','trunk_link','secondary_link','primary_link','tertiary_link','service'}
 f=osmium.FileProcessor(str(RAW/'Canberra.osm.pbf')).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('highway'))
 for t in f:
  h=t.tags.get('highway')
  if h not in tags or t.tags.get('access') in ('private','no') or t.tags.get('location') in ('indoor','underground'):continue
  if t.tags.get('service') in ('driveway','drive-through','emergency_access') or t.tags.get('level') not in (None,'0') or t.tags.get('area')=='yes':continue
  try:q=np.array(project(*np.array([[p.lon,p.lat] for p in t.nodes]).T)).T
  except Exception:continue
  if len(q)<2:continue
  x,z=q[0]
  if not (-17500<x<14500 and -18000<z<21400):continue
  if x>8650 and z>1900: continue
  l=LineString(q).simplify(.065)
  if l.length<.05:continue
  oneway= t.tags.get('oneway') in ('yes','-1','1','true') or t.tags.get('junction')=='roundabout'
  try:lanes=int(t.tags.get('lanes',''))
  except:lanes=0
  name=t.tags.get('name','').upper()
  raw=t.tags.get('start_date','')[:4]
  t0=int(raw) if raw.isdigit() and 1900<int(raw)<=2026 else 0
  rows.append((l,name,h,lanes,oneway,t0,t.tags.get('tunnel') in ('yes','building_passage'),t.tags.get('bridge')=='yes',t.id,t.tags.get('service')=='parking_aisle'))
 cache.write_bytes(pickle.dumps(rows,protocol=5))
 return rows

def combine():
 src=traffic()
 act=[]
 roads(act)
 segs,names,ages,ranks,widths,ids=map(np.array,zip(*act))
 n=len(segs)
 # Do not let coarse settlement cells cut small gaps between adjacent
 # sections of one street. Propagate along connected, named stretches.
 ends=np.rint(shp.get_coordinates(shp.get_point(segs,0))*10)
 ends2=np.rint(shp.get_coordinates(shp.get_point(segs,-1))*10)
 nodes={}
 for i,(start,end) in enumerate(zip(ends,ends2)):
  for p in [start,end]:nodes.setdefault(tuple(p),[]).append(i)
 length=shp.length(segs)
 initial=ages.copy()
 for _ in range(5):
  new=ages.copy()
  for i in np.flatnonzero(length<155):
   if not names[i] or names[i] in ROAD_DATES:continue
   adjacent=[]
   for p in [ends[i],ends2[i]]:
    a=[ages[j] for j in nodes[tuple(p)] if j!=i and names[j]==names[i]]
    if a:adjacent.append(min(a))
   if len(adjacent)==2 and max(adjacent)+.5<ages[i]:new[i]=max(adjacent)
  ages=new
 # Finer OSM ways help when a short road segment hasn't reached the ACT
 # centreline file, or when a federal road has no territorial centreline.
 cal=np.array([v[0] for v in src],object)
 active=np.array([v[2]!='service' for v in src])
 osmpts,oi=shp.get_coordinates(shp.segmentize(cal[active],3),return_index=True)
 oi=np.flatnonzero(active)[oi]
 ot=cKDTree(osmpts)
 actpts,ii=shp.get_coordinates(shp.segmentize(segs,2.5),return_index=True)
 at=cKDTree(actpts)
 # A nearest-point match at a junction can select a turning slip lane or
 # the whole crossing road. Compare direction and name as well as position.
 def tangent(v):
  a=shp.get_coordinates(shp.line_interpolate_point(v,.43,normalized=True))
  b=shp.get_coordinates(shp.line_interpolate_point(v,.57,normalized=True))
  return (a-b)/np.maximum(np.hypot(*(a-b).T),.01)[:,None]
 dist,match=ot.query(shp.get_coordinates(shp.line_interpolate_point(segs,.5,normalized=True)),k=18)
 opt=oi[match]
 same=np.array([r[1] for r in src])[opt]==names[:,None]
 align=np.abs(np.sum(tangent(segs)[:,None,:]*tangent(cal)[opt],axis=2))
 score=dist+6*(1-align)+3*(~same)
 choice=score.argmin(axis=1)
 idx=np.arange(n)
 dist=dist[idx,choice]
 laneInfo=[]
 for i,j in enumerate(opt[idx,choice]):
  _,_,_,lanes,oneway,_,tunnel,_,_,_=src[j]
  if dist[i]>5.7:lanes=0;oneway=False
  if lanes>5:lanes=0
  if lanes and widths[i]<lanes*2.54:lanes=max(1 if oneway else 2,int(widths[i]//2.62))
  if not lanes:lanes=int(np.clip(round((widths[i]-1.1)/3.25),1 if oneway else 2,3))
  laneInfo.append([lanes,int(oneway),int(tunnel and dist[i]<4)])
 bounds=shp.union_all([poly(q).buffer(0) for _,q in read('DIVISIONS')]).buffer(80)
 years=np.load(STAGE/'settlement.npz')['year']
 lake=next(p for a,p in load_water() if a['OBJECTID']==572).buffer(4)
 shp.prepare(lake);shp.prepare(bounds)
 samples=shp.get_coordinates(shp.line_interpolate_point(cal,.5,normalized=True))
 within=shp.contains_xy(bounds,*samples.T)
 ad,match=at.query(samples)
 added=Counter()
 extras=[]
 # Find stretches with sustained lateral separation. Never infer that an
 # entire existing arterial is absent from a single misplaced waypoint.
 for j in np.flatnonzero(within):
  l,label,h,count,oneway,start,tunnel,deck,uid,aisle=src[j]
  x,z=l.centroid.coords[0]
  if deck or tunnel or lake.intersects(l) or np.hypot(x+4577,z-247)<165:continue
  if np.hypot(x-144,z-1290)<232:continue
  if label=='CAPITAL CIRCLE' and np.hypot(x-344,z-1028)<110:continue
  k=ii[match[j]]
  if h=='service':
   if ad[j]<3.4 or l.length<4:continue
   if max(abs(x),abs(z))>17000 or (x>6500 and z>3400):continue
   age=min(2026,max(1946,years[round(z/24)+1024,round(x/24)+1024]+3,ages[k] if ad[j]<21 else 0))
   if abs(x-590)<460 and abs(z+1600)<465:age=max(1962,age)
   if np.hypot(x+140,z+397)<260:age=max(2001,age)
   if np.hypot(x-144,z-1290)<370:age=max(1988,age)
   if lake.distance(l)<57:age=max(1965,age)
   extras.append([start or age,3.41 if aisle else (3.65 if oneway else 5.16),l])
   continue
  if ad[j]<4.85 and l.length<32:continue
  if l.length<5:continue
  pp=np.array(shp.segmentize(l,4.8).coords)
  separation,_=at.query(pp)
  if max(separation)<6.6 or np.mean(separation<4.4)>.65:continue
  if separation.max()>76 and max(abs(x),abs(z))>15000:continue
  lo=np.argmax(separation>4.2)
  hi=len(pp)-1-np.argmax((separation>4.2)[::-1])
  if lo>0 or hi<len(pp)-1:
   l=LineString(pp[max(0,lo-1):hi+2]).simplify(.05)
  if l.length<6:continue
  r=3 if h in ['trunk','motorway'] else 2 if h in ['primary','secondary'] else 1 if h=='tertiary' else 0
  width=round(3.23*count+1.19,1) if 0<count<=4 else (5.4 if oneway else 6.8)
  yr=min(2026,max(1930,years[round(z/24)+1024,round(x/24)+1024]))
  age=start or ROAD_DATES.get(label,yr)
  if label=='FEDERATION MALL':age=1987.75
  if label=='EDINBURGH AVENUE' and x>340:age=1961.75
  if np.hypot(x-590,z+1602)<266:age=max(1961.75,age)
  if np.hypot(x-144,z-1290)<321:age=max(1987,age)
  if lake.distance(l)<65:age=max(1965,age)
  if np.hypot(x+7560,z+1369)<265:continue
  if not -16400<z<19400:continue
  act.append((l,label,age,r,width,-uid))
  laneInfo.append([min(5,count or 2),int(oneway),0]);added[h]+=1
 combined=list(map(np.array,zip(*act)))
 # The ACT centreline for the old northern approach crosses the east
 # abutment. The May 2024 diversion, surveyed in OSM in Dec 2026, passes
 # under the span instead. Retain both epochs, with shared endpoints.
 coppins=(names=='COPPINS CROSSING ROAD')
 ages[coppins]=1970.0 # proxy shared with the low crossing, not a construction claim
 ia,ib=[np.flatnonzero((ids==fid)&coppins).item() for fid in (42810,42893)]
 old=shp.line_merge(shp.union_all(segs[[ia,ib]])).simplify(.11)
 diversion=next(row[0] for row in src if row[8]==47653855)
 pt=np.array(diversion.coords)
 assert Point(pt[0]).distance(segs[ia])<1.6
 first=segs[ia].coords[-1]
 last=segs[ib].coords[0]
 joint=diversion.project(Point(last))
 # The recorded bridge meets the same alignment on the southern approach.
 detour=LineString([first,*substring(diversion,0,joint).coords[:-1],last])
 middle=detour.project(Point(segs[ia].coords[0]))
 combined[0][ia]=shp.reverse(substring(detour,0,middle))
 combined[0][ib]=shp.reverse(substring(detour,middle,detour.length))
 ages[[ia,ib]]=2024.4
 combined[2][:n]=ages
 writejson('src/models/coppins.json',dict(early=np.round(shp.get_coordinates(old),2).tolist(),late=np.round(shp.get_coordinates(detour),2).tolist()))
 print('Stitched',int((ages!=initial).sum()),'supplement',added,'service',len(extras),flush=True)
 return combined,np.array(laneInfo),extras
if __name__=='__main__':combine()
