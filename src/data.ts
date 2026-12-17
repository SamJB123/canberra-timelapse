import {gunzipSync} from 'fflate'
import {Hydrograph} from './hydro'
import {clamp,mix,smooth} from './math'

export const MAP='/data/'
export async function fetchBytes(name:string,signal?:AbortSignal) {
 const r=await fetch(MAP+name,{signal})
 if(!r.ok)throw Error('Unable to load '+name+' ('+r.status+')')
 const b=new Uint8Array(await r.arrayBuffer())
 return b[0]===31&&b[1]===139?gunzipSync(b):b
}
export const decodeJson=<T>(b:Uint8Array):T=>JSON.parse(new TextDecoder().decode(b))
function expand(b:Uint8Array,w:number,n:number,offset=0){
 const data=new Int16Array(b.buffer,b.byteOffset+offset*2,n)
 for(let i=0;i<n;i+=w){let a=0;for(let k=i;k<i+w;k++)data[k]=a+=data[k]}
 return data
}
export const capitalN=385
export const smallW=768,smallH=1024,smallX=-6032
export const basins=[{z:-9520,level:28,year:1974,span:10},{z:10500,level:18,year:1987,span:13}] as const
export const localFilling=(y:number,k:number)=>basins[k].level-basins[k].span*(1-smooth(basins[k].year-.49,basins[k].year+.38,y))
export const side=2049,farSide=1025
export function sample(data:Int16Array,w:number,posX:number,posZ:number){
 const u=clamp(posX,0,w-1.00001),v=clamp(posZ,0,data.length/w-1.00001)
 const x=u|0,z=v|0,k=x+z*w
 return mix(mix(data[k],data[k+1],u-x),mix(data[k+w],data[k+w+1],u-x),v-z)
}
export class Ground {
 far:Int16Array;region:Int16Array;centre:Int16Array
 readonly hydro:Hydrograph
 hillOld:Int16Array;hillCut:Int16Array;hillNow:Int16Array
 inland:{early:Int16Array;late:Int16Array;flood:Int16Array;bed:Uint8Array}[]=[]
 constructor(region:Uint8Array,near:Uint8Array,valley:Uint8Array,capital:Uint8Array,smaller:Uint8Array) {
  const area=smallW*smallH
  if(smaller.length!==area*14)throw Error('Stale district terrain. Refresh the atlas.')
  for(let k=0;k<2;k++){
   const bytes=smaller.subarray(7*k*area,7*(k+1)*area)
   this.inland.push({early:expand(bytes,smallW,area),late:expand(bytes,smallW,area,area),flood:expand(bytes,smallW,area,2*area),bed:bytes.subarray(area*6,area*7)})
  }
  const m=capitalN**2
  this.hillOld=expand(capital,capitalN,m)
  this.hillCut=expand(capital,capitalN,m,m)
  this.hillNow=expand(capital,capitalN,m,m*2)
  const n=farSide*farSide
  this.far=expand(region,farSide,n)
  this.region=expand(region,side,side*side,n)
  this.centre=expand(near,side,side*side)
  this.hydro=new Hydrograph(valley)
 }
 static async load(){return new Ground(...await Promise.all([fetchBytes('terrain.bin.gz'),fetchBytes('centre.bin.gz'),fetchBytes('valley.bin.gz'),fetchBytes('capital.bin.gz'),fetchBytes('district-lakes.bin.gz')]))}
 height(x:number,z:number,y=2026){
  const edge=Math.max(Math.abs(x),Math.abs(z))
  let h=sample(this.region,side,x/24+1024,z/24+1024)*.1-550
  if(edge>22100)h=mix(h,sample(this.far,farSide,x/120+512,z/120+512)*.5-550,smooth(22100,24400,edge))
  if(edge<6144)h=mix(h,sample(this.centre,side,x/6+1024,z/6+1024)*.1-550,1-smooth(5744,6144,edge))
  h+=this.hydro.relief(x,z,y)
  if(x>=smallX&&x<smallX+smallW*4-4){
   const k=z<0?0:1,b=basins[k],v=(z-b.z)/4
   if(v>=0&&v<smallH-1){
    const f=this.inland[k],u=(x-smallX)/4
    h+=mix(sample(f.early,smallW,u,v),sample(f.late,smallW,u,v),smooth(b.year-1.86,b.year-.53,y))*.05
   }
  }
  if(Math.abs(x-144)<576&&Math.abs(z-1290)<576){
   const u=(x-144)/3+192,v=(z-1290)/3+192
   const val=(data:Int16Array)=>sample(data,capitalN,u,v)*.01
   const pre=val(this.hillOld),exc=val(this.hillCut)
   const lowering=smooth(1980.46,1981.86,y)
   // The working bench descends through the hill before the basement cut.
   const now=mix(pre,Math.max(exc,Math.min(pre,61.79-27.05*lowering-h)),lowering>0?1:0)
   const temp=mix(now,exc,smooth(1981.67,1981.86,y))
   h+=mix(temp,val(this.hillNow),smooth(1983.4,1987.96,y))
  }
  return h
 }
}
export type TileRef=[number,number,number,number]
export type Index={size:number;tiles:TileRef[];names:string[]}
export type Ring=[number,number][]
export type InlandWater=[number,...Ring[]]
export type Extra=[string,number,number,Ring]
