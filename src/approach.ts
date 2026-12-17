import type {Ring} from './data'
import {radians,smooth,mix} from './math'
import climbs from './models/approaches.json'
import crossing from './models/coppins.json'
export const alignment=-47.55*radians
export function molongloWorld(u:number,v:number):[number,number]{
 return [-7560+u*Math.cos(alignment)-v*Math.sin(alignment),-1369.5+u*Math.sin(alignment)+v*Math.cos(alignment)]
}
export const oldApproach=crossing.early as Ring
export const newApproach=crossing.late as Ring
export const worksDate=2026.88
// Shared between the raised embankments and the terrain material. The
// buried tail of each ramp is always over asphalt. Contract the east
// branch into the lane that is already present on the municipal sheet.
export const climbsToDeck=climbs.map(({way,points})=>{
 const path:Ring=[points[0].slice() as [number,number]]
 for(let j=1;j<points.length;j++){
  const [x,z]=points[j-1],[x1,z1]=points[j],n=Math.ceil(Math.hypot(x1-x,z1-z)/2)
  for(let k=1;k<=n;k++)path.push([mix(x,x1,k/n),mix(z,z1,k/n)])
 }
 const side=Math.sign(points[0][1]),run=Math.sign(points[0][0])
 const reduce=way===907026971
 const width=(s:number)=>7.48-1.98*smooth(70,182,s)-(reduce?2.05*smooth(249,316,s):0)
 return {way,path,side,run,width}
})

