import {Earcut} from 'three/src/extras/Earcut.js'
import {Batch,type MeshBytes} from './geometry'
import {type Extra,type Ring} from './data'
import {clamp} from './math'
import {climbsToDeck,molongloWorld,oldApproach,worksDate} from './approach'
import {paradeIslands,paradePaths,paradeOpen,paradeForecourt} from './anzac'

type Ink=readonly [number,number,number]
const asphalt:Ink=[101,102,99],concrete:Ink=[185,181,164],bitumen:Ink=[124,122,111]
const marking:Ink=[225,222,204],faded:Ink=[196,194,178]
type Stroke={x:number;z:number;dx:number;dz:number;s:number;year:number;edge:boolean}
const floor=(p:Stroke,w:number)=>[p.x+p.dx*w,p.z+p.dz*w] as [number,number]
/** A single cross-section per vertex, on the angular bisector. Limit the
 * mitre on hairpins, remove zero-length segments, and join closed rings.
 * s is cumulative chainage in metres, independent of map point density. */
export function chain(coords:Ring,age:number|number[],closed=false,tile=false){
 const pts:Stroke[]=[]
 for(let i=0;i<coords.length;i++){
  const [x,z]=coords[i],p=pts.at(-1)
  const length=p?Math.hypot(p.x-x,p.z-z):0
  if(p&&length<.025)continue
  const year=typeof age==='number'?age:age[i]
  pts.push({x,z,dx:0,dz:0,s:(p?.s??0)+length,year,edge:false})
 }
 if(pts.length<2)return []
 const a=pts[0],b=pts.at(-1)!
 if(Math.hypot(a.x-b.x,a.z-b.z)<.025){pts.pop();closed=true}
 const n=pts.length
 if(n<2)return []
 for(let i=0;i<n;i++){
  const p=pts[i],prev=(i||closed)?pts[(i+n-1)%n]:null,next=(i<n-1||closed)?pts[(i+1)%n]:null
  const dx=prev?p.x-prev.x:next!.x-p.x,dz=prev?p.z-prev.z:next!.z-p.z
  const ux=next?next.x-p.x:dx,uz=next?next.z-p.z:dz
  const l=Math.hypot(dx,dz),m=Math.hypot(ux,uz)
  if(l<1e-4||m<1e-4)continue
  const k=1/Math.max(.47,1+(dx*ux+dz*uz)/(l*m))
  p.dx=-(dz/l+uz/m)*k;p.dz=(dx/l+ux/m)*k
  if(tile&&next)p.edge=(p.x===next.x&&Math.abs(p.x%768)<.01)||(p.z===next.z&&Math.abs(p.z%768)<.01)
 }
 if(closed){
  const last=pts.at(-1)!
  pts.push({...a,s:last.s+Math.hypot(a.x-last.x,a.z-last.z)})
 }
 return pts
}
function strip(batch:Batch,pts:Stroke[],left:number,right:number,ink:Ink,style=0,trimStart=0,trimEnd=0,light=1){
 if(pts.length<2)return
 const limit=pts[pts.length-1].s-trimEnd
 if(trimStart>=limit)return
 let prev=-1,broken=true
 const add=(p:Stroke)=>{
  const [x,z]=floor(p,left),[u,v]=floor(p,right)
  const j=batch.vertex(x,0,z,ink,p.year,p.s,light,style)
  batch.vertex(u,0,v,ink,p.year,p.s,light,style)
  if(prev>=0)batch.quad(prev,prev+1,j+1,j)
  prev=j
 }
 for(let i=1;i<pts.length;i++){
  const p=pts[i-1],q=pts[i]
  if(p.edge||q.s<=trimStart){broken=true;continue}
  if(p.s>=limit)break
  const at=(s:number)=>{
   const k=(s-p.s)/(q.s-p.s)
   return {x:p.x+(q.x-p.x)*k,z:p.z+(q.z-p.z)*k,dx:p.dx+(q.dx-p.dx)*k,dz:p.dz+(q.dz-p.dz)*k,s,year:p.year+(q.year-p.year)*k,edge:false}
  }
  if(broken){prev=-1;add(p.s<trimStart?at(trimStart):p);broken=false}
  add(q.s>limit?at(limit):q)
 }
}
function fill(batch:Batch,coords:Ring,ink:Ink,age:number,style=0){
 const pts=coords.flat(),ix=Earcut.triangulate(pts,[])
 const start=batch.xyz.length/3
 for(const [x,z] of coords)batch.vertex(x,0,z,ink,age,0,1,style)
 for(const i of ix)batch.ix.push(start+i)
}
export type Paint={order:number;bytes:MeshBytes;min:number}
export type StreetData={key:string;lod:number;layers:Paint[];poles:Float32Array}
export class Palette{
 private groups=new Map<number,Batch>()
 get(layer:number){
  let b=this.groups.get(layer)
  if(!b){b=new Batch();this.groups.set(layer,b)}
  return b
 }
 dump():Paint[]{
  const out:Paint[]=[]
  for(const [order,b] of this.groups)if(b.ix.length){
   let first=2500
   for(let i=0;i<b.life.length;i+=2)first=Math.min(first,b.life[i])
   out.push({order,bytes:b.mesh(),min:first-1})
  }
  return out
 }
}
/** Carriageways and their kerbs use exactly the same boundary coordinates.
 * The render pass combines them before the ground is drawn, so there's
 * no vertical lift, intersecting pavement quads or double edge at a seam. */
export function streetTile(key:string,lod:number,roads:Uint8Array,detail?:Uint8Array):StreetData {
 const [col,row]=key.split('_').map(Number),cx=col*3072,cz=row*3072
 let v=new DataView(roads.buffer,roads.byteOffset,roads.byteLength)
 if(v.getUint32(0,true)!==1||v.getUint32(4,true)+8!==v.byteLength)throw Error('Street tile format '+key)
 let i=8
 function u(){const n=v.getUint16(i,true);i+=2;return n}
 function s(){const n=v.getInt16(i,true);i+=2;return n*.1}
 const paint=new Palette()
 const surface=paint.get(5),edging=paint.get(6),lane=paint.get(7)
 while(i<v.byteLength){
  const num=u(),n=u(),tri=u(),offset=surface.xyz.length/3
  const rings:number[]=[]
  for(let j=0;j<num;j++)rings.push(u())
  for(const count of rings){
   const pts:Ring=[],ages:number[]=[]
   for(let j=0;j<count;j++){
    const x=cx+s(),z=cz+s(),year=u()*.1
    surface.vertex(x,0,z,asphalt,year,0,1,1)
    if(lod){pts.push([x,z]);ages.push(year)}
   }
   if(lod){
    const outline=chain(pts,ages,true,true)
    // A darker drainage strip, then a narrow concrete lip.
    strip(edging,outline,-.38,.38,[103,102,91],2)
    strip(edging,outline,-.158,.158,[188,182,163],2)
   }
  }
  for(let j=0;j<tri*3;j++)surface.ix.push(offset+u())
 }
 const poles:number[]=[]
 if(detail&&lod){
  v=new DataView(detail.buffer,detail.byteOffset,detail.byteLength)
  const end=12+v.getUint32(4,true)
  if(v.getUint32(0,true)!==1||end+v.getUint32(8,true)!==v.byteLength)throw Error('Kerb tile format '+key)
  i=12
  while(i<end){
   const type=v.getUint8(i++),mask=v.getUint8(i++),width=u()*.01,age=u()*.1,n=u()
   const line:Ring=[]
   for(let j=0;j<n;j++)line.push([cx+s(),cz+s()])
   if(type===4){fill(paint.get(2),line,mask?[184,145,109]:[193,185,162],age);continue}
   const path=chain(line,age)
   if(path.length<2)continue
   const w=width*.5
   if(type===1){
    const lanes=mask&7,oneWay=!!(mask&8),main=!!(mask&64)
    const length=path[path.length-1].s
    const trim=mask&128?14.2:main?9.8:6.3
    const front=mask&16?trim:0,back=mask&32?trim:0
    if(length<front+back+6.1)continue
    const bend=path.some(p=>Math.hypot(p.dx,p.dz)>1.093)
    if(bend&&length<90)continue
    const h=clamp((width-.86)*.5,1.6,lanes*1.83)
    const minor=!(mask&64)
    for(let k=1;k<lanes;k++){
     const r=(k/lanes*2-1)*h
     if(!oneWay&&k===lanes/2&&main){
      for(const off of [-.102,.102])strip(lane,path,r+off-.053,r+off+.053,faded,3,front,back)
     } else strip(lane,path,r-.067,r+.067,minor?faded:marking,4,front,back)
    }
    if(main&&length>97&&width>=6.6&&!(mask&128)&&!bend&&lanes>=2){
     // Shoulder lines are inset. Keep them clear of the junction aprons.
     for(const side of [-1,1])strip(lane,path,side*h-.062,side*h+.062,faded,3,front,back)
    }
    if(mask&128&&!oneWay&&length>34){
     // Left-hand traffic. Only infer stop positions at signal sites.
     for(const atEnd of [false,true]){
      const m=atEnd?length-back:front
      if(m>2&&m<length-2)strip(lane,path,atEnd?-h:0,atEnd?0:h,marking,5,m-.14,length-m-.14)
     }
    }
   } else if(type===2)strip(paint.get(4),path,-w,w,[127,125,117])
   else if(type===3)strip(paint.get(3),path,-w,w,mask?bitumen:concrete)
   else if(type===5){
    if(mask)strip(lane,path,-w,w,[87,136,112],5)
    else strip(lane,path,-.051,.051,[184,184,164],5)
   }
  }
  while(i<v.byteLength)poles.push(cx+s(),cz+s(),u()*.1,v.getUint8(i++)*.1,v.getUint8(i++)*.1,v.getInt8(i++)*Math.PI/127,v.getUint8(i++))
 }
 return {key,lod,layers:paint.dump(),poles:new Float32Array(poles)}
}

// Override generic public paving, keeping the asphalt, kerbs and lane
// markings above us. Each island is bounded by the street tile polygons.
export function paradeInk(){
 const paint=new Palette()
 for(const {rim,gravel} of paradeIslands){
  fill(paint.get(4.25),rim,[188,175,149],paradeOpen)
  fill(paint.get(4.5),gravel,[157,103,80],paradeOpen,1)
 }
 fill(paint.get(4.5),paradeForecourt,[181,132,112],paradeOpen)
 return paint.dump()
}

export function publicSpace(data:Extra[]){
 const colours:Record<string,Ink>={
  lawn:[139,158,92],pond:[69,112,122],walk:[195,186,161],path:[140,137,122],sand:[224,201,154],bed:[96,120,67],
  parking:[133,131,120],pitch:[134,157,88],runway:[98,99,96],taxiway:[113,115,110],apron:[158,154,142],rail:[98,94,83],tram:[163,161,144]
 }
 const p=new Palette()
 for(const [kind,age,width,pts] of data){
  if(kind==='hedge'||!colours[kind])continue
  const c=colours[kind]
  if(!width){
   fill(p.get(kind==='walk'?3:kind==='bed'||kind==='pond'?2:1),pts,c,age)
   if(kind==='parking'||kind==='pitch'){
    const ring=chain(pts,age,true)
    strip(p.get(2),ring,-.23,.23,kind==='pitch'?[171,182,124]:concrete)
   }
  }else{
   const path=chain(pts,age)
   strip(p.get(kind==='rail'||kind==='tram'?8:3),path,-width/2,width/2,c,age>1920?0:1)
   if(kind==='rail'||kind==='tram'){
    for(const off of [-.716,.716])strip(p.get(9),path,off-.086,off+.086,[74,70,64])
   }
   if(kind==='runway'||kind==='taxiway'){
    for(const off of [-.47,0,.47])strip(p.get(4),path,off*width-.32,off*width+.32,kind==='taxiway'?[191,162,94]:marking,off===0?6:0)
   }
  }
 }
 return p.dump()
}


/** Draped asphalt continues below the ends of each elevated approach.
 * Painting on the terrain avoids depth tests between overlapping roads. */
export function crossingInk(){
 const p=new Palette()
 // Signal works and kerb upgrades around 2011. Estimated paths stay
 // out of dated-only historical scenes.
 for(const path of paradePaths)fill(p.get(4.75),path,[199,189,168],2011)
 // OSM 924725121 is a parking aisle, not an onward road. Complete
 // the end with an indicative surfaced pull-in around the recorded line.
 const turnout:Ring=[[-75.32,68],[-75.32,63.8],[-78.7,61.3],[-78.7,45.9],[-78,44.6],[-76.9,44],[-73.2,44],[-72.2,44.5],[-71.9,45.7],[-71.9,68]]
 const points=turnout.map(([u,v])=>molongloWorld(u,v))
 fill(p.get(2),points,bitumen,2026)
 strip(p.get(3),chain(points.slice(1,-1),2026),-.19,.19,concrete)
 const before=chain(oldApproach,1970)
 strip(p.get(5),before,-3.63,3.63,asphalt,10)
 strip(p.get(7),before,-.079,.079,marking,11)
 for(const {path,width,way} of climbsToDeck){
  const pts=chain(path.map(([u,v])=>molongloWorld(u,v)),worksDate)
  const road=pts.filter(q=>q.s>=61)
  const b=p.get(5)
  let prev=-1
  for(const q of road){
   const j=b.xyz.length/3
   for(const dir of [-1,1]){
    const [x,z]=floor(q,dir*width(q.s))
    b.vertex(x,0,z,asphalt,worksDate,q.s,1,1)
   }
   if(prev>=0)b.quad(prev,prev+1,j+1,j)
   prev=j
  }
  const end=way===907026971?56:14
  strip(p.get(7),road,-.076,.076,marking,4,178,end)
  for(const offset of [-4.58,4.58]){
   strip(p.get(7),road,offset-.07,offset+.07,faded,3,177,end)
  }
 }
 return p.dump()
}
