"""Spatial cross-checks and low-density elevation constraints for the old valley.
Run after stereo.py, rectify.py, residuals.py, before final lake.py.
"""
from residuals import *
from control import summarize
from scipy.spatial import cKDTree
from scipy.interpolate import RBFInterpolator
def fit_map(rows):
    # Reject ambiguous matches / isolated peaks with no local support. These
    # thresholds do not refer to the residual of the fitted transformation.
    xy=rows[:,:2];offset=rows[:,2:4]
    mag=np.linalg.norm(offset[:,None]-offset[None],axis=2)
    dist=np.linalg.norm(xy[:,None]-xy[None],axis=2)
    nearby=((mag<12)&(dist<590)&(dist>0)).sum(axis=1)
    chosen=(nearby>=2)&(rows[:,4]>.16)
    candidate=rows[chosen]
    # Entire 370 m blocks held out, no use in fitting the transform.
    test=(np.floor((candidate[:,0]+4000)/370)+2*np.floor((candidate[:,1]+1350)/370))%4==0
    xy=candidate[:,:2]
    UV=lambda xy:np.c_[xy/1000,np.ones(len(xy))]
    obs=candidate[:,2:4]
    model=np.linalg.lstsq(UV(xy[~test]),obs[~test],rcond=None)[0]
    predicted=UV(xy)@model
    delta=predicted-obs
    err=np.linalg.norm(delta,axis=1)
    report=dict(screened=len(rows),supported=len(xy),fit=int((~test).sum()),test=summarize(err[test]),allCandidateOffsets=summarize(np.linalg.norm(UV(rows[:,:2])@model-rows[:,2:4],axis=1)),
        transform=model.tolist(),points=[[int(p[0]),int(p[1]),round(e,1),round(o[0],1),round(o[1],1)] for p,e,o in zip(xy[test],err[test],delta[test])])
    print('horizontal',report['fit'],report['test'])
    return lambda p:UV(p)@model,report
def main():
    meta=np.load(D/'fit.npz')
    f,result=fit_map(np.loadtxt(D/'roads.txt'))
    xy=meta['p'];h=meta['h'];err=meta['err']
    adj=xy-f(xy)
    sel=meta['hold']
    dem=np.load(STAGE/'elevation.npy',mmap_mode='r')
    vertical=summarize(h[sel]-grid(dem,*adj[sel].T))
    print('vertical',vertical)
    # Robust local neighbourhoods only. In dense trees a stereo pair sees
    # crowns and shadows as well as ground. Keep a lower central quantile
    # and store its IQR instead of claiming spot levels.
    lake=np.load(STAGE/'lake.npz')
    valley=meta['good']&(xygrid(lake['sd'],adj)>-100)&(err<.98)&(h>532)&(h<566)
    photo=adj[valley];val=h[valley]
    tree=cKDTree(photo)
    samples=[]
    for x in range(-4800,2500,80):
        for z in range(-1480,1520,80):
            ids=tree.query_ball_point([x,z],r=86)
            if len(ids)<7:continue
            q1,m,q3=np.quantile(val[ids],[.25,.41,.75])
            if q3-q1>7.25:continue
            # Require more than one local patch, not seven orientations
            # of one isolated roof corner.
            pts=photo[ids]
            if len(np.unique(np.floor(pts/18),axis=0))<4:continue
            samples.append([x,z,round(float(m),2),len(ids),round(float(q3-q1),2)])
    print('points',len(samples))
    doc=dict(flight='ACTmapi May 1958 runs 6 and 7',images=len(frames()),matches=len(xy),heightVsTerrain=vertical,roadBlocks=result,
        elevationCandidates=int(valley.sum()),neighbourhoods=samples)
    writejson('data/evidence/stereo.json',doc)
    im=cv2.imread(str(D/'registered.png'),0)
    # Aligned working copy for centreline interpretation. No pixel distribution.
    z,x=np.indices((400,1000),dtype='f4')
    a=np.c_[x.ravel()*10-5250,z.ravel()*10-1750]
    off=cv2.resize(np.float32(f(a)).reshape(400,1000,2),(10000,4000))
    off[:,:,0]+=np.arange(10000)
    off[:,:,1]+=np.arange(4000)[:,None]
    work=cv2.remap(im,off,None,cv2.INTER_LINEAR)
    cv2.imwrite(str(D/'work.png'),work)
    for name,x0,z0,w,h1 in [('down',-4800,-1530,3330,2160),('middle',-2000,-1080,3510,1620),('upper',1000,-630,2160,2700)]:
        frame=work[z0+1750:z0+1750+h1,x0+5250:x0+5250+w]
        step=2.7
        small=cv2.cvtColor(cv2.resize(frame,(round(w/step),round(h1/step)),interpolation=cv2.INTER_AREA),cv2.COLOR_GRAY2BGR)
        for x in range(0,small.shape[1],100):
            for z in range(0,small.shape[0],100):
                cv2.drawMarker(small,(x,z),(31,45,253),0,9)
        cv2.imwrite(str(D/(name+'.jpg')),small)
if __name__=='__main__':main()

