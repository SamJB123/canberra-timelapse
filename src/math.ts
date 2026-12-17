export const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(v,b))
export const mix=(a:number,b:number,f:number)=>a+(b-a)*f
export const smooth=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
export const radians=Math.PI/180
export function seed(n:number){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
export function atDate(y:number,month:number,day=1) {
 const d=Date.UTC(y,0,1)
 return y+(Date.UTC(y,month-1,day)-d)/(Date.UTC(y+1,0,1)-d)
}
export const TODAY=atDate(2026,12,13)
export const VALVES=atDate(1963,9,20)
export const FULL=atDate(1964,4,29)
export function lakeLevel(year:number){
 // Metres relative to 550 m AHD. Approximate the long dry interval, then autumn rain.
 // Approximate stages between known dates. The Black Mountain Rowing Club
 // history reports a gap of about seven feet to full supply in mid-April.
 const stages=[[VALVES,-12],[VALVES+.016,-3.4],[atDate(1964,3,18),-1.72],
  [atDate(1964,4,4),.65],[atDate(1964,4,9),2.48],[atDate(1964,4,16),3.8],
  [atDate(1964,4,22),4.84],[atDate(1964,4,26),5.73],[FULL,5.93]]
 const i=clamp(stages.findLastIndex(r=>r[0]<=year),0,stages.length-2)
 const [a,p]=stages[i],[b,q]=stages[i+1]
 return mix(p,q,clamp((year-a)/(b-a)))
}
export const worksPhase=(x:number,z:number,y:number)=>{
 const a=1960.1+clamp((x+4400)/6500)*.92+.23*Math.sin(z*.004)
 return smooth(a,a+1.68,y)
}
export type Point=[number,number]
export type Pose={x:number,z:number,y:number,range:number,yaw:number,pitch:number}
export function pose(x:number,z:number,y:number,range:number,yaw:number,pitch:number):Pose{return {x,z,y,range,yaw,pitch}}
export const initial=pose(810,86,0,4930,143,16)
