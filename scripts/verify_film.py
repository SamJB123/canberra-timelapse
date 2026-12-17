"""Local checks on decoded masters, including every frame and music cue.

No re-encoding. Supply 'long', 'tour', or run without arguments for both.
Optional --preview checks one supplied master of a different size.
"""
from pathlib import Path
import argparse, hashlib, json, os, re, subprocess, sys, time
import numpy as np
import cv2

FILMS=Path(os.environ.get("FILM_OUT","output/YouTube"))
STAGE=Path("data/stage")
FF=["ffmpeg","-nostdin","-v","error","-xerror"]
PROBE=["ffprobe","-v","error"]
NAMES={"long":"01-Canberra-through-time-13m20s","tour":"02-Canberra-through-time-08m00s"}
SIZES={"long":800,"tour":480}
FPS=24
W,H=192,108

def require(ok, message):
    if not ok:
        raise ValueError(message)

def metadata(file, seconds, width):
    raw=subprocess.check_output([*PROBE,"-show_streams","-show_format","-of","json",str(file)])
    streams=json.loads(raw)["streams"]
    require(len(streams)==2,"Expected one video and one audio stream")
    v,a=streams
    require(v["codec_name"]=="h264" and v["width"]==width and v["height"]==width*9//16,"Resolution or codec mismatch")
    require(v["r_frame_rate"]=="24/1" and int(v["nb_frames"])==seconds*FPS,"Frame count mismatch")
    require(v["pix_fmt"]=="yuv420p" and v["color_transfer"]=="bt709" and v["color_space"]=="bt709" and v["color_primaries"]=="bt709","Unexpected colour format")
    require(a["codec_name"]=="aac" and a["channels"]==2 and a["sample_rate"]=="48000","Expected stereo AAC")
    require(all(abs(float(s["duration"])-seconds)<.015 and abs(float(s["start_time"]))<.001 for s in streams),"Streams do not line up")
    pts=subprocess.check_output([*PROBE,"-select_streams","v:0","-show_entries","packet=pts_time","-of","csv=p=0",str(file)])
    times=np.array([float(t.split(b',')[0]) for t in pts.splitlines() if t])
    require(len(times)==seconds*FPS and np.max(np.abs(times-np.arange(len(times))/24))<.000002,"Non-uniform video timestamps")
    with open(file,"rb") as fp:
        header=fp.read(2**20)
    require(header.find(b"moov")>0 and (b"mdat" not in header or header.index(b"moov")<header.index(b"mdat")),"Missing front-loaded movie index")
    keys=("profile","codec_name","width","height","color_space","color_transfer","pix_fmt","nb_frames","avg_frame_rate","duration","bit_rate","channels","sample_rate")
    return [{k:s[k] for k in keys if k in s} for s in streams]

def pictures(file,seconds,key):
    # Decode sequentially and inspect consecutive luma fields. A small proxy
    # measures time continuity, not details such as the placement of kerbs.
    cmd=[*FF,"-i",str(file),"-an","-vf",f"scale={W}:{H}:flags=fast_bilinear,format=gray","-fps_mode","passthrough","-f","rawvideo","-"]
    stats=[]
    prev=None
    samples=[]
    with subprocess.Popen(cmd,stdout=subprocess.PIPE) as p:
        while True:
            frame=p.stdout.read(W*H)
            if not frame:break
            require(len(frame)==W*H,"Partial frame")
            cur=np.frombuffer(frame,"u1").reshape(H,W)
            mean,std=cv2.meanStdDev(cur)
            mad=0 if prev is None else cv2.mean(cv2.absdiff(cur,prev))[0]
            stats.append((mean[0,0],std[0,0],mad))
            if len(stats)%24==13:samples.append(cur)
            if len(stats)%2400==0:print(key,"decoded",len(stats),flush=True)
            prev=cur
        require(not p.wait(),"Video decoder error")
    require(len(stats)==seconds*FPS,"Decoded count mismatch")
    v=np.array(stats)
    np.save(STAGE/(key+"-luma.npy"),v)
    for i in range(0,len(samples),100):
        items=samples[i:i+100]
        items.extend([np.zeros_like(samples[0])]*(100-len(items)))
        sheet=np.vstack([np.hstack(items[j:j+10]) for j in range(0,100,10)])
        cv2.imwrite(str(STAGE/f"{key}-luma-{i}.jpg"),sheet)
    idx=np.arange(len(v))
    interior=(idx>=FPS)&(idx<len(v)-FPS)
    no_contrast=idx[interior&(v[:,1]<2.5)]
    freezes=[]
    still=(v[:,2]<.06)&interior
    edges=np.flatnonzero(np.diff(np.r_[False,still,False]))
    for i,j in edges.reshape(-1,2):
        if j-i>=12:freezes.append((round(i/FPS,3),round(j/FPS,3)))
    # Singular peaks catch cut-like jumps, including chunk seams. Fast
    # movements in a continuous flight have high differences on both sides.
    delta=v[:,2]
    local=np.median(np.lib.stride_tricks.sliding_window_view(np.pad(delta,(6,6),mode="edge"),13),axis=1)
    jumps=idx[interior&(delta>np.maximum(8.5,3.2*local))]
    def records(indices):
        return [[round(int(i)/FPS,4),round(delta[i],2),round(local[i],2)] for i in indices]
    joins=idx[480::480]
    return dict(count=len(v),interiorLowContrast=(no_contrast/FPS).round(4).tolist(),
                stillIntervals=freezes,isolatedChanges=records(jumps),largestChanges=records(np.argsort(delta)[-6:][::-1]),
                largestAtBlockBoundary=records(joins[np.argsort(delta[joins])[-4:][::-1]]))

def audio(file,key,seconds):
    cmd=["ffmpeg","-nostdin","-hide_banner","-nostats","-i",str(file),"-vn","-af","ebur128=peak=true:framelog=verbose","-f","null","-"]
    outcome=subprocess.run(cmd,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,check=True)
    block=outcome.stderr.decode().split("Summary:")[-1]
    vals=[float(re.search(pattern+r"\s+(-?\d+\.?\d*)",block).group(1)) for pattern in ("I:","LRA:","Peak:")]
    require(vals[2]<=.1,"Excessive peak level")
    def downsample(path):
        return np.frombuffer(subprocess.check_output([*FF,"-i",str(path),"-vn","-ar","12000","-ac","1","-f","f32le","-"]),"<f4")
    original=downsample(Path(".local")/(key+".wav"))
    master=downsample(file)
    need=12000*seconds
    require(min(len(original),len(master))>=need-30,"Partial score")
    # Verify the actual mix, not just the presence of an audio stream.
    n=min(len(original),len(master),need)//12000
    x,y=(a[:n*12000].reshape(n,12000) for a in (original,master))
    correlation=(x*y).sum(axis=1)/np.maximum(np.sqrt((x*x).sum(axis=1)*(y*y).sum(axis=1)),1e-10)
    audible=np.mean(x*x,axis=1)>1.e-9
    require(np.all(correlation[audible]>.94),"Unexpected sound or drift")
    return dict(integratedLUFS=vals[0],rangeLU=vals[1],truePeakDBTP=vals[2],
                minOneSecondCorrelation=round(float(correlation[audible].min()),5),secondsCompared=int(audible.sum()))

def audit(key,file,seconds,width):
    print("Checking",file,flush=True)
    result={"file":file.name,"bytes":file.stat().st_size,"streams":metadata(file,seconds,width)}
    result["sound"]=audio(file,key,seconds)
    print(key,result["sound"],flush=True)
    result["video"]=pictures(file,seconds,key)
    with open(file,"rb") as fp:result["sha256"]=hashlib.file_digest(fp,"sha256").hexdigest()
    (STAGE/(file.stem+"-verification.json")).write_text(json.dumps(result,indent=2)+"\n")
    video=result["video"]
    print(key,"Frames",video["count"],"flat",len(video["interiorLowContrast"]),"stills",video["stillIntervals"][:8],"jumps",video["isolatedChanges"][:12],flush=True)
    require(not video["interiorLowContrast"],"Uniform frames found")
    return result

if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("cut",nargs="?",choices=list(NAMES))
    cli.add_argument("--preview",type=Path)
    args=cli.parse_args()
    STAGE.mkdir(exist_ok=True,parents=True)
    for key in ([args.cut] if args.cut else list(NAMES)):
        path=args.preview if args.preview else FILMS/(NAMES[key]+".mp4")
        audit(key,path,SIZES[key],1920 if args.preview else 3840)

