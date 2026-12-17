"""Additional checking frames. For inspection only, never bundled in the map."""
from paths import S3
from catalogue import RAW, ThreadPoolExecutor, save
from pathlib import Path
import subprocess
GROUPS=[(1958,7,[5068,5069,5070,5071]),(1958,8,[5118,5119,5120,5121,5122]),(1955,7,[5075,5076,5077,5078]),(1983,14,[95,97]),(1981,14,[360]),(1978,14,[78,73]),(1995,14,[157]),(1985,15,[24,25]),(1990,15,[445]),(1978,13,[36]),(1985,13,[44]),(1998,6,[180,179]),(1983,13,[21,27]),(1951,7,[5075]),(1998,7,[134])]
def acquire(row):
 y,r,n=row
 key=f'{y}-{r}-{n}'
 f=RAW/(key+'.pdf')
 save((f.name,S3+f'AerialPhotography/{y}/{r}/{n}.pdf'))
 if f.exists():
  subprocess.run(['pdftoppm','-singlefile','-scale-to','5300','-jpeg','-jpegopt','quality=95',str(f),'data/stage/ref-'+key],check=True)
if __name__=='__main__':
 with ThreadPoolExecutor(3) as pool:list(pool.map(acquire,[(y,r,n) for y,r,ns in GROUPS for n in ns]))
