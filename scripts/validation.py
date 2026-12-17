"""Compare independent input outlines in plan before any ACT gap filling.
Draw a coverage graphic from the data, not a separate basemap."""
from geo import *
from locations import buildings
from collections import defaultdict

def crosscheck():
    _,g=buildings()
    idx=shp.STRtree(g)
    targets=[];places=[]
    for row,shape in read('BUILDING_FOOTPRINTS'):
        if row['CURRENT_LIFECYCLE_STAGE'] not in ('CONSTRUCTED','OPERATIONAL'):continue
        for p in polygons(poly(shape).buffer(0)):
            if p.area<24:continue
            targets.append(p);places.append(row['DIVISION'] or 'Unassigned')
    targets=np.array(targets,object)
    i,j=idx.query(targets,predicate='intersects')
    hit=shp.area(shp.intersection(targets[i],g[j]))
    scores=hit/(shp.area(targets[i])+shp.area(g[j])-hit)
    best=np.zeros(len(targets))
    np.maximum.at(best,i,scores)
    def report(s):
        return dict(n=len(s),noOverlap=int((s==0).sum()),aboveHalf=int((s>=.5).sum()),aboveThreeQuarters=int((s>=.75).sum()),median=round(float(np.median(s)),3))
    division=defaultdict(list)
    for label,q in zip(places,best):division[label].append(q)
    doc=dict(all=report(best),byDivision={k:report(np.array(v)) for k,v in sorted(division.items())})
    print('ACT comparison',doc['all'],flush=True)
    writejson('data/evidence/footprint-check.json',doc)

def coverage():
    # Include every packed footprint and use the same units as the viewer.
    index=json.loads((PUBLIC/'tiles.json').read_text())
    cols=[];rows=[]
    for i,j,_,n in index['tiles']:
        blob=gzip.decompress((PUBLIC/f'tiles/{i}_{j}.gz').read_bytes())
        offset=16
        for _ in range(n):
            rings=blob[offset+9];offset+=10
            for k in range(rings):
                m=struct.unpack_from('<H',blob,offset)[0];offset+=2
                if k==0:
                    a=np.frombuffer(blob,'<i2',m*2,offset).reshape(m,2)
                    centre=(a.min(axis=0).astype(float)+a.max(axis=0))*.05
                    cols.append(3072*i+centre[0]);rows.append(3072*j+centre[1])
                offset+=4*m
    bins=np.arange(-22000,22200,200)
    grid=np.histogram2d(rows,cols,bins=(bins,bins))[0]
    doc=dict(count=len(rows),included=int(grid.sum()),bin=200,span=44000,bins=grid.astype('i2').tolist())
    Path('data/evidence/coverage.json').write_text(json.dumps(doc,separators=(',',':'))+'\n')
    # North-south section 430 m to the east of the scene origin.
    lake=np.load(STAGE/'lake.npz')
    ix=1536+108
    section=[]
    for z in range(-1000,402,4):
        iz=768+z//4
        a,b,f=[float(lake[key][iz,ix]) for key in ('pre','post','sd')]
        section.append([z,round(a,2),round(b,2),int(f>=0)])
    print('Section',section[0],section[len(section)//2],section[-1])
    Path('data/evidence/section.json').write_text(json.dumps(section,separators=(',',':'))+'\n')
if __name__=='__main__':
    crosscheck()
    coverage()

