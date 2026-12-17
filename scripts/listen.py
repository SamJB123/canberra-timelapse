"""Measure only the four Australia recordings chosen for the local edition."""
from pathlib import Path
import subprocess,sys
import numpy as np
from scipy.signal import find_peaks
zones=['Ancient','Medieval','Industrial','Atomic']
def locate(folder,zone):
 files=list(Path(folder).glob(f'* Australia (The {zone} Era).mp3'))
 if len(files)!=1:raise ValueError(f'Expected one Australia track for {zone}')
 return files[0]
def signal(p,sr):
 return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-map','0:a:0','-vn','-f','f32le','-ar',str(sr),'-ac','1','-']),dtype='<f4')
def examine(f):
 sr=12000
 buf=signal(f,sr)
 n=len(buf)//(sr//10)
 rms=np.sqrt(np.maximum(1e-12,(buf[:n*(sr//10)]**2).reshape(n,-1).mean(axis=1)))
 db=20*np.log10(rms)
 s=np.convolve(db,np.ones(9)/9,'same');peaks,v=find_peaks(-s,prominence=6,distance=38)
 strong=peaks[(s[peaks]<np.percentile(s,18))&(peaks>30)&(peaks<n-30)]
 print(f.name.split('Australia ')[1],round(len(buf)/sr,3),'s. 5s levels')
 print(' '.join(f'{t//10}:{np.round(np.mean(db[t:t+50])).astype(int)}' for t in range(0,n,50)))
 print('Phrasing dips',' '.join(f'{t/10:g}:{s[t]:.0f}' for t in strong))
if __name__=='__main__':
 for zone in zones:examine(locate(sys.argv[1],zone))
