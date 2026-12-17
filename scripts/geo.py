"""Local frame: X east, Z south, Y = AHD - 550 metres. All horizontal inputs converted to MGA2020-55."""
from pathlib import Path
import json, math, gzip, struct
import numpy as np
from pyproj import Transformer
import shapely as shp
from shapely.geometry import Point, Polygon, LineString, box
from act import read, RAW
import cv2
cv2.setNumThreads(3)
STAGE=Path('data/stage'); PUBLIC=Path('public/data')
for dest in (RAW,STAGE,PUBLIC): dest.mkdir(parents=True, exist_ok=True)
E,N,LEVEL=693000,6092000,550
EXTENT=24576
TR=Transformer.from_crs(4326,7855,always_xy=True)
INV=Transformer.from_crs(7855,4326,always_xy=True)
def project(lon,lat):
 e,n=TR.transform(lon,lat);return e-E,N-n
def local(coords):
 return (np.asarray(coords,dtype=np.float64)[:,:2]-[E,N])*[1,-1]
def poly(g):
 # ArcGIS polygon rings: clockwise exterior in north-up (positive in XZ).
 rings=[local(r) for r in g['rings'] if len(r)>=4]
 if len(rings)==1:return Polygon(rings[0])
 outer=[Polygon(r) for r in rings if shp.is_ccw(shp.LinearRing(r))]
 inner=[Polygon(r) for r in rings if not shp.is_ccw(shp.LinearRing(r))]
 if not outer: return Polygon(rings[0],rings[1:]).buffer(0)
 if not inner and len(outer)==1:return outer[0]
 p=shp.union_all([s if s.is_valid else s.buffer(0) for s in outer])
 return p.difference(shp.union_all([s if s.is_valid else s.buffer(0) for s in inner])) if inner else p
def polygons(shape):
 if shape.is_empty:return
 if shape.geom_type=='Polygon': yield shape
 elif hasattr(shape,'geoms'):
  for p in shape.geoms:yield from polygons(p)
def load_water():
 return [(a,poly(g).buffer(0)) for a,g in read('WATER_BODY_POLY')]
def grid(a,x,z,r=EXTENT):
 u=((x+r)*((a.shape[1]-1)/(2*r))).clip(0,a.shape[1]-1.0001)
 v=((z+r)*((a.shape[0]-1)/(2*r))).clip(0,a.shape[0]-1.0001)
 i=u.astype('int32');j=v.astype('int32')
 dx=u-i;dz=v-j
 return (a[j,i]*(1-dx)+a[j,i+1]*dx)*(1-dz)+(a[j+1,i]*(1-dx)+a[j+1,i+1]*dx)*dz
def raster_poly(img,p,c,step,x0,z0):
 for a in polygons(p):
  rings=[np.rint((np.asarray(r.coords)[:,:2]-[x0,z0])/step).astype(np.int32) for r in [a.exterior,*a.interiors]]
  cv2.fillPoly(img,rings,c)
def send(name,b):
 (PUBLIC/name).write_bytes(gzip.compress(b,compresslevel=7,mtime=0))
 print(name,round(len(b)/1e6,2),'->',round((PUBLIC/name).stat().st_size/1e6,3),'MB',flush=True)
def delta(im):
 # Horizontal differencing before gzip. Store unsigned modulo 65536.
 a=np.asarray(im,dtype='<u2')
 return np.diff(a,axis=1,prepend=np.zeros_like(a[:,:1])).tobytes()
def smooth(a,b,v):
 t=np.clip((v-a)/(b-a),0,1);return t*t*(3.-2*t)
def writejson(path,obj):
 Path(path).write_text(json.dumps(obj,ensure_ascii=False,indent=2,default=lambda s:s.item())+'\n')
