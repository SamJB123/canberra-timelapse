"""Download selected ACTmapi aerials as local evidence. The images are for checking, not shipped."""
from paths import S3
from catalogue import RAW, ThreadPoolExecutor, save
import subprocess
from pathlib import Path
def scans():
 yield ('index24.pdf','ContourAndDetailMaps/Contour Maps 1_2400 Series/Contour Maps Index 1_2400.pdf')
 for year,run,photos in [
    (1951,5,[5196,5197,5198]),(1951,4,[5161,5162]),(1958,5,[5042,5043,5044]),
    (1958,6,range(5004,5019)),(1958,7,range(5056,5067)),
    (1961,11,[74,77,78]),(1961,12,[63,64,66,173,176,179]),
    (1968,6,[9676]),(1973,3,[31,32]),(1973,4,[61,62]),(1985,22,[23]),(1985,23,[109]),
    (1968,8,[8667,8669,8670,8671]),(1968,9,[8707,8708,8709])]:
  for n in photos:yield (f'{year}-{n}.pdf',f'AerialPhotography/{year}/{run}/{n}.pdf')
def frame(t):
 name,path=t
 save((name,S3+path))
 if not (RAW/name).exists():return
 out=Path('data/stage')/name[:-4]
 subprocess.run(['pdftoppm','-singlefile','-scale-to','1900' if 'index' in name else '1280','-png',RAW/name,out],check=True)
if __name__=='__main__':
 with ThreadPoolExecutor(4) as pool:list(pool.map(frame,scans()))
