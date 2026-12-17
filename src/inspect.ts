import * as T from 'three/webgpu'
import {PICK_FIELDS,type BuildingInfo} from './geometry'
import {smooth} from './math'

export type Housing={blocks:T.Mesh;pick:Float32Array}
const word=(n:number)=>n.toString(16).padStart(6,'0')
export const buildingID=(tile:string,data:Float32Array,i:number)=>tile+'~'+word(data[i+11])+word(data[i+12])
export function record(tile:string,data:Float32Array,i:number):BuildingInfo {
 return {id:buildingID(tile,data,i),x:data[i],z:data[i+1],y:data[i+2],radius:data[i+3],nameID:data[i+4],
  flags:data[i+5],year:Math.round(data[i+6]*10)/10,height:Math.round(data[i+7]*10)/10}
}
// Keep in step with cityMaterial. Estimated layers are hidden for strict
// historical dates. A destroyed volume has no selectable ghost outline.
export function heightFraction(when:number,flags:number,year:number,strict=false){
 if(strict)return +(year>=Math.max(2026.75,when))
 const scar=flags&32?smooth(2003.046,2003.06,year)*(1-smooth(2004,2007,year)):0
 return (1-scar)*smooth(when-1.55,when,year)
}
export function lookup(tiles:Map<string,Housing>,id:string,dates:number[],strict:boolean){
 const tile=id.split('~')[0]
 const data=tiles.get(tile)?.pick
 if(!data)return
 for(let i=0;i<data.length;i+=PICK_FIELDS){
  if(buildingID(tile,data,i)===id&&dates.some(y=>heightFraction(data[i+6],data[i+5],y,strict)>=.001))return record(tile,data,i)
 }
}
export function hitTest(tiles:Map<string,Housing>,ray:T.Ray,year:number,strict:boolean,limit:number){
 if(year<(strict?2026.75:1824))return
 let info:BuildingInfo|undefined
 const region=new T.Box3(),a=new T.Vector3(),b=a.clone(),c=a.clone(),p=a.clone()
 const d=ray.direction
 for(const [tile,t] of tiles){
  const data=t.pick,g=t.blocks.geometry
  if(!data.length||!g.boundingSphere||!ray.intersectsSphere(g.boundingSphere))continue
  const pos=g.getAttribute('position').array,kinds=g.getAttribute('pigment').array
  const index=g.index!.array
  for(let i=0;i<data.length;i+=PICK_FIELDS){
   const x=data[i],z=data[i+1],base=data[i+2]-data[i+7]
   const dx=data[i+9]+.01,dz=data[i+10]+.01
   const f=heightFraction(data[i+6],data[i+5],year,strict)
   if(f<.001)continue
   region.min.set(x-dx,base-68,z-dz);region.max.set(x+dx,base+data[i+7]*f+.01,z+dz)
   if(!ray.intersectsBox(region))continue
   // Test the actual roofs and walls. Courtyards are holes. Shadow
   // quads in the same batch never count as part of the structure.
   const move=(p:T.Vector3,v:number)=>{
    const y=pos[v*3+1]
    p.set(pos[v*3],y-Math.max(0,y-base)*(1-f),pos[v*3+2])
   }
   const stop=data[i+PICK_FIELDS+8]??index.length
   for(let j=data[i+8];j<stop;j+=3){
    if(kinds[4*index[j]+3]%10===2)continue
    move(a,index[j]);move(b,index[j+1]);move(c,index[j+2])
    if(!ray.intersectTriangle(a,b,c,false,p))continue
    const dist=p.sub(ray.origin).dot(d)
    if(dist>0&&dist<limit){limit=dist;info=record(tile,data,i)}
   }
  }
 }
 return info
}
