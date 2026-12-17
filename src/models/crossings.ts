import {type Craft,type Works,type V,stone,white,iron} from './craft'
import {atDate,radians,smooth,clamp,mix} from '../math'
import cab from './commonwealth.json'
import {climbsToDeck,molongloWorld,worksDate} from '../approach'
import {chain} from '../strokes'
import type {Ground} from '../data'

const paving=0x696966,silver=0xb2b9b9,cement=0xd3cfc1
export function surveyedHeight(x:number,z:number){
 const u=x/160,[a,b,c,d,e,f]=cab.coefficients
 return a+u*(b+u*(c+u*(d+e*u))+f*z/18)
}
export const kingsSpans=[32,38,42,47,42,38,32]
/** Distinct profiles, span arrangements and deck cross-sections. The rail
 * incorporates the lighting. The granite pylons mark Commonwealth only. */
export function lakeCrossing(w:Works,common:boolean){
 const [x,z,angle]=common?[403,-389,-81.36]:[1653.9,611.7,-24.19]
 const spans=common?cab.spans:kingsSpans
 const L=spans.reduce((a,b)=>a+b,0)
 const mid=common?5.18:0
 const start=mid-L/2
 const begin=common?1961.5:1960.27,open=common?1963.84:atDate(1962,3,10)
 const height=common?surveyedHeight:(u:number,_z:number)=>14.46-2.22*(u/135.5)**2
 const width=common?14:10.8,asphalt=common?11.28:7.48
 const track=(s:number)=>common?(s>0?11.54:-10.86):(s>0?11.04:-11.49)
 const {stage}=w.site(common?'commonwealth':'kings',x,z,angle,0)
 let a=start
 for(let k=0;k<=spans.length;k++){
  const end=k===0||k===spans.length
  const h=begin+.036*k
  stage(h,h+.46,b=>{
   for(const s of [-1,1]){
    const v=track(s),y=height(a,v)+7.5
    const size=width*.7
    b.box(a,0,v,6.64,2.12,size+3,0x999382)
    b.box(a,1.95,v,end?3.29:2.17,y-5.17,size,cement)
    b.box(a,y-3.28,v,2.72,1.19,width*.79,0xb4afa2)
    for(const e of [-1,1]){
     b.box(a,y-2.19,v+e*width*.267,1.4,.46,2.43,iron)
     b.box(a,2.15,v+e*size*.47,2.41,y-5.41,.67,stone)
    }
   }
  },{base:-7.5})
  if(k===spans.length)break
  const length=spans[k],u=a+length/2,interval=(open-begin-.78)/spans.length
  const deck=stage(begin+.51+k*interval,begin+.73+(k+1)*interval,b=>{
   for(const s of [-1,1]){
    const v=track(s),outside=v+s*(width*.5-.12),inside=v-s*(width*.5-.12)
    const centre=v-s*(common?.63:.71)
    const n=Math.ceil(length/4)
    for(let j=0;j<n;j++){
     const dx=length/n,px=a+dx*(j+.5)
     b.box(px,-.64,v,dx,.48,width,cement)
     b.box(px,-.19,centre,dx,.19,asphalt,paving)
     const outer=common?1.99:2.37,inner=width-outer-asphalt
     b.box(px,-.204,v+s*(width-outer)/2,dx,.35,outer,0xb7b4ac)
     b.box(px,-.208,v-s*(width-inner)/2,dx,.342,inner,0xb0aba2)
     if(common)b.box(px,-1.99,v,dx,1.39,width-2.27,0xc5bfac)
     else for(let g=0;g<4;g++){
      const d=(g-1.5)*2.54
      b.box(px,-2.09,v+d,dx,1.48,.58,0xc0bba9)
      b.box(px,-2.14,v+d,dx,.27,1.33,0xafa999)
     }
     for(const r of [inside,outside]){
      b.box(px,.13,r,dx,.16,.23,concreteEdge)
      b.box(px,1.04,r,dx,.18,.18,silver)
      b.box(px,.92,r,dx,.11,.134,0x676e69)
      b.box(px,.55,r,dx,.065,.074,silver)
      for(const off of [-.25,.25])b.box(px+dx*off,.23,r,.092,.83,.098,iron)
     }
     for(const r of [-1,1])b.box(px,.008,centre+r*(asphalt*.5-.29),dx,.014,.111,0xd8d3bf)
    }
    const lanes=common?3:2
    for(let m=1;m<lanes;m++)for(let j=0;j<Math.round(length/10);j++){
     const px=a+(j+.5)*length/Math.round(length/10)
     b.box(px,.008,centre+asphalt*(m/lanes-.5),3,.013,.134,white)
    }
    b.box(a+.07,-.011,centre,.126,.036,asphalt-.1,0x454641)
   }
  },{motion:'length',pivot:a})
  // Warp the continuous cross sections to the KBM fit. Abutting panels
  // evaluate the very same function at their shared edge.
  const p=deck.geometry.getAttribute('position')
  for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+height(p.getX(i),p.getZ(i))-.14)
  a+=length
 }
 const cs=Math.cos(angle*radians),sn=Math.sin(angle*radians)
 const ground=(u:number,v:number)=>w.ground.height(x+u*cs-v*sn,z+u*sn+v*cs,2026)
 for(const sign of [-1,1]){
  const u=mid+sign*L/2
  stage(begin+.51,open,b=>{
   for(const s of [-1,1]){
    const v=track(s),deck=height(u,v)-.14
    const run=common?(sign<0?104:77):57
    const pos=(d:number,offset:number,h=0):V=>{
     const t=d/run,x1=u+sign*d
     const w=width*.5-(width*.5-asphalt*.5)*smooth(0,.75,t)
     const z1=v+s*offset*w
     const near=height(u,z1)-.14
     const slope=near+(ground(u+sign*run,z1)+.09-near)*t
     const land=ground(x1,z1)
     const y=Math.max(land+.073,slope)
     return [x1,mix(y,land-.079,smooth(.87,1,t))+h,z1]
    }
    for(let i=0;i<18;i++){
     const d=run*i/18,e=run*(i+1)/18
     for(const [lo,hi] of [[-1,0],[0,1]]){
      b.face([pos(d,lo),pos(d,hi),pos(e,hi),pos(e,lo)],paving)
     }
     for(const k of [-1,1]){
      const left=pos(d,k),right=pos(e,k)
      b.face([left,right,[right[0],ground(right[0],right[2])-1.5,right[2]],[left[0],ground(left[0],left[2])-1.5,left[2]]],0xb7af9a)
      if(i<9)b.bar(pos(d,k,.16),pos(e,k,.16),.28,stone,true)
      if(i<15)b.bar(pos(d,k*.91,.029),pos(e,k*.91,.029),.091,0xcdc9b6,true)
     }
     const lanes=common?3:2
     if(i%2===0&&i<16)for(let j=1;j<lanes;j++){
      const m=j/lanes*2-1
      b.bar(pos(d,m,.029),pos(d+2.8,m,.029),.121,white,true)
     }
    }
    b.box(u+sign*.26,-5.7,v,1.24,deck+5.42,width,stone)
   }
  },{motion:'appear'})
  if(common)stage(1962.62,1963.76,b=>{
   for(const s of [-1,1]){
    const v=track(s)+s*(width*.5+1.89)
    const block=0xc9c3b2
    b.box(u,-.26,v,6.28,3.4,5.9,0xaea68e)
    b.box(u,2.68,v,5.07,16.79,4.18,block)
    for(const q of [-1,1]){
     b.box(u+q*2.44,2.72,v,.72,16.91,4.37,0xbbb5a7)
     b.box(u+q*2.84,4.58,v,.12,13.65,2.21,0xb5b19f)
    }
    b.box(u,19.47,v,5.78,.47,4.62,0xdad4be)
    b.box(u,19.93,v,5.52,.17,4.46,stone)
    b.box(u,8.11,v-s*2.84,6.04,1.07,2.8,cement)
   }
  },{base:5.5})
 }
}
const concreteEdge=0xb7b29e

// The four recorded OSM construction ways lead all the way out to the
// street grid. Bank the road into the terrain instead of stopping short
// or extrapolating a single grade through a ridge.
export function gradedApproaches(land:Ground){
 const ground=(u:number,v:number)=>land.height(...molongloWorld(u,v),2026.95)+20.6
 return climbsToDeck.map(({path,side,run,width,way})=>{
  const line=chain(path,worksDate).filter(q=>q.s<=216)
  const at=(i:number,m:number)=>{
   const {x,z,dx,dz,s}=line[i],f=smooth(0,27,s)
   return [x+dx*m*run*f,z+mix(m,dz*m*run,f)] as const
  }
  // Use the transverse high point, not just the road centre. The road
  // has a small crown. The grading envelope looks ahead into each crest.
  const limit=line.map(({s},i)=>Math.max(...[-1,-.5,0,.5,1].map(f=>ground(...at(i,f*width(s)))))+.48)
  const grades=line.map(({s},i)=>{
   let h=.5+Math.min(s,run<0?150:76)*(run<0?.042:.073)
   for(let j=0;j<line.length;j++)h=Math.max(h,limit[j]-.082*Math.abs(s-line[j].s))
   return h
  })
  const fitted=grades.map((h,i)=>{
   let sum=0
   for(let j=-5;j<=5;j++)sum+=grades[clamp(i+j,0,grades.length-1)]/11
   return Math.max(limit[i],mix(.5,sum,smooth(0,12,line[i].s)))
  })
  const point=(i:number,m:number,h=0):V=>{
   const [x,z]=at(i,m),s=line[i].s
   const crown=(1-Math.abs(m)/width(s))*.09*smooth(0,20,s)
   const top=mix(fitted[i]+crown,ground(x,z)-.8,smooth(162,211,s))
   return [x,top+h,z]
  }
  return {line,point,side,run,width,ground,way}
 })
}
export function molonglo(w:Works){
 const {stage}=w.site('molonglo-bridge',-7560,-1369.5,-47.55,-20.6)
 stage(2024.16,2025.64,b=>{
  for(const x of [-40,40])for(const s of [-1,1]){
   for(const offset of [-3.48,3.48]){
    const z=s*13.07+offset
    b.box(x,-27,z,4.46,3.52,5.36,cement)
    b.box(x,-24,z,2.84,21.4,3.23,0x844631)
    for(const side of [-1,1])b.box(x+1.42*side,-23.91,z,.17,21.3,2.85,0x9b5537)
   }
   b.box(x,-4.21,s*13.07,4.18,1.08,12.6,0x804733)
  }
  for(const s of [-1,1])b.box(s*100,-14,0,2.67,13.73,41.41,0xafa692)
 },{base:0})
 for(const s of [-1,1]){
  const v=s*13.07
  for(const [i,[lo,hi]] of [[-100,-40],[40,100],[-40,40]].entries()){
   stage(2025.1+i*.21,2025.54+i*.18,b=>{
    const depth=(x:number)=>2.26+1.54*Math.max(0,1-Math.abs(Math.abs(x)-40)/26)**2
    for(const z of [v-3.48,v+3.48])for(let j=lo;j<hi;j+=4){
     const a=depth(j),c=depth(j+4)
     for(const side of [-1,1]){
      b.face([[j,-a,z+side*1.27],[j+4,-c,z+side*1.27],[j+4,-.03,z+side*2.03],[j,-.03,z+side*2.03]],0x9b4f32)
     }
     b.face([[j,-a,z-1.27],[j+4,-c,z-1.27],[j+4,-c,z+1.27],[j,-a,z+1.27]],0x81402a)
     b.box(j+2,-.29,z,4,.37,4.44,0x995031)
    }
   },{motion:'length',pivot:i===1?hi:lo})
  }
  stage(2025.76,2026.81,b=>{
   b.box(0,-.31,v,200,.69,15.35,cement)
   b.box(0,.365,v-s*2.04,200,.135,10.37,0x646461)
   b.box(0,.37,v+s*5.55,200,.24,3.5,0xcabdae)
   for(const r of [-7.53,3.51])b.box(0,.4,v+s*r,200,1.09,.42,stone)
   for(let j=-99;j<100;j+=2)b.box(j,.59,v+s*7.48,.124,1.27,.14,iron)
   for(const h of [1,1.42,1.82])b.box(0,h,v+s*7.48,200,.066,.09,silver)
   for(let x=-96;x<100;x+=9)b.box(x,.506,v-s*2.17,2.97,.016,.145,white)
   for(const k of [-5.82,1.33])b.box(0,.51,v+s*k,200,.012,.15,0xfaf2d9)
   for(let k=-3;k<=3;k++){
    const x=k*29
    b.cylinder(x,1.42,v-s*7.49,.134,9.14,steelPost,.087,10)
    b.bar([x,10.51,v-s*7.48],[x,11.27,v-s*5.27],.105,steelPost)
    b.box(x,11.18,v-s*4.86,.46,.13,.96,steelPost)
   }
   for(const x of [-96,96])for(let k=-3;k<=3;k++){
    b.box(x,.51,v-s*2.19+k*1.28,.44,.69,1.24,k%2?0xf2a342:0xe2dfce)
   }
  },{motion:'length',pivot:-100})
 }
 for(const {line,point,side,width,ground} of gradedApproaches(w.ground)){
  stage(2025.28,worksDate,b=>{
   for(let k=1;k<line.length;k++){
    const p=line[k-1],q=line[k]
    const w0=width(p.s),w1=width(q.s)
    const verge=(s:number)=>side*(3.51+1.3*smooth(86,154,s))
    for(const e of [-1,1]){
     const a=point(k-1,e*w0),c=point(k,e*w1)
     const inner=(i:number)=>point(i,e===side?verge(line[i].s):0)
     b.face([a,c,inner(k),inner(k-1)],e===side&&p.s<124?0xc5b8a5:0x696965)
     if(e===side)b.face([inner(k-1),inner(k),point(k,0),point(k-1,0)],0x696965)
     const margin=(i:number,at:V):V=>{
      const drop=Math.max(0,at[1]-ground(at[0],at[2]))
      const m=point(i,e*(width(line[i].s)+1.2+Math.min(e===side?13:4.25,drop*1.26)))
      return [m[0],ground(m[0],m[2])-.62,m[2]]
     }
     b.face([a,c,margin(k,c),margin(k-1,a)],p.s<130?0xa98c64:0xa19466)
    }
    if(q.s<=164){
     const stripe=(i:number,m:number)=>point(i,m,.036)
     const mid=(s:number)=>-side*2.17*(1-smooth(65,144,s))
     const linework=(u:number,v:number,w:number)=>{
      b.face([stripe(k-1,u-w),stripe(k,v-w),stripe(k,v+w),stripe(k-1,u+w)],0xe1dac4)
     }
     if(Math.floor(p.s/2)%5<2)linework(mid(p.s),mid(q.s),.073)
     for(const e of [-1,1])linework(mid(p.s)+e*mix(3.58,4.58,smooth(85,160,p.s)),mid(q.s)+e*mix(3.58,4.58,smooth(85,160,q.s)),.071)
     if(p.s<122){
      for(const i of [-1,1]){
       const edge=(j:number):V=>point(j,i===side?verge(line[j].s):i*(width(line[j].s)-.29),.38)
       b.bar(edge(k-1),edge(k),.76,0xc7c0ac,true)
      }
     }
    }
   }
  },{motion:'appear'})
 }
}
const steelPost=0x696f6e
