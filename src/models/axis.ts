import {Craft,Works,stone,white,glass,iron,bronze,slate,type V} from './craft'
import {atDate,radians} from '../math'
import {path} from './early'
import {highCourt} from './court'
import {nationalGallery} from './gallery'
import {paradeStart,paradeOpen} from '../anzac'
import {hebeBeds} from './parade'
const sandstone=0xdac3a1,copper=0x5e8e7a
// In the original ground floor plan (GML 2022, fig. 2.10) the
// transepts measure approximately 60 m across, against a 125 m axis.
// The later cross-arm is 100 m. The dome is centred over the hall,
// about 8.5 m behind the mapped building centroid.
function colonnade(b:Craft,s:number){
 const x=s*16.85
 b.box(s*14,-5,34,12,8.24,60,sandstone)
 b.box(x,3.15,34,6.7,6.37,60,sandstone)
 b.box(x,9.44,34,7,1,60,0xd2c1a2)
 b.box(x,10.37,34,6.3,.36,59,0xb4ad99)
 const wall=s*13.44
 b.box(wall,3.16,33,.35,5.82,53,0x82624e)
 b.box(11*s,8.7,33,5.8,1.2,54,sandstone)
 b.box(11*s,9.88,33,6.04,.29,54,0x998f79)
 b.box(8.24*s,3.08,33,.56,1.28,53.6,0xd5b993)
 b.box(8.24*s,4.27,33,.68,.24,53.6,0xf4e4c0)
 // Fifteen cloister arches down each side.
 for(let i=0;i<16;i++){
  const z=6.66+i*3.48
  b.box(8.52*s,3.14,z,1,5.6,.66,sandstone)
  b.box(8.52*s,7.18,z,1.17,.25,.89,stone)
  if(i===15)continue
  for(let j=0;j<10;j++){
   const arch=(n:number,side:number):V=>[side*s,7.23+1.42*Math.sin(n*Math.PI/10),z+1.74-1.42*Math.cos(n*Math.PI/10)]
   const a=arch(j,8.02),c=arch(j+1,8.02)
   b.face([a,c,[c[0],9,c[2]],[a[0],9,a[2]]],sandstone)
   b.face([a,c,arch(j+1,9),arch(j,9)],0xc3aa86)
  }
 }
 for(let i=0;i<17;i++){
  const z=16.2+i*2.86
  b.box(20.2*s,.4,z,.12,2.96,1.62,glass)
  b.box(20.28*s,.38,z,.14,2.99,.15,0x9a9789)
 }
}
function hall(b:Craft){
 const z=-8.6
 b.box(0,-2,z,20.9,19.72,20.9,sandstone)
 b.box(0,17.63,z,21.32,.62,21.32,0xd6be9d)
 for(let side=0;side<4;side++){
  const a=side*Math.PI/2
  const p=(x:number,y:number,d:number):V=>[x*Math.cos(a)+d*Math.sin(a),y,z-x*Math.sin(a)+d*Math.cos(a)]
  const window=(i:number):V=>p(Math.cos(i*.05*Math.PI)*3.19,11.4+Math.sin(i*.05*Math.PI)*3.2,10.83)
  b.box(...p(0,2.6,10.56),12,13.4,.5,0xe3cfa9,-90*side)
  b.box(...p(0,5.8,10.81),6.36,5.64,.08,glass,-90*side)
  for(let j=0;j<20;j++){
   const q=window(j),r=window(j+1)
   b.face([p(0,11.36,10.84),q,r],glass)
   b.bar(q,r,.21,0xc5b69c)
  }
  for(let j=-2;j<3;j++){
   const x=1.06*j
   b.bar(p(x,5.8,10.9),p(x,11.4+Math.sqrt(10.13-x*x),10.9),.145,0xa19987,true)
  }
  b.bar(p(-3.22,11.42,10.9),p(3.22,11.42,10.9),.154,0xb6a786,true)
  for(const s of [-1,1]){
   b.box(...p(6.32*s,1.4,10.93),1.71,13.44,1.46,sandstone,-90*side)
   b.box(...p(6.32*s,14.76,10.93),1.84,.36,1.71,stone,-90*side)
  }
 }
 b.cylinder(0,18.2,z,9.8,1.37,0xcab797,9.04,24)
 b.cylinder(0,19.49,z,9.05,1.5,sandstone,9.05,32)
 for(let j=0;j<16;j++){
  const a=j*Math.PI/8
  b.box(Math.cos(a)*9,19.87,z+Math.sin(a)*9,.91,.62,.24,0x928271,a/radians+90)
  const at=(t:number):V=>[Math.cos(t)*Math.cos(a)*8.44,21.4+Math.sin(t)*7.22,z+Math.cos(t)*Math.sin(a)*8.44]
  for(let i=0;i<10;i++)b.bar(at(i*Math.PI/20),at((i+1)*Math.PI/20),.085,0x557b69)
 }
 b.cylinder(0,20.92,z,9.16,.61,0xd2b993,9.16,32)
 b.sphere(0,21.4,z,8.43,7.21,8.43,copper,true)
 b.cylinder(0,28.57,z,.44,.3,bronze)
}
export function memorial(w:Works){
 const m=w.site('memorial',2443.7,-1728.7,37.41,40.49)
 m.stage(1936.4,1939,b=>{
  b.box(0,-6,4,40.3,6.06,117,0xc8ac8c)
  b.box(0,-6,-7,60,6.06,42,0xc7b698)
  b.box(0,-4.62,65,15.2,4.65,2.84,stone)
  b.stairs(0,-1.94,66.36,9.1,11,.41,.18,1)
  for(const s of [-1,1])b.box(6.04*s,-4.6,67,3.18,5.29,6.6,sandstone)
 })
 const opening=atDate(1941,11,11)
 m.stage(1938,opening,b=>{
  for(const s of [-1,1]){
   b.box(24.71*s,-5,-7.4,11.41,16.3,43,sandstone)
   b.box(24.71*s,11.17,-7.4,11.63,.55,43.36,0xdac7a9)
   b.box(24.71*s,11.72,-7.4,10,.38,42,0xafa899)
   b.box(29.54*s,-3,-7.4,1.57,14.38,8.63,0xd0b99a)
   for(let j=0;j<11;j++){
    b.box(s*30.37,.27,-26+j*3.72,.26,2.59,1.64,glass)
    b.box(s*30.53,.27,-26+j*3.72,.11,2.63,.13,0xaa9e8c)
   }
   for(let j=0;j<3;j++)b.box(s*(22.7+2.8*j),.22,14.16,1.46,2.72,.21,glass)
   colonnade(b,s)
   b.box(14.1*s,-3.9,62.01,12.23,14.37,7.13,sandstone)
   b.box(14.1*s,10.44,62.01,12.49,.33,7.31,0xceb897)
   b.box(6.17*s,-.14,62,3.42,14.74,8.82,0xe4cda9)
   b.box(6.17*s,14.49,62,3.69,.43,9.02,stone)
   b.box(6.17*s,14.91,62,3.18,.19,8.52,0x9c9283)
   b.box(3.91*s,.1,63,1.1,6.89,3.8,0xc5a988)
   b.box(2.42*s,.05,64.15,1.25,2.83,1,0x7f745d)
   b.box(2.42*s,2.84,64.15,1.33,.24,1.1,0xdfcaab)
  }
  b.box(0,3.02,59,12,6.25,4.3,sandstone)
  b.box(0,5.91,63.17,10,4.22,3.97,0xe1c8a2)
  b.box(0,6.72,65.22,8.17,.43,.18,bronze)
  for(const s of [-1,1]){
   b.box(s*2.72,7.69,65.22,1.61,1.91,.15,glass)
   b.box(s*1.1,7.69,65.22,.68,1.91,.15,glass)
  }
  b.box(0,0,58.23,11,3.48,.31,0x373739)
  b.box(0,0,31,6.43,.17,25.1,0x987f60)
  b.box(0,.15,31,5.67,.08,24.25,0x3b5860)
  b.box(0,-6,-30,39,18.07,29.4,sandstone)
  b.box(0,12,-30,38.48,.28,28.9,0xbeb095)
  b.cylinder(0,-6,-45.6,8.24,18,sandstone,8.24,20)
  b.box(0,0,-8.3,39.73,10.47,20.42,sandstone)
  b.stairs(0,0,2.65,12,13,.37,.182,1)
 })
 m.stage(1939,1941.85,hall)
 m.stage(1957,atDate(1959,5,4),b=>{
  b.box(0,2.32,2.63,3.36,3.47,.24,0x51483b)
 })
 m.stage(1968,1971.23,b=>{
  for(const s of [-1,1]){
   b.box(40*s,-6,-7.4,19.88,17.46,43,sandstone)
   b.box(40*s,11.32,-7.46,20.41,.62,43.21,0xd2bda0)
   b.box(40*s,11.95,-7.42,19,.22,41,0xafac99)
   b.box(39.83*s,12.11,-7.5,10,1.26,24,0x939892)
   b.roof(39.83*s,13.3,-7.5,10,24,1.17,0xbabbaf)
   for(let j=0;j<7;j++){
    b.box(s*(31.92+j*2.64),.2,14.17,1.27,2.64,.24,glass)
    b.box(s*(31.92+j*2.64),7.85,14.17,.47,1.59,.2,glass)
   }
  }
 })
 m.stage(1988,1988.85,b=>{b.cylinder(0,.2,18.98,.48,.87,0xda994f,.14)})
 m.stage(1999,2001.45,b=>{
  b.box(0,-6,-87,89,13,47,0x888578)
  b.roof(0,7,-87,94,55,6,0x84918c)
 },{down:2021.4,gone:2022.1})
 m.stage(2022.18,2025.74,b=>{
  b.box(0,-6,-90,100,15.28,45,0x756c62)
  for(let i=-10;i<10;i++){
   const x=i*5+2.5,d=51+7*Math.cos(x*.056)
   b.box(x,8,-88,5.1,3.86+3.76*Math.cos(x*.04),d,0xbdbaa8)
   b.box(x,5.35,-53,5.17,1.08+Math.cos(x*.071),32,0x94aba6)
   b.box(x,7.44+Math.cos(x*.071),-53,.43,.24,32,white)
  }
 })
 m.stage(2022.4,atDate(2025,2,3),b=>{
  b.box(0,-5,89,65,2.84,31,0xdac5a7)
  b.box(0,-3.04,79,49,1.28,11,0x869c9a)
  for(const s of [-1,1])b.box(s*31,-4,86,5,2.4,36,0xd0b890)
 })
 const parade=w.site('parade',0,0,0,0)
 const aligned=(d:number,off:number):[number,number]=>[2443.7-d*.605+off*.796,-1728.7+d*.796+off*.605]
 parade.stage(1941.29,1941.87,b=>{
  path(b,w,[aligned(69,0),aligned(153,0)],2026,8.33,0xdecbb0,.4)
  path(b,w,[aligned(83,0),aligned(83,-74)],2026,12.11,0xe1c8ae,.38)
  path(b,w,[aligned(83,17),aligned(83,0)],2026,20.21,0xe1c8ae,.46)
  for(const radius of [36,52,67]){
   const outline: [number,number][]=[]
   for(let j=-20;j<=20;j++){
    const a=j/16
    outline.push(aligned(67+Math.cos(a)*radius,Math.sin(a)*radius*.87))
   }
   path(b,w,outline,2026,3.6,0x7e8352,.24)
   path(b,w,outline,2026,.96,0xaea16e,.31)
  }
 },{motion:'appear',down:2004,gone:2004.3})
 parade.stage(1941.29,1941.87,b=>{
  path(b,w,[aligned(153,0),aligned(181,0)],2026,8.33,0xdecbb0,.4)
 },{motion:'appear',down:paradeStart,gone:paradeOpen})
 parade.stage(1962,1962.25,b=>{
  const [x,z]=aligned(108,0),h=w.ground.height(x,z)
  for(let i=0;i<3;i++)b.box(x,h+i*.21,z,7.2-i,.21,4.2-.8*i,0xd0b598,37.26)
  b.box(x,h+.63,z,3.64,1.51,1.52,0xcdb890,37.26)
 },{motion:'appear',down:2022,gone:2022.28})
 parade.stage(2004.2,2004.9,b=>{
  path(b,w,[aligned(74,0),aligned(153,0)],2026,82,0xbfaf94,.22)
 },{motion:'appear'})
 // The gravel itself is rendered on the street surface in paradeInk.
 parade.stage(paradeStart,paradeOpen,b=>hebeBeds(b,w),{motion:'appear'})
 for(let j=0;j<6;j++)for(const s of [-1,1]){
  const [x,z]=aligned(418+j*151,56*s)
  const at=[1968,1973,1985,1990,1995,2001][j]
  w.site('parade-'+s+'-'+j,x,z).stage(at-1,at,b=>{
   b.box(0,-1.12,0,18,1.66,25,0xbfb7a5)
   b.box(0,.55,0,3.25,4.88,10,0x98765c)
   b.box(-s*2.7,.55,0,1.21,3.18,10,0xa9a08a)
  })
 }
}

export function institutions(w:Works){
 const l=w.site('library',632.8,2.8)
 l.stage(1963.9,1966.86,b=>{
  b.box(0,-3.7,0,114,6.5,55,0xbeb19a)
  b.box(0,2.8,0,115,.68,55,stone)
  b.box(0,-3,32,55,4.42,11,0xbbada1)
  b.stairs(0,1.34,27.34,38,13,.55,.164,1)
 })
 l.stage(1965.43,atDate(1968,8,15),b=>{
  b.box(0,3.45,0,101,19,43,0x3a5052)
  for(let i=1;i<5;i++)b.box(0,3.4+i*3.58,0,101.21,.76,43.3,0x616b62)
  // The Library's sixteen by eight external colonnade.
  for(let i=0;i<16;i++)for(let j=0;j<8;j++){
   if(i>0&&i<15&&j&&j!==7)continue
   const x=(i-7.5)*7.13,z=(j-3.5)*7.02
   b.box(x,3,z,2.04,18.86,2.04,0xf8f2e8)
   b.box(x,21.37,z,2.95,.99,3,stone)
  }
  b.box(0,22.18,0,112.6,1.6,53.8,white)
  b.box(0,23.78,0,105,.75,49,0xcac7ba)
  for(let i=-9;i<=9;i++)b.box(i*5.47,24.49,0,2.4,.66,36,0xadafa8)
  b.box(0,3.6,22.78,31,5.1,2,glass)
  b.box(0,8.58,25,35,.6,7,white)
  b.flag(0,24,0,14.4,4.35)
 })
 highCourt(w)
 nationalGallery(w)
 const science=w.site('questacon',796.2,226.6)
 science.stage(1986,1988.9,b=>{
  b.cylinder(-2,-2,-6,25,17,0xf5eee1,25,48)
  b.cylinder(-2,15,-6,25.6,1.64,white,25.6,48)
  b.cylinder(-2,16.65,-6,14,2.2,0xb8c3c3,11,48)
  b.cylinder(-2,18.85,-6,9,1,glass,6,36)
  b.box(-7,-1,24,44,13,31,0xc8bbaa)
  b.box(-7,12,24,45,1,32,stone)
  b.box(13,0,-35,23,9.4,23,white)
  for(let i=-4;i<5;i++)b.box(i*3-5,0,39,2.4,7,.9,glass)
  b.box(-14,7,37,33,1.55,12,0x47778b)
 })
 const portrait=w.site('portrait',1023,383)
 portrait.stage(2006.7,2008.93,b=>{
  for(let i=-2;i<=2;i++){
   b.box(i*14,-1,-1,12,10.3,81,i%2===0?0xae8b69:0x8a6346)
   b.box(i*14,9.3,-1,12.9,1,81,0xc0bdaa)
   b.box(i*14-6.5,0,-1,1.7,10,75,glass)
   b.box(i*14,0,39,10,6.7,2,0x354b52)
   b.box(i*14,7,39,14.1,1.8,15,0xbd9662)
  }
 })
 const reg=w.site('regatta',816.6,-664,6.68,17)
 reg.stage(1962,1963.15,b=>{
  b.box(0,-5,-4,39,12.9,27,0xbfb099)
  b.box(0,0,8.1,45,6.2,13,glass)
  b.box(0,6.2,8.1,54.2,.86,17,white)
  for(let i=-22;i<=22;i+=4)b.cylinder(i,-1,15,.25,7.3,stone)
 })
}

