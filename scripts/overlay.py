"""Pre-war river alignment working sheets. North up, local metric grid."""
from geo import *
import sys
def registered(year,step=3,x0=-6000,z0=-2000,w=11000,h=4400,flip=False):
 H,W=round(h/step),round(w/step)
 out=np.zeros((H,W),np.float32)
 weight=out.copy()
 for a,g in read('Historic_Aerial_Photo_Footprints'):
  if a['ACQ_YEAR']!=year: continue
  n=a['PHOTO']
  p=STAGE/f'{year}-{n}.png'
  if not p.exists():continue
  img=cv2.imread(str(p),0);ih,iw=img.shape
  bounds=local(g['rings'][0])[:4]
  # Capture extents recorded as nominal photo squares, frame annotation along one edge.
  j=np.argmin(bounds.sum(axis=1))
  dest=(np.roll(bounds,-j,axis=0)-[x0,z0])/step
  if n==5066:img=cv2.rotate(img,cv2.ROTATE_90_COUNTERCLOCKWISE);ih,iw=img.shape
  if flip:img=img[::-1,::-1]
  src=np.float32([[.003*iw,.047*ih],[.99*iw,.047*ih],[.99*iw,.998*ih],[.003*iw,.998*ih]])
  M=cv2.getPerspectiveTransform(src,np.float32(dest))
  x,y=np.meshgrid(np.linspace(-1,1,iw),np.linspace(-1,1,ih))
  d=np.maximum(abs(x),abs(y))
  b=smooth(.892,.15,d)**2
  out+=cv2.warpPerspective(np.float32(b*img),M,(W,H))
  weight+=cv2.warpPerspective(np.float32(b),M,(W,H))
 return (out/np.maximum(1e-6,weight)).clip(0,255).astype('uint8')
def overlay(base,step,x0,z0,lines=True,spacing=500):
 p=lambda a:np.int32(np.rint((np.asarray(a)-[x0,z0])/step))
 o=cv2.cvtColor(base,cv2.COLOR_GRAY2BGR)
 if lines:
  for a,g in read('ROAD_CENTRELINES'):
   if not a['HIERARCHY'] or 'RESIDENTIAL' in a['HIERARCHY']: continue
   for path in g['paths']:
    cv2.polylines(o,[p(local(path))],False,(55,239,248),1,cv2.LINE_AA)
  for a,g in read('WATER_BODY_POLY'):
   if a['OBJECTID']==572:
    for ring in g['rings']:cv2.polylines(o,[p(local(ring))],True,(250,187,30),2,cv2.LINE_AA)
 for x in range(x0,round(x0+step*o.shape[1]),spacing):
  for z in range(z0,round(z0+step*o.shape[0]),spacing):
   v=p([x,z])
   cv2.drawMarker(o,v,(20,50,255),0,11,1)
   if x==x0 or z==z0 or z==0 or x==0:cv2.putText(o,str(x if z in [z0,0] else z),v+[3,14],cv2.FONT_HERSHEY_SIMPLEX,.48,(25,35,235),1,cv2.LINE_AA)
 return o
if __name__=='__main__':
 for f in [False,True]:
  b=registered(1958,3,-1000,-1500,4000,3000,f)
  cv2.imwrite(str(STAGE/f'check{int(f)}.jpg'),overlay(b,3,-1000,-1500))
