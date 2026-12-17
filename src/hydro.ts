import {clamp, lakeLevel, mix, smooth, worksPhase} from './math'

// Each page includes the last row and column of samples. The shader can
// bilinearly interpolate right up to an edge without sampling another reach.
export const cells=64, span=256, samples=cells+1, count=samples*samples, side=256
export type ReachPage={
 i:number;j:number
 pre:Int16Array;post:Int16Array;first:Int16Array;level:Int16Array
 shore:Int8Array;banks:Int8Array;divert:Int8Array;fixed:Uint8Array
}
function read(a:Uint8Array,off:number){
 const data=new Int16Array(a.buffer,a.byteOffset+off,count)
 for(let i=0;i<count;i+=samples)for(let j=i+1;j<i+samples;j++)data[j]+=data[j-1]
 return data
}
export class Hydrograph {
 readonly pages:ReachPage[]=[]
 readonly index=new Uint16Array(side*side)
 constructor(bytes:Uint8Array) {
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  if(bytes.length<16||v.getUint32(0,true)!==4||v.getUint32(4,true)!==cells||v.getUint32(8,true)!==4)
   throw Error('Stale Molonglo data. Refresh the map.')
  const n=v.getUint32(12,true)
  if(bytes.length!==16+n*(4+count*12))throw Error('Incomplete river pages')
  for(let k=0,off=16;k<n;k++,off+=4+count*12){
   const i=v.getInt16(off,true),j=v.getInt16(off+2,true),start=off+4
   const group=(j+128)*side+i+128
   if(Math.max(Math.abs(i),Math.abs(j))>=128||this.index[group])throw Error('Bad river page')
   this.index[group]=k+1
   const signed=(column:number)=>new Int8Array(bytes.buffer,bytes.byteOffset+start+column*count,count)
   this.pages.push({i,j,pre:read(bytes,start),post:read(bytes,start+count*2),
    first:read(bytes,start+count*4),level:read(bytes,start+count*6),
    shore:signed(8),banks:signed(9),divert:signed(10),fixed:bytes.subarray(start+count*11,start+count*12)})
  }
 }
 at(x:number,z:number){
  if(Math.abs(x)>=32768||Math.abs(z)>=32768)return undefined
  return this.pages[this.index[(128+Math.floor(z/span))*side+128+Math.floor(x/span)]-1]
 }
 relief(x:number,z:number,y:number){
  const page=this.at(x,z)
  if(!page)return 0
  const u=x*.25-page.i*cells,v=z*.25-page.j*cells
  const k=(u|0)+(v|0)*samples
  const a=u-(u|0),b=v-(v|0)
  const sample=(data:Int16Array)=>mix(mix(data[k],data[k+1],a),mix(data[k+samples],data[k+samples+1],a),b)
  return mix(sample(page.pre),sample(page.post),worksPhase(x,z,y))*.05
 }
 bank(x:number,z:number){
  const p=this.at(x,z)
  if(!p)return -16
  return p.banks[Math.round(x*.25-p.i*cells)+Math.round(z*.25-p.j*cells)*samples]*.125
 }
 water(x:number,z:number,y:number,lake=lakeLevel(y)){
  const p=this.at(x,z)
  if(!p)return null
  const k=Math.round(x*.25-p.i*cells)+Math.round(z*.25-p.j*cells)*samples
  const local=p.level[k]*.05,permanent=p.fixed[k]/255
  if(lake>=p.first[k]*.01-.005||lake>=5.929&&p.shore[k]>=0)
   return mix(Math.max(lake,local),local,permanent)
  const t=1960.1+clamp((x+4400)/6500)*.92+.23*Math.sin(z*.004)
  const dig=Math.max(t,1960.15+1.15*(1-smooth(235,490,Math.hypot(x-410,z+626))))
  const active=Math.max(p.banks[k]*.125-38*smooth(dig+.86,dig+1.51,y),p.divert[k]*.125-38*(1-smooth(dig+.03,dig+.60,y)))
  if(active<0||lake>5.81&&permanent<.5)return null
  return mix(Math.max(lake,local),local,permanent)
 }
}

