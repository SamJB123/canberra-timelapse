"""Make the Anzac Parade gravel meet the ACT kerbs in the shipped street tiles.
Run after streetscape.py when the ACT pavement changes. All distances in metres.

The NCA's Anzac Parade Heritage Management Plan (2022), pp. 12–13, 31
and 55, describes the interrupted median, roundabout and raised Hebes.
The four seed points and footpath locations were checked on ACT aerial
imagery © Australian Capital Territory and MetroMap, MGA2020 zone 55.
No imagery is included in the export.
"""
from pathlib import Path
import argparse
import gzip, json, math, struct
import numpy as np
import shapely as shp
from shapely.geometry import Polygon, Point, box
from shapely.affinity import affine_transform

ROOT=Path(__file__).resolve().parents[1]
# Chainage south-west from the Memorial, positive offset to the south-east.
X,Z=2443.7,-1728.7
S,C=np.array([.605,.796])/math.hypot(.605,.796)
def world(geometry):
    return affine_transform(geometry,[-S,C,C,S,X,Z])

def asphalt():
    region=world(box(215,-28,1342,26))
    roads=[]
    for col,row in [(1,-1),(1,0),(0,0)]:
        data=gzip.decompress((ROOT/f'public/data/streets/{col}_{row}.gz').read_bytes())
        assert struct.unpack_from('<II',data)==(1,len(data)-8)
        offset=8
        while offset<len(data):
            count,size,triangles=struct.unpack_from('<HHH',data,offset)
            offset+=6
            rings=np.frombuffer(data,'<u2',count,offset)
            offset+=2*count
            coords=np.frombuffer(data,'<i2',size*3,offset).reshape(size,3)[:,:2]*.1+[col*3072,row*3072]
            offset+=6*(size+triangles)
            if coords[:,0].max()<1450 or coords[:,0].min()>2400: continue
            loops=np.split(coords,rings.cumsum()[:-1])
            face=Polygon(loops[0],loops[1:]).buffer(0)
            if face.intersects(region):roads.append(face)
        assert offset==len(data)
    return shp.union_all(roads,grid_size=.001)

def ring(poly):
    assert poly.geom_type=='Polygon' and not poly.interiors
    return np.round(np.asarray(poly.exterior.coords)[:-1],2).tolist()

def build():
    road=asphalt()
    window=world(box(215,-28,1342,26))
    islands=shp.get_parts(window.difference(road))
    result=[]
    for d in [262,400,800,1270]:
        pt=world(Point(d,0))
        [island]=[part for part in islands if part.contains(pt)]
        assert island.distance(window.boundary)>.5, 'Median no longer enclosed by the carriageways'
        # Leave the edge drain to the street renderer. Inset the coloured
        # surface behind a concrete margin, wider at the circular island.
        lip=island.buffer(-.09).simplify(.06)
        gravel=island.buffer(-1.18 if d==262 else -.87).simplify(.055)
        outline=ring(lip)
        interior=ring(gravel)
        assert road.disjoint(Polygon(outline))
        assert Polygon(outline).contains(Polygon(interior))
        result.append({'rim':outline,'gravel':interior})
    paths=[]
    # Pedestrian links beside the two intersections. Clip them at the
    # actual rounded nose of each island, even where the road flares.
    for position,width,index in [(599.9,1.9,1),(627.6,1.9,2),(1194.7,2.4,2),(1224.45,3,3)]:
        path=world(box(position-width/2,-30,position+width/2,30))
        segment=ring(Polygon(result[index]['rim']).intersection(path))
        assert road.disjoint(Polygon(segment))
        paths.append(segment)
    # The lighter surface with three fingers is part of the Memorial
    # forecourt. The road along its south side remains fully exposed.
    precincts=json.loads(gzip.decompress((ROOT/'public/data/precincts.json.gz').read_bytes()))
    centre=world(Point(170,0))
    [apron]=[Polygon(pts) for kind,_,width,pts in precincts
             if kind=='walk' and not width and Polygon(pts).contains(centre)]
    assert 3500<apron.area<3800
    assert apron.distance(road)>.05
    return dict(islands=result,paths=paths,forecourt=ring(apron))

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--check',action='store_true')
    result=build()
    dest=ROOT/'src/models/anzac.json'
    if args.parse_args().check:
        assert result==json.loads(dest.read_text()),'Regenerate the Anzac Parade outlines'
    else:
        dest.write_text(json.dumps(result,separators=(',',':'))+'\n')
    print('Anzac Parade from road edge polygons, total gravel area (m²)',round(sum(Polygon(item['gravel']).area for item in result['islands'])))

