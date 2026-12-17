import {bedLength,bedWidth,onParade,paradeBeds} from '../anzac'
import {seed} from '../math'
import type {Craft,Works,V} from './craft'

// The rims follow the grade along each bed. A short skirt goes below
// the terrain so a change of terrain detail cannot open a gap.
export function hebeBeds(b:Craft,w:Works){
 const rand=seed(19650425)
 const leaves=[0x737e42,0x738747,0x879145,0x81954b,0x5d773c,0x566c42]
 for(const {d,off} of paradeBeds){
  const a=bedLength/2,h=bedWidth/2,lip=.34
  const point=(u:number,v:number,dy:number):V=>{
   const [x,z]=onParade(d+u,off+v)
   return [x,w.ground.height(x,z)+dy,z]
  }
  const top=.49,wall=0xc8b99e,cap=0xf0e3cb
  // Short sides, inner reveals and the two long edges share vertices.
  const corners=[[-a,-h],[a,-h],[a,h],[-a,h]]
  for(let k=0;k<4;k++){
   const [u,v]=corners[k],[endU,endV]=corners[(k+1)%4]
   const n=k%2?1:12
   const edge=(j:number,inset:number,dy:number)=>
    point((u+(endU-u)*j/n)*(1-inset/a),(v+(endV-v)*j/n)*(1-inset/h),dy)
   for(let j=0;j<n;j++){
    const p=edge(j,0,top),q=edge(j+1,0,top)
    const l=edge(j,lip,top),r=edge(j+1,lip,top)
    b.face([p,edge(j,0,-.55),edge(j+1,0,-.55),q],wall)
    b.face([p,q,r,l],cap)
    b.face([l,r,edge(j+1,lip,top-.11),edge(j,lip,top-.11)],wall)
   }
  }
  const soil=(j:number,sign:number)=>point((a-lip)*(j/6-1),sign*(h-lip),top-.11)
  for(let j=0;j<12;j++)b.face([soil(j,-1),soil(j+1,-1),soil(j+1,1),soil(j,1)],0x625338)
  // Three groups of taller Hebes surrounded by a lower planting.
  for(let row=0;row<4;row++)for(let i=0;i<18;i++){
   const u=(i-8.5)*1.299+(rand()-.5)*.12,v=(row-1.5)*1.32+(rand()-.5)*.12
   const tall=(row===1||row===2)&&i%6>0&&i%6<5
   const height=(tall?.58:.36)+rand()*.14
   const [x,y,z]=point(u,v,top+.06)
   b.shrub(x,y,z,.69+rand()*.09,height,.69+rand()*.08,leaves[(tall?3:0)+Math.floor(rand()*3)])
  }
 }
}
