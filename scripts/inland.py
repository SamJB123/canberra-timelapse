"""Reconstruct two other creek valleys as dated patches. Indicative local
bathymetry, bounded by the mapped shore and published depths. Horizontal
stream traces are from the working overlays in inland_survey.py. Unlike
the Molonglo, these have not had a separate stereo survey or check fit.
"""
from geo import *
from lake import flood_access,coast
from scipy.ndimage import distance_transform_edt
from scipy.interpolate import PchipInterpolator
# Geography is right and down in these read-offs. Both are open lines.
# Ginninderra Creek from ACT 1968 frame 9676. In March 1973 there were
# extensive earthworks across the old channel (run 4, frames 61–62).
# 934 x 631 detail from the provisional one-in-six rendering, four metres
# per pixel. Two local offsets tie the creek bends to the ACT waterbody
# layer at the margins. Local displacements of tens of metres are possible.
trace68=[[387,225],[380,248],[382,269],[372,302],[370,321],[364,338],[374,353],[388,370],[390,384],[400,396],[404,417],[416,455],[423,473],[443,484],[455,504],[462,518],[462,534],[455,553],[455,566],[473,562],[489,542],[506,527],[517,513],[531,504],[541,486],[547,471],[562,461],[583,459],[596,453],[603,426],[608,409],[609,388],[614,376],[629,355],[646,340],[662,318],[662,289],[673,276],[696,271],[716,244],[710,214],[712,193],[705,170],[706,148],[727,124],[745,108],[764,97]]
q=np.array(trace68)*4+[-6476,-9230]
q=q+np.c_[np.interp(q[:,0],[-4900,-3220],[62,95]),np.interp(q[:,0],[-4900,-3220],[-42,18])]
gin=np.vstack([[-4862,-8428],q,[-3331,-8830]])
# Village Creek branch, southern branch and outlet, February 1969 H10C,
# H11A and H11C. Traces are centred between the two bank marks.
tn=[[182,59],[186,75],[198,87],[209,95],[207,105],[205,111],[211,116],[210,132],[214,150],[233,179],[229,194],[218,211],[208,226],[201,241],[198,255],[209,267],[207,279],[195,289],[184,293],[175,287],[169,299],[177,313],[177,327],[168,337],[152,348],[139,363]]
ts=[[139,363],[152,382],[163,391],[176,397],[181,410],[194,423],[200,438],[205,462],[218,486],[224,505],[237,530],[241,550],[249,563],[258,582],[272,598],[279,616],[289,630],[302,649],[306,663],[304,684],[308,702],[321,718],[329,741],[327,761],[317,777],[294,789],[274,808]]
tw=[[139,363],[117,350],[99,346],[85,349],[75,358],[59,362]]
ti=[[389,753],[364,758],[338,773],[313,793],[290,805],[274,808]]
def interp(a,x0,z0,scale):
 p=np.array(a)*scale+[x0,z0]
 d=np.cumsum(np.r_[0,np.linalg.norm(np.diff(p,axis=0),axis=1)])
 return PchipInterpolator(d,p)(np.linspace(0,d[-1],int(d[-1]/2)))
def reach(i,p,t):
 x0=-6032
 # The packed atlas consists of two 768 x 1024 fields at four metres.
 z0=-9520 if i==399 else 10500
 z,x=np.mgrid[z0:z0+4096:4,x0:x0+3072:4]
 x=x.astype('f4');z=z.astype('f4')
 terrain=grid(t,x,z)
 streams=([interp(gin,0,0,1)] if i==399 else
   [interp(a,-5900,10900,3500/890) for a in (tn,ts,tw,ti)])
 mask,sd=coast(p,x,z)
 # Approximate relative channel depth at the low end, confluence and
 # headwaters. Water levels use the median of the mapped lake interiors.
 channel=np.zeros_like(mask)
 for path in streams:
  cv2.polylines(channel,[np.int32(np.rint((path-[x0,z0])/4))],False,1,1)
 drift=distance_transform_edt(channel==0)*4
 edge=np.minimum.reduce([np.arange(768)*4.,(767-np.arange(768))*4])
 fade=smooth(8,98,np.minimum(edge[None,:],np.minimum(z-z0,z0+4092-z)))
 if i==399:
  fsl=578.;dam=(-4984,-8330);maximum=9.3;mean=3.5
  # West arm runs back north towards the embankment.
  valley=8.8-4.7*smooth(-8520,-7030,z)-3.8*smooth(-4530,-3450,x)
  valley=np.where(x>-4320,np.minimum(valley,1.1+3.8*smooth(-8910,-7120,z)),valley)
  valley=valley.clip(1.1,8.8)
 else:
  fsl=568.;dam=(-5548,12265);maximum=12.4;mean=4.35
  valley=1.6+8.2*smooth(1650,50,np.abs(z-12300))+2.3*smooth(540,0,np.hypot(x+5568,z-12267))
 rx,rz=dam
 near=np.hypot(x-rx,z-rz)
 steep=valley+1.25*smooth(245,40,near)
 # Derive sloping banks on both sides. Extend a narrow, irregular bed
 # up the old channels beyond the modern shoreline, then feather it out.
 itp=np.clip((np.maximum(0,sd)+12)/(np.maximum(0,sd)+np.maximum(0,drift-7)+14),0,1)
 ridges=.36*np.sin(x*.014+np.cos(z*.033))+.19*np.sin(z*.026+.5*np.cos(x*.014))
 shape=valley*itp**1.19
 bank=np.maximum(0.,1.51-.088*drift)
 old=fsl-shape+np.maximum(0,-sd)*.03+ridges-bank
 broad=cv2.GaussianBlur(terrain,(0,0),8.6)
 old=np.minimum(old,broad+.65)
 old=terrain+(old-terrain)*smooth(-125,4,sd)*fade
 # Model the present basin floor, not a surveyed sounding. Fit only
 # a broad depth envelope to avoid implying centimetre accuracy.
 wet=mask.astype(bool)
 def bed(m):
  depth=(steep*(.46+.54*itp)+.91*smooth(60,5,drift))*smooth(-2,38,sd)*m
  return np.clip(depth,0.,maximum)
 lo=.05;hi=6
 for _ in range(16):
  mid=(lo+hi)*.5
  if bed(mid)[wet].mean()<mean:lo=mid
  else:hi=mid
 depth=bed(mid)
 post=np.where(wet,fsl-depth,terrain)
 post=np.where((sd<0)&(sd>-22),np.maximum(post,fsl+.24),post)
 gate=near<115
 opening=flood_access(post,wet,gate)
 holes=wet&(opening>fsl+.001)
 if holes.sum()>6:raise ValueError('Check dam location and connectivity '+str((i,holes.sum())))
 opening[holes]=fsl
 # Positive value stores cm from full supply. Small negative values outside
 # store a signed bank distance to preserve a sub-cell edge at full supply.
 threshold=np.where(wet,np.clip((fsl-opening)*100+2,2,3000),np.clip(sd*12,-525,-2))
 lines=1-smooth(3.3,12.4,drift)
 bank=lines*fade
 np.save(STAGE/f"creek-{i}.npy",np.uint8(bank*255))
 raw=(delta(np.rint((old-terrain)*20))+delta(np.rint((post-terrain)*20))+
  delta(np.rint(threshold))+np.uint8(np.rint(bank*255)).tobytes())
 assert len(raw)==x.size*7
 info=dict(id=i,levelEstimate=fsl,displayYear=1974 if i==399 else 1987,areaHa=round(100*p.area/1e6,3),maximumDepth=round(float(depth.max()),3),meanDepth=round(float(depth[wet].mean()),3),cellExceptions=int(holes.sum()),trace=[np.round(a[::7]).astype(int).tolist() for a in streams])
 print(i,info['levelEstimate'],info['areaHa'],info['meanDepth'],info['maximumDepth'],info['cellExceptions'])
 return raw,info
if __name__=='__main__':
 t=np.load(STAGE/'elevation.npy',mmap_mode='r')
 p={a['OBJECTID']:s for a,s in load_water()}
 a,b=reach(399,p[399],t);c,d=reach(608,p[608],t)
 send('district-lakes.bin.gz',a+c)
 writejson('data/evidence/district-lakes.json',[b,d])

