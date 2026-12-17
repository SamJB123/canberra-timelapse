"""Build a bare earth control surface. Rasterise ACT 2m contours in metric space,
solve between isolines by constrained relaxation on a hierarchy of grids, then
feather outside survey coverage into the Copernicus GLO-30 surface."""
from geo import *
import rasterio as rio,pyogrio
from rasterio.warp import reproject,Resampling
from rasterio.transform import Affine
from scipy.ndimage import distance_transform_edt
def sample_global(path,n,step,mode=Resampling.bilinear):
 target=np.zeros((n,n),np.float32)
 for filename in path:
  with rio.open(RAW/filename) as f:
   reproject(rio.band(f,1),target,dst_transform=Affine(step,0,E-step*n/2,0,-step,N+step*n/2),dst_crs='EPSG:7855',resampling=mode,init_dest_nodata=False,num_threads=3)
 return target
def relax(src):
 # Preserve surveyed heights at every iteration. Coarsen with normalized convolution.
 values=np.where(src>0,src,0).astype('f4')
 mask=(src>0).astype('f4')
 if src.shape[0]<16:
  avg=values.sum()/max(1,mask.sum())
  y=np.full(src.shape,avg,'f4')
 else:
  weight=cv2.pyrDown(mask)
  v=cv2.pyrDown(values)/np.maximum(weight,.0001)
  low=relax(v)
  y=cv2.pyrUp(low,dstsize=(src.shape[1],src.shape[0]))
 w=1-mask
 for _ in range(18):
  y=values+cv2.blur(y,(3,3))*w
 return y
def block(x0,z0,step,width):
 pad=80
 x0-=pad*step;z0-=pad*step
 size=width+pad*2+1
 bounds=(x0+E,N-z0-step*size,x0+E+step*size,N-z0)
 rows=pyogrio.read_arrow(RAW/'Contour_2m.gdb',bbox=bounds)[1]
 h=rows['ELEVATION'].to_numpy()
 geom,idx=shp.get_parts(shp.from_wkb(rows['SHAPE'].to_numpy()),return_index=True)
 contours=np.zeros((size,size),dtype=np.float32)
 # Rasterise at subpixel precision, then interpolate over the spaces.
 for g,k in zip(geom,idx):
  p=np.rint((local(g.coords)-[x0,z0])*(16./step)).astype('i4')
  cv2.polylines(contours,[p],False,float(h[k]),1,lineType=cv2.LINE_8,shift=4)
 # Lake height is a separate control, preserved while interpolating.
 for a,p in waters:
  if a['OBJECTID']==572:raster_poly(contours,p,555.93,step,x0,z0)
 h=relax(contours)
 h=cv2.GaussianBlur(h,(5,5),.79)
 d=cv2.distanceTransform((contours==0).astype('uint8'),cv2.DIST_L2,5)*step
 return h[pad:-pad,pad:-pad],d[pad:-pad,pad:-pad]
def surface():
 n=8193; step=6;w=2048
 bg=sample_global(['demW.tif','dem.tif'],2049,72)
 np.save(STAGE/'horizon.npy',bg.astype('f4'))
 print('Horizon',bg.min(),bg.max(),flush=True)
 y=np.zeros((n,n),'f4')
 weight=np.zeros_like(y)
 for j in range(4):
  for i in range(4):
   x0=i*w*step-EXTENT;z0=j*w*step-EXTENT
   h,d=block(x0,z0,step,w)
   weight[j*w:j*w+w+1,i*w:i*w+w+1]=smooth(320,80,d)
   y[j*w:j*w+w+1,i*w:i*w+w+1]=h
   print('tile',i,j,h.min(),h.max(),flush=True)
 # Keep smooth transitions even in the valleys beyond the ACT boundary.
 weight=cv2.GaussianBlur(weight,(0,0),3)
 back=sample_global(['demW.tif','dem.tif'],2049,24)
 # Cubic upsampling with matching first and last nodes.
 for j in range(0,n,256):
  a=y[j:j+256]; w=weight[j:j+256]
  x0,z0=np.meshgrid(np.arange(n,dtype='f4')*.25,np.arange(j,j+a.shape[0],dtype='f4')*.25)
  b=cv2.remap(back,x0,z0,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
  a[:]=a*w+b*(1-w)
 print('surface',y.min(),y.max(),flush=True)
 np.save(STAGE/'elevation.npy',y)
 np.save(STAGE/'survey.npy',np.uint8(weight[::4,::4]*255))
 cv2.imwrite(str(STAGE/'elevation.png'),cv2.applyColorMap(np.uint8(((y[::6,::6]-480)*.6).clip(0,255)),cv2.COLORMAP_VIRIDIS))
if __name__=='__main__':
 waters=load_water()
 surface()
