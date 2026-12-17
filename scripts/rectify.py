"""Local visual checks of the 1958 relative orientations. No imagery shipped."""
from stereo import *
import sys
def mosaic(x0,z0,w,h,step=1,frameset=None,adjust=None,rectified=True):
    F=frames()
    pack=np.load(D/'fit.npz')
    coef=pack['coef'].reshape(-1,len(PRIORS))
    nom=np.array(list(F.values())).mean(axis=1)
    centres=pack['centres'] if 'centres' in pack else nom.copy()
    out=np.zeros((int(h/step),int(w/step)),'f4')
    weights=out.copy()
    dem=np.load(STAGE/'elevation.npy',mmap_mode='r')
    pr=np.load(STAGE/'lake.npz')['pre']
    for ix,(n,b) in enumerate(F.items()):
        if frameset and n not in frameset: continue
        x,z=nom[ix]
        i=max(0,int((x-x0-1420)/step));j=max(0,int((z-z0-1420)/step))
        t=min(out.shape[1],round((x-x0+1420)/step));u=min(out.shape[0],round((z-z0+1420)/step))
        if t<=i or u<=j:continue
        im,m=source(n,b)
        # Sample inverse camera model on a coarser grid, resample image once.
        qx,qz=np.meshgrid(x0+step*(np.arange(i,t+8,8)-.5),z0+step*(np.arange(j,u+8,8)-.5))
        p=np.c_[qx.ravel(),qz.ravel()]
        if adjust is not None:p=adjust(p)
        origin=p.copy()
        if rectified:
            slope=xygrid(pr,p)
            outer=(abs(p[:,0])>6130)|(abs(p[:,1])>3060)
            slope[outer]=grid(dem,*p[outer].T)
            hdiff=(slope-BASE)/HAGL
            g=origin+(origin-centres[ix])*(hdiff/(1-hdiff))[:,None]
            for _ in range(6):
                y=design(p,np.zeros(len(p),'i'),nom[ix:ix+1])
                p=g-(project(y,p,coef[ix])-p)
        uv=cv2.perspectiveTransform(p[None],np.linalg.inv(m))[0]
        v=uv.reshape(*qx.shape,2).astype('f4')
        r=cv2.resize(v,None,fx=8,fy=8,interpolation=cv2.INTER_LINEAR)[3:3+u-j,3:3+t-i]
        a=cv2.remap(im,r,None,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
        norm=np.max(np.abs(r/[im.shape[1],im.shape[0]]-[.49,.52]),axis=-1)
        wgt=smooth(.466,.2,norm).astype('f4')
        out[j:u,i:t]+=a*wgt
        weights[j:u,i:t]+=wgt
    return (out/np.maximum(weights,1e-6)).clip(0,255).astype('u1')

def trace(img,x0,z0,step=1,showline=True):
    from lake import old_river
    mark=lambda p:np.int32(np.round((np.array(p)-[x0,z0])/step))
    b=cv2.cvtColor(img,cv2.COLOR_GRAY2BGR)
    for a,g in read('ROAD_CENTRELINES'):
        for v in g['paths']:
            cv2.polylines(b,[mark(local(v))],False,(10,215,240),1,cv2.LINE_AA)
    if showline:cv2.polylines(b,[mark(old_river())],False,(109,76,235),1,cv2.LINE_AA)
    for x in range(x0,x0+round(img.shape[1]*step),250):
        for z in range(z0,z0+round(img.shape[0]*step),250):
            v=mark([x,z])
            cv2.drawMarker(b,v,(200,96,26),0,10)
            if z==z0 or x==x0:cv2.putText(b,str(x if z==z0 else z),v+[3,12],0,.4,(40,50,207),1,cv2.LINE_AA)
    return b
if __name__=='__main__':
    x0,z0=-5250,-1750
    base=mosaic(x0,z0,10000,4000,1)
    cv2.imwrite(str(D/'registered.png'),base)
    cv2.imwrite(str(D/'controls.jpg'),trace(base,x0,z0))

