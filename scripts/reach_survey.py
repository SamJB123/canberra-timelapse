"""Extend the 1958 camera solve to Dairy Flat. Keep the original solve fixed.
Register the east block to its western neighbour using NCC on the overlap.
No photographic imagery is distributed with the map.
"""
from geo import *
import stereo,rectify
from control import summarize
D=STAGE/'reach'
D.mkdir(exist_ok=True)
def reference(n):
 if n>=5068:return RAW/f'1958-{7 if n<5100 else 8}-{n}.pdf'
 return RAW/f'1958-{n}.pdf'
def frames():
 rows={}
 for a,g in read('Historic_Aerial_Photo_Footprints'):
  n=a['PHOTO']
  if a['ACQ_YEAR']!=1958 or not(5012<=n<=5018 or 5064<=n<=5071 or 5118<=n<=5122):continue
  if not reference(n).exists():continue
  b=local(g['rings'][0])[:4]
  rows[n]=np.roll(b,-np.argmin(b.sum(axis=1)),axis=0)
 return dict(sorted(rows.items()))
def tie(im):
 ref=cv2.imread(str(STAGE/'camera/work.png'),0)
 def detail(a):
  return cv2.GaussianBlur(a.astype('f4'),(0,0),.63)-cv2.GaussianBlur(a.astype('f4'),(0,0),5.6)
 a=detail(ref);b=detail(im)
 rows=[]
 for x in range(800,4520,133):
  for z in range(-820,1960,149):
   i=x+5250;j=z+1750
   if np.min(ref[j-56:j+56,i-56:i+56])<=1:continue
   m=cv2.matchTemplate(b[z+1200-142:z+1200+142,x-400-142:x-400+142],a[j-56:j+56,i-56:i+56],cv2.TM_CCOEFF_NORMED)
   _,q,_,(u,v)=cv2.minMaxLoc(m)
   if q>.64:rows.append([x,z,u-86,v-86,q])
 rows=np.array(rows)
 test=(np.floor(rows[:,0]/290)+np.floor(rows[:,1]/290))%4==0
 # The common block ends before the airport. A similarity with a strong
 # scale prior avoids shearing the far corner to fit a small overlap.
 xy=rows[:,:2];obs=rows[:,2:4]
 def affine(xy):return np.c_[xy/1000,np.ones(len(xy))]
 A=affine(xy);use=~test
 for k in range(6):
  coef=np.linalg.lstsq(np.vstack([A[use],np.diag([1.4,1.4,.01])]),np.vstack([obs[use],np.zeros((3,2))]),rcond=None)[0]
  e=np.linalg.norm(A@coef-obs,axis=1)
  use=(~test)&(e<max(2.8,2.5*np.median(e[use])))
 print('Overlap',len(rows),use.sum(),summarize(e[test]),coef)
 writejson('data/evidence/reach-alignment.json',dict(reference='1958 relative orientation across ACT flight runs 6–8',frames=list(frames()),overlap=len(rows),training=int(use.sum()),holdout=summarize(e[test]),transform=coef.tolist()))
 return lambda p:p+affine(p)@coef
if __name__=='__main__':
 stereo.D=rectify.D=D
 stereo.source_path=reference
 rectify.frames=frames
 if not (D/'fit.npz').exists():stereo.model(frames())
 initial=rectify.mosaic(400,-1200,7000,5500)
 adjust=tie(initial)
 work=rectify.mosaic(2400,300,4200,3500,step=.5,adjust=adjust)
 cv2.imwrite(str(D/'work.png'),work)

