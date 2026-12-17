"""Audit the actual packed release, independently of its shader gates.
Only procedural woodland, natural water and land may predate settlement.
The lower bounds below also allow for animated construction lead times.
"""
from geo import *
from collections import defaultdict
def inspect():
    groups=defaultdict(list)
    readzip=lambda f:gzip.decompress((PUBLIC/f).read_bytes())
    records=lambda f:json.loads(readzip(f+'.json.gz'))
    for k,t,_,_ in records('precincts'): groups['precinct '+k].append(t)
    for k,t,_,_ in records('extras'): groups['extra '+k].append(t)
    for t,*_ in records('decks'): groups['bridge decks'].append(t)
    for t,*_ in records('water'):
        if t:groups['other impoundments'].append(t)
    for i,j,n in json.loads((PUBLIC/'groves.json').read_text()):
        data=np.frombuffer(readzip(f'groves/{i}_{j}.gz'),dtype=np.uint8)
        assert len(data)==9*n
        years=data[6*n:8*n].reshape(-1,2).astype('i')+1800
        native=data[8*n:]>=16
        assert np.all(years[native,0]==1800)
        assert np.all(years[~native,0]>=1913)
        assert np.all(years[native,1]>=1824)
        groups['modern trees'].extend(years[~native,0].tolist())
        groups['woodland changes'].extend(years[native,1][years[native,1]<2055].tolist())
        groups['natural woodland'].extend([0]*int(native.sum()))
    for i,j,size,n in json.loads((PUBLIC/'tiles.json').read_text())['tiles']:
        raw=readzip(f'tiles/{i}_{j}.gz')
        version,a,b,num=struct.unpack_from('<IIII',raw,0)
        assert version==2 and n==num
        offset=16
        for _ in range(num):
            age,h,base,nid,typ,rings=struct.unpack_from('<HHHHBB',raw,offset)
            assert h>0 and rings>0
            groups['ordinary buildings'].append(age/10)
            offset+=10
            for _ in range(rings):
                k=struct.unpack_from('<H',raw,offset)[0]
                assert k>=3
                offset+=2+k*4
        assert offset==16+a
        while offset<16+a+b:
            age,typ,width,k=struct.unpack_from('<HBBH',raw,offset)
            groups['road sections'].append(age/10)
            offset+=6+k*4
        assert offset==16+a+b==len(raw)
    # The current street renderer uses separate draped surfaces. Audit
    # their vertices, line features and lamp epochs, not just legacy lines.
    for i,j,width,size in json.loads((PUBLIC/'streets.json').read_text()):
        road=readzip(f'streets/{i}_{j}.gz')
        v,n=struct.unpack_from('<II',road)
        assert v==1 and len(road)==8+n
        offset=8
        while offset<len(road):
            rings,vertices,triangles=struct.unpack_from('<HHH',road,offset)
            offset+=6+2*rings
            v=np.frombuffer(road,'<u2',3*vertices,offset).reshape(-1,3)[:,2]
            groups['paved vertices'].extend((v*.1).tolist())
            offset+=6*(vertices+triangles)
        assert offset==len(road)
        lines=readzip(f'kerbs/{i}_{j}.gz')
        v,n,m=struct.unpack_from('<III',lines)
        assert v==1 and m%10==0 and len(lines)==12+n+m
        offset=12
        while offset<12+n:
            kind,flags,width,age,count=struct.unpack_from('<BBHHH',lines,offset)
            groups[['','lane markings','service aisles','community paths','pavement assets','cycle lanes'][kind]].append(age/10)
            offset+=8+4*count
        assert offset==12+n
        for k in range(m//10):groups['street lighting'].append(struct.unpack_from('<H',lines,offset+10*k+4)[0]/10)
    out={}
    for k,v in sorted(groups.items()):
        out[k]=dict(count=len(v),first=min(v),last=max(v))
        if k!='natural woodland': assert min(v)>=1824,(k,min(v))
    assert out['precinct sand']['first']>=1964
    assert out['modern trees']['first']>=1913
    writejson('data/evidence/chronology.json',out)
    return out
if __name__=='__main__':
    for k,v in inspect().items():print(k,*v.values())

