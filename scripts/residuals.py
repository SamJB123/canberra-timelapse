"""Estimate shifts against road edges for surviving streets. These are
contemporary lines, so the procedure is a diagnostic of alignment only.
"""
from stereo import *
import sys
def reference():
    street=np.zeros((4000,10000),'f4')
    for a,g in read("ROAD_CENTRELINES"):
        if not a['ROAD_NAME'] or a['ROAD_NAME']=='UNNAMED':continue
        if a['CL_LIFECYLE_STAGE'] not in ['OPERATIONAL','CONSTRUCTED']: continue
        for path in g['paths']:
            q=np.int32(np.rint(local(path)+[5250,1750]))
            cv2.polylines(street,[q],False,1,6 if "RESIDENTIAL" in str(a["HIERARCHY"]) else 9)
    return cv2.GaussianBlur(street,(0,0),1.9)-cv2.GaussianBlur(street,(0,0),9)
def offsets(name='registered'):
    img=cv2.imread(str(D/(name+'.png')),0).astype('f4')
    signal=cv2.GaussianBlur(img,(0,0),1.5)-cv2.GaussianBlur(img,(0,0),11.)
    target=reference()
    rows=[]
    for i,x in enumerate(range(-4000,4200,185)):
        for j,z in enumerate(range(-1350,2090,185)):
            u=x+5250;v=z+1750
            r=116;d=64
            if v+r+d>=4000:continue
            a=target[v-r:v+r,u-r:u+r]
            b=signal[v-r-d:v+r+d,u-r-d:u+r+d]
            if np.sum(a>.16)<1200 or img[v-r:v+r,u-r:u+r].min()<2: continue
            response=cv2.matchTemplate(b,a,cv2.TM_CCOEFF_NORMED)
            _,best,_,(xx,yy)=cv2.minMaxLoc(response)
            cv2.circle(response,(xx,yy),12,-2,-1)
            next=response.max()
            if best>.10 and best-next>.032:
                rows.append([x,z,xx-d,yy-d,round(best,3),round(next,3)])
    return np.asarray(rows)
def stats(rows):
    a=rows
    print('candidate blocks',len(a))
    p=np.c_[a[:,0]/1000,a[:,1]/1000,np.ones(len(a))]
    inside=a[:,4]>.16
    for _ in range(10):
        fit=np.linalg.lstsq(p[inside],a[inside,2:4],rcond=None)[0]
        err=np.linalg.norm(p@fit-a[:,2:4],axis=1)
        inside=err<max(8.,np.median(err[inside])*3.1)
    print('affine',fit.round(3),'kept',inside.sum(), 'median',np.median(err[inside]))
    return a[inside],fit
if __name__=='__main__':
    a=offsets(*sys.argv[1:])
    np.savetxt(D/'roads.txt',a,fmt='%.3f')
    b,fit=stats(a)
    print(b[::max(1,len(b)//20),:5].round(2))

