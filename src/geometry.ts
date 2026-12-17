import {Earcut} from 'three/src/extras/Earcut.js'
import {RoofData} from './roofData'
import {Ground} from './data'
import {seed,clamp} from './math'
export type MeshBytes={xyz:Float32Array;colour:Uint8Array;life:Float32Array;index:Uint32Array;detail?:Int16Array}
export type Built={key:string;lod:number;blocks:MeshBytes;pick:Float32Array;from:number}
export type BuildingInfo={id:string;x:number;z:number;y:number;radius:number;nameID:number;flags:number;year:number;height:number}
// Each record ends in a triangle offset, two bounding extents and two
// 24-bit hash words. Workers transfer the packed array without cloning.
export const PICK_FIELDS=13
export function footprintID(points:number[],base:number){
 // Integer decimetres. The ID is stable across tile rebuilds and detail
 // levels, independent of draw order, survey dates, height and colour.
 let a=2166136261,b=5381
 for(let k=0;k<points.length;k++){
  const n=Math.round(points[k]*10)
  a=Math.imul(a^n,16777619)
  b=Math.imul(b,33)^n
 }
 return [((a^Math.round(base*10))>>>0)&0xffffff,((b^(b>>>19))>>>0)&0xffffff]
}
type RGB=readonly [number,number,number]
const roofs:RGB[]=[[149,75,47],[167,82,54],[126,72,52],[168,88,52],[170,102,70],[154,97,67],[117,101,78],[155,140,119],[102,101,93],[121,120,112],[139,135,116],[84,87,89],[181,178,159],[102,109,107]]
const metal:RGB[]=[[195,193,175],[175,174,162],[207,200,181],[166,167,156],[133,146,147],[131,131,125],[170,165,147]]
const walls:RGB[]=[[214,198,167],[226,216,191],[185,143,103],[211,191,156],[190,166,137],[217,216,204],[161,136,107]]
const brick:RGB[]=[[178,116,88],[178,126,93],[173,108,77],[193,146,111],[168,124,90],[207,170,129]]
const rgb=(v:Uint8Array,i:number,fallback:RGB):RGB=>v[i]+v[i+1]+v[i+2]?[v[i],v[i+1],v[i+2]]:fallback
// Fourth colour byte is a surface identifier. The tens bit marks post-fire rebuilds.
export class Batch {
 xyz:number[]=[];rgba:number[]=[];life:number[]=[];ix:number[]=[]
 vertex(x:number,y:number,z:number,c:RGB,t:number,base:number,light=1,kind=0){
  const k=this.xyz.length/3
  this.xyz.push(x,y,z)
  this.rgba.push(Math.min(c[0]*light,255),Math.min(c[1]*light,255),Math.min(c[2]*light,255),kind)
  this.life.push(t,base)
  return k
 }
 quad(a:number,b:number,c:number,d:number){this.ix.push(a,b,c,a,c,d)}
 mesh():MeshBytes{
  return {xyz:new Float32Array(this.xyz),colour:new Uint8Array(this.rgba),life:new Float32Array(this.life),index:new Uint32Array(this.ix)}
 }
}
export function ribbon(batch:Batch,points:number[],width:number,y:number|((x:number,z:number)=>number),colour:RGB,age:number,kind=3,step=18){
 const m=points.length
 let old=-1
 for(let i=0;i<m-2;i+=2){
  const x0=points[i],z0=points[i+1],x1=points[i+2],z1=points[i+3]
  const dx=x1-x0,dz=z1-z0,d=Math.hypot(dx,dz)
  if(d<.025)continue
  const sx=-dz/d*width*.5,sz=dx/d*width*.5
  const count=Math.ceil(d/step)
  for(let s=0;s<=count;s++){
   const x=x0+dx*s/count,z=z0+dz*s/count
   const h=typeof y==='number'?y:y(x,z)
   const k=batch.vertex(x+sx,h,z+sz,colour,age,h,1,kind)
   batch.vertex(x-sx,h,z-sz,colour,age,h,1,kind)
   if(old>=0)batch.quad(old,old+1,k+1,k)
   old=k
  }
 }
}
// Per-vertex coordinates are measured in metres on roofs and in bays
// and floors on façades. Compact normalised shorts keep tile uploads small.
export function indexLimit(pick:Float32Array,count:number,year:number){
 let a=0,b=pick.length/PICK_FIELDS
 while(a<b){
  const k=(a+b)>>>1
  if(pick[k*PICK_FIELDS+6]<=year+1.551)a=k+1
  else b=k
 }
 return pick[a*PICK_FIELDS+8]??count
}
export function buildTile(key:string,lod:number,buffer:Uint8Array,ground:Ground,finish?:Uint8Array):Built {
 const [col,row]=key.split('_').map(Number),cx=col*3072,cz=row*3072
 const data=new DataView(buffer.buffer,buffer.byteOffset,buffer.length)
 if(data.getUint32(0,true)!==2)throw Error('Unexpected city tile format')
 const roofEnd=16+data.getUint32(4,true)
 const info=finish&&lod?new RoofData(finish,buffer,roofEnd,data.getUint32(12,true)):null
 let i=16,first=2027,ordinal=0
 function u(){const a=data.getUint16(i,true);i+=2;return a}
 function s(){const a=data.getInt16(i,true);i+=2;return a*.1}
 const rng=seed(81000+col*3303+row*235)
 const b=new Batch(),pick:number[]=[],detail:number[]=[]
 const coordinate=(u:number,v:number,style:number,width=0)=>detail.push(clamp(Math.round(u*64),-32766,32766),clamp(Math.round(v*64),-32766,32766),style*64,Math.min(32766,Math.round(width*64)))
 while(i<roofEnd){
  const meta=12+ordinal*10,ridge=info?.next(ordinal++)
  const spec=finish?.[meta]??0,use=finish?.[meta+1]??0,usage=use&7
  const age=u()*.1,h=u()*.1,base=u()*.1,nid=u()
  const flags=buffer[i++],num=buffer[i++]
  const pts:number[]=[],holes:number[]=[]
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity
  let a=0,maxD=0,dirX=1,dirZ=0,side=0
  for(let j=0;j<num;j++){
   const n=u(),offset=pts.length
   if(j)holes.push(offset/2)
   for(let k=0;k<n;k++){
    const x=cx+s(),z=cz+s();pts.push(x,z)
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z)
   }
   for(let k=0;k<n;k++){
    const ix=offset+k*2,nx=offset+((k+1)%n)*2
    const dx=pts[nx]-pts[ix],dz=pts[nx+1]-pts[ix+1]
    const len=dx*dx+dz*dz
    if(!j&&len>maxD){maxD=len;dirX=dx;dirZ=dz;side=k}
    if(!j)a+=pts[ix]*pts[nx+1]-pts[nx]*pts[ix+1]
   }
  }
  const x=(maxX+minX)*.5,z=(minZ+maxZ)*.5,area=Math.abs(a)*.5
  const high=(flags&64)!==0
  const pitched=(flags&1)!==0&&!high
  const kind=(flags&32)?10:0
  // Always consume the same draws, even for a footprint culled at low LOD.
  const r1=rng(),r2=rng(),r3=rng()
  const residential=usage===1||pitched
  const roofing=spec&16||!pitched?metal:roofs
  const lining=(use&8)||(residential&&r1<.66)?brick:walls
  const rawCap=roofing[Math.floor(r1*roofing.length)],rawWall=lining[Math.floor(r2*lining.length)]
  const cap=finish?rgb(finish,meta+4,rawCap):rawCap
  const wall=finish?rgb(finish,meta+7,rawWall):rawWall
  const variation=.89+r3*.18
  if(area<4||(!lod&&area<64))continue
  const groundY=ground.height(x,z)
  const roof=groundY+h
  const bottom=groundY+base
  first=Math.min(first,age)
  const count=pts.length/2
  const simple=!lod&&area<480
  const pitch=pitched&&lod&&!(spec&128)&&(ridge||(count===4&&maxD>1))
  const length=Math.max(Math.sqrt(maxD),.1),ux=dirX/length,uz=dirZ/length
  const rise=(finish?.[meta+3]??0)*.1
  const peak=pitch?Math.min(Math.max(.01,h-base-.4),rise||Math.min(3.45,h*.346,Math.sqrt(area)*.142)):0
  const top=roof-peak
  const idx=b.xyz.length/3
  const surface=kind+(peak?(spec&16?5:spec&8||r1<.635?4:5):0)
  const roofVertex=(u:number,v:number,h:number)=>{
   coordinate((u-x)*ux+(v-z)*uz,(v-z)*ux-(u-x)*uz,0)
   return b.vertex(u,h,v,cap,age,groundY,variation,surface)
  }
  const flat=!peak?Earcut.triangulate(pts,holes):null
  if(flat&&!flat.length)continue
  pick.push(x,z,roof,Math.sqrt(area)*.75,nid,flags,age,h,b.ix.length,(maxX-minX)*.5,(maxZ-minZ)*.5,...footprintID(pts,base))
  for(let n=0;n<pts.length;n+=2)roofVertex(pts[n],pts[n+1],top)
  if(flat){
   for(const n of flat)b.ix.push(idx+n)
  }else if(ridge&&finish&&info){
   for(let j=ridge.start;j<ridge.indices;j+=5){
    roofVertex(cx+info.view.getInt16(j,true)*.1,cz+info.view.getInt16(j+2,true)*.1,top+peak*finish[j+4]/255)
   }
   for(let j=ridge.indices;j<ridge.end;j++)b.ix.push(idx+finish[j])
  }else{
   // The ridge lies between the centres of the two short end walls.
   // Hips shorten it at both ends. No underlying duplicate flat roof.
   const a=side,b1=(a+1)%4,c=(a+2)%4,d=(a+3)%4
   const midpoint=(j:number,k:number)=>[(pts[2*j]+pts[2*k])*.5,(pts[2*j+1]+pts[2*k+1])*.5]
   const [lx,lz]=midpoint(d,a),[rx,rz]=midpoint(b1,c)
   const gabled=(spec&7)===2
   const t=(spec&7)===3?.5:gabled?0:Math.min(.5,area/(2*Math.max(1,(rx-lx)**2+(rz-lz)**2)))
   const left=roofVertex(lx+(rx-lx)*t,lz+(rz-lz)*t,roof)
   const right=t===.5?left:roofVertex(rx+(lx-rx)*t,rz+(lz-rz)*t,roof)
   b.ix.push(idx+a,idx+b1,left,idx+c,idx+d,right)
   if(left!==right)b.ix.push(idx+b1,right,left,idx+d,left,right)
   if(gabled){
    for(const [j,k,u,v] of [[a,d,lx,lz],[c,b1,rx,rz]]){
     const f=b.vertex(pts[2*j],top,pts[2*j+1],wall,age,groundY,.75,kind+1)
     b.vertex(pts[2*k],top,pts[2*k+1],wall,age,groundY,.75,kind+1)
     b.vertex(u,roof,v,wall,age,groundY,.9,kind+1)
     for(let q=0;q<3;q++)coordinate(0,0,0)
     b.ix.push(f,f+1,f+2)
    }
   }else b.ix.push(idx+d,idx+a,left,idx+b1,idx+c,right)
  }
  if(simple)continue
  const floors=finish?.[meta+2]||Math.max(1,Math.round((top-bottom)/(residential?3.07:usage===4?6.25:3.66)))
  const face=usage===2?0:use&16?4:usage===4?5:residential?1:usage===3?2:usage===5||high?4:3
  let k=0
  for(const stop of [...holes,count]){
   const start=k
   for(;k<stop;k++){
    const next=k+1===stop?start:k+1
    const x0=pts[k*2],z0=pts[k*2+1],x1=pts[next*2],z1=pts[next*2+1]
    const dx=x1-x0,dz=z1-z0
    const d=Math.hypot(dx,dz)
    if(d<.025)continue
    const beam=(dz*-.79+dx*.61)/d*(a>0?1:-1)
    const brightness=.59+.44*Math.max(0,beam)
    const y0=base?bottom:Math.min(groundY,ground.height(x0,z0))-1.1
    const y1=base?bottom:Math.min(groundY,ground.height(x1,z1))-1.1
    const bays=Math.max(1,Math.round(d/(residential?3.8:usage===4?6.8:high?2.17:3.1)))
    const style=d<1.45?0:face
    const elev=floors/Math.max(.1,top-bottom)
    coordinate(0,(y0-bottom)*elev,style,bays)
    coordinate(0,floors,style,bays)
    coordinate(bays,floors,style,bays)
    coordinate(bays,(y1-bottom)*elev,style,bays)
    const id=b.vertex(x0,y0,z0,wall,age,groundY,brightness*.7,kind+1)
    b.vertex(x0,top,z0,wall,age,groundY,brightness,kind+1)
    b.vertex(x1,top,z1,wall,age,groundY,brightness,kind+1)
    b.vertex(x1,y1,z1,wall,age,groundY,brightness*.7,kind+1)
    b.quad(id,id+1,id+2,id+3)
   }
  }
 }
 info?.finish(ordinal)
 const order=Array.from({length:pick.length/PICK_FIELDS},(_,i)=>i*PICK_FIELDS)
 order.sort((j,k)=>pick[j+6]-pick[k+6])
 const blocks=b.mesh()
 blocks.detail=new Int16Array(detail)
 const index=new Uint32Array(blocks.index.length),records=new Float32Array(pick.length)
 let off=0,at=0
 for(const pos of order){
  const a=pick[pos+8],e=pick[pos+PICK_FIELDS+8]??b.ix.length
  index.set(blocks.index.subarray(a,e),off)
  for(let k=0;k<PICK_FIELDS;k++)records[at+k]=pick[pos+k]
  records[at+8]=off;off+=e-a;at+=PICK_FIELDS
 }
 blocks.index=index
 return {key,lod,blocks,pick:records,from:first-1.551}
}
