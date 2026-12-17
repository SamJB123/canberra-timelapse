"""Survey heights and measured plan controls for the three modern crossings."""
from geo import *
from precinct_survey import localspace
import osmium

def crossing():
    result=[]
    tags=(520973191,520973192,907026971,907026972)
    f=osmium.FileProcessor(str(RAW/'Canberra.osm.pbf')).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.TagFilter(('highway','construction')))
    for w in f:
        if w.id not in tags:continue
        xy=np.array(project(*np.array([[n.lon,n.lat] for n in w.nodes]).T)).T
        pts=localspace(xy,-7560,-1369.5,-47.55)
        if abs(pts[-1,0])<abs(pts[0,0]):pts=pts[::-1].copy()
        pts[0,0]=np.sign(pts[0,0])*100
        pts[0,1]=np.sign(pts[0,1])*13.07
        result.append(dict(way=w.id,points=np.round(pts,2).tolist()))
    assert len(result)==4
    writejson('src/models/approaches.json',result)

def marks(x,z,a):
    hits=[]
    for m,g in read('SURVEY_CONTROL_MARK'):
        if m.get('RL_DATUM')!='AHD71' or not m.get('REDUCED_LEVEL'):continue
        e,n=m['EASTING']-E,N-m['NORTHING']
        if np.hypot(e-x,n-z)>350:continue
        u,v=localspace(np.array([[e,n]]),x,z,a)[0]
        if abs(v)<35 and m['MARK_NAME_FULL'].startswith('KBM'):
            hits.append((m['MARK_NAME_FULL'],round(u,3),round(v,3),round(m['REDUCED_LEVEL']-550,4)))
    return sorted(hits)
if __name__=='__main__':
    crossing()
    checks=[q for q in marks(403,-389,-81.36) if -158<=q[1]<=166 and abs(q[2])<=23 and 761<=int(q[0][3:])<=805]
    u,v,h=np.asarray([p[1:] for p in checks]).T
    u=u/160.
    # A small shift along the centreline between the two sets of marks
    # is consistent with the skew of the abutments. Fit a common crest.
    def model(u,v):return np.stack([u**0,u,u**2,u**3,u**4,u*v/18],axis=1)
    design=model(u,v)
    train=np.arange(len(h))%4!=2
    def fit(sub):return np.linalg.lstsq(design[sub],h[sub],rcond=None)[0]
    test=(design@fit(train)-h)[~train]
    coeff=fit(np.ones(len(h),bool))
    stats=dict(marks=checks,heldOut=int((~train).sum()),rmseMetres=float(np.sqrt((test**2).mean())),maximumErrorMetres=float(abs(test).max()),coefficients=coeff.tolist(),spansMetres=[.3048*q for q in (185,210,240,210,185)])
    print(len(h),'marks',stats['heldOut'],'held out',stats['rmseMetres'],'m',coeff)
    writejson('data/evidence/bridge.json',stats)
    writejson('src/models/commonwealth.json',dict(coefficients=coeff.tolist(),spans=stats['spansMetres']))

