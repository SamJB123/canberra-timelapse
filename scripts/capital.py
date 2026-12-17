"""Approximate Capital Hill from the Feb 1964 J7C plan and engineering heights.
The read-off coordinates are metres only after calibration. Input units here
are page pixels from pdftoppm -scale-to 4000 -x 2620 -y 530 -W 1100 -H 1140.
No plan pixels are packaged with the atlas.
"""
from geo import *
from scipy.interpolate import RBFInterpolator
from control import fit
# Selected labelled index contours, imperial feet. Broken lines and letters
# make the minor contours uncertain, so interpolate across the intervening slopes.
index={
 1925:[[215,196],[365,38],[522,145],[609,116],[799,98],[924,84],[1050,145],[1000,869],[841,1029],[516,1021],[367,996],[121,984],[97,709],[100,540],[139,370]],
 1950:[[215,443],[283,388],[425,333],[550,286],[704,214],[836,204],[897,278],[932,420],[922,553],[844,672],[716,818],[531,853],[359,829],[214,732],[184,616],[196,501]],
 1975:[[327,503],[412,465],[569,448],[663,397],[725,317],[798,312],[852,410],[860,510],[810,596],[725,678],[651,716],[519,743],[402,729],[333,667],[312,573]],
 2000:[[455,590],[484,569],[541,551],[584,525],[640,494],[694,499],[723,521],[669,580],[671,638],[617,639],[563,610],[508,616],[462,621]]
}
# Ends of the principal accommodation wings shown on J7C.
hostels=[
 [[293,255,371,121],[319,268,397,137],[346,281,422,152],[372,293,450,166],[397,305,475,179],
  [239,344,302,289],[273,406,390,313],[291,429,402,341],[305,450,421,364],[239,466,304,417]],
 [[237,771,313,849],[264,758,338,829],[289,744,363,816],[314,730,388,806],[345,728,423,791],
  [123,1013,290,1082],[136,991,304,1060],[148,970,314,1037],[161,948,326,1016],[231,885,343,977],[252,862,363,954]]
]
def convert(uv,coef):
 a=np.asarray(uv,float)
 u,v=a[:,0]+2620,a[:,1]+530
 e=28000+7000*(u-182.5)/(3676.7-182.5)
 n=5000*(2550.7-v)/(2550.7-66)
 return np.c_[e*.3048,n*.3048,np.ones(len(e))]@coef
def generate():
 coef,report=fit()
 readout=[]
 for h,line in index.items():
  for x,z in convert(line,coef):readout.append([x,z,h*.3048-LEVEL])
 # Top and flagpole position from the level reported by Engineers Australia,
 # checked against nearby pre-works control SR140.
 readout.extend([[143.9,1288.6,61.7],[145,1276,61.17]])
 p=np.array(readout)
 k=np.arange(-576,577,3)
 xx,zz=np.meshgrid(k,k)
 x,z=xx+144,zz+1290
 dem=grid(np.load(STAGE/'elevation.npy',mmap_mode='r'),x,z)-LEVEL
 rim=np.c_[np.cos(np.arange(64)*np.pi/32),np.sin(np.arange(64)*np.pi/32)]*467+[144,1290]
 ahd=grid(np.load(STAGE/'elevation.npy',mmap_mode='r'),rim[:,0],rim[:,1])-LEVEL
 controls=np.r_[p,np.c_[rim,ahd]]
 interp=RBFInterpolator(controls[:,:2],controls[:,2],smoothing=28)
 native=interp(np.column_stack([x.ravel(),z.ravel()])).reshape(x.shape)
 native=np.minimum(61.7,native)
 dist=np.hypot(xx,zz)
 native=dem+(native-dem)*smooth(453,321,dist)
 # Temporary benches at the cut, with a deeper basement zone. These controls
 # reflect the 21 m + 6 m description. Individual wall positions are indicative.
 a=np.radians(37.26)
 u=xx*np.cos(a)+zz*np.sin(a);v=-xx*np.sin(a)+zz*np.cos(a)
 inner=np.maximum(abs(u)-131,abs(v)-124)
 edge=np.maximum(abs(u)-162,abs(v)-149)
 cut=native.copy()
 cut+=((np.minimum(cut,40.93)-cut)*smooth(57,10,edge))
 cut+=((np.minimum(cut,34.94)-cut)*smooth(7,0,inner))
 # The reconstructed lawn is a separate architectural surface. Put the
 # forecourt at the 591 m level rather than sampling an interpolated roof.
 after=dem.copy()
 mask=smooth(44,2,edge)
 after=after*(1-mask)+40.61*mask
 courtyard=smooth(134,56,abs(u))*smooth(-276,-206,v)*smooth(-35,-120,v)
 target=40.77-np.maximum(-216-v,0)*.042
 after=after*(1-courtyard)+target*courtyard
 for k0 in [-1,1]:
  abut=smooth(197,165,np.abs(u))*smooth(24,62,np.abs(u))*smooth(259,217,v*k0)*smooth(165,215,v*k0)
  after=after*(1-abut)+40.65*abut
 def correction(values):return delta(np.rint((values-dem)*100).astype('i2'))
 send('capital.bin.gz',correction(native)+correction(cut)+correction(after))
 name=convert([[785,337]],coef)[0]
 height=interp(name[None])[0]
 houses=[np.round(convert(np.asarray(b).reshape(-1,2),coef).reshape(-1,4),2).tolist() for b in hostels]
 writejson('src/models/hill.json',dict(name=np.round([*name,height],2).tolist(),hostels=houses))
 writejson('data/evidence/capital.json',dict(sheet='ACT Detail Series J7C, February 1964',indexFeet=index,localPoints=p.round(2).tolist(),site=[round(q,2) for q in [*name,height+550]],summitCheck=[round(v,2) for v in convert([[553,587]],coef)[0]],modelCentre=[round(q[192,192]+550,2) for q in [dem,native,cut,after]]))
 print('commencement',name,height,'mount',native[192,192],cut[192,192],after[192,192],'delta',float(np.min(native-dem)),float(np.max(native-dem)))
if __name__=='__main__':generate()
