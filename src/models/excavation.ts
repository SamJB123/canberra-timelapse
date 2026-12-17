import * as T from 'three/webgpu'
import {Works, Craft, iron, type V} from './craft'
import {radians,seed,smooth} from '../math'

const ochre=0xe5a733, edge=0xa36d2c, grease=0x464137
const dustMap=()=>{
 const data=new Uint8Array(64*64*4)
 for(let y=0;y<64;y++)for(let x=0;x<64;x++) {
  const r=Math.hypot(y-31.5,x-31.5)
  data.set([255,255,255,255*(1-smooth(0,31.5,r))**2],(y*64+x)*4)
 }
 const t=new T.DataTexture(data,64,64)
 t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
const dust=dustMap()
function crawler(b:Craft,late:boolean){
 // Open cab, track shoes, idler and sprocket wheels, drive arms.
 for(const sign of [-1,1]){
  const z=sign*1.21
  b.box(0,.24,z,4.85,.87,.72,grease)
  for(let i=-2;i<=2;i++){
   const r=Math.abs(i)===2?1:.82
   b.bar([i,.65,z-sign*.38],[i,.65,z+sign*.38],r,0x373531)
   b.bar([i,.65,z+sign*.37],[i,.65,z+sign*.42],r*.72,edge)
   b.bar([i,.65,z+sign*.42],[i,.65,z+sign*.47],r*.43,ochre)
  }
  for(const y of [.09,1.18])for(let k=-8;k<=8;k++)b.box(k*.26,y-.06,z,.21,.13,.86,0x564c40)
  for(const d of [-1,1])for(let i=-3;i<3;i++){
   const p=(a:number,dx:number):V=>[d*(2.14+.53*Math.cos(a*.49)),.64+.54*Math.sin(a*.49),z+dx]
   b.face([p(i,-.43),p(i+1,-.43),p(i+1,.43),p(i,.43)],i%2?0x605442:0x4b4137)
  }
  b.bar([-1.37,.73,sign*1.81],[3.22,.43,sign*1.81],.26,ochre,true)
  b.bar([1.91,1.86,sign*1.12],[2.91,.79,sign*1.41],.19,edge)
  b.bar([1.91,1.86,sign*1.12],[3.16,.57,sign*1.49],.105,0xd0cfc2)
  b.box(-1.07,1.25,sign*1.14,2.67,.14,1.04,ochre)
  b.box(-1.48,1.56,sign*1.05,1.39,.37,.18,edge)
  for(const i of [-2.11,-.22])b.box(i,1.5,sign*.99,.092,1.89,.092,ochre)
  for(let i=0;i<9;i++)b.box(.32+i*.177,1.46,sign*.98,.066,.44,.026,edge)
 }
 b.box(0,.62,0,4.82,.92,1.91,ochre)
 b.box(1.17,1.23,0,2.62,1.11,1.95,ochre)
 b.box(2.51,1.31,0,.13,.88,1.69,grease)
 for(let i=-6;i<=6;i++)b.box(2.59,1.36,i*.127,.05,.78,.025,0x846336)
 b.box(-1.12,3.39,0,2.62,.16,2.38,late?0xede1b4:ochre)
 b.box(-1.94,1.32,0,1.01,.84,1.86,ochre)
 b.box(-1.11,1.54,0,.74,.36,.71,0x43372d)
 b.box(-1.17,1.78,0,.52,.78,.58,0x706d5b)
 b.sphere(-1.06,2.74,0,.19,.23,.18,0x9d6646)
 b.cylinder(-1.04,2.864,0,.245,.095,0xe8ca92,.205,12)
 for(const d of [-1,1])b.bar([-1.05,2.38,.28*d],[-.53,2.18,.33*d],.16,0x847963)
 b.cylinder(1.72,2.31,.48,.105,1.22,grease)
 b.cylinder(.96,2.31,-.49,.156,.49,edge)
 b.cylinder(.96,2.8,-.49,.21,.05,iron)
}
function scraper(b:Craft){
 b.box(3.27,.17,0,.24,1.13,4.46,ochre)
 b.box(3.43,.04,0,.63,.19,4.56,iron)
 b.box(3.37,1.22,0,.32,.14,4.54,edge)
 for(const z of [-2.22,2.22])b.box(3.58,.06,z,.53,1.24,.11,ochre)
}
// Earth and track marks are integrated in local metres. During the cut,
// every column samples the same changing bed as the crawler above it.
function grading(w:Works,x:number,z:number,angle:number,from:number,end:number){
 const cos=Math.cos(angle*radians),sin=Math.sin(angle*radians)
 const s=w.site('grading',x,z,angle,0,560)
 const rand=seed(5337+x*179)
 const marks=s.stage(from,from+.08,b=>{
  for(let lane=-1;lane<=1;lane++) {
   const start=-30+rand()*6,finish=27+rand()*6,q=lane*6
   const ridges=[0,1,2,3].map(()=>rand()*.32)
   for(let j=0;j<58;j++){
    const a=start+(finish-start)*j/58,e=start+(finish-start)*(j+1)/58
    const shade=rand()>.51?0x99663e:0x946343
    const strip=(z:number,r:number,y:number,c:number,l=a,h=e)=>b.face([[l,y,z-r],[l,y,z+r],[h,y,z+r],[h,y,z-r]],c)
    strip(q,2.27+.04*rand(),.047,rand()>.75?0xb68250:0xbc8854)
    for(const sign of [-1,1]){
     const t=q+sign*1.21
     strip(t,.413+rand()*.036,.098,shade)
     for(let k=0;k<3;k++)strip(t,.38,.125,0xa97749,a+(e-a)*k/3,a+(e-a)*(k+.4)/3)
     const y=ridges[sign+1],r=(.075+.42*rand())*smooth(0,8,Math.min(j,58-j))
     const l=q+2.69*sign
     for(const h of [-1,1]){
      const u=l+h*.51
      b.face([[a,y,l],[e,r,l],[e,.01,u],[a,.01,u]],h*sign===1?0x986036:0x9d6b3f)
     }
     ridges[sign+1]=r
    }
   }
   // Uneven spill at the end of the pass.
   for(let k=-6;k<=6;k++)b.sphere(finish+.83*rand(),-.15,q+k*.46,.98+.52*rand(),.57+rand()*(1.68-.12*Math.abs(k)),.65+.42*rand(),rand()>.5?0xb67b45:0x9f6b42,true)
  }
 },{down:end-.075,gone:end,motion:'appear',estimate:true})
 const p=marks.geometry.getAttribute('position') as T.BufferAttribute
 const local=p.array.slice()
 const a=new Float32Array(72*26)
 marks.frustumCulled=false; marks.castShadow=false
 w.moves.push((year)=>{
  if(!s.root.visible||!marks.visible)return
  for(let j=0;j<26;j++)for(let i=0;i<72;i++){
   const l=i-34,r=j-13
   a[j*72+i]=w.ground.height(x+l*cos-r*sin,z+l*sin+r*cos,year)
  }
  for(let k=0;k<p.count;k++){
   const u=local[k*3]+34,v=local[k*3+2]+13,i=Math.floor(u),j=Math.floor(v)
   const off=i+72*j,dx=u-i,dz=v-j
   p.setY(k,local[k*3+1]+(a[off]*(1-dx)+a[off+1]*dx)*(1-dz)+(a[off+72]*(1-dx)+a[off+73]*dx)*dz)
  }
  p.needsUpdate=true
 })
}
export function earthmover(w:Works,x:number,z:number,angle:number,from:number,end:number){
 const s=w.site('earthmover',x,z,angle,0,4400)
 const finish={down:end-.03,gone:end,estimate:true}
 const hero=x===952
 const machine=s.stage(from,from+.02,b=>crawler(b,from>1970),finish)
 const blade=s.stage(from,from+.02,scraper,finish)
 const rand=seed(49082+x)
 const load=s.stage(from,from+.02,b=>{
  for(let k=-5;k<=5;k++)b.sphere(3.87+rand()*.43,-.22,k*.38,.61+rand()*.38,.35+rand()*(1.48-Math.abs(k)*.14),.56,rand()<.39?0x94633e:0xa36e47,true)
 },finish)
 const rot=angle*radians,c=Math.cos(rot),d=Math.sin(rot)
 const dustCloud=new T.Group()
 const detail=hero||x===1044||x===833
 if(detail){
  grading(w,x,z,angle,from,end)
  s.root.add(dustCloud)
 }
 const puffs=Array.from({length:detail?22:0},(_,i)=>{
  const m=new T.SpriteMaterial({map:dust,transparent:true,depthWrite:false,color:0xe7bc86})
  const sprite=new T.Sprite(m);dustCloud.add(sprite)
  return {sprite,m,offset:rand(),z:i%2?1:-1,speed:.22+rand()*.32,size:rand()+1}
 })
 w.moves.push((year,time,strict)=>{
  if(!s.root.visible)return
  dustCloud.visible=blade.visible&&!strict
  if(!blade.visible)return
  const t=hero?(time-223.6)*.187:time*.194+x
  const drive=hero?17:15
  const px=x+c*Math.sin(t)*drive,pz=z+d*Math.sin(t)*drive
  const ground=(l:number,r=0)=>w.ground.height(px+c*l-d*r,pz+d*l+c*r,year)
  s.root.position.set(px,(ground(1.95)+ground(-1.95))*.5+.08,pz)
  s.root.rotation.set(Math.atan((ground(0,-1.5)-ground(0,1.5))/3),-rot,Math.atan((ground(2.7)-ground(-2.7))/5.4),'YZX')
  const forward=smooth(-.16,.21,Math.cos(t))
  blade.position.y=(1-forward)*.65
  load.visible=forward>.001
  if(load.visible)load.scale.y=machine.scale.y*(.5+.36*Math.sin(t))*forward
  for(const p of puffs){
   const k=(p.offset+time*p.speed)%1
   const size=(.42+3.7*k)*p.size
   p.sprite.scale.set(size*1.26,size,1)
   p.sprite.position.set(3.94-10.25*k,.29+2*k*k,p.z*(1.51+1.3*k)+k*1.57)
   p.m.opacity=.38*Math.sin(k*Math.PI)*(.23+.77*forward)
  }
 })
}

