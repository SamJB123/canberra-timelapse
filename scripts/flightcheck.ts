/** Sample the rendered camera path at every frame, independent of Playwright.
 * The low-flight screen also checks nearby terrain, simplified regular roofs
 * and the recorded envelope of crowns. It does not certify line of sight. */
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Ground,type Index} from '../src/data'
import {heightFraction} from '../src/inspect'
import {radians,smooth,type Pose} from '../src/math'
import {viewAt,yearAt,duration,fromSeconds,shotIndex,shots,type Edition} from '../src/time'
import {windowOf,inFlight,deltaAngle} from '../src/flight'
import {events} from '../src/story'
const bytes=(file:string)=>gunzipSync(fs.readFileSync('public/data/'+file))
const read=(file:string)=>JSON.parse(fs.readFileSync('public/data/'+file+'.json','utf8'))
const terrain=new Ground(bytes('terrain.bin.gz'),bytes('centre.bin.gz'),bytes('valley.bin.gz'),bytes('capital.bin.gz'),bytes('district-lakes.bin.gz'))
const index:Index=read('tiles')
const cell=(x:number,z:number)=>Math.floor(x/40)+2048*Math.floor(z/40)
type Frame={x:number;z:number;y:number;year:number;t:number;floor:number;eye:number}
const near=new Map<number,Frame[]>()
const add=(v:Frame)=>{
 const key=cell(v.x,v.z)
 const bucket=near.get(key)??[]
 bucket.push(v)
 near.set(key,bucket)
}
const track=(v:Pose,year:number,t:number)=>{
 const h=v.range*Math.cos(v.pitch*radians)
 const x=v.x+h*Math.sin(v.yaw*radians),z=v.z+h*Math.cos(v.yaw*radians),y=v.y+v.range*Math.sin(v.pitch*radians)
 const floor=terrain.height(x,z,year)
 const eye=Math.max(y,floor+1.8+smooth(25,58,v.range)*3.2)
 const frame={x,z,y,year,t,floor,eye}
 if(eye<floor+130)add(frame)
 return frame
}
const hits:Record<string,number[]>={}
function warn(label:string,t:number){
 const k=label+' '+events[shotIndex(t)].id
 const a=hits[k]??(hits[k]=[])
 a.push(t)
}
function audit(e:Edition){
 const frames=duration(e)*24
 let a=viewAt(0),above=Infinity,clamped=0,ang=0,zoom=0,speed=0,angularAt=0,zoomAt=0,heightStep=0,sweep=0
 let last=track(a,yearAt(0),0)
 const motion=shots.map((s,i)=>{
  const [u,v]=windowOf(shots,i)
  if(v<=u||u>events[i].focus||v+.00001<events[i].focus)throw Error('Camera misses its focus on '+events[i].id)
  return {name:events[i].id,arrival:u,departure:v,minClearance:1e6,maxAngle:0,maxZoom:0,maxTargetSpeed:0}
 })
 for(let k=1;k<=frames;k++){
  const t=fromSeconds(k/24,e),y=yearAt(t),b=viewAt(t,false)
  const f=track(b,y,t)
  const clear=f.eye-f.floor
  above=Math.min(above,clear)
  if(f.y<f.eye-.005)clamped++
  const rot=Math.hypot(deltaAngle(a.yaw,b.yaw)*Math.cos(b.pitch*radians),a.pitch-b.pitch)*24
  const dz=Math.abs(Math.log(b.range/a.range))*24
  const translation=24*Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y)/Math.max(b.range,a.range)
  speed=Math.max(speed,24*Math.hypot(f.x-last.x,f.z-last.z,f.eye-last.eye))
  heightStep=Math.max(heightStep,Math.abs(f.eye-last.eye)/Math.max(b.range,a.range))
  sweep=Math.max(sweep,translation)
  if(rot>ang){ang=rot;angularAt=t}
  if(dz>zoom){zoom=dz;zoomAt=t}
  const ix=shotIndex(t),j=inFlight(t,shots,ix),p=motion[j<0?ix:j]
  p.minClearance=Math.min(p.minClearance,clear)
  p.maxAngle=Math.max(p.maxAngle,rot)
  p.maxZoom=Math.max(p.maxZoom,dz)
  p.maxTargetSpeed=Math.max(p.maxTargetSpeed,translation)
  a=b;last=f
 }
 return {frames,minimumGroundClearance:above,groundCameraGuardFrames:clamped,peakViewRotationDegSec:ang,angularAt,peakLogRangeRate:zoom,zoomAt,maximumSpeed:speed,largestRelativeVerticalChange:heightStep,peakTargetRangesPerSec:sweep,motion}
}
const tour=audit('tour'),long=audit('long')
for(const [i,j,n] of read('groves')){
 const b=bytes('groves/'+i+'_'+j+'.gz')
 for(let k=0;k<n;k++){
  const x=i*3072+b.readInt16LE(k*4)*.25,z=j*3072+b.readInt16LE(k*4+2)*.25
  const h=b[n*4+2*k]*.25,r=b[n*4+2*k+1]*.125
  const key=cell(x,z)
  const was=b[6*n+2*k],from=was?was+1800:0,to=b[6*n+2*k+1]+1800
  for(const off of [0,-2049,-2048,-2047,-1,1,2047,2048,2049]){
   const frames=near.get(key+off)
   if(!frames)continue
   for(const f of frames){
    const y=f.year
    if(y<from||y>to||Math.abs(x-f.x)>r+1.5||Math.abs(z-f.z)>r+1.5)continue
    const g=terrain.height(x,z,from?2026:1800)
    const m=smooth(from,from+.92,y)*(1-smooth(to-.53,to,y))*(.26+.74*smooth(from,from+16,y))
    if(Math.hypot(f.x-x,f.z-z)<r*m+.6&&f.eye<g+h*m+1&&f.eye>g)warn('canopy',f.t)
   }
  }
 }
}
for(const [i,j,size,n] of index.tiles){
 const b=bytes('tiles/'+i+'_'+j+'.gz')
 let p=16
 for(let k=0;k<n;k++){
  const from=b.readUInt16LE(p)*.1,h=b.readUInt16LE(p+2)*.1,flags=b[p+8],parts=b[p+9]
  let x0=1e6,z0=1e6,x1=-1e6,z1=-1e6
  p+=10
  for(let q=0;q<parts;q++){
   const nv=b.readUInt16LE(p)
   p+=2
   for(let l=0;l<nv;l++){
    const x=i*3072+b.readInt16LE(p)*.1,z=j*3072+b.readInt16LE(p+2)*.1
    x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)
    p+=4
   }
  }
  for(let u=Math.floor((x0-1)/40);u<=Math.floor((x1+1)/40);u++)for(let v=Math.floor((z0-1)/40);v<=Math.floor((z1+1)/40);v++){
   const frames=near.get(u+2048*v)
   if(!frames)continue
   for(const f of frames){
    if(f.x>=x0-1&&f.x<=x1+1&&f.z>=z0-1&&f.z<=z1+1){
     const a=heightFraction(from,flags,f.year)
     if(a>.001&&f.eye<terrain.height((x0+x1)/2,(z0+z1)/2)+a*h+1)warn('footprint',f.t)
    }
   }
  }
 }
}
const envelope=Object.fromEntries(Object.entries(hits).map(([k,v])=>[k,[Math.min(...v),Math.max(...v),v.length]]))
const report={tour,long,envelope}
const fmt=(key:string,value:any)=>typeof value==='number'?Math.round(value*1000)/1000:value
fs.writeFileSync('data/evidence/flights.json',JSON.stringify(report,fmt,2)+'\n')
console.log(JSON.stringify({tour:{...tour,motion:undefined},long:{...long,motion:undefined},envelope},fmt))
if(Object.keys(envelope).length)process.exitCode=1
