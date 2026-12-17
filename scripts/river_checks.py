"""Reassemble sparse pages and test the rendered wet masks at both joins."""
from reaches import *
def unpack():
 b=gzip.decompress((PUBLIC/'valley.bin.gz').read_bytes())
 v,n,step,npages=struct.unpack_from('<IIII',b,0)
 assert (v,n,step)==(4,64,4)
 width=n+1;nn=width*width
 off=16;tiles={}
 for k in range(npages):
  i,j=struct.unpack_from('<hh',b,off);off+=4
  p=np.frombuffer(b,dtype='<i2',count=4*nn,offset=off).reshape(4,width,width).cumsum(axis=2,dtype='i2')
  q=np.frombuffer(b,dtype='i1',count=3*nn,offset=off+nn*8).reshape(3,width,width)
  r=np.frombuffer(b,dtype='u1',count=nn,offset=off+nn*11).reshape(1,width,width)
  tiles[i,j]=np.concatenate([p,q,r])
  off+=nn*12
 assert off==len(b)
 return tiles
def run():
 tiles=unpack()
 seams=0
 for (i,j),tile in tiles.items():
  if (i+1,j) in tiles:
   assert np.array_equal(tile[:,:,-1],tiles[i+1,j][:,:,0])
   seams+=1
  if (i,j+1) in tiles:
   assert np.array_equal(tile[:,-1,:],tiles[i,j+1][:,0,:])
   seams+=1
 print('pages',len(tiles),'shared edges',seams)
 keys=np.asarray(list(tiles));low=keys.min(axis=0);high=keys.max(axis=0)
 indices=(keys-low)*64;fields=np.stack(list(tiles.values()))[:,:,:64,:64]
 def flat(v):
  out=np.zeros(tuple(64*(high-low+1)[::-1]),'u1')
  for tile,(i,j) in zip(v,indices):out[j:j+64,i:i+64]=tile
  return out
 river=old_river()
 def pixel(coords):return np.rint(coords/4-low*64).astype(int).T
 checks=[]
 mesh=np.arange(64)*4
 x=keys[:,0,None,None]*256+mesh[None,None,:]
 z=keys[:,1,None,None]*256+mesh[None,:,None]
 moved=1960.1+.92*np.clip((x+4400)/6500,0,1)+.23*np.sin(.004*z)
 moved=np.maximum(moved,1960.15+1.15*(1-smooth(235,490,np.hypot(x-410,z+626))))
 primary=[*river[::33],*trace(1)[0][::33],*trace(0)[0][::33]]
 for y,level in [(1800,-12),(1960.78,-12),(1961.6,-12),(1962.13,-12),(1963.59,-12),(1963.9,-2.6),(1964.3,4.35),(1964.32,5.73),(2026,5.93)]:
  active=np.maximum(fields[:,5]*.125-38*smooth(moved+.86,moved+1.51,y),fields[:,6]*.125-38*(1-smooth(moved+.03,moved+.60,y)))
  formed=fields[:,2]<=level*100+.005
  if level>=5.929:formed=fields[:,4]>=0
  water=((active>=0)&((level<5.8)|(fields[:,7]>128)))|formed
  wet=flat(water)
  _,labels,stats,_=cv2.connectedComponentsWithStats(wet,connectivity=8)
  areas=stats[1:,4]
  paths=[]
  for n,points in enumerate([primary,trace(1)[0],trace(0)[0],trace(2)[0]]):
   u,v=pixel(np.asarray(points))
   misses=np.count_nonzero(wet[v,u]==0)
   components=np.unique(labels[v,u]);components=components[components!=0]
   paths.append(dict(dry=int(misses),components=len(components)))
  print(y,paths,'largest',sorted(areas.tolist(),reverse=True)[:6])
  checks.append(dict(year=y,stage=level+550,traces=paths,largestWetPatchesM2=[n*16 for n in sorted(areas.tolist(),reverse=True)[:5]]))
  if y==1800:assert paths[0]['components']==1 and paths[0]['dry']==0
 writejson('data/evidence/river-checks.json',dict(pageCount=len(tiles),sharedEdges=seams,spacing=4,order=['Combined historic Molonglo sample','Dairy Flat','Dam tail','Jerrabomberra Creek'],checks=checks))
if __name__=='__main__':run()

