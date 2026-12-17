"""Two terrain states and a monotone inundation field for Lake Burley Griffin.
The trace is a hand interpretation of the May 1958 ACTmapi photographs; the
vertical profiles are reconstructions, not bathymetric or archaeological surveys.
All controls use ACT 2020 zone 55 local metric coordinates as defined in geo.py."""
from geo import *
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree
import sys
from heapq import heappush, heappop
from scipy.ndimage import distance_transform_edt, gaussian_filter1d
# Interpreted channel centres on the locally registered run 6 / run 7
# working sheets produced by valley_checks.py. The 4 metre bed is a model.
WEST=[[66,652],[81,630],[99,611],[120,592],[141,571],[166,556],[189,550],[205,553],[225,565],[238,581],[238,605],[223,633],[225,652],[245,675],[273,689],[298,695],[322,692],[355,682],[392,658],[424,634],[472,596],[505,573],[533,560],[555,546],[561,526],[557,493],[553,464],[540,431],[539,406],[546,383],[565,350],[592,309],[612,292],[637,275],[675,256],[719,242],[756,224],[778,203],[787,177],[792,148],[804,124],[823,105],[851,95],[885,94],[919,96],[941,110],[949,132],[948,162],[938,204],[920,257],[901,309],[888,351],[879,401],[882,441],[902,488],[924,526],[955,551],[987,564],[1018,562],[1045,548],[1065,525],[1081,490]]
# Finer read-offs where cuttings, sandbars and the Acton meander
# obscure the low-water edge. Tuples are x0, z0, metres per image unit, trace.
DETAIL=[
 (-2350,-775,1350/700,[[279,250],[286,225],[284,189],[286,157],[295,136],[319,117],[347,109],[377,108],[402,114],[426,133],[455,142],[472,140],[489,126],[508,111],[536,104],[569,107],[599,117],[624,134],[640,164],[640,195],[630,230],[620,260],[617,280]]),
 (-2000,-1080,2.7,[[312,321],[304,343],[311,375],[330,398],[358,410],[383,409],[410,396],[446,390]]),
 (-730,-576,920/710,[[6,427],[45,418],[123,410],[195,406],[265,401],[320,393],[369,374],[416,349],[452,328],[475,324],[501,328],[520,345],[537,372],[559,396],[582,390],[614,370],[637,345],[652,318],[654,289],[647,260],[640,218],[631,173],[614,142],[584,116],[570,84],[554,51],[561,13]]),
 (-95,-835,725/549,[[93,196],[120,168],[156,140],[197,112],[251,88],[282,81],[310,85],[335,93],[369,107],[392,117]]),
 (405,-830,957/680,[[40,120],[91,139],[150,160],[209,188],[264,218],[298,253],[327,289],[353,313],[390,343],[431,370],[482,397],[529,418],[576,430],[610,445],[634,471]])]
EAST=[[133,189],[139,219],[143,248],[157,275],[168,304],[176,340],[183,393],[191,432],[211,462],[237,472],[265,464],[291,461],[313,472],[329,496],[338,532],[349,572],[343,609],[330,627],[311,636],[276,643],[248,647],[226,659],[222,683],[229,704],[254,722],[288,741],[311,773],[328,786],[379,801],[422,814],[459,823],[482,820],[511,804],[533,776],[550,743],[567,707],[594,680],[618,647],[631,620],[642,597]]
def old_river():
 a=np.concatenate([np.asarray(p)*s+[x,z] for x,z,s,p in [(-4800,-1530,2.7,WEST),*DETAIL,(1000,-630,2.7,EAST)]])
 # Join to observed continuing reaches at the ends of the replaced patch.
 a[0]=[-4623,224]
 a[-1]=[2714,982]
 d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(a,axis=0),axis=1))]
 return CubicSpline(d,a)(np.arange(0,d[-1],3.0))
def distance(mask):
 return cv2.distanceTransform(mask.astype('u1'),cv2.DIST_L2,5)
X0,Z0,STEP=-6144,-3072,4
W,H=3073,1537
FSL=555.93
def flood_access(bed, mask, source):
 # Priority flood from the deeper cells at the dam. The cost of a path is
 # the highest point on it. The first time we reach a cell is the minimum
 # possible cost, because the queue is monotone and each vertex has one height.
 h,w=bed.shape
 seen=np.zeros((h,w),'bool')
 queue=[]
 for v,u in np.argwhere(mask & source):
  heappush(queue,(float(bed[v,u]),v,u))
  seen[v,u]=True
 out=np.full_like(bed,600)
 while queue:
  level,j,i=heappop(queue)
  out[j,i]=level
  for a,b in [(j,i+1),(j,i-1),(j-1,i),(j+1,i)]:
   if 0<=a<h and 0<=b<w and mask[a,b] and not seen[a,b]:
    seen[a,b]=True
    heappush(queue,(max(level,float(bed[a,b])),a,b))
 return out
def coast(p,x,z):
 # Use the mapped shoreline at sample centres. Near the boundary use the
 # signed distance to actual edges, avoiding stair-steps on small islands.
 shp.prepare(p)
 mask=shp.contains_xy(p,x,z).astype('u1')
 sd=(distance(mask)-distance(1-mask)-mask+.5)*STEP
 near=np.abs(sd)<=14
 parts=[]
 for ring in [p.exterior,*p.interiors]:
  coords=np.asarray(ring.coords)
  parts.extend(shp.linestrings(np.stack([coords[:-1],coords[1:]],axis=1)))
 tree=shp.STRtree(parts)
 _,d=tree.query_nearest(shp.points(x[near],z[near]),all_matches=False,return_distance=True)
 sd[near]=np.sign(sd[near])*d
 return mask,sd
def survey_correction(floodplain,dr,sd):
 # Use only the broad, repeatable relief. The small-scale differences include
 # crops and shadows, trees and occasional roof lines. We bound the influence
 # of the stereo proxy. The channel bed itself remains a hydraulic estimate.
 src=Path('data/evidence/stereo.json')
 if '--reference' in sys.argv:return 0.
 if not src.exists():raise FileNotFoundError('Run lake.py --reference, stereo.py, rectify.py, residuals.py and valley_checks.py first')
 samples=np.asarray(json.loads(src.read_text())['neighbourhoods'])
 x,z,h,count,spread=samples.T
 u=np.rint((x-X0)/STEP).astype('i')
 v=np.rint((z-Z0)/STEP).astype('i')
 w=np.minimum(1,count/15)*np.clip(1.14-.13*spread,.18,1)*smooth(9,38,dr[v,u])
 values=(h-floodplain[v,u]).clip(-3.,3.)
 def blur(s):
  a=np.zeros_like(floodplain)
  a[v,u]=s
  b=cv2.resize(a,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA)
  return cv2.resize(cv2.GaussianBlur(b,(0,0),6.8),(W,H))*400
 mass=blur(w)
 shift=blur(w*values)/(mass+.19)
 correction=shift*smooth(20,108,dr)*smooth(-110,45,sd)*.78
 print('stereo sample areas',len(x),'correction range m',float(correction.min()),float(correction.max()))
 return correction
def valley():
 p=next(p for a,p in load_water() if a['OBJECTID']==572)
 x,z=np.meshgrid(np.arange(W,dtype='f4')*STEP+X0,np.arange(H,dtype='f4')*STEP+Z0)
 surface=np.float32(grid(np.load(STAGE/'elevation.npy',mmap_mode='r'),x,z))
 mask,sd=coast(p,x,z)
 # River longitudinal profile interpolated along its path. Keep existing upstream reach.
 river=old_river()
 assert LineString(river).is_simple
 r=np.round((river-[X0,Z0])/STEP).astype('i4')
 course=np.zeros_like(mask)
 cv2.polylines(course,[r],False,1,1)
 dr,labels=cv2.distanceTransformWithLabels(1-course,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
 dr*=STEP
 path=np.full(labels.max()+1,np.nan,'f4')
 path[labels[r[:,1],r[:,0]]]=np.linspace(0,1,len(r))
 unk=~np.isfinite(path)
 path[unk]=np.interp(np.flatnonzero(unk),np.flatnonzero(~unk),path[~unk])
 t=path[labels]
 # Smooth the reach at tributary divides without damaging the main channel.
 u=cv2.GaussianBlur(t,(0,0),4)
 stage=np.interp(u,[0,.105,.24,.44,.68,.82,.94,1],[539.2,542.8,545.2,547.5,549.5,550.8,552,553.1]).astype('f4')
 radius=(12+3*np.sin(t*115)+2.5*np.cos(t*89)+9*smooth(.68,.78,t)).astype('f4')
 # Compute distances to the actual alignment for the banks. Pixel-based
 # chamfer distance is adequate outside the immediate channel.
 near=dr<83
 d0,dix=cKDTree(river).query(np.c_[x[near],z[near]])
 dr[near]=d0
 # Use true chainage at the ends too. West chainage zero is a real
 # sample, not an empty label to be interpolated across distant bends.
 exact=dix/(len(river)-1)
 grade=np.interp(exact,[0,.105,.24,.44,.68,.82,.94,1],[539.2,542.8,545.2,547.5,549.5,550.8,552,553.1])
 stage[near]+=(grade-stage[near])*smooth(82,38,d0)
 radius[near]=np.interp(dix,np.arange(len(river)),12+3*np.sin(np.linspace(0,115,len(river)))+2.5*np.cos(np.linspace(0,89,len(river)))+9*smooth(.68,.78,np.linspace(0,1,len(river))))
 # The photographs locate the centreline but not every backwater. Small
 # variations in bars and bank retreat are a deterministic interpretation.
 rx=x[near];rz=z[near]
 bend=(1.46*np.sin(rx*.061+rz*.073)+1.21*np.sin(rx*.123-rz*.034)+.59*np.sin(rx*.37+rz*.079)+.38*np.cos(rz*.34-rx*.166))
 radius[near]=np.maximum(7.3,radius[near]+bend)
 radius=radius+(17.5+np.sin(z*.085+x*.047)-radius)*smooth(185,0,np.hypot(x-2714,z-982))
 radius+=5*smooth(700,70,np.hypot(x+4510,z-132))
 # Remove the engineered shoreline from the pre-lake surface. Anchor the
 # reconstruction to the natural ground outside the modified valley.
 rough=.34*np.sin(x*.013+np.cos(z*.009))+.21*np.cos(z*.016+x*.004)
 floodplain=stage+2.4+np.minimum(8.7,dr*.010)+rough
 floodplain=np.minimum(floodplain,FSL-.5+rough+np.maximum(0.,-sd)*.008)
 floodplain+=survey_correction(floodplain,dr,sd)
 # Permit the floodplain to slope without cutting through the watercourse.
 floodplain=np.maximum(stage+1.05,floodplain)
 f0=cv2.GaussianBlur(surface,(0,0),13)
 region=smooth(-250,35,sd)
 original=surface*(1-region)+region*floodplain
 original=original+(f0-original)*smooth(-360,-200,sd)*(1-smooth(-180,0,sd))*.62
 bank=smooth(75,13,dr-radius)
 channel=stage+np.clip((dr-radius)*.223,-1.45,2.65)
 original=original*(1-bank)+bank*channel
 # Model primary excavation, deepening along the old channel near the dam,
 # and the shallower East Basin. Build the islands as part of the new shore.
 dam=np.hypot(x+4615,z-216)
 pool=(1.62+1.59*smooth(1920,-1600,x)+11.1*smooth(1100,0,dam)+.34*np.sin(x*.003)*np.cos(z*.006))
 depth=(pool+np.clip((FSL-stage-pool+1.15),0,7)*smooth(115,0,dr))*smooth(-1,37,sd)
 post=np.where(mask>0,FSL-np.minimum(depth,17.6),np.maximum(surface,FSL+.3*smooth(0,-32,sd)))
 post=np.where(sd> -35,post,surface)
 # Shoreline fill. A small island can vanish between contour lines, so give
 # it a sloping bank. Leave downstream of the dam free of this constraint.
 downstream=((x+4577)*.545-(z-247)*.839<-6)&(np.hypot(x+4577,z-247)<285)
 post=np.where((sd<0)&(sd> -39),np.maximum(post,FSL+.02+1.64*smooth(.0,-14,sd)*(1-smooth(-22,-39,sd))),post)
 post=np.where(downstream,surface,post)
 post=np.where((mask>0)&(dr<radius+5),np.minimum(post,np.maximum(stage-1.25,FSL-17.6)),post)
 # Keep a continuous diverted low-flow reach through the excavated basin.
 # Snap only the bends that no longer lie between the new embankments.
 # This interpolates earthworks, not a claim to a surveyed construction channel.
 safe=sd>32
 _,nn=distance_transform_edt(~safe,return_indices=True)
 cut=np.column_stack([nn[1,r[:,1],r[:,0]],nn[0,r[:,1],r[:,0]]]).astype(float)
 cut=gaussian_filter1d(cut,7,axis=0,mode='nearest')
 cut[0]=r[0];cut[-1]=r[-1]
 # Nearest-bank snapping alone would cut through the new northern
 # abutment at Commonwealth Avenue. Keep a continuous low-flow course
 # through the bridge opening. June 1961 frame 78 still shows the old
 # crossing. This later temporary channel is an interpretation.
 cross=np.array([[217,-710],[239,-714],[269,-699],[289,-658],[305,-593],
  [323,-540],[359,-500],[403,-479],[450,-474],[495,-489],[531,-527],
  [562,-562],[597,-590],[623,-596],[665,-581]])
 c0=np.r_[0,np.cumsum(np.linalg.norm(np.diff(cross,axis=0),axis=1))]
 xi=np.flatnonzero((river[:,0]>=217)&(river[:,0]<=665)&(river[:,1]<-500))
 route=CubicSpline(c0,cross)(np.linspace(0,c0[-1],len(xi)))
 cut[xi]=(route-[X0,Z0])/STEP
 cut=np.rint(cut).astype('i4')
 working=np.zeros_like(mask)
 cv2.polylines(working,[cut],False,1,1)
 dc=cv2.GaussianBlur(distance(1-working)*STEP,(0,0),.94)
 trained=np.where((dc<=radius+20)&(sd>-12),np.rint((stage-538)*12)+1,0).clip(0,255).astype('u1')
 post=np.where((mask>0)&(dc<radius+7),np.minimum(post,np.maximum(stage-1.25,FSL-17.6)),post)
 del nn

 # Opening threshold at each cell = lowest water level with a wet path to
 # the dam. Component tests are confined to the published lake polygon.
 zone=np.s_[350:1200,325:2240]
 clipped=post[zone];inside=mask[zone]>0;gate=(dam[zone]<190)&inside
 threshold=np.full_like(x,600.)
 threshold[zone]=flood_access(clipped,inside,gate)
 missing=(mask>0)&(threshold>590)
 print('Lake area m²',int(p.area),'unreachable m²',missing.sum()*16,'modelled mean depth',float((FSL-post[mask>0]).mean()),'max',FSL-post[mask>0].min())
 assert missing.sum()<100,missing.sum()
 # Save source fields for diagnostics and browser. Water channels are sampled
 # independently of ground elevation. R = pre-lake, G = post-works,
 # B = first connection (cm), A = channel (twelfths of a metre).
 orig_cm=np.rint((original-LEVEL)*20).astype('i2');post_cm=np.rint((post-LEVEL)*20).astype('i2')
 # A compact rectangle for change data, with a geographic margin.
 # Clip stable terrain outside, decoded relative to the modern DEM.
 dz=np.rint((original-surface)*20).clip(-32000,32000).astype('i2')
 da=np.rint((post-surface)*20).clip(-32000,32000).astype('i2')
 start=np.where(mask>0,np.rint((np.minimum(threshold,FSL)-538)*100)+1,0).astype('<i2')
 shore=np.rint(sd*4).clip(-127,127).astype('i1')
 bed=np.where(dr<=radius+20,np.rint((stage-538)*12)+1,0).clip(0,255).astype('u1')
 banks=np.rint((radius-dr)*8).clip(-128,127).astype('i1')
 diversion=np.rint(np.minimum(radius+3-dc,sd)*8).clip(-128,127).astype('i1')
 (STAGE/'lake-core.bin').write_bytes(delta(dz)+delta(da)+delta(start)+bed.tobytes()+trained.tobytes()+shore.tobytes()+banks.tobytes()+diversion.tobytes())
 np.savez(STAGE/'lake.npz',pre=original,post=post,access=threshold,channel=np.where(dr<radius+2,bed,0),trained=np.where(diversion>0,trained,0),sd=sd,river_distance=dr)
 writejson('data/evidence/molonglo-1958.json',np.rint(river[::8]).astype(int).tolist())
 c=np.uint8((np.clip((FSL-post)*9,0,220)+34))
 im=cv2.applyColorMap(c,cv2.COLORMAP_OCEAN)
 im[mask==0]=[203,220,219];cv2.polylines(im,[r],False,(36,124,250),5)
 cv2.imwrite(str(STAGE/'water.jpg'),cv2.resize(im[320:1250,300:2300],(1160,540)))
if __name__=='__main__':valley()
