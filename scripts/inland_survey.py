"""Register the old contour scans and print working overlays for hand tracing.
No source pixels leave the staging area."""
from geo import *
import subprocess
lands={i:p for a,p in load_water() if (i:=a['OBJECTID']) in [399,608,610,613,1008,1010]}
def tuggeranong():
 paths=[]
 for name in ['H10C','H11A','H11C']:
  p=STAGE/(name+'reg.png')
  if not p.exists():subprocess.run(['pdftoppm','-singlefile','-scale-to','4000','-png',RAW/(name+'.pdf'),STAGE/(name+'reg')],check=True)
  paths.append(cv2.imread(str(p),0))
 # Affine relationship from ACT points carrying both MGA2020 and SGC.
 co=np.asarray(json.load(open('data/evidence/grid.json'))['gridToLocal'])
 l,r=-5900,-3700;t,b=10900,14400
 z,x=np.mgrid[t:b:1,l:r:1]
 sg=(np.stack([x,z],axis=-1)-co[-1])@np.linalg.inv(co[:2])/.3048
 canvas=np.ones_like(z,'u1')*255
 for i,(u,v,w,h) in enumerate([(157,86,3547,2524),(156,88,3532,2516),(174,114,3506,2489)]):
  dx=(sg[:,:,0]-14000)/7000
  dz=(-sg[:,:,1]-25000-i*5000)/5000
  m=(dx>=0)&(dx<1)&(dz>=0)&(dz<1)
  a=cv2.remap(paths[i],np.float32(u+w*dx),np.float32(v+h*dz),cv2.INTER_LINEAR)
  canvas[m]=a[m]
 out=cv2.cvtColor(canvas,cv2.COLOR_GRAY2BGR)
 for k in (608,610):cv2.polylines(out,[np.int32(np.asarray(lands[k].exterior.coords)-[l,t])],True,(10,10,206),6)
 for j in range(0,b-t,200):
  for i in range(0,r-l,200):
   cv2.drawMarker(out,(i,j),(200,74,0),0,35,4)
   if i%800==0:cv2.putText(out,f'{l+i}/{t+j}',(i+3,j+17),0,.89,(211,72,0),2)
 cv2.imwrite(str(STAGE/'tugg.jpg'),cv2.resize(out,(1170,1861),interpolation=cv2.INTER_AREA))
 cv2.imwrite(str(STAGE/'tugg-map.png'),canvas)
def ginna(y,n):
 p=next(p for a,p in read('Historic_Aerial_Photo_Footprints_METRO') if a['CAPTURE']==y and a['PHOTO']==n)
 a=local(p['rings'][0])[[1,2,3,0]].astype('f4')
 pic=cv2.imread(str(STAGE/f'{y}-{n}.png'))
 size=pic.shape[0]
 b=np.array([[.012,.01],[.987,.01],[.987,.99],[.012,.99]],'f4')*size
 if y==1973:b[:,0]+=pic.shape[1]-size
 l,t=-5700,-9120
 if n==9676:
  # Keep a higher resolution unmarked crop for reading off the thalweg.
  scale=cv2.getPerspectiveTransform(b,np.float32((a+[7550,10070])/6))
  view=cv2.warpPerspective(pic,scale,(980,940))
  grey=cv2.createCLAHE(clipLimit=2,tileGridSize=(10,10)).apply(cv2.cvtColor(view,cv2.COLOR_BGR2GRAY))
  cv2.imwrite(str(STAGE/'trace68.png'),cv2.resize(grey[140:561,179:802],(934,631)))
 transform=cv2.getPerspectiveTransform(b,np.float32(a-[l,t]))
 im=cv2.warpPerspective(pic,transform,(2650,3050))
 cv2.polylines(im,[np.int32(np.asarray(lands[399].exterior.coords)-[l,t])],True,(10,190,246),8)
 for j in range(0,3050,200):
  for i in range(0,2650,200):
   cv2.drawMarker(im,(i,j),(255,226,52),0,25,4)
   if i%800==0:cv2.putText(im,f'{l+i}/{t+j}',(i+6,j+17),0,.86,(241,214,21),2)
 cv2.imwrite(str(STAGE/f'ginn-{n}.jpg'),cv2.resize(im,(1100,1266),interpolation=cv2.INTER_AREA))
if __name__=='__main__':
 tuggeranong()
 for era,i in [(1968,9676),(1973,61),(1973,62)]:ginna(era,i)

