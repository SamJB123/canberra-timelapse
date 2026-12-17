import { railway } from './railway'
import * as T from 'three/webgpu'
import {Works,Craft,stone,white,glass,iron,slate,type V} from './craft'
import {atDate,seed,radians,smooth,mix,clamp} from '../math'
import {path,cottage} from './early'

export const SAIL=atDate(1964,10,17),HUNDRED=atDate(2013,3,11),BALLOON=atDate(2026,3,14),TRAM=atDate(2019,4,20)
const ochre=0xe2a343,steel=0x636563
function towerCrane(w:Works,x:number,z:number,height:number,begin:number,end:number,angle:number){
 const s=w.site('plant',x,z,angle,w.ground.height(x,z,begin),4900)
 const finish={down:end-.18,gone:end,estimate:true}
 const base=s.stage(begin,begin+.26,b=>{
  for(const a of [-1,1])for(const c of [-1,1]){
   b.box(a*.86,-3,c*.86,.19,height+3,.19,ochre)
   b.box(a*1.14,-.84,c*1.14,2.1,2.1,2.1,0x928972)
  }
  for(let y=0;y<height-3;y+=3)for(const a of [-1,1]){
   const u=.86*(y%6?-1:1)
   b.bar([u,y,a*.86],[-u,y+3,a*.86],.13,ochre)
   b.bar([a*.86,y,u],[a*.86,y+3,-u],.13,ochre)
  }
 },finish)
 const arm=s.stage(begin+.12,begin+.42,b=>{
  b.cylinder(0,-.2,0,1.71,2.82,ochre)
  b.box(1,1,-1.65,2.5,2.61,1.58,glass)
  b.box(-10.65,1.76,0,3.26,3.42,2.42,0x9c9787)
  b.box(0,1.91,0,1.36,7,1.36,ochre)
  for(const a of [-1,1]){
   b.box(height*.4-5.78,2,a*.71,height*.8+12.35,.27,.23,ochre)
   b.box(height*.4-5.78,3.55,a*.71,height*.8+12.35,.22,.23,ochre)
   b.bar([0,9,0],[height*.69,3.35,a*.72],.09,steel)
   b.bar([0,9,0],[-11,3.35,a*.72],.09,steel)
   for(let j=-11;j<height*.8-1;j+=2.3)b.bar([j,2,a*.7],[j+2.2,3.55,a*.7],.14,ochre)
  }
 },finish)
 const cable=s.stage(begin+.24,begin+.47,b=>{
  b.box(0,-height*.41,0,.105,height*.41,.1,iron)
  b.box(0,-height*.41-.89,0,3.26,.92,2.1,stone)
 },finish)
 w.moves.push((yr,seconds,strict)=>{
  if(!s.root.visible||!base.visible||strict)return
  const t=seconds*.33+angle
  const spin=Math.sin(t*.57)*1.38
  arm.rotation.y=spin
  arm.position.y=height*base.scale.y
  cable.rotation.y=spin
  const d=height*(.47+.21*Math.sin(t+.42))
  cable.position.set(Math.cos(spin)*d,arm.position.y+2.17,-Math.sin(spin)*d)
  cable.scale.y=arm.scale.y*(.65+.3*Math.cos(t*2.23))
 })
}
import {earthmover} from './excavation'
export function construction(w:Works){
 for(const v of [
  [-4582,297,38,1960.68,1963.68,18],[-4642,210,31,1960.95,1963.58,134],
  [1674,583,39,1960.3,1962.14,136],[384,-463,39,1961.67,1963.85,171],
  [587,37,43,1964.18,1968.25,48],[1164,330,59,1976.17,1980.29,154],
  [40,1305,52,1982.17,1987.65,13],[255,1261,51,1981.94,1987.74,77],
  [219,1412,48,1982.76,1987.25,182],[72,1160,47,1983.3,1987.96,103],
  [-125,-361,39,1998.66,2000.9,65],[2467,-1773,48,2022,2025.69,110]
 ] as const)towerCrane(w,v[0],v[1],v[2],v[3],v[4],v[5])
 for(const [x,z,angle] of [[952,-159,21],[915,-122,19],[971,-109,27],[1044,-116,-28],[833,-241,11],[542,-356,63],[1491,212,39],[-1164,-431,18],[-1495,-711,18],[-4630,204,32],[-4570,266,34]])earthmover(w,x,z,angle,1960.3,1963.56)
 for(const [x,z,rot] of [[173,1279,45],[225,1307,5],[140,1351,126],[82,1355,36]])earthmover(w,x,z,rot,1980.64,1982.59)
 const at=w.site('russell',2647.4,166.4,37.26)
 at.stage(1953,1954.14,b=>{
  b.box(0,-2,0,16,3.64,16,stone)
  b.box(0,1.59,0,7.41,4.93,7.41,0x8f928b)
  b.cylinder(0,6,0,3.31,65,0xd0d4d1,2.33,8)
  b.sphere(0,71,0,2.71,2.71,2.71,0xa7ada6)
  b.cylinder(0,72,0,1,4.1,iron,.78,10)
  for(const sign of [-1,1])b.face([[0,73,0],[3.61*sign,78.95,0],[sign,78.36,0],[0,76.39,0]],0x777e73)
 })
 railway(w)
}
function train(w:Works,s:number){
 const group=w.site('tram-'+s,660,-2056,98.65,18,6400)
 group.stage(TRAM-.0004,TRAM,b=>{
  for(let j=-2;j<=2;j++){
   const x=j*6.55
   b.box(x,.18,0,6.63,1.65,2.56,0x9f2736)
   b.box(x,1.57,0,6.44,1.42,2.61,0x223842)
   b.box(x,2.97,0,6.55,.36,2.64,0xb42d3a)
   b.box(x,3.39,0,5.92,.26,1.99,0xbeb8aa)
   for(const k of [-1,1]){
    b.box(x,.33,k*1.31,1.16,2.68,.05,0x233539)
    b.box(x,1.29,k*1.35,.08,1.72,.08,white)
    b.box(x+.71,1.5,k*1.32,.14,1.53,.06,white)
    b.box(x-.71,1.5,k*1.32,.14,1.53,.06,white)
    b.box(x-2.1,1.44,k*1.31,.14,1.62,.05,0x497989)
    b.box(x+2.1,1.44,k*1.31,.14,1.62,.05,0x497989)
   }
  }
  for(const k of [-1,1]){
   b.box(16.43*k,.28,0,1.42,1.18,2.53,0xb92d41)
   b.box(16.43*k,1.46,0,1.37,1.56,2.49,0x2f444d)
   b.box(16.52*k,3,0,1.21,.24,2.56,0xad2d3e)
   b.box(17.16*k,1.03,.76,.14,.18,.55,0xfff4cf)
   b.box(17.16*k,1.03,-.76,.14,.18,.55,0xfff4cf)
  }
  b.bar([3.8,3.46,0],[6,4.46,0],.13,steel)
  b.bar([6,4.46,0],[4.38,5.26,0],.13,steel)
  b.bar([4.38,5.26,-.77],[4.38,5.26,.77],.127,steel)
 })
 w.moves.push((year,t)=>{
  if(year<TRAM-.01)return
  const phase=(t+(s===1?58:6.75))%97
  const turn=s>0?(phase/97):(1-phase/97)
  const d=clamp((turn-.095)*1.11)*1100
  const z=-2056-d,x=660.15+d*.1529+s*2.11
  const dec=w.ground.height(x+2.14,z-14)-w.ground.height(x-2.14,z+14)
  group.root.position.set(x,w.ground.height(x,z)+.72,z)
  group.root.rotation.z=-Math.atan(dec/28)
 })
}
export function transit(w:Works){
 train(w,-1);train(w,1)
 const s=w.site('alinga',660.15,-2056,98.65)
 s.stage(2017.65,TRAM,b=>{
  for(const k of [-1,1]){
   b.box(0,.6,k*5.71,54,.56,3.43,0xb8b2a4)
   b.box(0,4.59,k*5.71,31,.27,4.39,white)
   b.box(0,2.44,k*7.16,30,1.54,.11,0x61848a)
   for(let i=-14;i<15;i+=5.58)b.box(i,1,k*6.85,.27,3.56,.21,0x83694a)
  }
 })
 const line=w.site('wire',698,-2280,0,0,2180)
 line.stage(2018,TRAM,b=>{
  for(let i=0;i<=26;i++){
   const z=242-i*38,x=-(z-18)*.153-1.02,y=w.ground.height(x+698,z-2280)
   b.box(x,y, z,.24,7,.25,steel)
   b.box(x,y+6.32,z,6.74,.19,.19,iron)
   if(i===26)continue
   const nx=x+.153*38,nz=z-38,h=w.ground.height(nx+698,nz-2280)
   for(const k of [-1,1])b.bar([x+k*2.1,y+6.05,z],[nx+k*2.1,h+6.05,nz],.055,steel)
  }
 })
}


// Sail silhouettes and a small spectrum of generic, unbranded balloons.
function regatta(w:Works){
 const rand=seed(531)
 const colours=[0xcf6443,0xe9c259,white,0x227681,0xc83b32]
 for(let i=0;i<32;i++){
  const d=rand()*284-142
  const x=983+d*1.9+(rand()-.5)*146,z=-221+d*1.29+(rand()-.5)*225
  const s=w.site('sail-'+i,x,z,0,6.24,10700)
  const size=.59+rand()*.8
  const big=i<10
  s.stage(big?1964.33:1964.68,big?1964.37:1964.75,b=>{
   b.box(0,-.35,0,7.8,1,2.42,white)
   b.face([[3.88,.53,-1.2],[5.64,.74,0],[3.88,.53,1.2]],white)
   b.cylinder(0,0,0,.117,12.8,slate,.051,7)
   b.face([[-4.1,1.29,.07],[0,12.69,0],[0,1.29,0]],white)
   b.face([[.43,1.53,0],[.21,10.07,0],[4.85,1.18,.42]],colours[i%5])
   b.face([[-4,.1,-1.2],[-4,.1,1.2],[-15,.13,0]],0xaccfd0)
  },big?{motion:'appear'}:{motion:'appear',down:SAIL+.01,gone:SAIL+.04})
  w.moves.push((yr,t)=>{
   if(!s.root.visible||yr<1964.25)return
   const a=t*(.013+i*.00039)+i*173
   s.root.position.set(x+Math.sin(a)*64,6.37+Math.sin(t+i*32)*.114,z+Math.cos(a)*37)
   s.root.rotation.y=Math.atan2(Math.sin(a)*37,Math.cos(a)*64)
   s.root.rotation.x=Math.sin(t*.83+i)*.096
   s.root.scale.setScalar(size)
  })
 }
}
function balloon(w:Works,x:number,z:number,h:number,i:number){
 const s=w.site('balloon-'+i,x,z,0,0,17300)
 const palette=[0xe69447,0xa23837,0x1c7a7b,0xc95445,0x315575,0xe8be48,0xf3f0d7]
 s.stage(BALLOON-.0001,BALLOON+.00075,b=>{
  const p=(a:number,k:number):V=>{
   const r=[2.1,3,6.6,8.9,9.96,10.1,9.41,7.7,4.1,.12][k]
   const y=[4,6,9.1,12.7,16.1,19.1,22.41,25.38,27.72,28.6][k]
   return [Math.cos(a*Math.PI/12)*r,y,Math.sin(a*Math.PI/12)*r]
  }
  for(let j=0;j<24;j++)for(let k=0;k<9;k++){
   const c=i%3===0?((j+k*2)%6<3?i%7:(i+1)%7):i%3===1?(k<3?0:k<5?6:j%4===0?4:i%7):((Math.floor(j/3)+i)%7)
   b.face([p(j,k),p(j+1,k),p(j+1,k+1),p(j,k+1)],palette[c])
  }
  for(const f of [-1,1])for(const a of [-1,1])b.bar([a,1,f*.67],[a*1.5,4,f*1.3],.058,iron)
  b.box(0,0,0,2.13,1.18,1.53,0x996637);b.box(0,1.12,0,2.22,.16,1.64,0x473827)
 },{motion:'appear',down:BALLOON+.022,gone:BALLOON+.025,estimate:true})
 const ground=w.ground.height(x,z)
 w.moves.push((yr,time)=>{
  if(yr<BALLOON-.1||yr>BALLOON+.07)return
  const q=smooth(BALLOON+.0004+i*.000196,BALLOON+.015+i*.00023,yr)
  s.root.position.set(x-q*286,ground+q*h+Math.sin(time*.4+i)*2.22,z-q*157)
  s.root.rotation.y=i+.17*Math.cos(time*.27+i*5)
 })
}
// Point lights follow short curved trails. The lake uses the same geometry
// in its reflection pass, including the passing glow near the water.
let haloTexture:T.CanvasTexture|undefined
function halo(c:number){
 if(!haloTexture){
  const image=document.createElement('canvas')
  image.width=image.height=128
  const ctx=image.getContext('2d')!,g=ctx.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'rgba(255,255,255,1)')
  g.addColorStop(.2,'rgba(255,255,255,.54)')
  g.addColorStop(.62,'rgba(255,255,255,.13)')
  g.addColorStop(1,'rgba(255,255,255,0)')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  haloTexture=new T.CanvasTexture(image)
 }
 return new T.Sprite(new T.SpriteMaterial({map:haloTexture,color:c,transparent:true,fog:false,blending:T.AdditiveBlending,depthWrite:false}))
}
function festivity(w:Works,at:number,spread:number){
 const random=seed(Math.floor(at))
 const geometry=new T.IcosahedronGeometry(1,0)
 const colors=at===SAIL?[0xffd379,0xff8150,0xffeed0,0xe39c69,0xffbf68]:[0xffd46e,0x6deded,0xff5878,0xffaf65,0xae99ff]
 const previous=at===SAIL
 for(let i=0;i<12;i++){
  const off=[-132,284,-346,96,-14,-237,341,-97,196,-374,9,274][i]
  const x=951+off*.82+(random()-.5)*91,z=-242+off*.58+(random()-.5)*88
  const height=(i%3===0?191:i%3===1?135:86)+(random()-.4)*55
  const s=w.site('celebrate-'+Math.floor(at)+'-'+i,x,z,0,height,16500)
  const count=previous?89:125
  const tint=colors[i%colors.length]
  const flash=halo(tint),light=halo(tint)
  const mat=new T.MeshBasicNodeMaterial({color:tint,transparent:true,opacity:1,fog:false,blending:T.AdditiveBlending,depthWrite:false})
  const plume=new T.InstancedMesh(geometry,mat,count*6)
  plume.frustumCulled=false
  s.root.add(plume,flash,light)
  const rays=new Array<T.Vector3>()
  const multiplier=i%3===0?120:i%3===1?80:61
  for(let j=0;j<count;j++){
   const y=random()*2-1,r=Math.sqrt(1-y*y),spin=random()*Math.PI*2
   rays.push(new T.Vector3(r*Math.cos(spin),y,r*Math.sin(spin)).multiplyScalar(multiplier*(.65+random()*.4)))
   const col=new T.Color(0xfff3dc).lerp(new T.Color(tint),.35+random()*.63)
   for(let k=0;k<6;k++)plume.setColorAt(6*j+k,col.clone().multiplyScalar((1.86-.21*k)*(1+random()*.55)))
  }
  const o=new T.Object3D(),up=new T.Vector3(0,1,0),axis=new T.Vector3()
  const start=.008+i*.065+random()*.037,life=.266+random()*.11
  w.moves.push((y)=>{
   const t=(y-at)/spread
   const p=(t-start)/life
   flash.visible=light.visible=plume.visible=p>=0&&p<1&&t<1&&t>=0
   if(!plume.visible||!s.root.visible)return
   const f=smooth(0,.047,p)*(1-smooth(.42,1,p))*(1-smooth(.81,1,t))
   mat.opacity=f
   const wide=.12+.88*(1-(1-p)**2)
   flash.scale.setScalar(68+134*wide)
   flash.position.y=-27*p*p
   flash.material.opacity=f*(.19+.65*(1-smooth(0,.26,p)))
   light.position.set(0,9-height,0)
   light.material.opacity=f*.23
   light.scale.set(243*wide,50,1)
   const stride=.022
   for(let j=0;j<count;j++){
    const ray=rays[j]
    for(let k=0;k<6;k++){
     const a=Math.max(0,p-k*stride)
     const d=1-(1-a)**3,dist=3*(1-a)**2
     axis.copy(ray).multiplyScalar(dist)
     axis.y-=124*a
     o.position.copy(ray).multiplyScalar(d)
     o.position.y-=62*a*a
     const r=(a<=0?0.001:1.38-k*.147)*(j%7===0?1.47:1)
     o.scale.set(r,Math.max(r,axis.length()*.016),r)
     o.quaternion.setFromUnitVectors(up,axis.normalize())
     o.updateMatrix()
     plume.setMatrixAt(6*j+k,o.matrix)
    }
   }
   plume.instanceMatrix.needsUpdate=true
  })
 }
}
export function festival(w:Works){
 regatta(w)
 const r=seed(776655)
 for(let k=0;k<22;k++)balloon(w,712+r()*638,125+r()*349,76+r()*265,k)
 festivity(w,SAIL,.002)
 festivity(w,HUNDRED,.0027)
}

