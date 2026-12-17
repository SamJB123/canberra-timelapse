import {radians,seed,type Point} from '../math'
export type Estate={x:number;z:number;turn:number;from:number;until:number;fields:Point[][];yards:Point[][];drives:Point[][]}
// One local layout for fences, paths and bounded animal movements. These
// are illustrative working paddocks, not historical cadastral boundaries.
export const duntroon:Estate={
 x:3724.4,z:396.2,turn:58.47,from:1826,until:1908,
 fields:[
  [[-54,-3],[-15.4,-3],[-15.4,24.4],[-53,24.4]],
  [[14,23],[63,23],[67,69],[9,73]]
 ],
 yards:[
  [[-53.98,-3],[-55,-29],[-42,-41],[-8,-41],[-8,-21]],
  [[19.4,8.5],[19.4,-27],[38,-27],[38,8.5],[23,8.5]]
 ],
 drives:[[[-24,44],[-12,37],[-6,32],[2,16],[8,12],[24,12],[45,13],[71,10]]]
}
export const canberry:Estate={
 x:-487,z:-891,turn:-14,from:1824.4,until:1886,
 fields:[
  [[-124,-47],[-42,-43],[-29,-30],[-29,3.5],[-53,10],[-81,26],[-128,12]]
 ],
 yards:[
  [[-21,-6],[-21,-25],[19,-25],[19,-6],[-17,-6]],
  [[-5,8],[-3,20],[22,19],[32,9]]
 ],
 drives:[
  [[54.3,-11],[34,3],[12,4],[0,4.5],[-23,8],[-40,12],[-63,27],[-79,43]],
  [[-140,-77],[-36,-55],[15,-50],[55,-21],[51,35],[75,53]]
 ]
}
export function worldPoint(estate:Estate,p:Point):Point{
 const a=estate.turn*radians,c=Math.cos(a),s=Math.sin(a)
 return [estate.x+c*p[0]-s*p[1],estate.z+s*p[0]+c*p[1]]
}
export function insideField(points:Point[],x:number,z:number,margin=0){
 let inside=false
 for(let i=0;i<points.length;i++){
  const [a,b]=points[i],[u,v]=points[(i+1)%points.length]
  if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)inside=!inside
  const projection=Math.max(0,Math.min(1,((x-a)*(u-a)+(z-b)*(v-b))/((u-a)**2+(v-b)**2)))
  if((x-a-projection*(u-a))**2+(z-b-projection*(v-b))**2<margin**2)return false
 }
 return inside
}
export function herd(e:Estate,n:number,count:number){
 const rnd=seed(Math.round(e.x*20+27*n)),field=e.fields[n],result:Point[]=[]
 const tx=field.map(p=>p[0]),tz=field.map(p=>p[1])
 const a=Math.min(...tx),b=Math.min(...tz),w=Math.max(...tx)-a,d=Math.max(...tz)-b
 for(let k=0;result.length<count&&k<50000;k++){
  const x=a+w*(rnd()*.71+rnd()*.29),z=b+d*(rnd()*.71+rnd()*.29)
  if(!insideField(field,x,z,2.26))continue
  if(result.some(([u,v])=>Math.hypot(x-u,z-v)<2.28))continue
  result.push([x,z])
 }
 if(result.length!==count)throw Error('Grazing layout')
 return result
}

// Long-distance tracks terminate at the farm drives. In particular the
// 1833 alignment must terminate outside the western enclosure.
export const accessTracks:Point[][]=[
 [[3130,-521],[3649,288],...([[-92,20],[-70,32],[-52,39],[-24,44]] as Point[]).map(p=>worldPoint(duntroon,p))],
 [worldPoint(duntroon,[71,10]),worldPoint(duntroon,[98,-7]),[4330,728]],
 [worldPoint(canberry,[54.3,-11]),[-285,-1018]]
]
