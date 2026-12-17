import {type Craft,type Works,type V} from './craft'
import {atDate} from '../math'

// OSM 16188973, ACT building perimeter, southern elevation in the precinct
// HMP (fig. 2.9), east and lake elevations in HCA CMP figs 6–7. The Court
// gives 40 m overall, the public hall 24 m. Intermediate heights and the
// exposed service volumes in ACT flight 1983/14/95 are interpretations.
const light=0xd9d4c6,concrete=0xccc7bb,edge=0xc0bdb3,steel=0x7b8586
const dark=0x334651,tile=0xac7f6c,bronze=0x64615b
function pane(b:Craft,x:number,z:number,lo:number,hi:number,length:number,side:number,axis=0,n=8,m=6,colour=dark){
 const span=length/n
 const piece=(a:number,y:number,d:number,w:number,h:number,t:number,c:number)=>{
  if(axis)b.box(x+d*side,y,z+a,t,h,w,c)
  else b.box(x+a,y,z+d*side,w,h,t,c)
 }
 piece(0,lo,-.088,length,hi-lo,.153,colour)
 for(let i=0;i<=n;i++){
  const a=(i-n*.5)*span
  piece(a,lo-.016,.062,.087,hi-lo+.032,.19,steel)
  if(i<n){
   piece(a+span/2,lo,.007,.047,hi-lo,.083,0x637783)
   if(i%3===1)piece(a+span/2,lo+.19,-.009,span-.094,hi-lo-.38,.022,0x425b68)
  }
 }
 for(let j=1;j<m;j++)piece(0,lo+(hi-lo)*j/m,.034,length,.071,.116,0x8b9592)
}
function louvres(b:Craft,x:number,z:number,width:number,y:number,side:number,run:number){
 const n=Math.ceil(width/.52)
 for(let i=0;i<n;i++){
  const u=x-width/2+(i+.5)*width/n
  b.bar([u,y+.044,z],[u,y+.86,z+run*side],.098,bronze,true)
 }
 b.box(x,y+.79,z+run*side,width,.14,.16,steel)
}
function glazing(b:Craft){
 // Tall recessed curtain walls and the supports visible behind the glass.
 for(const [s,x,width,z,lo,hi] of [[1,2.34,28.23,24.36,7.22,31.7],[-1,1.35,21.19,-23.81,7.1,29.43]]){
  pane(b,x,z,lo,hi,width,s,0,s===1?14:10,14,0x38515b)
  for(let j=0;j<=4;j++){
   const u=x+width*(j/4-.5)
   b.cylinder(u,lo-.04,z+s*.155,.108,hi-lo+.11,0xa9b0ac,.108,8)
   for(let k=0;k<7;k++){
    const h=lo+(hi-lo)*k/7
    b.bar([u,h,z+s*.121],[u+.28,h+(hi-lo)/14,z+s*.46],.046,steel)
    b.bar([u+.28,h+(hi-lo)/14,z+s*.46],[u,h+(hi-lo)/7,z+s*.121],.046,steel)
   }
  }
  b.box(x,hi,z+s*2.33,width,3.54,5.73,light)
  louvres(b,x,z+s*.19,width,hi-1.33,s,4.72)
 }
 // Entrance, automatic doors, lintel, paired stair and side ramp.
 b.box(1,7.38,25.41,19.35,3.11,2.14,0x283640)
 for(let i=0;i<6;i++){
  b.box(i*3.17-6.94,7.45,26.52,3.03,2.94,.158,0x537381)
  for(const s of [-1,1])b.box(i*3.17-6.94+s*.18,8.14,26.65,.049,1.32,.094,steel)
 }
 b.box(1,10.51,25.53,19.48,.29,2.57,0xb9b6aa)
 b.box(2,6.23,28.32,25.75,1.18,4.32,edge)
 for(let k=0;k<6;k++)b.box(2,6.29,30.73+k*.57,25.73,1.105-.158*k,.571,0xc9b8a1)
 b.box(-10.81,6.15,30.26,.34,1.53,7.53,light)
 b.box(14.81,6.14,30.26,.37,1.47,7.53,concrete)
 for(const x of [-9.75,13.39]){
  b.bar([x,8.29,30.3],[x,7.38,33.76],.061,steel)
  for(let k=0;k<3;k++)b.cylinder(x,7.14-.43*k,30.3+k*1.73,.034,1.14,steel)
 }
 // Southern corner glazing turns onto the west elevation.
 pane(b,-12.39,26.9,7.6,31.7,5.4,-1,1,3,14)
 pane(b,23.59,27.37,6.56,20.36,4.3,1,0,3,7)
 pane(b,25.63,28.16,6.53,20.32,3,1,1,3,7)
 pane(b,-16.96,13.55,8.42,13.28,13.14,-1,1,9,3)
 // Recessed clerestory above the hall.
 pane(b,-1.04,29.86,35.3,36.86,31.22,1,0,21,1)
 pane(b,7.1,-28.5,34.62,36.61,38.48,-1,0,26,1)
}
function masses(b:Craft){
 // Public hall and service cores. Stop each slab behind its curtain wall.
 b.box(2.2,4,-.27,29.31,29.72,46.72,0x536067)
 b.box(2.21,30.83,.1,27.9,6.09,47.19,concrete)
 b.box(-15.33,3.9,1.32,5.47,30.62,46.36,concrete)
 b.box(-14.42,5.95,27.09,1.96,29.09,7.01,light)
 b.box(-14.54,6.32,29.58,2.47,29.1,2.06,light)
 b.box(-4.45,6.23,27.39,1.95,25.66,6.61,light)
 b.box(18.63,1.5,1.56,5.48,36.74,57.94,concrete)
 b.box(18.71,6.03,29.06,5.35,32.31,3.12,light)
 b.box(23.11,20.26,26,5.16,17.87,8.94,light)
 b.box(21.53,6,27.62,.71,14.38,5.69,light)
 b.box(22.81,4.15,22.73,6.89,19.3,8.99,edge)
 b.box(-.68,36.82,26.21,32.1,2.14,8.51,light)
 b.box(-.39,35.13,27.44,32.38,.22,5.58,edge)
 b.box(20.74,38.1,20.76,8.09,1.62,19.45,concrete)
 // Western elevation. Stair tower, slit windows, projecting courtrooms.
 b.box(-21.52,5.93,15.59,12.24,7.29,16.72,edge)
 pane(b,-20.32,24.09,7.62,13.31,9.29,1,0,7,4,0x4c666d)
 louvres(b,-20.32,24.15,9.3,12.65,1,1.74)
 b.box(-21.27,6.37,25.34,7.2,2.37,2.24,light)
 for(let i=0;i<5;i++)b.bar([-24+i*1.28,8.74,26.38],[-24+i*1.28,11.18,26.38],.054,steel)
 b.box(-15.86,30.88,26.79,2.43,4.44,7.89,light)
 b.box(-14.57,35.24,26.68,3.38,1.65,3.52,edge)
 b.box(-26.76,4.25,16.76,3.62,25.46,19.59,concrete)
 b.box(-22.11,28.67,15.53,10.07,.95,17.81,edge)
 b.box(-23.27,13.16,16.17,5.26,15.95,17.27,light)
 b.box(-19.18,12.63,15.58,3.21,16.73,16.73,concrete)
 b.box(-18.96,13.22,24.27,10.76,15.68,.49,light)
 for(const y of [12.28,28.75])for(let j=0;j<25;j++){
  const z=6.93+.727*j
  b.bar([-25.6,y,z],[-28.9,y+1.19,z],.128,steel,true)
 }
 b.box(-18.81,-.12,-1.28,4.46,37.13,6.24,light)
 b.box(-20.02,35.29,.15,3.14,4.71,13.47,concrete)
 pane(b,-21.22,-1.39,17,35,2.04,-1,1,2,8)
 b.box(-25.37,-1.03,-12.61,20.73,24.95,18.78,concrete)
 b.box(-28.68,.88,-21.14,14.72,25.21,6.22,light)
 b.box(-34.68,6.1,-13.15,3.86,18.32,7.57,0x445d68)
 b.box(-36.52,-.84,-18.6,2.14,26.31,4.1,concrete)
 pane(b,-36.7,-12.63,5.72,24.9,7.71,-1,1,4,10)
 b.box(-25.01,1.6,-3.55,6.25,20.85,4.54,concrete)
 b.box(-19.81,4.62,-16.51,8.62,30.13,10.75,light)
 // Lake elevation and projecting office bays above the undercroft.
 b.box(-13.72,-1.52,-25.17,3.71,34.89,9.12,light)
 for(const x of [-9.9,12.88,25.91])b.box(x,-1.05,-26.49,2.23,33.59,6.27,light)
 b.box(8.21,29.32,-26.19,40.92,5.29,6.75,light)
 b.box(6.97,36.58,-24.42,39.87,2.02,10.31,concrete)
 b.box(-.28,4.7,-26.14,18.3,2.58,6.19,edge)
 pane(b,-.27,-25.66,.47,4.85,16.5,-1,0,8,3)
 for(const s of [0,1,2]){
  const h=14.22+4.44*s
  b.box(18.96,h,-25.23,11.41,.89,6.89,concrete)
  pane(b,19,-28.37,h+.89,h+4.44,11.36,-1,0,6,2,0x5a737d)
 }
 // Tall eastern colonnade against the road.
 for(let i=0;i<7;i++)b.box(27.42,-1.4,-25.88+i*8.9,2.73,28.25,1.55,light)
 b.box(24.25,26.32,-.5,8.41,8.19,56.71,light)
 b.box(24.79,35.81,-.68,6.09,2.86,49.23,concrete)
 b.box(21.66,5,-.72,1.89,21.49,46.85,concrete)
 pane(b,22.76,-.68,7.24,26.26,48.3,1,1,24,11)
 pane(b,27.42,-.72,34.55,35.78,48.77,1,1,27,1)
 // Recessed service well seen from above, capped with plant bays.
 b.box(2.14,32.34,-14.53,27.33,5.11,15.9,concrete)
 b.box(2.23,37.41,-14.12,26.88,.19,15.11,0xb4b3aa)
 b.box(-2.78,32.77,8.47,19.46,4.1,19.39,0x777e7c)
 for(let i=0;i<3;i++){
  b.box(-5.28+4.97*i,36.76,5+i*3,3.99,.98,6.44,0xadada4)
  for(let j=0;j<6;j++)b.box(-6.88+4.97*i+j*.65,37.78,5+i*3,.42,.09,5.47,steel)
 }
 b.box(-16.66,33.91,14.11,7.68,2.1,17.49,edge)
 b.box(11.41,34.16,6.88,5.87,3.26,26.41,concrete)
}

// The tiled walk meets Address Court at exactly 566.481 m AHD (model
// datum). Masonry first, then the original approach and Woodward cascade.
const level=6.481
function approach(b:Craft){
 // OSM 702946411, 1550035001, 1550035002. A continuous upper-level
 // forecourt across the service floor rather than steps ending in midair.
 const pad=(x1:number,x2:number,a:number,z:number,top=level)=>{
  const w=x2-x1,d=z-a,x=(x1+x2)/2,v=(a+z)/2
  b.box(x,-1.35,v,w-.032,top+1.27,d-.053,edge)
  b.box(x,top-.108,v,w,.108,d,tile)
  for(let i=1;i<d/4;i++)b.box(x,top-.01,a+i*4,w-.062,.024,.035,0x8f695c)
  for(let j=1;j<w/4;j++)b.box(x1+4*j,top-.016,v,.032,.039,d-.04,0x966d61)
 }
 pad(-34.55,15.32,20.34,83.76)
 pad(-37.2,30.96,83.76,91.98)
 pad(-37.2,14.52,91.98,99.03)
 b.box(15.45,5.57,56.67,.38,1.72,54.17,light)
 for(const z of [83.69,92.11])b.box(23.17,5.71,z,15.78,1.71,.34,concrete)
 b.box(-35.09,4.24,53.6,1.34,2.54,67.36,light)
 b.box(-36.87,4.59,90.91,.7,2.49,17.15,light)
 for(let k=0;k<12;k++){
  const u=-37.72-.71*k
  b.box(u,2.3,89.93,.714,4.05-.124*k,8.87,0xb2937c)
 }
 const ramp=(d:number)=>level-.032*(d-99.03)
 function strip(x:number,end:number,u:number,v:number,a:number,c:number,shade:number){
  b.face([[x,a,u],[x,c,v],[end,c,v],[end,a,u]],shade)
 }
 for(let i=0;i<24;i++){
  const u=99.03+i*3.02,v=u+3.02,a=ramp(u),c=ramp(v)
  strip(-4.87,14.45,u,v,a,c,tile)
  strip(-4.87,14.45,u,u+.057,a+.016,a+.014,0x865f54)
  b.face([[14.45,0,u],[14.45,a,u],[14.45,c,v],[14.45,0,v]],edge)
  b.bar([14.46,a+.44,u],[14.46,c+.44,v],.64,concrete,true)
  b.bar([14.46,a+.26,u],[14.46,c+.26,v],.76,light,true)
  b.bar([14.42,a+1.1,u],[14.42,c+1.1,v],.069,steel)
  b.cylinder(14.42,a+.65,u,.042,.48,steel)
 }
 b.box(-8.86,3.6,99.86,12.52,2.84,1.66,edge)
 // Shallow granite pools and intersecting triangular spillways.
 for(let k=0;k<16;k++){
  const u=100.6+k*5,v=u+5,y=ramp(u)+.12
  const hi=(z:number)=>Math.min(-4.87,z-111.39)
  b.box(-13.56,2.57,u+2.5,2.54,y-2.19,4.984,concrete)
  b.box(-8.68,2.13,u+2.5,7.51,y-2.38,4.994,0x656563)
  const f=(a:number,v:number,x:number):V=>[x,a,v]
  b.face([f(y,u,-12.41),f(y,v,-12.41),f(y,v,hi(v)),f(y,u,hi(u))],k%3===0?0x486970:0x56777c)
  b.face([f(y,v,-12.41),f(y-.17,v,-12.41),f(y-.17,v,hi(v)),f(y,v,hi(v))],0x99adac)
  for(let j=0;j<3;j++){
   const x=-12.31+j*2.45
   if(x+2.31<hi(u+.4))b.face([[x,y+.072,v-.05],[x+1.21,y+.104,v-2.77],[x+2.27,y+.069,v-.12]],(k+j)%3?0x798b8b:0x46494a)
  }
 }
 // A shallow stair and landing meet the path from King Edward Terrace.
 const foot=99.03+24*3.02
 for(let i=0;i<12;i++)b.box(4.79,1.08,foot+.51+i*1.02,19.32,ramp(foot)-1.12-.094*i,1.023,0xbaa590)
 b.box(-8.81,2.36,181.12,7.69,1.9,.87,concrete)
}
export function highCourt(w:Works){
 const high=w.site('high-court',1190.5,289.6,37.26,10)
 high.stage(1975.9,1977.89,b=>{
  b.box(-2,-2,-1,49.05,7.51,45.09,edge)
  b.box(-14,-1.8,5,15.27,7.44,33.1,concrete)
  for(const x of [-12,12])for(const z of [-19,12])b.cylinder(x,-1.65,z,1.2,13.75,light)
  b.box(1.14,5.46,-1,33.06,.9,42.68,edge)
 })
 high.stage(1976.86,1979.32,masses)
 high.stage(1978.27,1980.31,approach)
 high.stage(1978.55,atDate(1980,5,26),glazing)
}
