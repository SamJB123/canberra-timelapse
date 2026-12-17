import {Works,Craft,brick,stone,white,glass,iron,slate,type V} from './craft'
import {accessTracks} from './estates'
import {chain} from '../strokes'
import {atDate,seed,radians,clamp,smooth,type Point} from '../math'

const wood=0x956d47,red=0xa35138,tin=0xaba89b,cream=0xe3cdab,rock=0xb69978
function verandah(b:Craft,x:number,z:number,w:number,h:number,d:number,side=1,colour=0x8b9584) {
 const a=z+side*d*.5,k=a+side*2.3
 b.face([[x-w/2,h,a],[x+w/2,h,a],[x+w/2,h-.97,k],[x-w/2,h-.97,k]],colour)
 for(let j=-w/2;j<w/2+.25;j+=w/Math.ceil(w/2.4))b.box(x+j,-.18,k-side*.18,.12,h-.66,.12,white)
 b.box(x,-.42,k-side*1.2,w+.05,.58,2.45,0xbeae93)
}
export function cottage(b:Craft,x:number,z:number,w:number,d:number,h:number,wall:number=cream,roof:number=tin,hip=true){
 b.box(x,-1.9,z,w,h+1.9,d,wall)
 for(const side of [-1,1])for(let j=-w*.5+1.26;j<w*.5-.48;j+=2.9) {
  b.box(x+j,.86,z+side*(d*.5),1.07,1.59,.19,white)
  b.box(x+j,.96,z+side*(d*.5+.1),.81,1.39,.09,glass)
  b.box(x+j,1.64,z+side*(d*.5+.15),.81,.061,.03,white)
  b.box(x+j,1,z+side*(d*.5+.152),.044,1.32,.036,white)
  for(const dx of [-.434,.434])b.box(x+j+dx,.91,z+side*(d*.5+.13),.071,1.48,.074,white)
  b.box(x+j,.89,z+side*(d*.5+.19),1.05,.1,.22,white)
  b.box(x+j,2.36,z+side*(d*.5+.12),.99,.105,.15,white)
 }
 b.box(x,.07,z+d*.5,.9,2.26,.15,0x6d432b)
 b.roof(x,h,z,w+.65,d+.65,Math.min(3,d*.34),roof,hip)
 for(const u of [-.28,.28]){
  b.box(x+w*u,h-.1,z,.75,Math.min(4.65,d*.34+1),1.06,brick)
  b.box(x+w*u,h+Math.min(4.3,d*.34+.76),z,.97,.21,1.26,stone)
 }
}
function fence(b:Craft,x:number,z:number,w:number,d:number){
 for(const side of [-1,1])for(let j=0;j<2;j++) {
  const len=j?w:d,n=Math.ceil(len/5)
  const point=(t:number,h:number):V=>j?[x+(t-.5)*w,h,z+side*d/2]:[x+side*w/2,h,z+(t-.5)*d]
  for(let i=0;i<=n;i++)b.bar(point(i/n,-1.8),point(i/n,1.27),.18,wood,true)
  for(const h of [.44,1.01])b.bar(point(0,h),point(1,h),.13,wood,true)
 }
}
export function country(w:Works) {
 // Locations of the old estate outbuildings and fields are interpretive.
 const first=w.site('canberry',-487,-891,-14)
 first.stage(1824,1825,b=>{
  cottage(b,0,0,9,4.7,2.68,wood,0x7b6346,false)
  b.box(17,-1,9,6,3.2,4,wood);b.roof(17,2.2,9,6.5,4.5,1.32,slate,false)
 },{down:1870,gone:1885,estimate:true})
 const acton=w.site('canberra-house',-548,-963,-18)
 acton.stage(1912.5,1913.9,b=>{
  cottage(b,0,0,25,11,4.4,cream,red)
  cottage(b,7,-10,12,11,4.1,cream,red)
  verandah(b,0,0,25,4,11)
 })
 const d=w.site('duntroon',3724.4,396.2,58.47)
 d.stage(1825.4,1828,b=>{
  cottage(b,-24,-21,11,5,2.8,wood,0x8c7952,false)
 },{down:1862,gone:1875})
 d.stage(1833,1835.7,b=>{
  cottage(b,0,0,27,11,4.37,rock,0x77756c)
  for(const sign of [-1,1])verandah(b,0,0,27,4.15,11,sign)
  cottage(b,9,-12,11,9,4,0xb9a38a)
 })
 d.stage(1862,1865.2,b=>{
  b.facade(-17.2,-1,0,12.6,10,17,2,0xd7c3a6)
  b.roof(-17,9,0,13.4,17.6,3,slate)
  verandah(b,-17,0,12,8.3,17,1,tin)
  for(const x of [-22,-12])b.box(x,8,-.66,1.21,4.1,1.17,cream)
 })
 d.stage(1911,1915,b=>{
  cottage(b,3,-21,28,10,4,cream,0x88837b)
  cottage(b,17,-7,9,18,4,cream,tin)
 })
 const y=w.site('yarralumla',-4087,465,15.98)
 y.stage(1830,1835,b=>{
  cottage(b,0,0,17,7,3.37,0xbfaa8c,0x918174)
  verandah(b,0,0,17,3.3,7,-1)
  fence(b,21,11,18,35)
 },{down:1890.6,gone:1891.1})
 y.stage(1891,1893,b=>{
  b.facade(0,-1.9,1,29,10.9,16,2,0xcaa981,glass,3.25)
  b.roof(0,9,1,29.6,16.6,3.5,slate)
  for(const s of [-1,1]){
   b.facade(10*s,0,-8,9,9,10,2,0xe2c3a1)
   b.roof(10*s,9,-8,10,11,3.3,slate,false)
   for(const z of [2,-8])b.box(11*s,8,z,1.22,5.6,1.5,brick)
  }
  verandah(b,0,0,11,8.07,16,-1)
 })
 y.stage(1925.4,1927,b=>{
  b.flag(0,11,1,11,3.8)
  b.facade(0,-1,13.6,46,9.4,9,2,cream)
  b.roof(0,8.4,13.6,47,10,3.1,slate)
  b.box(0,0,20,10,4.9,4.5,stone)
  for(let k=-4;k<5;k+=2)b.cylinder(k,0,24,.22,4.5,white)
  b.box(0,4.48,22,10,.57,6.8,white)
 })
 const l=w.site('lanyon',-4927,21444,72.92)
 l.stage(1835,1838,b=>{
  cottage(b,0,-34,19,7,3.42,rock,slate)
  fence(b,-22,-14,16,26)
 })
 l.stage(1858,1859.9,b=>{
  cottage(b,0,0,29,11,4.8,white,0x777b73)
  for(const s of [-1,1])verandah(b,0,0,29,4.28,11,s,0x89948b)
  cottage(b,-7,10,10,7,3.45,cream)
  cottage(b,8,10,10,7,3.45,cream)
 })
 const school=w.site('school',1589,-985,10.7)
 school.stage(1844,1845.7,b=>cottage(b,0,0,13,6,3.6,rock,0x6b706f,false))
 const st=w.site('johns',1646.7,-957.1,10.68)
 st.stage(1841,atDate(1845,3,12),b=>{
  b.box(0,-1.5,0,18,7,6.55,rock)
  b.roof(0,5.5,0,18.6,7.02,3.62,0x656767,false)
  b.box(-12.4,-.37,0,.24,3.48,1.87,0x4e3c2c)
  for(const s of [-1,1]){
   for(let i=-8;i<=8;i+=4)b.box(i,0,s*3.41,.7,5.3,.96,0xc6ac8d)
   for(let i=-6;i<=6;i+=4){
    b.box(i,1.24,s*3.33,1.18,2.95,.18,glass)
    b.face([[i-.59,4,s*3.41],[i+.59,4,s*3.41],[i,4.96,s*3.41]],glass)
   }
  }
  b.box(9.5,-.85,0,4.5,5.54,5.5,0xbf9f7e)
  b.roof(9.5,4.69,0,5,6.2,2.9,slate,false)
 })
 st.stage(1841,1845,b=>{
  b.box(-10.36,-1,0,4,12,4,0x918875)
  b.roof(-10.36,11,0,5,5,2,slate)
  for(const y of [3.88,7.36,10.66])b.box(-10.36,y,0,4.23,.29,4.23,stone)
  for(const s of [-1,1]){
   b.box(-10.36,8.17,s*2,1.32,1.93,.13,glass)
   b.box(-10.36+2*s,8.17,0,.12,1.93,1.31,glass)
   b.box(-12.36,0,s*1.6,.41,10.8,.43,0xc7ad8a)
  }
  b.bar([-10.36,12.48,0],[-10.36,14.15,0],.094,iron)
  b.bar([-10.36,13.63,-.41],[-10.36,13.63,.41],.094,iron)
 },{down:1864,gone:1865})
 st.stage(1865,1870,b=>{
  b.box(-10.77,-1,0,4.73,15,4.86,0xc7b08b)
  b.box(-13.157,-.1,0,.27,3,1.58,0x533631)
  b.cylinder(-13.15,3,0,.245,.71,0x493627,.07,7)
  for(let j=-2;j<3;j++)b.box(-13.32,.16,j*.266,.1,2.77,.032,0xa17240)
  for(const sx of [-1,1])for(const sz of [-1,1]){
   b.box(-10.77+sx*2.2,0,sz*2.3,.67,15,.65,rock)
   b.box(-10.77+sx*.55,9.7,sz*2.46,.71,2.97,.13,glass)
   b.box(-10.77+sx*2.39,9.7,sz*.55,.13,2.97,.71,glass)
  }
  for(const h of [4.56,8.7,13.6])b.box(-10.77,h,0,5.1,.39,5.1,cream)
 })
 st.stage(1877,1878.9,b=>{
  b.cylinder(-10.77,0,0,2.81,11.5,0x686d6b,.113,8)
  b.bar([-10.77,11.5,0],[-10.77,13.15,0],.086,iron)
  b.bar([-11.32,12.45,0],[-10.22,12.45,0],.086,iron)
 },{base:14})
 const c=w.site('blundells',1755.6,-379.9,101.47)
 c.stage(1859.25,1860.6,b=>{
  cottage(b,0,0,11.9,5.44,3,0xb9a483,0x99948a,false)
  verandah(b,0,0,11.9,3.3,5.44,1,0x828479)
  fence(b,1,1,23,19)
 })
 c.stage(1887,1890,b=>cottage(b,5.51,-4.31,5.2,3.5,2.8,rock,tin,false))
}
// Follow the terrain when constructing pre-lake roads. Later approaches replace
// these as the basin is cut, so early crossings do not hang above the lake.
export function path(b:Craft,w:Works,coords:Point[],year:number,width:number,tint:number,offset=.32){
 const fine:Point[]=[coords[0]]
 for(let k=1;k<coords.length;k++){
  const [x,z]=coords[k-1],[a,v]=coords[k]
  const n=Math.ceil(Math.hypot(a-x,v-z)/4)
  for(let i=1;i<=n;i++)fine.push([x+(a-x)*i/n,z+(v-z)*i/n])
 }
 let prev:V[]|undefined
 for(const p of chain(fine,year)){
  const points=[-1,1].map(sign=>{
   const x=p.x+p.dx*width*.5*sign,z=p.z+p.dz*width*.5*sign
   return [x,w.ground.height(x,z,year)+offset,z] as V
  })
  if(prev)b.face([prev[0],points[0],points[1],prev[1]],tint)
  prev=points
 }
}
export function passages(w:Works){
 const track=w.site('early-roads',0,0,0,0)
 const soil=0xad8e63
 const road=(age:number,gone:number,width:number,tint:number,...parts:Point[][])=>{
  track.stage(age,age+.52,b=>{for(const p of parts)path(b,w,p,1958,width,tint)},{motion:'appear',down:gone-.5,gone,estimate:true})
 }
 road(1833,1918,4.4,soil,[...accessTracks[2],[152,-1134],[499,-1162],[1034,-1077],[1565,-1023],[2022,-897],[2536,-690],...accessTracks[0]],[[1587,-1020],[1615,-977],[1640,-967]])
 road(1843,1927,3.4,soil,[[1589,-987],[1499,-1450],[1450,-1958],[1390,-2590],[1523,-3309],[1780,-4454]],[...accessTracks[1],[4960,1406],[5568,2154],[6888,2655]])
 road(1850,1927,4.1,soil,[[-4091,492],[-3596,595],[-3236,808],[-2309,1040],[-1729,1363],[-859,1396],[-202,1560],[569,1649],[1470,1926],[2411,2288],[3690,3003],[6060,3840]])
 road(1860,1959,3.66,soil,[[1757,-380],[1710,-532],[1663,-827],[1642,-954]])
 road(1919.6,1963.81,8.6,0x797268,[[245,489],[289,237],[324,-4],[352,-221],[375,-366],[406,-571]],[[440,-791],[465,-965],[507,-1199],[556,-1498]])
 road(1915.42,1920.3,5.4,soil,[[245,489],[289,237],[324,-4],[352,-221],[375,-366],[406,-571]],[[440,-791],[465,-965],[507,-1199],[556,-1498]])
 road(1911.5,1961.1,4.7,0x90785c,[[-487,-899],[-454,-685],[-382,-523],[-307,-448],[-162,-354],[-45,-291],[60,-257]],[[157,-224],[258,-185],[341,-162],[320,-4],[265,177]])
 road(1854,1929.4,3.4,soil,[[1078,394],[1118,91],[1152,-31],[1297,-167],[1391,-273],[1516,-519],[1591,-862]])
 road(1929,1961.77,4.8,0x85725a,[[1078,394],[1118,91],[1152,-31],[1263,-127]],[[1331,-208],[1433,-317],[1535,-522],[1591,-862]])
 road(1913,1926.86,5.8,0x9c7d60,[[2388,2567],[2123,2097],[1891,1705],[1697,1407],[1497,1215],[1315,1096],[980,898],[629,765],[324,649],[261,467],[222,204]])
 // Site compounds and a representative construction camp near the Causeway.
 const camp=w.site('camp',2524,1795,-32)
 camp.stage(1923,1925.5,b=>{
  for(let j=-4;j<=4;j++)for(const side of [-1,1]){
   b.box(j*10,-1,side*16,5.1,3.4,9.3,0xb2a48e)
   b.roof(j*10,2.4,side*16,5.55,9.6,1.93,0x83877c,false)
  }
 },{down:1956,gone:1961,estimate:true})
}

