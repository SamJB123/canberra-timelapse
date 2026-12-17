"""Prepare two local masters from the user's four Australia themes. The scored
site build encodes the approved web mixes separately from these WAV files.
All cue positions are seconds at the native speed. No source file is altered.
Usage: .venv/bin/python scripts/score.py /path/to/the/soundtrack
"""
from pathlib import Path
from listen import locate,zones
import numpy as np
import subprocess,sys
folder=Path(sys.argv[1])
out=Path('.local')
out.mkdir(exist_ok=True)
sr=44100
# (source index, destination time, source in, source out, fade in/out).
# Align the quieter break in the fourth arrangement with the Acton shot.
tour=[(0,0,0,104,.9,6),(1,100,0,96.45,3.4,3.8),
      (2,194,69.4,222.9,4.2,2.75),(3,344,0,73,.25,5),
      (3,413,148.5,215.5,4.6,1.5)]
# Remove long silent tails and overlap the decays. Retain all four performances.
long=[(0,0,0,164,.06,1.7),(1,162,0,203.5,.09,1.4),
      (2,363.5,0,222.5,.09,1.5),(3,584.5,0,215.5,.09,1.5)]
def prepare(name,seconds,rows):
 samples=sr*seconds
 # Balance the different album masters while retaining the gradual build.
 gain=[4.85,-2.55,-4.7,-5.83]
 signal=np.zeros((samples,2),'f4')
 for i,at,a,b,fi,fo in rows:
  p=locate(folder,zones[i])
  raw=subprocess.check_output(['ffmpeg','-v','error','-ss',str(a),'-i',str(p),'-vn','-t',str(b-a),'-map','0:a:0','-ar',str(sr),'-ac','2','-f','f32le','-'])
  buf=np.frombuffer(raw,'<f4').reshape(-1,2)
  start=round(sr*at)
  n=min(len(buf),samples-start)
  assert n>=round((b-a-.05)*sr)
  amp=np.full(n,10**(gain[i]/20),'f4')
  for t,m in [(fi,amp),(fo,amp[::-1])]:
   k=round(t*sr)
   m[:k]*=np.sin(np.linspace(0,np.pi*.5,k,dtype='f4'))**2
  signal[start:start+n]+=buf[:n]*amp[:,None]
  print(name,zones[i],n/sr,flush=True)
  del amp,buf,raw
 # Leave acoustic space for the hospital tragedy, firestorm and Apology.
 for a,b,decibels,edge in [(383.3,390.1,-17,2.64),(402.8,411.4,-22,2.55),(423.18,430.18,-12,2.45)]:
  if seconds!=480:
   f=lambda t:584.5+(t-344)*215.5/136
   a=f(a);b=f(b);edge*=1.58
  block=signal[round(a*sr):round(b*sr)]
  n=len(block);k=round(edge*sr)
  env=np.ones(n,dtype='f4')
  slope=np.sin(np.linspace(0,np.pi*.5,k,dtype='f4'))**2
  env[:k]=slope;env[-k:]=slope[::-1]
  block*=np.power(10,env*decibels/20)[:,None]
 peak=float(np.max(np.abs(signal)))
 if peak>.865:signal*=.865/peak
 print(name,'peak',peak,'RMS',20*np.log10(np.sqrt(np.mean(signal*signal))),flush=True)
 wav=out/(name+'.wav')
 cmd=['ffmpeg','-nostdin','-v','error','-y','-ar',str(sr),'-ac','2','-f','f32le','-i','-','-c:a','pcm_s24le',str(wav)]
 subprocess.run(cmd,input=memoryview(signal),check=True)
 dest=out/(name+'.mp3')
 tmp=out/(name+'.mix.mp3')
 subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-c:a','libmp3lame','-ar','48000','-b:a','224k','-metadata','artist=Geoff Knorr','-metadata','title=Australia • Canberra Through Time • Local edition',str(tmp)],check=True)
 tmp.replace(dest)
prepare('tour',480,tour)
prepare('long',800,long)
