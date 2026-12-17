import * as T from 'three/webgpu'
import {Craft,type Works} from './craft'
import {atDate,radians,seed,smooth} from '../math'
import {timeAt,yearAt} from '../time'

// The 7,000-plus report is for the lawns alone. The layout interprets the
// screen-facing and reverse photographs. Distances are along the land axis
// from Parliament, metres. No photographs or footage are reproduced.
export const apologyDay=atDate(2008,2,13)
export const outdoorAttendance=7200
export type Listener={x:number,d:number,seated:boolean,angle:number,group:number}
export function audience(){
 const next=seed(13022008)
 const points:Listener[]=[]
 const grid=new Map<number,Listener[]>()
 for(let k=0;points.length<outdoorAttendance&&k<140000;k++){
  const x=(next()-.5)*62.6,d=532+next()*115
  const screen=x>0?15:-15
  const arc=Math.hypot((x-screen)*.55,d-525)
  // Small groups, access aisles, a camera platform and an irregular rear.
  if(d<532+.011*(x-screen)**2||d>644-((x+3)/11)**2+3*Math.sin(x/4)+next()*3)continue
  if(Math.abs(x-.48*Math.sin(d*.15))<.85&&d<615)continue
  if(d>556&&d<559&&Math.abs(x)>21)continue
  if(d>575&&d<586&&x<-24||d>619&&x>24||d>629&&x< -25)continue
  if(next()>.87-.27*Math.cos(d*.7+x*.4)-.22*Math.sin(d*.4-x*.63)-(d-570)*.003)continue
  const seated=arc<33+2*Math.sin(x*.71)+next()*6
  const cell=Math.floor(x)+Math.floor(d)*100
  let free=true
  for(let i=-1;i<=1&&free;i++)for(let j=-1;j<=1&&free;j++){
   const other=grid.get(cell+i*100+j)
   if(other)for(const p of other){
    const r=seated||p.seated?.803:.649
    if((p.x-x)**2+(p.d-d)**2<r*r){free=false;break}
   }
  }
  if(!free)continue
  const p={x,d,seated,angle:Math.atan2(screen-x,d-525)+(next()-.5)*.66,group:(seated?0:16)+Math.floor(next()*(seated?16:32))}
  if(!grid.has(cell))grid.set(cell,[])
  grid.get(cell)!.push(p);points.push(p)
 }
 if(points.length!==outdoorAttendance)throw Error('Incomplete audience placement '+points.length)
 return points
}

const shirts=[0x334860,0xce634b,0x423937,0xf6f2e5,0x365873,0xe8c78e,0x21262e,0xe2e4df,0xbc3441,0x232429,0x6c8a94,0x5f7656,0x825178,0x966c50,0x364855,0x9699a1]
function listener(i:number){
 const b=new Craft(),seat=i<16,c=shirts[i%shirts.length]
 const skin=[0xc6895b,0x7c4f3a,0xe6ae86,0x53352b,0xd19775,0xae7450,0x563b33][i%7]
 const hair=[0x302c29,0x443832,0x232221,0xbcb4a2,0x3c2f28,0x9b7147][i%6]
 const pants=[0x303049,0x474239,0x2e3034,0x4b6279,0x282526][i%5]
 const chair=seat&&i%5===0
 const base=seat?(chair?.45:.125):.832
 if(chair){
  b.box(0,.372,0,.51,.073,.48,0x424349)
  b.box(0,.415,-.24,.51,.482,.063,0x535961)
  for(const s of [-1,1])b.box(s*.192,-.04,0,.042,.421,.36,0x515254)
 }
 const top=base+.615
 for(const s of [-1,1]){
  const x=s*.098,z=s*(i%3-1)*.075
  const knee=chair?.45:seat?.23:.428
  const bend=seat?.357:z*.5,foot=seat?(chair?.378:.492):z
  b.bar([x,base+.105,0],[x,knee,bend],.165,pants,true)
  b.bar([x,knee+.02,bend],[x,.042,foot],.135,pants,true)
  b.box(x,-.047,foot+.032,.145,.146,.226,0x34302d)
  const arm=seat||i%3===0
  b.bar([s*.19,top-.065,0],[s*.243,base+.232,.027],.122,c,true)
  b.bar([s*.243,base+.232,.027],[s*(arm?.153:.224),base+(arm?.179:-.021),arm?.281:.051],.096,i%3===1?skin:c,true)
 }
 b.cylinder(0,base,0,.203,.594,c,.236,6)
 b.cylinder(0,top-.037,.013,.112,.239,skin,.13,7)
 b.cylinder(0,top+.111,-.015,.143,.134,hair,.093,7)
 b.box(0,top+.024,-.082,.218,.153,.105,hair)
 if(i%6===3){
  b.cylinder(0,top+.178,0,.199,.025,0xe6dabe,.19,8)
  b.cylinder(0,top+.2,0,.133,.083,0xe4d1b0,.118,7)
 }
 return b.mesh().geometry
}

function broadcastScreen(b:Craft,u:number,y:number){
 const black=0x202225
 for(const s of [-1,1]){
  const x=u+s*5.6
  for(const r of [-1,1]){
   b.bar([x,y-.46,-525+r*.41],[x,y+8.8,-525+r*.41],.097,0x858585)
   b.bar([x,y+5,-525],[x,y-.19,-522+s*.36],.104,0x858585)
  }
  for(let k=0;k<11;k++)b.bar([x,y+k*.79,-525+(k%2-.5)*.82],[x,y+(k+1)*.79,-525-(k%2-.5)*.82],.071,0x959893)
  for(let k=0;k<6;k++)b.box(x+.81*s,y+4.04+k*.64,-525.38,1,.598,.85,black)
 }
 b.box(u,y+8.42,-525,12.76,.27,.27,0xb7b9b8)
 b.box(u,y+1.54,-525,11.97,.29,2.11,0x46464b)
 b.box(u,y-.19,-525,11.66,1.77,2.01,black)
 b.box(u,y+2,-525,11.13,6.36,.55,black)
 // An abstract view of the House of Representatives benches, with no
 // invented faces or simulated archive footage.
 b.box(u,y+2.175,-525.301,10.63,5.98,.08,0x779b91)
 b.box(u,y+6.53,-525.351,10.64,1.61,.074,0xc7a475)
 b.box(u,y+5.91,-525.412,1.4,2.1,.068,0x355c59)
 b.box(u,y+4.57,-525.457,3.68,1.48,.069,0xc5a87d)
 for(const s of [-1,1])for(let k=0;k<4;k++){
  b.box(u+s*3.93,y+2.39+k*.98,-525.422,2.53,.74,.061,0x446c65)
  b.box(u+s*3.93,y+2.44+k*.98,-525.459,2.53,.175,.06,0xe7cc99)
 }
 b.box(u,y+2.216,-525.477,1.53,2.4,.05,0xa17d56)
 b.box(u,y+2.51,-525.515,1.11,1.96,.043,0xe7d8be)
 for(let i=-6;i<=6;i++){
  b.box(u+i*2,y-.15,-529.4,.042,1.22,.057,0xb2b3b1)
  if(i<6)b.box(u+i*2+1,y+1.05,-529.4,1.99,.048,.047,0x989891)
 }
}
export function apology(w:Works){
 const {stage,root}=w.site('apology',143.6,1290.7,37.26,0,7300)
 const a=radians*37.26
 const ground=(x:number,d:number)=>w.ground.height(143.6+Math.cos(a)*x+Math.sin(a)*d,1290.7+Math.sin(a)*x-Math.cos(a)*d,apologyDay)
 const people=audience(),rng=seed(20080213)
 const temp={motion:'appear' as const,down:yearAt(428.42),gone:yearAt(429.45)}
 stage(yearAt(422.54),yearAt(423.28),b=>{
  for(const s of [-1,1])broadcastScreen(b,s*15,ground(s*15,525))
  for(const [x,d,w,l] of [[27.6,632,7,18],[-23,650,5,5],[-16.8,650,5,5],[12.6,651,5.4,6]]){
   const h=ground(x,d)
   for(const r of [-1,1]){
    for(const s of [-1,1])b.box(x+s*(w*.5-.17),h-.53,-d+r*(l*.5-.17),.092,3.29,.094,0x959ba3)
    b.box(x,h+2.49,-d+r*l*.5,w,.28,.064,0xede7d9)
   }
   b.box(x,h-.42,-d-l*.5+.07,w,2.94,.057,0xe6e5dd)
   for(let n=0;n<Math.round(l/5);n++){
    const depth=l/Math.round(l/5)
    b.roof(x,h+2.77,-d-l*.5+depth*(n+.5),w+.22,depth+.09,1.56,0xf9f8ee)
   }
  }
  const h=ground(-28,581)
  b.box(-28,h-.3,-581,3,.89,4.36,0x2a4943)
  b.bar([-28,h+.3,-581],[-25,h+8,-580],.51,0x447262,true)
  b.box(-25,h+8,-580,2,.52,2,0x436654)
  b.box(-24.69,h+8.57,-580,.7,.62,1.8,0x222424)
  for(const s of [-1,1])b.box(-25+s*.94,h+8.514,-580,.059,1.21,2,0x528071)
 },temp)
 stage(yearAt(423),yearAt(424),b=>{
  for(const [n,[x,d,size]] of [[6,599,1.9],[-12,616,1.61],[21,594,.97],[-18,568,1.35],[2,558,.78],[-9,589,.88],[13,624,.75],[-26,608,.87],[16,578,1.3],[-6,583,.69],[13,589,.66]].entries()){
   let p=people[0]
   for(const q of people)if(Math.hypot(q.x-x,q.d-d)<Math.hypot(p.x-x,p.d-d))p=q
   const h=ground(p.x,p.d)
   b.cylinder(p.x-.23,h+1,-p.d,.019,1.26+size*.6,0xb29775,.017,6)
   b.cloth(p.x-.23,h+2.24+size*.6,-p.d,size,n%4===2?'australia':'aboriginal')
  }
 },{...temp,down:yearAt(427.3),gone:yearAt(428.77)})
 const ob=new T.Object3D(),colour=new T.Color()
 for(let i=0;i<48;i++){
  const set=people.filter(p=>p.group===i)
  const material=new T.MeshLambertNodeMaterial({vertexColors:true,transparent:true})
  const group=new T.InstancedMesh(listener(i),material,set.length)
  group.name='listeners-'+i
  let k=0
  for(const p of set){
   ob.position.set(p.x,ground(p.x,p.d)-.008,-p.d)
   ob.rotation.y=p.angle
   const h=(rng()<.052?.71:.95)+rng()*.131
   ob.scale.set(h,h,h*.94)
   ob.updateMatrix();group.setMatrixAt(k,ob.matrix)
   group.setColorAt(k++,colour.setRGB(.72+rng()*.53,.73+rng()*.48,.76+rng()*.5))
  }
  group.castShadow=true;group.receiveShadow=true
  root.add(group)
  const start=422.85+rng()*.56,end=428.12+rng()*.99
  w.moves.push((year,_,strict)=>{
   if(!root.visible)return
   const t=timeAt(year)
   const alpha=strict?+(year>=apologyDay&&t<=429.46):smooth(start,start+.58,t)*(1-smooth(end-.83,end,t))
   group.visible=alpha>.002
   if(!group.visible)return
   material.opacity=alpha;material.depthWrite=alpha>.43
   group.position.z=-(1-alpha)*1.52
   group.position.y=group.position.z*.038
   group.castShadow=alpha>.7
  })
 }
}
