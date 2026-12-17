import {Ground,type Ring} from './data'
import {Batch} from './geometry'
import {chain} from './strokes'
import {molongloWorld,newApproach} from './approach'
import {clamp,mix,smooth} from './math'
export type Deck=[number,number,number,number,Ring]
const slab=[162,158,144] as const,steel=[177,176,164] as const,pavement=[98,98,94] as const
/** The deck ends follow mapped ways. Estimate clearance between their abutments
 * as an arch with even tangents, with explicit substrata and intermediate piers. */
export function roadBridges(ground:Ground,rows:Deck[]){
 const b=new Batch()
 for(const [when,width,foot,,line] of rows){
  const dist=[0]
  for(let i=1;i<line.length;i++)dist.push(dist[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
  const len=dist[dist.length-1]
  if(!len)continue
  const heights=line.map(([x,z])=>ground.height(x,z))
  const a=heights[0]+.61,e=heights[heights.length-1]+.61
  const centre=heights[Math.floor(heights.length*.5)]
  const low=Math.hypot(line[0][0]+7515,line[0][1]+1308)<54
  if(low){causeway(b,ground,when,width,line);continue}
  const lift=clamp((foot?4.4:5.45)-((a+e)*.5-centre),.12,5.54)*smooth(9,57,len)
  const thickness=foot?.37:.9
  let last=-1,prevPier=9
  for(let i=0;i<line.length;i++){
   const [x,z]=line[i],u=dist[i]/len
   const p=line[Math.max(0,i-1)],q=line[Math.min(line.length-1,i+1)]
   const l=Math.hypot(q[0]-p[0],q[1]-p[1])
   if(!l)continue
   const nx=(p[1]-q[1])/l,nz=(q[0]-p[0])/l,w=width*.5
   const y=mix(a,e,u)+lift*Math.sin(u*Math.PI)
   const vert=(k:number,h:number,c:readonly [number,number,number])=>b.vertex(x+nx*k,h,z+nz*k,c,when,h,1,3)
   const j=vert(-w,y-thickness,slab)
   vert(-w,y,slab);vert(-w+.3,y,pavement);vert(w-.3,y,pavement)
   vert(w,y,slab);vert(w,y-thickness,slab)
   vert(-w,y+.72,steel);vert(w,y+.72,steel)
   if(last>=0){
    for(let off=0;off<5;off++)b.quad(last+off,j+off,j+off+1,last+off+1)
    b.quad(last+1,j+1,j+6,last+6)
    b.quad(last+4,j+4,j+7,last+7)
   }
   last=j
   if(dist[i]-prevPier>26&&dist[i]<len-12&&y-heights[i]>2.2){
    const px=vert(-w*.69,y-thickness,slab)
    vert(w*.69,y-thickness,slab);vert(w*.57,heights[i]-1,slab);vert(-w*.57,heights[i]-1,slab)
    b.quad(px,px+1,px+2,px+3);prevPier=dist[i]
   }
  }
 }
 return b.mesh()
}

// Coppins Crossing sits across the water below the new spans. The mapped
// north end falls inside the bank of the reconstructed river. Continue
// the pavement to the actual road instead of stopping at the waterline.
export function causeway(b:Batch,land:Ground,when:number,width:number,line:Ring){
 const start=molongloWorld(-78.4,72.3),last=molongloWorld(-65.9,69.7)
 const way:Ring=[start,molongloWorld(-71,70.2),last,molongloWorld(-60.7,69.8),...line,...newApproach.slice(2,5)]
 const dense:Ring=[start]
 for(let i=1;i<way.length;i++){
  const [ax,az]=way[i-1],[bx,bz]=way[i]
  const count=Math.ceil(Math.hypot(bx-ax,bz-az)/1.55)
  for(let j=1;j<=count;j++)dense.push([mix(ax,bx,j/count),mix(az,bz,j/count)])
 }
 const path=chain(dense,when),len=path.at(-1)!.s
 const edge=(p:[number,number])=>path.find(q=>Math.hypot(q.x-p[0],q.z-p[1])<.012)!.s
 const lo=edge(line[0]),hi=edge(line[line.length-1])
 const level=Math.max(...line.map(q=>land.height(...q)))+1
 let prev=-1,pier=lo+8
 for(const {x,z,dx,dz,s} of path){
  const road=smooth(0,lo,s)*(1-smooth(hi,len,s)),w=mix(3.37,width*.5,road)
  const mixin=smooth(0,14,Math.min(s,len-s))
  const top=(u:number)=>mix(land.height(x+dx*u,z+dz*u)-.33,level+.045*Math.sin(Math.PI*clamp((s-lo)/(hi-lo))),mixin)
  const vert=(u:number,h:number,c:readonly [number,number,number])=>b.vertex(x+dx*u,h,z+dz*u,c,when,h,1,3)
  const deck=(u:number,lift:number,c:readonly [number,number,number])=>vert(u,top(u)+lift,c)
  const base=(u:number)=>s>=lo&&s<=hi?top(u)-.83:Math.min(land.height(x+dx*u,z+dz*u)-.35,top(u)-.83)
  const a=vert(-w,base(-w),slab)
  deck(-w,.18*road,steel);deck(-w+.32,.18*road,steel);deck(-w+.32,0,slab)
  deck(-w+.32,0,pavement);deck(w-.32,0,pavement)
  deck(w-.32,0,slab);deck(w-.32,.18*road,steel);deck(w,.18*road,steel)
  vert(w,base(w),slab)
  for(const m of [-w+.73,0,w-.73]){
   deck(m-.071,.024,steel);deck(m+.071,.024,steel)
  }
  if(prev>=0){
   for(const o of [0,1,2,4,6,7,8,10,12,14]){
    if(o===12&&s%10.2>3.1)continue
    b.quad(prev+o,a+o,a+o+1,prev+o+1)
   }
  }
  if(prev>=0)b.quad(prev,a,a+9,prev+9)
  if(s>=pier&&s<hi-3){
   const span=w-.57
   const h=level-.76
   const bottom=Math.min(land.height(x,z)-1.5,level-1.3)
   const ix=b.xyz.length/3
   for(const a of [-.63,.63]){
    for(const [k,y] of [[-span,bottom],[-span,h],[span,h],[span,bottom]]){
     b.vertex(x+k*dx-a*dz,y,z+k*dz+a*dx,[146,143,130],when,y,1,3)
    }
   }
   b.quad(ix,ix+1,ix+2,ix+3)
   b.quad(ix+4,ix+5,ix+6,ix+7)
   b.quad(ix,ix+4,ix+5,ix+1)
   b.quad(ix+2,ix+6,ix+7,ix+3)
   pier+=9.5
  }
  prev=a
 }
}
