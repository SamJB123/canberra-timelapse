import {atDate,seed} from './math'

// Periods on the original Parliament House lawns only. A gap records a
// change of site or form, not an end to the Embassy or the movement.
export const umbrellaDay=atDate(1972,1,26)
export const camps=[
 [umbrellaDay,atDate(1972,7,20)],
 [atDate(1972,7,23),atDate(1972,7,24)],
 [atDate(1972,7,30),atDate(1972,7,31)],
 [atDate(1972,9,12),atDate(1972,9,13)],
 [atDate(1973,10,17),atDate(1975,2,13)],
 [atDate(1992,1,26),Infinity]
] as const
export const embassyOnLawns=(year:number)=>camps.some(([from,until])=>year>=from&&year<until)


/** Distribute the march across the open lawn facing the original camp.
 * Spacing, group sizes and the start of the gaps are interpretive. */
export function marchPositions(count=2000){
 const next=seed(30071972),positions:[number,number][]=[],cells=new Map<number,number[]>()
 for(let i=0;i<100000&&positions.length<count;i++){
  const x=(next()-.5)*79,z=next()*35-13.55
  const u=x+.25*z+1.5*Math.cos(.72*z),d=z+.16*x+1.1*Math.sin(.33*x)
  const range=Math.hypot(u/37,d/18)
  if(z>19.4||range>.91+.13*next()||z< -13.21+1.3*Math.sin(x*.35))continue
  if(next()>(1.05-.48*range-.23*Math.cos(x*.58+z*.38)-.27*Math.sin(z*.71-x*.34)))continue
  const cell=Math.floor(x)+Math.floor(z)*128
  let clear=true
  for(let k=-1;k<=1&&clear;k++)for(let j=-1;j<=1&&clear;j++){
   const others=cells.get(cell+j+k*128)
   if(!others)continue
   for(const idx of others){
    const [a,b]=positions[idx]
    if((a-x)**2+(b-z)**2<.566**2){clear=false;break}
   }
  }
  if(!clear)continue
  if(!cells.has(cell))cells.set(cell,[])
  cells.get(cell)!.push(positions.length);positions.push([x,z])
 }
 if(positions.length!==count)throw Error('Incomplete march distribution '+positions.length)
 return positions
}
