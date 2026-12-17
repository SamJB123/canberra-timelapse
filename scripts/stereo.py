"""Approximate relative orientation and checks on the May 1958 ACT flight.
Scan dimensions and nominal exposure outlines do not provide a camera
calibration. Keep the imagery, features and residuals separate from the model.
All horizontal coordinates are local MGA2020 zone 55 in metres.
"""
from geo import *
import subprocess
from scipy import sparse
from scipy.sparse.linalg import spsolve
from scipy.ndimage import map_coordinates
from itertools import combinations
from pathlib import Path

D=STAGE/'camera'
D.mkdir(exist_ok=True)
BASE=560.
HAGL=2548.
cv2.setRNGSeed(11)

def frames():
    out={}
    for a,g in read('Historic_Aerial_Photo_Footprints'):
        n=a['PHOTO']
        if a['ACQ_YEAR']!=1958 or not (RAW/f'1958-{n}.pdf').exists(): continue
        b=local(g['rings'][0])[:4]
        out[n]=np.roll(b,-np.argmin(b.sum(axis=1)),axis=0)
    return dict(sorted(out.items()))
def source_path(n):return RAW/f'1958-{n}.pdf'
def source(n,b):
    file=D/f'{n}-000.jpg'
    if not file.exists(): subprocess.run(['pdfimages','-j',source_path(n),D/str(n)],check=True)
    img=cv2.imread(str(file),0)
    if n==5066: img=cv2.rotate(img,cv2.ROTATE_90_COUNTERCLOCKWISE)
    ih,iw=img.shape
    src=np.float32([[.003*iw,.047*ih],[.99*iw,.047*ih],[.99*iw,.998*ih],[.003*iw,.998*ih]])
    return img,cv2.getPerspectiveTransform(src,np.float32(b))
def features(n,b):
    dest=D/f'{n}.npz'
    if dest.exists(): 
        f=np.load(dest)
        return f['p'],f['d']
    im,m=source(n,b)
    ih,iw=im.shape
    mask=np.zeros_like(im)
    mask[int(.066*ih):int(.973*ih),int(iw*.03):int(iw*.96)]=255
    k,d=cv2.SIFT_create(nfeatures=14500,contrastThreshold=.021).detectAndCompute(im,mask)
    p=cv2.perspectiveTransform(np.float64([[a.pt for a in k]]),m)[0]
    # RootSIFT. Deduplicate keypoints with more than one assigned orientation later.
    d=np.sqrt(d/np.maximum(1,d.sum(axis=1,keepdims=True)))
    np.savez(dest,p=p,d=d)
    return p,d
def ties(F):
    if (D/'ties.npy').exists(): return np.load(D/'ties.npy')
    featuresets=[features(n,b) for n,b in F.items()]
    centres=np.array(list(F.values())).mean(axis=1)
    out=[]
    for i,j in combinations(range(len(F)),2):
        if (abs(centres[i]-centres[j])>2230).any(): continue
        a,f=featuresets[i];b,g=featuresets[j]
        ma=np.max(abs(a-centres[j]),axis=1)<1310;mb=np.max(abs(b-centres[i]),axis=1)<1310
        k=cv2.FlannBasedMatcher(dict(algorithm=1,trees=4),dict(checks=48)).knnMatch(f[ma],g[mb],k=2)
        m=np.array([(r.queryIdx,r.trainIdx) for r,s in k if r.distance <.735*s.distance],int)
        if len(m)<25: continue
        pi=a[ma][m[:,0]];pj=b[mb][m[:,1]]
        sel=(np.linalg.norm(pi-pj,axis=1)<240)
        rows=np.column_stack([np.full(len(pi),i),np.full(len(pi),j),pi,pj])[sel]
        _,ix=np.unique(np.round(rows[:,2:4]),axis=0,return_index=True)
        if len(ix)>25: out.append(rows[ix])
        print(list(F)[i],list(F)[j],len(ix),flush=True)
    res=np.vstack(out)
    np.save(D/'ties.npy',res)
    return res
if __name__=='__main__':
    F=frames()
    print(len(F),len(ties(F)))

# Affine, two terms shared by a projective tilt, radial correction.
PRIORS=[33,33,17,17,17,17,10,10,2.2]
def design(p,i,centres):
    n=len(centres)
    u,v=((p-centres[i])/1153.5).T
    r2=u*u+v*v
    D=1+u*0;Z=u*0
    idx=(i[:,None]*len(PRIORS)+np.arange(len(PRIORS))).ravel()
    def mat(a):
        a=np.column_stack(a)
        return sparse.csr_matrix((a.ravel(),idx,np.arange(0,a.size+1,len(PRIORS))),shape=(len(u),len(PRIORS)*n))
    return mat([D,Z,u,v,Z,Z,u*u,v*u,r2*u]),mat([Z,D,Z,Z,u,v,u*v,v*v,r2*v])
def project(A,p,coef):
    return p+np.column_stack([m@coef for m in A])
def xygrid(im,q):
    return map_coordinates(im,[q[:,1]/4+768,q[:,0]/4+1536],order=1,mode='nearest')
def model(F):
    from control import summarize
    C=np.array(list(F.values())).mean(axis=1)
    P=ties(F)
    i,j=P[:,:2].astype(int).T
    a,b=P[:,2:4],P[:,4:6]
    A,B=design(a,i,C),design(b,j,C)
    dx,dz=[x-y for x,y in zip(A,B)]
    norm=lambda xy:np.linalg.norm(xy,axis=1)
    dem=np.load(STAGE/'elevation.npy',mmap_mode='r')
    lake=np.load(STAGE/'lake.npz')
    sd=lake['sd']
    # Hold out spatial blocks, rather than randomly selecting adjacent features.
    val=(np.floor((a[:,0]+b[:,0])/380)+3*np.floor((a[:,1]+b[:,1])/380))%5==0
    coef=np.zeros(dx.shape[1])
    pri=np.tile(1./np.square(PRIORS),len(C))
    centres=C.copy()
    for it in range(34):
        g=project(A,a,coef);h=project(B,b,coef)
        d=(centres[j]-centres[i])/HAGL
        length=norm(d)
        e=(d/length[:,None])
        q=(g+h)*.5
        y=grid(dem,*q.T)
        q-=((y-BASE)/(2*HAGL))[:,None]*(g+h-centres[i]-centres[j])
        y=grid(dem,*q.T)
        stable=(xygrid(sd,q)<-170)&(norm(q-[144,1290])>550)&(~val)
        along,across=e.T
        m=sparse.diags(along)@dx+sparse.diags(across)@dz
        n=sparse.diags(-across)@dx+sparse.diags(along)@dz
        ht=(y-BASE)/(1-(y-BASE)/HAGL)*length-((a-b)*e).sum(axis=1)
        lat=(a[:,0]-b[:,0])*across-(a[:,1]-b[:,1])*along
        # Approximate horizontal alignment via slope information only on stable ground.
        if it>=7:
            ux=(grid(dem,q[:,0]+15,q[:,1])-grid(dem,q[:,0]-15,q[:,1]))/30
            uz=(grid(dem,q[:,0],q[:,1]+15)-grid(dem,q[:,0],q[:,1]-15))/30
            dr=(sparse.diags(ux*length*.5)@(A[0]+B[0])+sparse.diags(uz*length*.5)@(A[1]+B[1]))
            ht-=dr@coef
            m-=dr
        eps=max(.55,48*.38**it)
        wl=1/(1+((n@coef-lat)/eps)**2)
        # Repairs, roofs, crops and vegetation generally contribute *positive*
        # deltas. A robust cost reduces their weight without discarding them.
        cost=max(1.04,eps*1.5)
        wh=stable*(1/(1+((m@coef-ht)/cost)**2))*.26
        wh*=np.where((m@coef-ht)>0,.77,1)
        mat=sparse.vstack([m,n],format='csr')
        w=np.r_[wh,wl]
        Mt=mat.T@sparse.diags(w)
        new=spsolve(Mt@mat+sparse.diags(pri*max(1.,4500*.5**it)),Mt@np.r_[ht,lat])
        print(it,np.round([norm((new-coef).reshape(-1,9)).max(),np.median(abs(n@coef-lat)),np.median(abs((m@coef-ht)[stable]))],3))
        coef=new
        # Estimate principal ground positions from rectified frame centres.
        # Weak Perspective shifts from camera tilt are regularised as the
        # scans have no measured exterior orientations.
        if it>=6:
            cc=coef.reshape(-1,len(PRIORS))
            propose=C+cc[:,:2]+np.array([0.,-18.])
            centres=centres*.65+propose*.35
    g=project(A,a,coef);h=project(B,b,coef)
    d=(centres[j]-centres[i])/HAGL
    length=norm(d)
    elev=BASE+((g-h)*d).sum(axis=1)/length**2
    elev=BASE+(elev-BASE)/(1+(elev-BASE)/HAGL)
    point=(g+h)*.5-((elev-BASE)/(2*HAGL))[:,None]*(g+h-centres[i]-centres[j])
    residual=np.abs(((g-h)*np.column_stack([-d[:,1],d[:,0]])).sum(axis=1)/length)
    good=(residual<.95)&(abs(elev-y)<45)
    hold=val&good&(xygrid(sd,point)<-170)&(norm(point-[144,1290])>550)
    valley=(xygrid(sd,point)>0)&good
    checks=summarize(elev[hold]-grid(dem,*point[hold].T))
    print('fit',len(P),'checks',checks,'valley',valley.sum())
    print(np.around(coef.reshape(-1,len(PRIORS)),1))
    np.savez(D/'fit.npz',coef=coef,centres=centres,p=point,h=elev,err=residual,i=i,j=j,good=good,hold=hold,valley=valley)
    for x in range(-5000,3000,500):
        test=valley&(point[:,0]>=x)&(point[:,0]<x+500)
        if np.any(test):
            print(x,test.sum(),np.quantile(elev[test],[.1,.25,.5,.75,.9]).round(1),'minus old',np.quantile(elev[test]-xygrid(lake["pre"],point[test]),[.1,.3,.5,.75]).round(1))
if __name__=='__main__':model(frames())
