import {type Works,type Craft,type V,iron,slate,white,stone,glass} from './craft'
import {seed,radians,type Point} from '../math'
import {canberry,duntroon,worldPoint,herd,type Estate} from './estates'
import {path} from './early'

const gravel=0xb39162
const sawn=0x957655
const gates=0xa99879

// Working yards on uneven land. Draw the field lines over the historical ground.
function rails(b:Craft,w:Works,points:Point[],year:number,height=1.23,step=5){
 for(let j=1;j<points.length;j++){
  const [x,z]=points[j-1],[x1,z1]=points[j]
  const n=Math.ceil(Math.hypot(x1-x,z1-z)/step)
  const post=(t:number):V=>{
   const u=x+(x1-x)*t,v=z+(z1-z)*t
   return [u,w.ground.height(u,v,year),v]
  }
  for(let k=0;k<n;k++){
   const [a,y,c]=post(k/n)
   const [d,h,e]=post((k+1)/n)
   b.box(a,y-.51,c,.14,height+.53,.14,sawn)
   for(const t of [.38,.81])b.bar([a,y+t*height,c],[d,h+t*height,e],.095,gates,true)
  }
 }
}
function flock(w:Works,e:Estate,index:number,count:number){
 const {x,z,from:age,turn:heading,until:end}=e
 const points=herd(e,index,count)
 const rnd=seed(Math.floor(x*25-z+index*601))
 const pasture=w.site('grazing',x,z,heading,w.ground.height(x,z,age),1080)
 const origin=pasture.root.position.y
 for(let j=0;j<3;j++){
  const group=pasture.stage(age+j*.49,age+1.58+j*.57,b=>{
   for(let k=j;k<count;k+=3){
    const [a,u]=points[k]
    const t=heading*radians
    const y=w.ground.height(x+a*Math.cos(t)-u*Math.sin(t),z+a*Math.sin(t)+u*Math.cos(t),age)-origin
    const facing=rnd()>.37?1:-1
    const coat=[0xe7dabe,0xb8a88d,0xf0e9d4,0xeae1c4][Math.floor(rnd()*4)]
    const low=rnd()<.74
    const head=low?.27:.77
    for(const side of [-1,1])for(const s of [-1,1]){
     b.cylinder(a+side*.35,y-.06,u+s*.126,.045,.59,0x5b5142,.057,5)
    }
    b.sphere(a,y+.625,u,.618,.376,.316,coat)
    b.bar([a+facing*.4,y+.65,u],[a+facing*.59,y+head,u],.221,coat)
    b.sphere(a+.648*facing,y+head,u,.196,.191,.136,0x8c795f)
    for(const s of [-1,1])b.bar([a+.628*facing,y+head+.08,u],[a+.54*facing,y+head+.119,u+s*.19],.062,coat)
   }
  },{down:end-6,gone:end,motion:'appear',estimate:true})
  w.moves.push((_y,t)=>{if(group.visible){group.position.x=.24*Math.sin(.41*t+j);group.position.z=.17*Math.cos(.25*t+j);group.position.y=.006*Math.sin(1.27*t+j)}})
 }
}
function plots(b:Craft,x:number,z:number,rnd:()=>number){
 for(let n=0;n<5;n++){
  b.box(x+n*.86,-.72,z,.77,.78,5.1,n%2?0x725235:0x916a46)
  for(let j=-3;j<=3;j++){
   const s=.11+rnd()*.14
   b.sphere(x+n*.86,.13,z+j*.66,s,.22,s,j%2?0x597041:0x8ca856)
  }
 }
}
export function pasture(w:Works){
 const lanes=w.site('pasture',0,0,0,0,9400)
 for(const e of [canberry,duntroon]){
  const project=(p:Point)=>worldPoint(e,p)
  lanes.stage(e.from,e.from+1.84,b=>{
   for(const drive of e.drives)path(b,w,drive.map(project),e.from,e===duntroon?2.72:2.07,gravel,.073)
   for(const field of e.fields)rails(b,w,[...field,field[0]].map(project),e.from)
   for(const yard of e.yards)rails(b,w,yard.map(project),e.from,1.26,4.66)
  },{motion:'appear',down:e.until-3,gone:e.until,estimate:true})
 }
 flock(w,canberry,0,102)
 flock(w,duntroon,0,36)
 flock(w,duntroon,1,32)
 const out=w.site('garden',1755.6,-379.9,101.47,undefined,1800)
 out.stage(1860.7,1863.1,b=>{
  plots(b,3.8,6.06,seed(519))
  b.box(-8,-.51,-4,4,2.69,3.82,sawn)
  for(let j=0;j<=12;j++)b.box(-9.99+j*.33,-.33,-2.07,.044,2.47,.085,0x624832)
  b.box(-8.51,0,-2.04,.83,1.88,.06,0x463427)
  b.roof(-8,2.19,-4,4.47,4.32,1.11,0x73614b,false)
  for(const x of [-9.3,-5.7,-2.8]){
   b.cylinder(x,-.21,6,.118,2.38,0x665241,.065,6)
   for(let j=0;j<4;j++)b.sphere(x+.8*Math.sin(j*2.4),2.3+j*.34,6+.63*Math.cos(j*2.4),1.16,1.04,1.08,j%2?0x69753a:0x7d863d)
  }
  for(const s of [-1,1]){
   b.cylinder(7.24,-.22,s*1.6,.64,1.6,0x8d8a77,.64,12)
   for(const y of [.14,.73,1.31])b.cylinder(7.24,y,s*1.6,.666,.047,iron,.65,12)
  }
 },{estimate:true})
 const allotments=w.site('canberry-yards',-487,-891,-14,undefined,1500)
 allotments.stage(1825.3,1827,b=>plots(b,3.7,13.41,seed(44)),{down:1872,gone:1886,estimate:true})
}

export function churchyard(w:Works){
 const rect=w.site('churchyard',0,0,0,0,5500)
 rect.stage(1842,1845,b=>{
  path(b,w,[[1591,-992],[1597,-977],[1616,-969],[1634,-960]],1844,1.92,gravel,.16)
  path(b,w,[[1634,-960],[1630,-951],[1647,-947],[1660,-946],[1663,-957],[1661,-964],[1640,-970],[1634,-960]],1844,1.21,gravel,.15)
  rails(b,w,[[1618,-965],[1617,-948],[1683,-935],[1693,-994],[1626,-1006],[1619,-970]],1845,1.2,3.8)
  rails(b,w,[[1596,-976],[1604,-974],[1610,-998],[1571,-1006],[1566,-979],[1592,-976]],1845,1.01)
 },{down:1920,gone:1940,motion:'appear',estimate:true})
 // No names, identifiers or claim to the precise location of any grave.
 for(let phase=0;phase<5;phase++){
  const start=[1844,1852,1866,1884,1902][phase]
  const random=seed(5469+phase)
  rect.stage(start,start+3.6,b=>{
   for(let i=0;i<3+phase*6;i++){
    const a=2+phase*3.48+Math.floor(i/10)*1.64,v=-13-(i%10)*2.3
    const x=1647+a*.983-v*.185,z=-957+a*.185+v*.983
    const y=w.ground.height(x,z,start)
    const h=.57+random()*.82
    b.box(x,y-.27,z,1.77,.36,.99,0x9a917c,10.67)
    b.box(x-.69,y-.06,z-.13,.19,h,.67,i%2?stone:white,10.67)
    b.box(x-.69,y+h-.052,z-.13,.21,.1,.56,white,10.67)
    if(random()<.18)b.cylinder(x-.69,y+h,z-.13,.12,.86,white,.07,5)
   }
  },{estimate:true})
 }
 const st=w.site('church-masonry',1646.7,-957.1,10.68,undefined,1500)
 st.stage(1841.38,1845.19,b=>{
  const rnd=seed(963)
  for(const side of [-1,1]){
   const z=side*3.288
   // Rubble courses with contrasting sandstone dressings.
   for(let j=-2;j<17;j++)for(let x=-9;x<8.82;){
    const width=Math.min(.37+rnd()*.64,9-x)
    b.box(x+width*.5,j*.32+.01,z,width-.025,.299,.035,[0x88847c,0xa09b8f,0x807d76,0x968e81,0x95877b][Math.floor(rnd()*5)])
    x+=width
   }
   for(let k=-6;k<=6;k+=4){
    for(const t of [-1,1]){
     b.bar([k+t*.65,1.1,z*1.061],[k+t*.65,4.08,z*1.061],.135,stone,true)
     b.bar([k+t*.65,4.08,z*1.061],[k,5.13,z*1.061],.155,stone,true)
    }
    b.box(k,1.07,z*1.06,1.57,.17,.31,stone)
    b.box(k,1.2,z*1.048,.061,3.57,.05,0xb4ac94)
    for(let n=0;n<3;n++)b.box(k,1.95+n*.8,z*1.05,1.08,.037,.048,0x9b958a)
   }
   for(let i=-8;i<=8;i+=4)b.box(i,4.89,z*1.05,.82,.19,1.11,stone)
   for(let i=0;i<14;i++){
    const k=i/14
    b.bar([-9.29,5.515+k*3.62,side*3.51*(1-k)],[9.29,5.515+k*3.62,side*3.51*(1-k)],.046,0x474e4c,true)
   }
  }
  b.box(0,9.09,0,18.84,.14,.18,slate)
  for(const s of [-1,1]){
   b.box(11.8,.12,2*s,.56,4.55,.51,stone)
   b.box(11.84,1.1,.72*s,.14,3.3,.81,glass)
  }
  b.bar([12,5.7,0],[12,8.54,0],.12,stone,true)
  b.bar([12,7.88,-.49],[12,7.88,.49],.12,stone,true)
 })
}
