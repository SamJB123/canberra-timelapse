import * as T from 'three/webgpu'
import {Works,Craft,stone,white,glass,iron,bronze,slate,type V} from './craft'
import {atDate,radians,seed,smooth,clamp,type Point} from '../math'
import {timeAt,yearAt} from '../time'
import {provisional as oldSite,steps,ceremonialEntrance} from './murdoch'
import {apology} from './apology'
import {camps,umbrellaDay,marchPositions} from '../embassyTimeline'
import hill from './hill.json'

export const NAME=atDate(1913,3,12),OLD_OPEN=atDate(1927,5,9),EMBASSY=umbrellaDay,OPEN=atDate(1988,5,9),RETURN=atDate(1993,11,11),APOLOGY=atDate(2008,2,13),WALK=atDate(2026,12,5)
const ivory=0xeee1c4
function panel(text:string,w:number,h:number,c:string,t:string){
 const canvas=document.createElement('canvas')
 canvas.width=736;canvas.height=134
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle=c;ctx.fillRect(0,0,736,134)
 ctx.fillStyle=t
 ctx.font='bold 63px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillText(text,368,71,704)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 const obj=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicNodeMaterial({map:tex,transparent:true}))
 return obj
}
function gathering(w:Works,id:string,x:number,z:number,angle:number,from:number,to:number,n:number,dx:number,dz:number,floor?:number,formal=false){
 const site=w.site(id,x,z,angle,0,3200)
 const rng=seed(Math.round(from*1000+x*19+z*7))
 const palette=formal?[0x363839,0xe3d8bb,0x774e36,0x334152,0x52525b,0x1a2731]:[0x474544,0x9e553c,0x392f31,0x5f7957,0x766c55,0xc9c3a5,0x2b4557,0x4d6e8e,0x9e764d]
 const start=timeAt(from),end=timeAt(to),duration=end-start
 const ramp=Math.min(1.36,duration*.34)
 const lanes=Math.min(12,Math.ceil(n/15))
 const march=id==='july'?marchPositions(n):undefined
 const group=new T.Group()
 site.root.add(group)
 for(let lane=0;lane<lanes;lane++){
  // Each small contingent arrives and leaves separately. Exit along the
  // length of the space, remaining on the deck for the bridge walk.
  const side=lane%2===0?-1:1
  const ahead=rng()*.23,lag=rng()*.33
  const a=start+ramp*ahead,e=end-lag*ramp*.69
  const stagger=rng()
  const walking=id==='walk'
  const row=site.stage(yearAt(a),yearAt(a+ramp*.45),b=>{
   for(let j=lane;j<n;j+=lanes){
    let tx=rng()*.49*dx*side,tz=(rng()-.5)*dz
    if(march){tx=march[j][0];tz=march[j][1]}
    const yaw=angle*radians
    const ex=x+tx*Math.cos(yaw)-tz*Math.sin(yaw),ez=z+tx*Math.sin(yaw)+tz*Math.cos(yaw)
    const h=floor??w.ground.height(ex,ez,from)
    const height=1.49+rng()*.39,c=palette[Math.floor(rng()*palette.length)]
    const shirt=height*.38,trouser=height*.49,body=h+trouser-.036
    const colour=rng()<.5?0x2e3231:0x484339
    const skin=[0xa77452,0xd6a17c,0x855139,0x583e32][Math.floor(rng()*4)]
    const tilt=(rng()-.5)*.33
    for(const leg of [-1,1]){
     const z=tz+leg*tilt
     b.bar([tx+leg*.095,h-.09,z],[tx+leg*.081,body+.14,tz],.145,colour)
     b.box(tx+leg*.095,h-.028,z-.033,.16,.13,.248,0x303332)
     b.bar([tx+leg*.214,body+shirt*.89,tz],[tx+leg*.262,body,tz-leg*tilt],.126,c)
    }
    b.cylinder(tx,body,tz,.197,shirt,c,.223,6)
    b.cylinder(tx,body+shirt-.021,tz,.12,.251,skin,.136,6)
    const hat=formal&&rng()<.65
    b.cylinder(tx,body+shirt+.161,tz,.151,.121,hat?0xd1bc8f:colour,.108,6)
    if(hat)b.cylinder(tx,body+shirt+.15,tz,.227,.038,0xe6d1a6,.226,7)
   }
  },{motion:'appear',down:yearAt(e-ramp*.53),gone:yearAt(e)})
  group.add(row)
  w.moves.push((y,seconds,strict)=>{
   if(!site.root.visible||!row.visible)return
   const t=timeAt(y)
   const retreat=smooth(e-ramp,e,t),approach=1-smooth(a,a+ramp,t)
   const onSteps=id==='transfer-landing'||id==='tribune'
   row.position.x=onSteps||id==='july'?0:(approach+retreat)*(1.05+stagger*1.4)*side
   row.position.z=id==='july'?(retreat+approach)*(stagger+2):walking||onSteps?0:(retreat+approach)*(stagger-.5)*2
   row.position.y=strict?0:.021*Math.sin(seconds*4.1+lane)
   if(!strict){
    const alpha=smooth(a,a+ramp*.66,t)*(1-smooth(e-ramp*.76,e,t))
    const m=row.material as T.Material
    m.opacity=alpha;m.depthWrite=alpha>.78
   }
  })
 }
 return group
}
function tent(b:Craft,x:number,z:number,w:number,d:number,h:number,c:number){
 b.box(x,-.36,z,w,h+.34,d,c)
 b.roof(x,h,z,w+.34,d+.5,1.21,c,false)
 b.box(x,.04,z+d*.5,w*.41,h*.87,.11,0x49392b)
}
function embassy(w:Works){
 const site=w.site('embassy',700.8,525.7)
 const umbrella=site.stage(EMBASSY-.0019,EMBASSY,b=>{
  b.cylinder(0,-.16,0,.031,2.15,iron,.034,8)
  for(let j=0;j<12;j++){
   const p=(t:number):V=>[1.51*Math.sin(t*Math.PI/6),1.86,1.51*Math.cos(t*Math.PI/6)]
   const c=j%2?0xd38646:0xffeab6
   b.face([[0,2.45,0],p(j),p(j+1)],c)
   const a=p(j),v=p(j+1)
   b.face([a,v,[v[0],1.69,v[2]],[a[0],1.69,a[2]]],c)
  }
  b.box(-1.9,0,.66,.07,1.11,.06,0x9a7c55)
  b.box(-.35,0,.66,.07,1.11,.06,0x9a7c55)
  b.box(-1.1,.78,.67,1.78,.44,.066,0xe7d9be)
 },{down:1972.34,gone:1972.4})
 const initial=panel('ABORIGINAL EMBASSY',1.78,.44,'#eee0bd','#161919')
 initial.position.set(-1.1,1,.619)
 initial.rotation.y=Math.PI
 site.root.add(initial)
 w.moves.push(y=>{
  initial.visible=umbrella.visible&&umbrella.scale.y>.8
  initial.material.opacity=smooth(.8,.98,umbrella.scale.y)
  initial.position.y=umbrella.scale.y
  initial.scale.y=umbrella.scale.y
 })
 const shortCamp=(b:Craft)=>{
  tent(b,-2,-3.28,3.6,3.4,1.75,0x8f865a)
  tent(b,3,-2.26,4.1,4.3,1.72,ivory)
  tent(b,-6,-2.19,2.7,3.64,1.58,0xc7a675)
 }
 const largerCamp=(b:Craft)=>{
  tent(b,-3.8,-8.35,4.21,3.6,1.7,0xbca26e)
  tent(b,1.12,-8.31,3.84,3.71,1.64,0xe7d9ba)
  tent(b,7.6,-4.28,3.66,4.1,1.64,0x818467)
 }
 const july20=camps[0][1]
 site.stage(1972.085,1972.139,shortCamp,{down:july20-.003,gone:july20})
 site.stage(1972.147,1972.25,largerCamp,{down:july20-.003,gone:july20})
 for(const v of [1,2,3,4]){
  const [a,z]=camps[v]
  // Day-scale occupations remain selectable in the interactive calendar.
  // Give the 30 July march its own time interval in both films.
  const camp=site.stage(a-(v===4?.032:.00022),a,b=>{
   if(v===4){shortCamp(b);largerCamp(b)}
   else{
    tent(b,-2,-3,3.6,3.4,1.75,0xa19b78)
    if(v!==1)tent(b,3,-2,3.64,3.6,1.52,ivory)
   }
   b.box(-1,0,.45,.09,1.31,.07,iron)
   b.box(1,0,.45,.09,1.31,.07,iron)
   b.box(0,.77,.45,2.38,.57,.09,0xe8ddbe)
  },{down:z-.00006,gone:z,motion:'appear'})
  const sign=panel('ABORIGINAL EMBASSY',2.32,.54,'#e8ddbe','#1e1916')
  sign.position.set(0,1.06,.509);site.root.add(sign)
  w.moves.push(()=>{
   sign.visible=camp.visible
   sign.material.opacity=(camp.material as T.Material).opacity
  })
 }
 const permanent=camps[5][0]
 site.stage(permanent-.02,permanent,b=>{
  tent(b,0,-1,8.2,6,2,0xceba93)
  tent(b,-9.3,-5,6.7,5.4,1.73,0x798157)
  tent(b,7.5,-3,4.1,4,1.75,0xac9263)
  b.box(0,1.7,2.35,8.4,.96,.23,0x492c23)
  b.box(-5.27,0,2,.25,2.5,.27,iron)
  b.cylinder(5.64,0,2,.067,7.8,iron)
  b.box(6.84,7.06,2,2.4,.65,.048,0x191514)
  b.box(6.84,6.41,2,2.4,.65,.048,0xc03b2b)
  b.bar([6.84,7.06,1.946],[6.84,7.06,2.054],.69,0xf1c83f)
 })
 const label=panel('ABORIGINAL EMBASSY',8.35,.91,'#251d1a','#ffde9a')
 label.position.set(0,2.15,2.49);site.root.add(label)
 const back=label.clone()
 back.rotation.y=Math.PI;back.position.z=2.212;site.root.add(back)
 w.moves.push(y=>{label.visible=back.visible=y>=permanent;label.material.opacity=smooth(permanent-.002,permanent,y)})
 gathering(w,'july',691.5,538.1,37.26,camps[2][0],camps[2][1],2000,52,25)
}
function stonework(b:Craft){
 b.cylinder(0,-.4,0,2.71,1.27,0x9a8c78,2.48,6)
 b.cylinder(0,.87,0,2.12,.64,0xd7cbb5,2.12,6)
 for(let j=0;j<6;j++){
  const a=Math.PI*j/3
  b.box(1.41*Math.cos(a),1.48,1.41*Math.sin(a),.88,.57,1.41,0xc6b9a3,a/radians)
 }
}
export function ceremonies(w:Works){
 const [x0,z0,y0]=hill.name
 const naming=w.site('naming',x0,z0,37.26,y0)
 // Approximate 1964 wing centrelines from J7C. Exact opening and removal of
 // individual temporary wings are unknown. These only appear in mixed mode.
 for(const [k,camp] of hill.hostels.entries())for(const [x,z,x1,z1] of camp){
  const a=(x+x1)/2,d=(z+z1)/2
  const l=Math.hypot(x-x1,z-z1)
  const host=w.site(k?'capital-hostel':'hillside',a,d,Math.atan2(z1-z,x1-x)/radians,w.ground.height(a,d,1958),11500)
  const at=k?1948:1952,end=k?1966:1968.98
  host.stage(at-.74,at,b=>{
   b.facade(0,-2.7,0,l,6.1,8.64,1,0xc1b8a3,glass,3.32)
   b.roof(0,3.4,0,l+.82,9.27,1.93,slate,false)
  },{estimate:true,down:end,gone:end+.33})
 }
 naming.stage(NAME-.002,NAME+.002,stonework,{down:1980,gone:1980.65})
 w.site('stones',333.1,1041.3).stage(1987.97,atDate(1988,3,12),stonework)
 naming.stage(NAME-.018,NAME-.003,b=>{
  b.box(0,-.7,-5,13,1.4,6,0x996648)
  for(const s of [-1,1]){
   b.box(s*13,-1,-7,10,1.7,4,ivory)
   b.roof(s*13,3.5,-7,10,5,1.93,ivory)
   for(const k of [-1,1])b.box(s*13+4.8*k,0,-5,.09,3.6,.09,white)
   b.flag(8.4*s,0,-5,9.3,2.2)
  }
  for(const z of [-9.8,-8.8,-7.8])b.box(0,.6,z,12,1.25-(z+10)*.49,1.02,white)
 },{down:NAME+.006,gone:NAME+.017})
 gathering(w,'naming-crowd',x0-8,z0+11,37.26,NAME-.003,NAME+.009,211,37,9,undefined,true)
 const provisional=w.site('pavilion',oldSite.x,oldSite.z,oldSite.yaw,oldSite.y)
 provisional.stage(OLD_OPEN-.024,OLD_OPEN-.003,ceremonialEntrance,{down:OLD_OPEN+.004,gone:OLD_OPEN+.055,motion:'appear'})
 const party=(id:string,dx:number,dz:number,n:number,width:number,depth:number,base?:number)=>{
  const a=oldSite.yaw*radians
  return gathering(w,id,oldSite.x+dx*Math.cos(a)-dz*Math.sin(a),oldSite.z+dx*Math.sin(a)+dz*Math.cos(a),oldSite.yaw,OLD_OPEN-.004,OLD_OPEN+.006,n,width,depth,base,true)
 }
 party('transfer',0,-103,740,123,15.7)
 for(const sign of [-1,1]){
  party('transfer-flank',12.9*sign,-81.61,107,15.2,15.2)
  party('transfer-landing',4.15*sign,-56.48,27,5.12,2.78,oldSite.y+steps.landing+.043)
  for(let j=0;j<6;j++)party('tribune',sign*(24+j*1.08),-76,29,.2,24.6,oldSite.y-1.13+j*.469)
 }
 embassy(w)
 const dismissal=atDate(1975,11,11)
 gathering(w,'dismissal',679.8,586.8,37.26,dismissal-.00037,dismissal+.0036,482,56,18)
 gathering(w,'press',672.1,597.4,37.26,dismissal-.00024,dismissal+.003,74,25,4)
 // Two banks at the sides and one on the far paving. Keep the pool clear.
 for(const [u,v,n,width,depth] of [[-31,-171,190,17,31],[31,-171,190,17,31],[0,-198,328,64,19]]){
  gathering(w,'opening',143.6+u*.796-v*.606,1290.7+u*.606+v*.796,37.26,OPEN-.004,OPEN+.008,n,width,depth,41.02,true)
 }
 gathering(w,'dedication',2386,-1654,37.26,atDate(1941,11,11)-.00045,atDate(1941,11,11)+.00285,280,47,18,undefined,true)
 gathering(w,'remembrance',2384,-1651,37.26,RETURN-.002,RETURN+.003,441,61,16,undefined,true)
 apology(w)
 for(const s of [-1,1]){
  const walk=gathering(w,'walk',-7560,-1369.5,-47.55,WALK-.0006,WALK+.0025,s<0?327:289,170,8.21,-20.051)
  walk.position.z=s*11.11
  w.moves.push((yr)=>{walk.position.x=s*6.2*(smooth(468,472.7,timeAt(yr))-.5)})
 }
}

// A diagram suspended above the land. Kept separate from all as-built surfaces.
export const designStart=atDate(1912,5,23)
export function griffin(w:Works){
 const level=70
 const diagram=w.site('design',0,0,0,level,18200)
 const hill:Point=[144,1291],city:Point=[590,-1602],market:Point=[2647,166]
 const gold=0xffd67c,blue=0x8de3e7
 const circle=(c:Point,r:number,colour:number,b:Craft,start=0,end=Math.PI*2)=>{
  const p=(a:number):V=>[c[0]+r*Math.sin(a),0,c[1]+r*Math.cos(a)]
  const n=Math.ceil((end-start)*13)
  for(let i=0;i<n;i++)b.bar(p(start+(end-start)*i/n),p(start+(end-start)*(i+1)/n),r<200?5:8,colour,true)
 }
 diagram.stage(designStart,1912.57,b=>{
  for(const v of [city,market,hill]){
   for(const r of [94,156,236])circle(v,r,gold,b)
   for(let j=0;j<8;j++){
    const a=(j/4+.043)*Math.PI
    b.bar([v[0],0,v[1]],[v[0]+752*Math.cos(a),0,v[1]+752*Math.sin(a)],5,gold,true)
   }
  }
  for(const [a,d] of [[city,market],[market,hill],[hill,city]])b.bar([a[0],0,a[1]],[d[0],0,d[1]],11,gold,true)
  b.bar([-474,0,2106],[2949,0,-2389],8,gold,true)
  b.bar([-1760,0,-2153],[2610,0,1177],9,blue,true)
  circle([996,-101],552,blue,b,-.26,2.1)
  circle([996,-101],552,blue,b,2.86,5.23)
  for(const p of [[137,-693],[1970,628]] as Point[])circle(p,357,blue,b)
 },{proposal:true,motion:'appear',down:1912.88,gone:1913.098})
 for(const {mesh} of w.list[w.list.length-1].list){
  const mat=new T.MeshBasicNodeMaterial({vertexColors:true,transparent:true,opacity:.86,depthWrite:false})
  mesh.material=mat
  w.moves.push(y=>{
   if(!mesh.visible)return
   mat.depthWrite=false
   mat.opacity*=.89
   mesh.castShadow=false
   mesh.position.y=-(1-mat.opacity)*14
  })
 }
}

