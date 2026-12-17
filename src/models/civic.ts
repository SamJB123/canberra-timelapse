import {Craft,Works,white,stone,glass,iron,brick,slate,type V} from './craft'
import {atDate} from '../math'
import {cottage,path} from './early'

const cream=0xf1deaf, terracotta=0xae5031, cream2=0xe2cb98
/** A pier and plaster arch, axis parallel to X. */
function arches(b:Craft,x:number,y:number,z:number,count:number,step:number,height:number,depth=.53,c=cream){
 const r=step*.439,spring=height-r
 for(let i=0;i<count;i++){
  const xx=x+(i-(count-1)/2)*step
  for(let k=0;k<10;k++) {
   const pt=(j:number):V=>[xx+r*Math.cos(Math.PI*j/10),y+spring+r*Math.sin(j*Math.PI/10),z]
   const a=pt(k),e=pt(k+1)
   b.face([a,e,[e[0],y+height+.17,z],[a[0],y+height+.17,z]],c)
   b.bar(a,e,.215,c,true)
  }
 }
 for(let i=0;i<=count;i++){
  const xx=x+(i-count/2)*step
  b.box(xx,y-.61,z,.142*step,spring+.64,depth,c)
  b.box(xx,y+spring-.26,z,.198*step,height+.44-spring,depth,c)
  b.box(xx,y+spring-.19,z,.245*step,.31,depth+.21,stone)
  b.box(xx,y-.38,z,.231*step,1.02,depth+.12,cream2)
 }
}
function row(b:Craft,x:number,z:number,width:number,sign:number){
 b.facade(x,-.95,z-sign*1.25,width,10.65,14.6,2,cream,glass,3.43)
 b.roof(x,9.62,z,width+.55,17.95,2.73,terracotta)
 const edge=z+sign*8.61
 b.box(x,4.44,edge,width,5.17,.67,cream)
 const n=Math.round(width/4.6),d=width/n
 arches(b,x,.08,edge,n,d,4.48,.68)
 b.box(x,4.37,edge,width,.46,1.07,cream2)
 for(let i=0;i<n;i++){
  const xx=x+(i-(n-1)/2)*d
  b.box(xx,5.39,edge+sign*.32,2.09,2.8,.21,white)
  b.box(xx,5.57,edge+sign*.45,1.72,2.45,.11,glass)
  b.box(xx,5.52,edge+sign*.55,.13,2.57,.08,white)
  b.box(xx,7.14,edge+sign*.55,1.74,.11,.08,white)
  b.box(xx,5.19,edge+sign*.41,2.29,.22,.7,cream2)
 }
 b.box(x,9.23,edge,width,.51,1.28,white)
 b.box(x,-.66,z+sign*9,width,1,5.9,0xbdb8a2)
}
function arcade(w:Works,id:string,x:number,z:number,sign:number){
 // Each facing block grew as traders finished individual lots, in stages.
 const stage=w.site(id,x,z,8.68).stage
 const wing=(at:number,to:number,s:number)=>{
  const d=w.site(id+'-wing',x+s*34.65,z+s*5.28,98.68)
  d.stage(at,to,b=>row(b,0,0,99,-s))
 }
 wing(1925.98,1926.92,sign)
 stage(1927,1934,b=>row(b,0,41,52,1))
 stage(1932,1938,b=>row(b,0,-41,52,-1))
 wing(1938,1946,-sign)
}
// First ACT Assembly. Local axes follow the six-storey wing of Finlay
// Crisp Centre. Setbacks and footprint read from Overture in MGA 55.
function assembly(w:Works){
 const site=w.site('assembly',875,-1476,-52.74,14.15,10300)
 site.stage(1986.92,1988.4,b=>{
  b.box(.72,-2.48,2.4,83.7,22.3,15.04,0xc4b6a4)
  b.box(.67,-2.3,-6.25,77.9,22.2,2.44,0xbda992)
  b.box(.7,-2.3,-8.41,72.1,22.2,2.06,0xd0bba8)
  b.box(.85,-1.2,-9.56,65.96,21.1,1.3,0xc5b5a3)
  for(let k=0;k<6;k++){
   const y=k*3.24
   for(const [nx,wide,z] of [[.9,65.95,-10.27],[.7,83.27,10.08]]){
    b.box(nx,y+.73,z,wide,1.98,.21,0x475566)
    const n=Math.round(wide/2.25)
    for(let i=0;i<=n;i++)b.box(nx+wide*(i/n-.5),y+.64,z,.125,2.23,.39,0x3d4041)
    b.box(nx,y+2.82,z,wide,.21,.47,0xe0cdc0)
   }
   for(const x of [-41.14,42.57]){
    b.box(x,y+.73,2.42,.2,1.98,14.1,0x4e5e67)
    for(let j=-2;j<=2;j++)b.box(x,y+.71,2.42+j*2.34,.28,2.02,.14,0x2c3541)
    b.box(x,y+2.82,2.42,.42,.24,14.8,0xd1c3b2)
   }
  }
  for(const d of [-1,1]){
   b.box(.7+d*32.91,-1,-9.9,1.01,21,1.66,0xd2c5b4)
   b.box(.7+d*35.27,-1,-9.6,3.17,21.2,.48,0xa38c7b)
   b.box(.7+d*37.25,-1,-7.63,3.37,21.2,.45,0xb69882)
  }
  b.box(.67,19.76,.15,71.77,.81,18.97,0xbcb7b1)
  b.box(2,20.51,2.7,25,1.37,5.6,0x8b8881)
  for(let j=-2;j<=2;j++)b.cylinder(2+j*3.83,21.85,2.7,1.12,.42,iron)
  b.stairs(0,-1.61,-10,10.21,12,.34,.186)
  b.box(0,3.16,-12.2,12.33,.53,4.96,0xd3cabe)
  for(const x of [-4.7,4.7])b.cylinder(x,-.84,-13.47,.23,4.03,0xe1d0bf)
 })
}
export function civic(w:Works){
 assembly(w)
 // Interim gravel approaches before the two main avenues are surfaced.
 const site=w.site('civic-roads',0,0,0,0,11300)
 site.stage(1924.52,1925.8,b=>{
  for(const side of [-1,1]){
   const u=side*19
   path(b,w,[[570+u,-1594],[610+u,-1747],[634+u,-1881],[653+u,-2005],[692+u,-2251],[765+u,-2756]],1926,9.4,0xb39875,.26)
   for(let j=0;j<17;j++){
    const x=608+j*4.6+side*4,z=-1718-j*30.17
    const y=w.ground.height(x,z,1926)
    b.cylinder(x,y-.28,z,.12,3.2,0x715133,.08,5)
    b.sphere(x,y+3,z,1.17,1.36,1.06,j%2?0x708944:0x667844)
   }
  }
 },{down:1927.87,gone:1928.5,motion:'appear',estimate:true})
 site.stage(1924.99,1925.89,b=>{
  path(b,w,[[423,-1843],[478,-1884],[508,-1893],[613,-1877],[655,-1870],[754,-1853],[818,-1831]],1926,13.27,0xb0997a,.29)
  path(b,w,[[411,-2041],[526,-2024],[652,-2005],[777,-1985],[866,-1969]],1926,8.73,0xa18b6f,.29)
  path(b,w,[[506,-1894],[526,-2024]],1926,7.6,0xa18b6f,.23)
  path(b,w,[[756,-1859],[777,-1985]],1926,7.6,0xa18b6f,.23)
 },{down:1931.43,gone:1933.4,estimate:true,motion:'appear'})
 arcade(w,'melbourne',568.5,-1950,1)
 arcade(w,'sydney',714,-1928,-1)
 const hotel=w.site('hotel',135,300,8.8)
 hotel.stage(1922,1924.96,b=>{
  b.facade(0,-1.15,-11,129,6.37,17.4,1,cream)
  b.roof(0,5.22,-11,131,19.1,4.1,terracotta)
  b.facade(0,-1,-24,37,8.2,15,2,cream)
  b.roof(0,7.2,-24,39,16,3,terracotta)
  for(const side of [-1,1]) {
   for(let i=-2;i<3;i++){
    const z=i*31+1
    b.facade(46*side,-1,z,61,5,11,1,cream)
    b.roof(46*side,4,z,62,13.42,2.41,terracotta)
   }
   b.facade(29*side,-1,0,8,5.3,126,1,stone)
   b.roof(29*side,4.3,0,9.57,128,1.71,terracotta)
  }
  for(let k=-3;k<=3;k++)b.cylinder(2.96*k,0,-36,.26,4.4,white)
  b.box(0,4.3,-34,21,.7,7,cream)
 })
 hotel.stage(1985.7,1988,b=>{
  b.facade(0,-1,70,144,15.53,18,4,cream)
  b.roof(0,14.53,70,144,18,2.6,terracotta)
  for(const s of [-1,1]){
   b.facade(72*s,-1,22,15,14.4,89,4,cream)
   b.roof(72*s,13.4,22,16.5,90,2.3,terracotta)
  }
 })
 const hall=w.site('albert',225,105,8.71)
 hall.stage(1927.44,atDate(1928,3,10),b=>{
  b.facade(0,-1.25,0,44,10.3,23,2,0xe4c69a)
  b.roof(0,9.2,0,45.2,25,4.6,terracotta)
  b.box(0,-1.2,13.1,30,8.2,6,cream)
  b.roof(0,7,13.1,31.2,7,2,terracotta)
  arches(b,0,0,17.1,7,4.2,5.3)
  b.box(0,5.34,16.4,30,.64,2,stone)
  b.box(0,.07,15,29,5.18,.7,glass)
  for(const side of [-1,1]){
   b.facade(21*side,-1,2,9,12,19,2,cream)
   b.roof(21*side,11,2,10,20,3,terracotta)
  }
  b.stairs(0,-1,17.63,25,7,.36,.186,1)
 })
 const lab=w.site('anatomy',-97,-1513,37.62)
 lab.stage(1929,1930.94,b=>{
  b.facade(0,-1,35,68,12.2,20,2,0xe4d4b8)
  for(const s of [-1,1]){
   b.facade(s*26,-1,-3,14,10.5,67,2,0xd6c3a2)
   b.facade(s*27,-1,37,15.2,12.8,15,2,stone)
  }
  b.facade(0,-1,-43,59,11,15,2,0xdbcba7)
  b.box(0,0,44,21,14,4,stone);b.box(0,0,46.2,12,10.1,.6,glass)
  b.box(0,11,46.2,13,.75,.7,0xd9c9a6)
  for(let j=-3;j<=3;j++)b.box(j*2,1,46.8,.8,10,1,stone)
  b.stairs(0,-.77,47,17,10,.36,.16,1)
 })
 const station=w.site('station',2385,2584,15.19)
 station.stage(1913,1914.6,b=>{
  b.box(0,-.82,-14,166,1.3,7.5,0x928574)
  cottage(b,2,-5,17,6,3.2,0xbc9e7a,slate)
 },{down:1964.9,gone:1965.7})
 station.stage(1965,1966.9,b=>{
  b.facade(0,-1,0,59,6.3,15,1,brick)
  b.box(0,-.44,-14,228,1.31,9.4,0xafaca2)
  b.box(0,5.3,0,63,.49,18,0xbeb8ab)
  b.box(0,4.46,-14,121,.5,11,0xcac7bb)
  for(let i=-56;i<=56;i+=7)b.box(i,0,-14,.27,4.52,.31,white)
  b.box(-9,0,7.6,19,4.17,.6,glass)
 })
 const power=w.site('powerhouse',1893,1705,47.37)
 power.stage(1913.13,1915.62,b=>{
  for(const s of [-1,1]){
   b.box(0,-1,s*10,56,17,18.6,0xb35e40)
   b.roof(0,16,s*10,57,19.52,3.6,slate,false)
   for(let k=-6;k<=6;k++){
    b.box(k*4.26,3,s*19.34,2.96,10.9,.21,glass)
    b.box(k*4.26,7,s*19.54,3.21,.19,.22,0xcfb188)
    b.box(k*4.26,1,s*19.54,.18,13,.19,0xb9b7a8)
    b.box(k*4.26+1.86,0,s*19.54,.7,16.48,1,brick)
   }
   for(const f of [-1,1])for(let k=-1;k<=1;k++)b.box(f*28,3,s*10+k*5,.22,10.6,3.5,glass)
   b.box(0,15.57,s*19.36,57,.46,.82,0xe3cfaa)
  }
 })
 power.stage(1914.5,1915.7,b=>{
  for(const s of [-1,1]){
   b.cylinder(17*s,-1,23,1.76,38,0x565859,1.29,16)
   for(let i=12;i<38;i+=5)b.cylinder(17*s,i,23,1.89,.36,iron)
  }
 },{down:1959,gone:1963})
 power.stage(2006,2007.4,b=>{
  b.box(-21.5,0,20,10,4,5,glass)
  b.box(-21.5,4,20,11,.64,6,0x939b98)
 })
 power.stage(2009,2010.6,b=>{
  b.cylinder(-16.4,0,22.1,1.82,25.2,0x8ebfc1,1.36,30)
  for(let i=1;i<25;i+=.5)b.cylinder(-16.4,i,22.1,1.88-i*.018,.048,0xe4f6ee,1.88-i*.018,18)
 })
}

