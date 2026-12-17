"""Grid relationship and external survey-mark checks. Distinguish reprojection
residuals, scanned sheet registration, control-mark to DEM differences and
actual surface accuracy. No current control levels are fitted into the DEM.
"""
from geo import *
MODERN='SURVEY_CONTROL_MARK'
LEGACY='SURVEY_CONTROL_MARK_STROMLO_ACT_GRID'
def marks():
 return {a['ID']:a for a,g in read(MODERN) if a['DATUM']=='GDA2020' and a['PROJECTION']=='MGA2020' and a['EASTING'] and a['NORTHING']}
def summarize(delta):
 d=np.abs(np.asarray(delta,dtype=float))
 return {k:round(float(v),4) for k,v in dict(n=len(d),mae=d.mean(),rmse=np.sqrt(np.mean(d*d)),median=np.median(d),p95=np.percentile(d,95),maximum=d.max()).items()}
def fit():
 # Published positions in two systems, same ID. Withhold one mark in five.
 p=marks()
 records=[]
 for a,_ in read(LEGACY):
  if a['PROJECTION']!='SGC' or not a['NORTHING'] or not a['EASTING']:continue
  q=p.get(a['ID'])
  if q is None or a['MARK_NAME_FULL']!=q['MARK_NAME_FULL']:continue
  records.append([a['ID'],a['EASTING']-200000,a['NORTHING']-600000,q['EASTING']-E,N-q['NORTHING']])
 d=np.array(records)
 inside=(d[:,0]%5)!=0
 test=~inside
 p=np.c_[d[:,1:3],np.ones(len(d))]
 for _ in range(7):
  coef=np.linalg.lstsq(p[inside],d[inside,3:],rcond=None)[0]
  error=np.linalg.norm(p@coef-d[:,3:],axis=1)
  inside=(~test)&(error<=max(.3,np.median(error[inside])*3))
 report=dict(projection='SGC',unit='metres',origin=[200000,600000],fit=int(inside.sum()),unfitted=int((~test&~inside).sum()),gridToLocal=coef.tolist(),test=summarize(error[test]),checkpoints=[[int(k),round(x,2),round(z,2),round(e,3)] for (k,u,v,x,z),e in zip(d[test],error[test])])
 return coef,report
def surface_checks():
 # Compare the original terrain grid at ground-related marks with the recorded
 # AHD level of each monument. Unknown physical offsets are not corrected away.
 m=marks()
 items=[a for a in m.values() if a['MARK_CONDITION']=='GOOD' and a['RL_DATUM']=='AHD71' and a['REDUCED_LEVEL'] and a['MARK_CONSTRUCTION'] in ('DDR','PLAQUE','BRASS PLAQUE','GIP IN CONC','BRASS CASTING') and a['HT_CLASS'] in ('LA','LB','LC','LD','L1','L2','L3','L4','A','B','C')]
 x=np.array([v['EASTING']-E for v in items])
 z=np.array([N-v['NORTHING'] for v in items])
 obs=np.asarray([v['REDUCED_LEVEL'] for v in items])
 surface=np.load(STAGE/'elevation.npy',mmap_mode='r')
 model=grid(surface,x,z)
 grade=np.hypot(grid(surface,x+9,z)-grid(surface,x-9,z),grid(surface,x,z+9)-grid(surface,x,z-9))/18
 safe=(np.hypot(x-144,z-1290)>500)&(grid(np.load(STAGE/'survey.npy'),x,z)>254)
 safe&=(np.maximum(np.abs(x),np.abs(z))<21700)
 core=np.maximum(np.abs(x),np.abs(z))<5744
 # Actual browser sampling rates, including the near/outer transition.
 fine=np.round(surface[3072:5121,3072:5121],1)
 coarse=np.round(surface[::4,::4],1)
 blend=smooth(5744,6144,np.maximum(abs(x),abs(z)))
 actual=grid(fine,x,z,6144)*(1-blend)+grid(coarse,x,z)*blend
 # Apply modern lake/shore changes in the central raster.
 post=np.load(STAGE/'lake.npz')['post']
 original=np.array(np.load(STAGE/'elevation.npy',mmap_mode='r')[3072:5121,3072:5121])
 lake=(abs(z)<3072)&(abs(x)<6144)
 sample=cv2.remap(post,(x[lake]/4+1536).astype('f4').reshape(-1,1),(z[lake]/4+768).astype('f4').reshape(-1,1),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).ravel()
 actual[lake]+=sample-grid(original,x[lake],z[lake],6144)
 delta=actual-obs
 chosen=safe&(grade<.03)
 rows=[]
 for j in np.flatnonzero(chosen):
  a=items[j]
  rows.append([a['ID'],round(x[j],1),round(z[j],1),round(obs[j],3),round(float(delta[j]),3),a['DIVISION_NAME'],a['MARK_CONSTRUCTION']])
 return dict(includedConstructionTypes=sorted(set(a['MARK_CONSTRUCTION'] for a in items)),classes=sorted(set(a['HT_CLASS'] for a in items)),all=summarize(delta[safe]),gentle=summarize(delta[chosen]),central=summarize(delta[chosen&core]),outer=summarize(delta[chosen&~core]),bias=round(float(delta[chosen].mean()),3),checkpoints=rows)
if __name__=='__main__':
 coef,h=fit()
 print('holdouts',h['fit'],h['test'])
 writejson('data/evidence/grid.json',h)
 v=surface_checks()
 print('elevation',v['all'],v['gentle'],v['central'])
 writejson('data/evidence/elevation.json',v)
