import * as T from 'three/webgpu'
import {Craft,Works,stone,white,glass,iron,type V} from './craft'
import {atDate} from '../math'

const concrete=0xbdb6a9,warm=0xcac4b6,ash=0xaaa79d,lead=0xa9afb0,gunmetal=0x596263,steel=0x878b88
// The roof bands are read from ACT frames 1983/14/95 and 1995/14/157,
// rotated onto the precinct grid. ACT building 117390 constrains the
// perimeter. The differences in height are estimates from oblique views.
function roof(b:Craft,x0:number,z0:number,x1:number,z1:number,base:number,top:number,colour:number,axis=0){
 const x=(x0+x1)/2,z=(z0+z1)/2,width=x1-x0,depth=z1-z0
 b.box(x,base,z,width,top-base,depth,colour)
 b.box(x,top-.12,z,width+.14,.35,depth+.17,ash)
 // Fold the standing seams into one continuous sheet, so the sheet
 // cannot compete with the base of a separate ridge in the depth buffer.
 const size=axis?depth:width,length=axis?width:depth,n=Math.ceil(size/1.55)
 function panel(a:number,ha:number,b1:number,hb:number,tint:number){
  const point=(u:number,v:number,h:number):V=>axis?[x+v,top+h,z0+u]:[x0+u,top+h,z+v]
  const v=length/2-.085
  const p=[point(a,-v,ha),point(a,v,ha),point(b1,v,hb),point(b1,-v,hb)]
  b.face(axis?p.reverse():p,tint)
 }
 let a=.085
 for(let k=1;k<n;k++){
  const u=k*size/n
  panel(a,.34,u-.064,.34,lead)
  panel(u-.064,.34,u-.034,.397,0xbec1bb)
  panel(u-.034,.397,u+.034,.397,0xc7c9c2)
  panel(u+.034,.397,u+.064,.34,0xbec1bb)
  a=u+.064
 }
 panel(a,.34,size-.085,.34,lead)
 for(const s of [-1,1]){
  b.box(x+s*(width/2-.083),top+.205,z,.21,.35,depth+.1,warm)
  b.box(x,top+.208,z+s*(depth/2-.1),width-.39,.34,.21,warm)
 }
}
function clerestory(b:Craft,x0:number,x1:number,z:number,y:number,h:number){
 b.box((x0+x1)*.5,y,z,x1-x0,h,.24,0x314853)
 const n=Math.round((x1-x0)/1.52)
 for(let k=0;k<=n;k++)b.box(x0+k*(x1-x0)/n,y,z,.103,h+.01,.37,steel)
 b.box((x0+x1)*.5,y+h,z,x1-x0+.37,.32,.73,concrete)
}
function bridge(b:Craft){
 // OSM 1550023134. Deck centre, both edges and width come from the
 // viaduct polygon, not a second generic arch on its pedestrian centreline.
 const a=-151.41,end=-49.88
 for(const z of [-.22,5.07])b.box((end+a)/2,5.17,z,end-a,.72,.51,ash)
 b.box((end+a)/2,5.83,2.46,end-a,.57,8.09,concrete)
 b.box((end+a)/2,6.393,2.46,end-a-.1,.088,7.38,0xb08269)
 for(const z of [-1.36,6.28]){
  b.box((end+a)/2,6.36,z,end-a,.96,.38,concrete)
  b.box((end+a)/2,7.31,z,end-a,.16,.42,ash)
  for(let j=0;j<14;j++)b.box(a+2+j*7.3,7.4,z,.22,.37,.22,iron)
 }
 for(const x of [-142.16,-113.66,-90.36,-76.01]){
  b.box(x,-2,2.4,1.35,7.24,4.32,warm)
  b.box(x,5.12,2.4,3.53,.64,6.51,ash)
 }
 // The Court's forecourt continues directly to the west. Apart from a
 // narrow expansion joint it uses the same deck height and clear width.
}
function opening(b:Craft){
 // The 2010 wing faces south. Four planes meet the edge of the circular
 // aperture in the canopy. Triangulate with the opening actually removed.
 const outer=[[-54,52],[-19,52],[-19,72],[-54,72]].map(([x,z])=>new T.Vector2(x,z))
 const hole=Array.from({length:48},(_,k)=>new T.Vector2(-38+4.89*Math.sin(k*Math.PI/24),64.92+4.89*Math.cos(k*Math.PI/24)))
 const coords=outer.concat(hole),lo=9.76,hi=10.83
 for(const face of T.ShapeUtils.triangulateShape(outer,[hole])){
  for(const y of [lo,hi])b.face(face.map(i=>[coords[i].x,y,coords[i].y] as V),y===lo?0x999187:0xd9d7ce)
 }
 for(const ring of [outer,hole])for(let i=0;i<ring.length;i++){
  const p=ring[i],q=ring[(i+1)%ring.length]
  b.face([[p.x,lo,p.y],[q.x,lo,q.y],[q.x,hi,q.y],[p.x,hi,p.y]],warm)
 }
 for(const x of [-51,-28.2])for(const z of [61,70.17])b.cylinder(x,-.43,z,.195,10.26,steel,.185,12)
 b.box(-35,.04,49.8,26,9.8,18,0x496370)
 b.box(-36.62,-.43,65.3,35,1.07,14.63,stone)
 for(let x=-47.65;x<-21;x+=1.62)b.box(x,.61,58.97,.114,9.19,.78,0xbbc3bf)
 for(let y=2.4;y<=9.5;y+=2.26)b.box(-35,y,58.88,26,.135,.49,steel)
 for(let k=0;k<5;k++)b.box(-37,-1,72.95+k*.67,31,.99+.63-k*.128,.69,stone)
 for(let i=0;i<5;i++)b.box(-24+i*10.3,10.88,46.7,1.87,.89,31.1,0xaaa99f)
}
export function nationalGallery(w:Works){
 const gallery=w.site('gallery',1284,468,37.26,10)
 gallery.stage(1973,1976.43,b=>{
  b.box(-16.7,-3.7,-10.8,54.78,5.77,78.58,ash)
  b.box(-11.4,-2.9,-3.2,75.37,3.84,30.89,0xa19f90)
  for(let k=-2;k<=2;k++)for(const z of [-59,-33,-18,-4,9]){
   if(z===-59&&k<0)continue
   b.box(14.2*k,-3,z,1.58,7.7,2.07,concrete)
  }
  b.box(-23,-1.5,27,42,2.88,34,0xa7a294)
  b.box(-16.91,.97,19.81,30.12,3.39,10.36,0x5b615c)
  b.box(25.19,-4,-50.97,26.9,6.21,37.3,ash)
 })
 gallery.stage(1975.77,1979.32,b=>{
  roof(b,-44.9,-51.7,-33.67,11.2,-.9,16.37,warm)
  roof(b,-34.8,-42,10.7,-13.13,1.39,12.56,concrete,1)
  roof(b,-34.1,-20.7,11.6,17.63,1.62,12.14,concrete)
  roof(b,11.02,-69.94,39.82,-48.31,1.97,12.68,concrete,1)
  roof(b,12.4,-46.89,40.98,-31.68,.81,11.51,ash)
  b.box(39.59,2.3,-52.17,4.53,10.18,6.28,concrete)
  for(const u of [10.88,40.73])b.box(u,-1.94,-51.22,1.06,13.73,34.42,ash)
  b.box(-39.55,3.45,-55.5,29.64,11.37,9.2,warm)
  roof(b,-58.8,-60.69,-41.22,-45.11,5.35,15.77,concrete)
  // Recessed windows and exposed fins on the lake elevation.
  for(let i=0;i<5;i++)b.box(-38.18+i*9.55,-2.1,-47.6,1.45,13.81,8.85,ash)
  clerestory(b,-36.6,10.38,-42.12,6.47,5.21)
  b.box(-28,-.73,-30,40,7.06,38,0x40555c)
  for(const z of [-44,-14,9])b.box(-48.54,-2.1,z,1.94,20.42,3.4,warm)
  b.box(-47.13,1.08,-28.91,3.31,15,31.85,0x48616d)
  for(let i=0;i<19;i++)b.box(-48.83,1.3,-42.73+i*1.56,.32,14.65,.12,steel)
  b.box(-47.3,16.03,-29.13,4.01,2.17,32.46,warm)
  b.box(-47.46,5.14,-29.21,4.12,1.35,32.48,concrete)
 })
 gallery.stage(1977.82,1981.94,b=>{
  // Stepped longitudinal galleries with bands of clerestory glazing.
  roof(b,-32.5,-25.62,-27.51,2.74,11.4,14.14,ash)
  roof(b,-27.74,-25.28,-10.25,2.52,11.85,19.48,warm)
  roof(b,-8.85,-22.7,10.56,3.48,11.64,17.12,concrete)
  roof(b,-35.08,-42.48,10.53,-29.97,12.25,17.86,warm,1)
  roof(b,-42.64,2.67,4.6,15.79,8.2,18.22,warm,1)
  roof(b,-32.11,15.38,1.12,26.2,4.2,14.41,ash,1)
  roof(b,-22.82,26.31,-5.29,40.64,1.21,10.75,concrete)
  roof(b,10.69,-9.61,27.82,19.48,.5,11.3,concrete)
  b.box(10.07,3.86,3.61,7.55,7.95,11.39,warm)
  b.box(-42.74,.31,26.82,8.62,10.58,33.04,ash)
  b.box(-45.41,4.83,2.58,10.23,8.91,15.57,0x3a525b)
  b.box(-47.83,12.85,2.52,12.79,1.63,15.98,concrete)
  for(const v of [-5.46,10.53])b.box(-46.26,1.13,v,9.91,13.72,.92,concrete)
  for(let i=0;i<9;i++)b.box(-50.59,5.41,-3.9+i*1.62,.55,7.78,.12,steel)
  clerestory(b,-27.23,-10.6,-25.53,13.15,4.99)
  clerestory(b,-8.68,10.24,-22.7,13.68,2.79)
  clerestory(b,-31.42,.31,26.26,10.72,3.12)
  // Triangular framing expressed below the upper level at the entrance.
  for(let k=0;k<5;k++){
   const z=-5+k*3.22
   b.bar([-52,6.35,z],[-49,12.9,z+1.61],.34,warm,true)
   b.bar([-52,6.35,z+3.22],[-49,12.9,z+1.61],.34,warm,true)
  }
  for(let j=0;j<18;j++)b.box(-48.48,-.72,11+j*1.12,1.82,1.64,1.15,ash)
 })
 gallery.stage(1978.36,1981.85,bridge,{motion:'length',pivot:-151.41})
 gallery.stage(1995.99,1997.8,b=>{
  roof(b,39.68,-14.89,68.84,24.76,-2.76,10.34,0xc1b9aa,1)
  roof(b,27.45,-1.36,39.79,12.91,-2.22,7.73,concrete)
  b.box(54,-1.45,26.67,23,9.38,6.48,ash)
  b.box(59.36,-1.32,-18.25,12.72,10.57,8.57,ash)
  b.box(44.21,-.86,-12.49,11,8.72,17.97,concrete,33)
  for(let i=0;i<10;i++)b.box(69.04,1.4,-13.66+i*4.07,.42,8.26,.42,ash)
 })
 gallery.stage(2007.96,atDate(2010,9,30),b=>{
  roof(b,-21.93,18.24,28.44,70.94,-1.43,10.64,0xc5c4bc)
  roof(b,-48.32,19.58,-22.12,45.61,-1.36,10.28,0xb6b5ab,1)
  for(let j=0;j<6;j++){
   b.box(28.72,.13,24+j*8,.55,10.44,.21,ash)
   b.box(23.58,1.38+j*1.52,71.04,9.67,.075,.26,ash)
  }
  opening(b)
 })
}

