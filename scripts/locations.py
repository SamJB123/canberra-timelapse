from geo import *
import pyarrow.parquet as pq
def buildings():
 a=pq.read_table(RAW/'buildings.parquet')
 geom=shp.transform(shp.from_wkb(a['geometry'].to_numpy()),project,interleaved=False)
 return a,geom
if __name__=='__main__':
 a,geom=buildings();y=np.load(STAGE/'elevation.npy',mmap_mode='r')
 lines=[]
 for j,(n,p,h,l) in enumerate(zip(a['names'].to_pylist(),geom,a['height'].to_numpy(),a['num_floors'].to_numpy())):
  if n is None:continue
  c=p.centroid;x,z=c.x,c.y
  r=np.array(shp.oriented_envelope(p).exterior.coords);dr=np.diff(r,axis=0)
  length=np.linalg.norm(dr,axis=1)
  u,v=dr[length.argmax()];theta=round(np.degrees(np.arctan2(v,u))%180,2)
  hill=grid(y,np.array([x]),np.array([z]))[0]
  lines.append(f"{n['primary']:<40} {x:.1f} {z:.1f}  {length.max():.1f}×{length.min():.1f} θ{theta} h{h:.1f} l{l:.0f} g{hill:.2f} [{j}]")
 (STAGE/'pois.txt').write_text('\n'.join(sorted(lines)))
